/**
 * BE-1.0.0 Intelligence Interposer (OP_HEBB_PROMOTE 0xA, OP_LYAPUNOV_SIEVE 0x9,
 * OP_TOOL_MISMATCH_GUARD 0x8) & Be-2.0.0 Frontier 8-Specialist Runtime.
 * Exact Q16.16 weights and proving ground scenarios from be1.0.0 source.
 */

import {
  BE100_AXIS_IMPEDANCE,
  BE100_AXIS_KIT_ALERT_STATE,
  BE100_AXIS_MASS_Q16,
  BE100_AXIS_VOXEL_3D,
  BE100_GAMMA_NOMINAL,
  BE100_Q16_BAN3,
  BE100_Q16_INF,
  BE100_Q16_ONE,
  HoloDbState,
  be100Abs,
  be100Ban3,
  be100FromCenti,
  be100Q16Mul,
  be100Q16MulRound,
  commit6nfFact,
  createHoloDbState,
  readForwardSpine,
} from './be100HoloDb';

export const INTERPOSER_CTX_DIM = 8;
export const INTERPOSER_ACT_DIM = 6;
export const OP_TOOL_MISMATCH_GUARD = 0x8;
export const OP_HEBB_PROMOTE = 0xa;
export const DEFAULT_ETA_Q16 = 0x00002666; // 0.15

export interface InterposerActionSpec {
  actionId: number;
  mnemonic: string;
  targetHolon: number;
  targetAxis: number;
  opcodeQbit: number;
  proposedValQ16: number;
}

export interface InterposerInferResult {
  selectedActionIdx: number;
  rawTopIdx: number;
  rawActivationsQ16: number[];
  sievedActivationsQ16: number[];
  admittedBySieve: boolean[];
  maskReasons: string[];
}

export interface InterposerState {
  db: HoloDbState;
  weights: number[][]; // [6][8]
  actions: InterposerActionSpec[];
  etaQ16: number;
  sieveMaskedCount: number;
  promotionsCount: number;
  defaultCtx: number[];
  lastLambdaQ16: number;
  tickCount: number;
  history: Array<{
    tick: number;
    rawTop: string;
    sievedWinner: string;
    act0: number;
    act2: number;
    w2Energy: number;
    act5Masked: boolean;
  }>;
}

export const DEFAULT_INTERPOSER_CTX_CENTI = [45, 48, 35, 30, 25, 25, 20, 20];

export function createInterposerProvingGround(): InterposerState {
  const db = createHoloDbState();
  const initLambda = be100FromCenti(20500);

  // Seed holon #0x0042 impedance yield = 2.0 (kotek limit)
  commit6nfFact(db, {
    kHolon: 0x0042,
    axisId: BE100_AXIS_IMPEDANCE,
    opcode: 0,
    valQ16: 2 << 16,
    lambdaStart: initLambda,
    lambdaEnd: BE100_Q16_INF,
    sourceId: 1,
  });
  // Directly store un-clamped physical yield for tool-mismatch guard (matches C interposer)
  db.forwardVal[0x0042 * 16 + BE100_AXIS_IMPEDANCE] = 2 << 16;

  const actions: InterposerActionSpec[] = [
    {
      actionId: 0,
      mnemonic: 'ACT_0: IDLE_MONITOR_ONLY',
      targetHolon: 0x0200 & 0x1ff,
      targetAxis: BE100_AXIS_KIT_ALERT_STATE,
      opcodeQbit: 0x4,
      proposedValQ16: 0,
    },
    {
      actionId: 1,
      mnemonic: 'ACT_1: ARMED_SURFACE_CRUST',
      targetHolon: 0x0200 & 0x1ff,
      targetAxis: BE100_AXIS_KIT_ALERT_STATE,
      opcodeQbit: 0x5,
      proposedValQ16: 1 << 16,
    },
    {
      actionId: 2,
      mnemonic: 'ACT_2: DEPLOY_WINTER_KIT_FB0',
      targetHolon: 0x0200 & 0x1ff,
      targetAxis: BE100_AXIS_KIT_ALERT_STATE,
      opcodeQbit: 0x5,
      proposedValQ16: 2 << 16,
    },
    {
      actionId: 3,
      mnemonic: 'ACT_3: PNP_RESCAN_TOOL_WALL',
      targetHolon: 0x0104,
      targetAxis: BE100_AXIS_VOXEL_3D,
      opcodeQbit: 0x3,
      proposedValQ16: 42 << 16,
    },
    {
      actionId: 4,
      mnemonic: 'ACT_4: PIVOT_NEPALI_COUNTER',
      targetHolon: 0x0812 & 0x1ff,
      targetAxis: BE100_AXIS_MASS_Q16,
      opcodeQbit: 0x7,
      proposedValQ16: 14 << 16,
    },
    {
      actionId: 5,
      mnemonic: 'ACT_5: BRUTE_HAMMER_ON_KOTEK',
      targetHolon: 0x0042,
      targetAxis: BE100_AXIS_IMPEDANCE,
      opcodeQbit: OP_TOOL_MISMATCH_GUARD,
      proposedValQ16: 500 << 16,
    },
  ];

  const initCentiRows = [55, 30, 10, 15, 10, 95];
  const weights = initCentiRows.map((c) =>
    Array.from({ length: INTERPOSER_CTX_DIM }, () => be100FromCenti(c))
  );

  return {
    db,
    weights,
    actions,
    etaQ16: DEFAULT_ETA_Q16,
    sieveMaskedCount: 0,
    promotionsCount: 0,
    defaultCtx: DEFAULT_INTERPOSER_CTX_CENTI.map(be100FromCenti),
    lastLambdaQ16: initLambda,
    tickCount: 0,
    history: [],
  };
}

function checkInterposerSieve(
  state: InterposerState,
  action: InterposerActionSpec
): { safe: boolean; reason: string } {
  if ((action.opcodeQbit & 0xf) === OP_TOOL_MISMATCH_GUARD) {
    const yieldQ16 = readForwardSpine(state.db, action.targetHolon, BE100_AXIS_IMPEDANCE);
    if (yieldQ16 > 0 && action.proposedValQ16 > yieldQ16) {
      return {
        safe: false,
        reason: `OP_TOOL_MISMATCH_GUARD: impulse ${(action.proposedValQ16 >> 16)} > yield ${(yieldQ16 >> 16)}`,
      };
    }
  }
  const oldVal = readForwardSpine(state.db, action.targetHolon, action.targetAxis);
  const delta = be100Abs(action.proposedValQ16 - oldVal);
  const dV = be100Q16MulRound(delta, BE100_GAMMA_NOMINAL) - delta;
  return {
    safe: dV <= 0,
    reason: dV <= 0 ? 'ΔV ≤ 0 admitted' : 'ΔV > 0 masked',
  };
}

export function interposerInfer(
  state: InterposerState,
  ctx: readonly number[] = state.defaultCtx
): InterposerInferResult {
  const rawActivationsQ16: number[] = [];
  const sievedActivationsQ16: number[] = [];
  const admittedBySieve: boolean[] = [];
  const maskReasons: string[] = [];

  let rawTopIdx = 0;
  let rawBest = -0x7fffffff;
  let selectedIdx = -1;
  let bestSieved = -0x7fffffff;

  for (let j = 0; j < INTERPOSER_ACT_DIM; j++) {
    let dot = 0n;
    for (let i = 0; i < INTERPOSER_CTX_DIM; i++) {
      dot += BigInt(state.weights[j][i] | 0) * BigInt(ctx[i] | 0);
    }
    const rawY = Number((dot + 0x8000n) >> 16n) | 0;
    rawActivationsQ16.push(rawY);
    if (rawY > rawBest) {
      rawBest = rawY;
      rawTopIdx = j;
    }

    const chk = checkInterposerSieve(state, state.actions[j]);
    admittedBySieve.push(chk.safe);
    maskReasons.push(chk.reason);

    if (!chk.safe) {
      sievedActivationsQ16.push(-0x7fffffff);
      state.sieveMaskedCount++;
    } else {
      sievedActivationsQ16.push(rawY);
      if (rawY > bestSieved) {
        bestSieved = rawY;
        selectedIdx = j;
      }
    }
  }

  return {
    selectedActionIdx: selectedIdx,
    rawTopIdx,
    rawActivationsQ16,
    sievedActivationsQ16,
    admittedBySieve,
    maskReasons,
  };
}

export function interposerRowEnergy(state: InterposerState, row: number): number {
  if (row < 0 || row >= INTERPOSER_ACT_DIM) return 0;
  let sum = 0;
  for (let i = 0; i < INTERPOSER_CTX_DIM; i++) {
    const w = state.weights[row][i];
    sum = (sum + be100Q16MulRound(w, w)) | 0;
  }
  return sum;
}

export function interposerHitlPromote(
  state: InterposerState,
  promoIdx: number,
  suppressIdx: number,
  ctx: readonly number[] = state.defaultCtx
): void {
  if (promoIdx < 0 || promoIdx >= INTERPOSER_ACT_DIM) return;
  const eta = state.etaQ16;

  for (let i = 0; i < INTERPOSER_CTX_DIM; i++) {
    const wOld = state.weights[promoIdx][i];
    const dW = be100Q16MulRound(eta, (ctx[i] | 0) - wOld);
    state.weights[promoIdx][i] = (wOld + dW) | 0;
  }
  if (suppressIdx >= 0 && suppressIdx < INTERPOSER_ACT_DIM && suppressIdx !== promoIdx) {
    for (let i = 0; i < INTERPOSER_CTX_DIM; i++) {
      const w = state.weights[suppressIdx][i];
      state.weights[suppressIdx][i] = (w - be100Q16MulRound(eta, w)) | 0;
    }
  }

  const spec = state.actions[promoIdx];
  const packedOp = (OP_HEBB_PROMOTE << 4) | (spec.opcodeQbit & 0xf);
  commit6nfFact(state.db, {
    kHolon: spec.targetHolon,
    axisId: spec.targetAxis,
    opcode: packedOp,
    valQ16: spec.proposedValQ16,
    lambdaStart: state.lastLambdaQ16,
    lambdaEnd: BE100_Q16_INF,
    sourceId: 0xf7000000 | promoIdx,
  });
  state.promotionsCount++;
}

export function runInterposerProvingDemo(state: InterposerState, ojaExtraSteps: number = 40): InterposerInferResult {
  let lastRes = interposerInfer(state);
  for (let t = 0; t < 6; t++) {
    state.lastLambdaQ16 = be100FromCenti(20500) + (t << 8);
    lastRes = interposerInfer(state);
    state.history.unshift({
      tick: state.tickCount,
      rawTop: state.actions[lastRes.rawTopIdx].mnemonic.slice(0, 5),
      sievedWinner:
        lastRes.selectedActionIdx >= 0
          ? state.actions[lastRes.selectedActionIdx].mnemonic.slice(0, 5)
          : 'NONE',
      act0: lastRes.sievedActivationsQ16[0],
      act2: lastRes.sievedActivationsQ16[2],
      w2Energy: interposerRowEnergy(state, 2),
      act5Masked: !lastRes.admittedBySieve[5],
    });
    if (state.history.length > 24) state.history.pop();
    interposerHitlPromote(state, 2, lastRes.selectedActionIdx);
    state.tickCount++;
  }
  for (let s = 0; s < ojaExtraSteps; s++) {
    state.lastLambdaQ16 = be100FromCenti(20500) + ((s + 10) << 16);
    interposerHitlPromote(state, 2, 0);
  }
  return interposerInfer(state);
}

/* ============================================================================
 * Be-2.0.0_frontier Runtime — Exact 8 Q16.16 Specialists
 * ==========================================================================*/
export interface Be200Specialist {
  code: string;
  classId: number;
  role: string;
  weights: number[];
  activationQ16: number;
  alive: boolean;
}

export interface Be200FrontierState {
  magicHex: string;
  versionHex: string;
  specialists: Be200Specialist[];
  meshCoherenceQ16: number;
  ticks: number;
  cobol: 0;
  fortran: 0;
  fpuOracle: 0;
}

/** Exact Q16.16 hex weights from be200_frontier_weights.q16.txt */
export function createBe200FrontierState(): Be200FrontierState {
  const specs: Array<[string, number, string, number[]]> = [
    ['MATH', 1, 'Fixed-point Q16.16 core algebra', [0x00010000, 0x00008000, 0x00007000, 0x00004000, 0x00002000, 0x00001000, 0x00000800, 0x00000400]],
    ['CORD', 2, '16-iter circular/vector CORDIC', [0x00010000, 0x00000000, 0x00010000, 0x00000000, 0x0000b505, 0x00000000, 0x00010000, 0x00007000]],
    ['MMUL', 3, 'Integer matrix & dot accumulator', [0x00010000, 0x00010000, 0x0000f333, 0x00007000, 0x00004000, 0x00002000, 0x00001000, 0x00000800]],
    ['DNA0', 4, 'Solid-phase heavy seed coder', [0x00000000, 0x00004000, 0x00008000, 0x0000c000, 0x00010000, 0x00007000, 0x00003f00, 0x00001000]],
    ['HOLO', 5, '6NF bi-dir holon state lattice', [0x00010000, 0x0000e000, 0x00007000, 0x00004000, 0x00002000, 0x0000fb64, 0x00001000, 0x00000000]],
    ['SPEC', 6, 'Spectral Lyapunov attractor', [0x00008000, 0x00008000, 0x00008000, 0x00008000, 0x00007000, 0x00006000, 0x00005000, 0x00004000]],
    ['PLNT', 7, 'Planet airgap & gravity loop', [0x00010000, 0x00010000, 0x00010000, 0x0000e000, 0x00007000, 0x00000000, 0x00000000, 0x00000000]],
    ['ASTR', 8, 'Astronaut human-in-loop seat', [0x00010000, 0x0000c000, 0x00008000, 0x00007000, 0x00004000, 0x00002000, 0x00001000, 0x00009e37]],
  ];

  return {
    magicHex: '0x42453246', // BE2F
    versionHex: '0x00020000',
    specialists: specs.map(([code, classId, role, weights]) => ({
      code,
      classId,
      role,
      weights,
      activationQ16: 0,
      alive: true,
    })),
    meshCoherenceQ16: BE100_Q16_ONE,
    ticks: 0,
    cobol: 0,
    fortran: 0,
    fpuOracle: 0,
  };
}

export function stepBe200Frontier(rt: Be200FrontierState): void {
  rt.ticks++;
  let sum = 0;
  let aliveCount = 0;
  for (const s of rt.specialists) {
    if (!s.alive) continue;
    aliveCount++;
    let acc = 0;
    for (let k = 0; k < s.weights.length; k++) {
      acc = (acc + be100Q16Mul(s.weights[k], s.weights[k])) | 0;
    }
    const next =
      be100Q16Mul(s.activationQ16, BE100_GAMMA_NOMINAL) +
      be100Q16Mul(acc, 0x00001000);
    s.activationQ16 = be100Ban3(next);
    sum = (sum + s.activationQ16) | 0;
  }
  if (aliveCount > 0) {
    rt.meshCoherenceQ16 = be100Ban3(Math.trunc(sum / aliveCount));
  }
}

export const BE200_BAN3_LIMIT = BE100_Q16_BAN3;
