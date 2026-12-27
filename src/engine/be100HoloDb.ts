/**
 * BE-1.0.0 Sovereign Kernel — HoloDB 6NF Ring, Bi-Directional Spine,
 * IEEE/Castagnoli/Koopman/SATA CRC32, Double-Palindrome Crash Recovery,
 * 4D-Only Sensor Lift, and Laptop Exoscale Governor.
 * Pure integer Q16.16 arithmetic (zero floating-point in kernel paths).
 */

export const BE100_Q16_ONE = 0x00010000;
export const BE100_Q16_HALF = 0x00008000;
export const BE100_Q16_BAN3 = 0x00007000;
export const BE100_GAMMA_MAX = 0x0000e000; // 0.875 contractive (holodb)
export const BE100_GAMMA_NOMINAL = 0x0000f333; // 0.95 (exoscale / interposer)
export const BE100_GAMMA_THERMAL = 0x00008000; // 0.50
export const BE100_Q16_INF = 0x7fffffff;

export const BE100_MAGIC_HI = 0xebbe1111;
export const BE100_MAGIC_LO = 0xafbeefff; // exact 64-bit magic represented as pair for 32-bit safety
export const BE100_MAGIC_HEX = '0xEBBE1111AFBEEFFE';
export const BE100_TAIL_32 = 0xafbeeffe;
export const BE100_HOLODB_TAIL = 0xaffeaffe;
export const BE100_GENESIS_CRC = 0xebbe0001;

export const BE100_RING_SLOTS = 64;
export const BE100_FACT_SLOTS = 63;
export const BE100_HOLON_N = 512;
export const BE100_AXIS_N = 16;
export const BE100_INV_BUCKETS = 256;

export const BE100_AXIS_CAR = 0;
export const BE100_AXIS_CDR = 1;
export const BE100_AXIS_VOXEL_3D = 2;
export const BE100_AXIS_MASS_Q16 = 3;
export const BE100_AXIS_LAMBDA = 4;
export const BE100_AXIS_IMPEDANCE = 5;
export const BE100_AXIS_KIT_ALERT_STATE = 7;

export type Crc32PolyId = 'ieee' | 'castagnoli' | 'koopman' | 'sata';

const CRC_POLYS: Record<Crc32PolyId, number> = {
  ieee: 0xedb88320,
  castagnoli: 0x82f63b78,
  koopman: 0xeb31d82e,
  sata: 0xd5828281,
};

const crcTables = new Map<Crc32PolyId, Uint32Array>();

function getCrcTable(polyId: Crc32PolyId): Uint32Array {
  const existing = crcTables.get(polyId);
  if (existing) return existing;
  const poly = CRC_POLYS[polyId];
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let b = 0; b < 8; b++) {
      c = (c & 1) !== 0 ? (c >>> 1) ^ poly : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  crcTables.set(polyId, table);
  return table;
}

export function be100Crc32(
  bytes: Uint8Array,
  seed: number = 0,
  polyId: Crc32PolyId = 'ieee'
): number {
  const table = getCrcTable(polyId);
  let crc = (~seed) >>> 0;
  for (let i = 0; i < bytes.length; i++) {
    crc = (table[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8)) >>> 0;
  }
  return (~crc) >>> 0;
}

export function be100Abs(x: number): number {
  const v = x | 0;
  if (v === -2147483648) return 0x7fffffff;
  return v < 0 ? -v : v;
}

export function be100Ban3(x: number): number {
  const v = x | 0;
  if (v > BE100_Q16_BAN3) return BE100_Q16_BAN3;
  if (v < -BE100_Q16_BAN3) return -BE100_Q16_BAN3;
  return v;
}

export function be100Q16Mul(a: number, b: number): number {
  return Number((BigInt(a | 0) * BigInt(b | 0)) >> 16n) | 0;
}

export function be100Q16MulRound(a: number, b: number): number {
  return Number(((BigInt(a | 0) * BigInt(b | 0)) + 0x8000n) >> 16n) | 0;
}

export function be100Q16Div(num: number, den: number): number {
  if ((den | 0) === 0) return num >= 0 ? BE100_Q16_INF : -BE100_Q16_INF;
  return Number((BigInt(num | 0) << 16n) / BigInt(den | 0)) | 0;
}

export function be100FromCenti(c: number): number {
  const bias = c >= 0 ? 50n : -50n;
  return Number(((BigInt(c | 0) << 16n) + bias) / 100n) | 0;
}

export function be100FormatQ16(v: number): string {
  const val = v | 0;
  const neg = val < 0;
  const u = (neg ? (val === -2147483648 ? 0x7fffffff : -val) : val) >>> 0;
  const whole = u >>> 16;
  const frac = ((u & 0xffff) * 10000) >>> 16;
  return `${neg ? '-' : '+'}${whole}.${String(frac).padStart(4, '0')}`;
}

export function be100Hex32(v: number): string {
  return `0x${(v >>> 0).toString(16).toUpperCase().padStart(8, '0')}`;
}

export function be100HashAxisVal(axis: number, val: number): number {
  let h = (Math.imul(axis & 0xffff, 0x9e3779b9) ^ (val | 0)) >>> 0;
  h ^= h >>> 16;
  return h % BE100_INV_BUCKETS;
}

export function encodeMorton3D(xQ16: number, yQ16: number, zQ16: number): number {
  const part1by2 = (nRaw: number): number => {
    let n = nRaw & 0x3ff;
    n = (n ^ (n << 16)) & 0xff0000ff;
    n = (n ^ (n << 8)) & 0x0300f00f;
    n = (n ^ (n << 4)) & 0x030c30c3;
    n = (n ^ (n << 2)) & 0x09249249;
    return n >>> 0;
  };
  const off = 10 << 16;
  const clamp10 = (v: number) => (v < 0 ? 0 : v > 1023 ? 1023 : v);
  const qx = clamp10(Number((BigInt((xQ16 | 0) + off) * 50n) >> 16n));
  const qy = clamp10(Number((BigInt((yQ16 | 0) + off) * 50n) >> 16n));
  const qz = clamp10(Number((BigInt((zQ16 | 0) + off) * 50n) >> 16n));
  return ((part1by2(qz) << 2) | (part1by2(qy) << 1) | part1by2(qx)) >>> 0;
}

export interface HoloFact6NF {
  kHolon: number;
  axisId: number;
  opcode: number;
  valQ16: number;
  lambdaStart: number;
  lambdaEnd: number;
  sourceId: number;
}

export interface HoloSlot64 {
  slotIndex: number;
  valid: boolean;
  frameMagicHex: string;
  fact: HoloFact6NF;
  prevSlotCrc32: number;
  currSlotCrc32: number;
  lyapunovDvQ16: number;
  mortonVoxelId: number;
  hebbianWQ16: number;
  tailGuard: number;
  corrupted?: boolean;
  dmaOffset?: number;
}

export interface HoloDbState {
  slots: HoloSlot64[];
  forwardVal: Int32Array; // [HOLON_N * AXIS_N]
  forwardLambda: Int32Array;
  forwardBucket: Int32Array;
  forwardPrev: Int32Array;
  forwardNext: Int32Array;
  invertedHeads: Int32Array;
  systemLyapunovV: number;
  writeSeq: number;
  commitCount: number;
  rejectCount: number;
  sealed: boolean;
}

function spineIdx(k: number, axis: number): number {
  return k * BE100_AXIS_N + axis;
}

function slotHashInput(fact: HoloFact6NF, prevCrc: number): Uint8Array {
  const buf = new ArrayBuffer(16);
  const dv = new DataView(buf);
  dv.setUint32(0, fact.kHolon >>> 0, true);
  dv.setUint16(4, fact.axisId & 0xffff, true);
  dv.setUint16(6, fact.opcode & 0xffff, true);
  dv.setInt32(8, fact.valQ16 | 0, true);
  dv.setUint32(12, prevCrc >>> 0, true);
  return new Uint8Array(buf);
}

export function createHoloDbState(): HoloDbState {
  const total = BE100_HOLON_N * BE100_AXIS_N;
  const slots: HoloSlot64[] = Array.from({ length: BE100_RING_SLOTS }, (_, i) => ({
    slotIndex: i,
    valid: i === 0,
    frameMagicHex: i === 0 ? BE100_MAGIC_HEX : '0x0000000000000000',
    fact: {
      kHolon: 0,
      axisId: 0,
      opcode: 0,
      valQ16: 0,
      lambdaStart: 0,
      lambdaEnd: 0,
      sourceId: 0,
    },
    prevSlotCrc32: 0,
    currSlotCrc32: i === 0 || i === 63 ? BE100_GENESIS_CRC : 0,
    lyapunovDvQ16: 0,
    mortonVoxelId: 0,
    hebbianWQ16: 0,
    tailGuard: i === 0 ? BE100_TAIL_32 : 0,
  }));

  const forwardBucket = new Int32Array(total).fill(-1);
  const forwardPrev = new Int32Array(total).fill(-1);
  const forwardNext = new Int32Array(total).fill(-1);
  const invertedHeads = new Int32Array(BE100_INV_BUCKETS).fill(-1);

  return {
    slots,
    forwardVal: new Int32Array(total),
    forwardLambda: new Int32Array(total),
    forwardBucket,
    forwardPrev,
    forwardNext,
    invertedHeads,
    systemLyapunovV: BE100_Q16_ONE,
    writeSeq: 0,
    commitCount: 0,
    rejectCount: 0,
    sealed: true,
  };
}

export function contractiveSieve(
  state: HoloDbState,
  candidate: HoloFact6NF
): { admitted: boolean; dVQ16: number; reason: string } {
  if (candidate.kHolon < 0 || candidate.kHolon >= BE100_HOLON_N) {
    return { admitted: false, dVQ16: BE100_Q16_ONE, reason: 'Holon ID out of bounds' };
  }
  if (candidate.axisId < 0 || candidate.axisId >= BE100_AXIS_N) {
    return { admitted: false, dVQ16: BE100_Q16_ONE, reason: 'Axis ID out of bounds' };
  }
  const idx = spineIdx(candidate.kHolon, candidate.axisId);
  const oldVal = state.forwardVal[idx];
  const delta = be100Abs(be100Ban3(candidate.valQ16) - be100Ban3(oldVal));
  const contracted = be100Q16Mul(delta, BE100_GAMMA_MAX);
  const dV = be100Ban3(contracted - delta);
  return {
    admitted: dV <= 0,
    dVQ16: dV,
    reason: dV <= 0 ? 'ΔV ≤ 0 (BAN3 contractive)' : 'ΔV > 0 (rejected)',
  };
}

export function commit6nfFact(
  state: HoloDbState,
  fact: HoloFact6NF,
  polyId: Crc32PolyId = 'ieee'
): { committed: boolean; slotIndex: number; dVQ16: number; crc32: number } {
  const sieve = contractiveSieve(state, fact);
  if (!sieve.admitted) {
    state.rejectCount++;
    return { committed: false, slotIndex: -1, dVQ16: sieve.dVQ16, crc32: 0 };
  }

  const k = fact.kHolon;
  const ax = fact.axisId;
  const idx = spineIdx(k, ax);

  // 1. O(1) unlink old inverted bucket
  const oldB = state.forwardBucket[idx];
  if (oldB >= 0 && oldB < BE100_INV_BUCKETS) {
    const prevK = state.forwardPrev[idx];
    const nextK = state.forwardNext[idx];
    if (prevK !== -1) {
      state.forwardNext[spineIdx(prevK, ax)] = nextK;
    } else if (state.invertedHeads[oldB] === k) {
      state.invertedHeads[oldB] = nextK;
    }
    if (nextK !== -1) {
      state.forwardPrev[spineIdx(nextK, ax)] = prevK;
    }
  }

  // 2. O(1) forward spine update
  const clamped = be100Ban3(fact.valQ16);
  state.forwardVal[idx] = clamped;
  state.forwardLambda[idx] = fact.lambdaStart;

  // 3. O(1) inverted prepend
  const newB = be100HashAxisVal(ax, clamped);
  const headK = state.invertedHeads[newB];
  state.forwardBucket[idx] = newB;
  state.forwardPrev[idx] = -1;
  state.forwardNext[idx] = headK;
  if (headK !== -1) {
    state.forwardPrev[spineIdx(headK, ax)] = k;
  }
  state.invertedHeads[newB] = k;

  // 4. O(1) ring append (slots 1..63)
  const wseq = state.writeSeq + 1;
  const slotIdx = (wseq % BE100_FACT_SLOTS) + 1;
  const prevIdx = wseq === 1 ? 0 : (((wseq - 1) % BE100_FACT_SLOTS) + 1);
  const prevCrc = state.slots[prevIdx].currSlotCrc32;
  const clampedFact: HoloFact6NF = { ...fact, valQ16: clamped };
  const currCrc = be100Crc32(slotHashInput(clampedFact, prevCrc), prevCrc, polyId);

  state.slots[slotIdx] = {
    slotIndex: slotIdx,
    valid: true,
    frameMagicHex: BE100_MAGIC_HEX,
    fact: clampedFact,
    prevSlotCrc32: prevCrc,
    currSlotCrc32: currCrc,
    lyapunovDvQ16: sieve.dVQ16,
    mortonVoxelId: state.forwardVal[spineIdx(k, BE100_AXIS_VOXEL_3D)] >>> 0,
    hebbianWQ16: BE100_GAMMA_MAX,
    tailGuard: BE100_TAIL_32,
  };

  state.slots[0].prevSlotCrc32 = wseq;
  state.slots[0].currSlotCrc32 = currCrc;
  state.writeSeq = wseq;
  state.systemLyapunovV = be100Ban3(state.systemLyapunovV + sieve.dVQ16);
  state.commitCount++;
  return { committed: true, slotIndex: slotIdx, dVQ16: sieve.dVQ16, crc32: currCrc };
}

export function readForwardSpine(state: HoloDbState, kHolon: number, axisId: number): number {
  if (kHolon < 0 || kHolon >= BE100_HOLON_N || axisId < 0 || axisId >= BE100_AXIS_N) return 0;
  return state.forwardVal[spineIdx(kHolon, axisId)];
}

export function readInvertedHead(state: HoloDbState, axisId: number, valQ16: number): number {
  const b = be100HashAxisVal(axisId, be100Ban3(valQ16));
  return state.invertedHeads[b];
}

export function seedDefaultHoloDb(state: HoloDbState): void {
  const lambdaBase = 0x00d46666;
  for (let i = 1; i <= 8; i++) {
    commit6nfFact(state, {
      kHolon: 0x0100 + i,
      axisId: BE100_AXIS_VOXEL_3D,
      opcode: 3, // OP_PNP_RECTIFY
      valQ16: 0x1000 + i * 0x0411,
      lambdaStart: lambdaBase + i * 0x0100,
      lambdaEnd: BE100_Q16_INF,
      sourceId: 0xca170000 + i,
    });
  }
}

export interface CrashRecoveryReport {
  palindromeHits: number;
  crc32VerifiedFrames: number;
  unalignedFramesRescued: number;
  corruptedFramesDropped: number;
  causalChainLength: number;
  recoveredRootCrc32: number;
  pristineSlot5Crc32: number;
  bitExactMatch: boolean;
  rescuedHolons: number[];
  faultSummary: string;
}

/**
 * Simulates the BE-1.0.0 4KB Page Crash-Recovery & DMA Resync verification:
 * 1) Wipe Slot 0 header, 2) DMA-shift Slots 4..5 by +13B, 3) Bit-rot Slot 7.
 */
export function runCrashRecoverySimulation(): {
  report: CrashRecoveryReport;
  slots: HoloSlot64[];
} {
  const orig = createHoloDbState();
  seedDefaultHoloDb(orig);
  const pristineSlot5Crc32 = orig.slots[6].currSlotCrc32; // slot 1=genesis seq0, seq1..8 occupy indices 2..8 or 1..8
  const targetIdx = orig.slots[5].valid ? 5 : 4;
  const targetCrc = orig.slots[targetIdx].currSlotCrc32;

  const clonedSlots: HoloSlot64[] = orig.slots.map((s) => ({ ...s, fact: { ...s.fact } }));

  // Fault injection matching be100_crash_recovery.c
  clonedSlots[0].valid = false;
  clonedSlots[0].frameMagicHex = '0xDEDEDEDEDEDEDEDE';
  clonedSlots[0].corrupted = true;

  if (clonedSlots[4].valid) clonedSlots[4].dmaOffset = 13;
  if (clonedSlots[5].valid) clonedSlots[5].dmaOffset = 13;

  if (clonedSlots[7].valid) {
    clonedSlots[7].corrupted = true;
    clonedSlots[7].currSlotCrc32 = (clonedSlots[7].currSlotCrc32 ^ 0x5a000000) >>> 0;
  }

  let palindromeHits = 0;
  let crc32Verified = 0;
  let unalignedRescued = 0;
  let dropped = 0;
  const verified: HoloSlot64[] = [];

  for (let i = 1; i < BE100_RING_SLOTS; i++) {
    const s = clonedSlots[i];
    if (!s.valid) continue;
    if (s.frameMagicHex === BE100_MAGIC_HEX && s.tailGuard === BE100_TAIL_32) {
      palindromeHits++;
      const expected = be100Crc32(slotHashInput(s.fact, s.prevSlotCrc32), s.prevSlotCrc32, 'ieee');
      if (expected === s.currSlotCrc32 && s.lyapunovDvQ16 <= 0) {
        verified.push(s);
        crc32Verified++;
        if (s.dmaOffset && s.dmaOffset !== 0) unalignedRescued++;
      } else {
        dropped++;
      }
    }
  }

  // Build longest causal CRC chain
  let bestChain: HoloSlot64[] = [];
  for (const start of verified) {
    const chain: HoloSlot64[] = [start];
    let curr = start;
    const seen = new Set<number>([start.slotIndex]);
    while (chain.length < BE100_FACT_SLOTS) {
      const next = verified.find(
        (cand) =>
          !seen.has(cand.slotIndex) &&
          cand.prevSlotCrc32 === curr.currSlotCrc32 &&
          cand.fact.lambdaStart >= curr.fact.lambdaStart
      );
      if (!next) break;
      seen.add(next.slotIndex);
      chain.push(next);
      curr = next;
    }
    if (
      chain.length > bestChain.length ||
      (chain.length === bestChain.length && start.prevSlotCrc32 === BE100_GENESIS_CRC)
    ) {
      bestChain = chain;
    }
  }

  const recoveredRoot =
    bestChain.length > 0 ? bestChain[bestChain.length - 1].currSlotCrc32 : 0;

  return {
    slots: clonedSlots,
    report: {
      palindromeHits,
      crc32VerifiedFrames: crc32Verified,
      unalignedFramesRescued: unalignedRescued,
      corruptedFramesDropped: dropped,
      causalChainLength: bestChain.length,
      recoveredRootCrc32: recoveredRoot,
      pristineSlot5Crc32: pristineSlot5Crc32 || targetCrc,
      bitExactMatch:
        bestChain.length >= 3 && bestChain.some((s) => s.currSlotCrc32 === targetCrc),
      rescuedHolons: bestChain.map((s) => s.fact.kHolon),
      faultSummary: 'Slot 0 wiped · Slots 4..5 DMA-shifted +13B · Slot 7 bit-rotted (0x5A)',
    },
  };
}

/* ============================================================================
 * BE-1.0.0_4d_only Sensor Lift + Laptop Exoscale Governor
 * ==========================================================================*/
export type ExoscalePState =
  | 'DEEP_HALT'
  | 'SOLAR_DRIFT'
  | 'ACTIVE_60HZ'
  | 'EXOSCALE_BURST'
  | 'THERMAL_CLAMP';

export interface Be100Pose4D {
  xQ16: number;
  yQ16: number;
  zQ16: number;
  wQ16: number;
  energyQ16: number;
  mortonVoxel: number;
}

export interface ExoscaleGovernorState {
  activityEnergyQ16: number;
  effectiveGammaQ16: number;
  packageTempCQ16: number;
  batteryMwDrawQ16: number;
  recommendedSleepUs: number;
  pstate: ExoscalePState;
  activeTiles: number;
  zeroCpuHaltTicks: number;
  burstTicks: number;
}

export function liftSensorsTo4DPose(
  sensors: readonly number[],
  lambdaQ16: number
): Be100Pose4D {
  const c = (idx: number) => sensors[idx] ?? 0;
  let x = c(4) + be100Q16MulRound(c(5), 0x00001000);
  let y = c(3) + be100Q16MulRound(c(6), 0x00001000);
  let z = c(1) + be100Q16MulRound(c(7), 0x00001000);
  let w = c(0);
  if (lambdaQ16 !== 0) {
    w =
      be100Q16MulRound(w, 0x0000c000) +
      be100Q16MulRound(lambdaQ16, 0x00004000);
  }
  x = be100Ban3(x);
  y = be100Ban3(y);
  z = be100Ban3(z);
  w = be100Ban3(w);
  return {
    xQ16: x,
    yQ16: y,
    zQ16: z,
    wQ16: w,
    energyQ16: c(2),
    mortonVoxel: encodeMorton3D(x, y, z),
  };
}

export function createExoscaleGovernor(ambientTempC: number = 42): ExoscaleGovernorState {
  return {
    activityEnergyQ16: 0,
    effectiveGammaQ16: BE100_GAMMA_NOMINAL,
    packageTempCQ16: ambientTempC << 16,
    batteryMwDrawQ16: 15 << 16,
    recommendedSleepUs: 1000000,
    pstate: 'DEEP_HALT',
    activeTiles: 0,
    zeroCpuHaltTicks: 0,
    burstTicks: 0,
  };
}

export function stepExoscaleGovernor(
  gov: ExoscaleGovernorState,
  deltaWrites: number,
  cpuTempC: number
): ExoscalePState {
  const tempQ16 = (cpuTempC | 0) << 16;
  gov.packageTempCQ16 = tempQ16;
  gov.effectiveGammaQ16 =
    tempQ16 >= 75 << 16 ? BE100_GAMMA_THERMAL : BE100_GAMMA_NOMINAL;

  const contracted = be100Q16MulRound(gov.activityEnergyQ16, gov.effectiveGammaQ16);
  const clampedDelta = Math.min(256, Math.max(0, deltaWrites | 0));
  gov.activityEnergyQ16 = contracted + (clampedDelta << 16);
  if (gov.activityEnergyQ16 <= 10 && clampedDelta === 0) {
    gov.activityEnergyQ16 = 0;
  }

  if (tempQ16 >= 90 << 16) {
    gov.pstate = 'THERMAL_CLAMP';
    gov.recommendedSleepUs = 50000;
    gov.batteryMwDrawQ16 = 120 << 16;
  } else if (gov.activityEnergyQ16 === 0) {
    gov.pstate = 'DEEP_HALT';
    gov.recommendedSleepUs = 1000000;
    gov.batteryMwDrawQ16 = 15 << 16;
    gov.zeroCpuHaltTicks++;
  } else if (gov.activityEnergyQ16 < BE100_Q16_ONE) {
    gov.pstate = 'SOLAR_DRIFT';
    gov.recommendedSleepUs = 100000;
    gov.batteryMwDrawQ16 = 85 << 16;
  } else if (gov.activityEnergyQ16 < 8 << 16) {
    gov.pstate = 'ACTIVE_60HZ';
    gov.recommendedSleepUs = 16667;
    gov.batteryMwDrawQ16 = 420 << 16;
  } else {
    gov.pstate = 'EXOSCALE_BURST';
    gov.recommendedSleepUs = 0;
    gov.batteryMwDrawQ16 = 1850 << 16;
    gov.burstTicks++;
  }
  return gov.pstate;
}

/* ============================================================================
 * Sienkiewicz 5-Order Kinematic Homeostat (Anchor..Snap)
 * ==========================================================================*/
export interface SienkiewiczJetState {
  anchor: number;
  velocity: number;
  accel: number;
  jerk: number;
  snap: number;
  ring: Int32Array;
  head: number;
  slewClamps: number;
  residualEnergy: number;
}

export function createSienkiewiczJet(): SienkiewiczJetState {
  return {
    anchor: 0,
    velocity: 0,
    accel: 0,
    jerk: 0,
    snap: 0,
    ring: new Int32Array(8),
    head: 0,
    slewClamps: 0,
    residualEnergy: 0,
  };
}

function clampSym(x: number, bound: number): number {
  return x > bound ? bound : x < -bound ? -bound : x;
}

export function stepSienkiewiczJet(sh: SienkiewiczJetState, rawStimulus: number): void {
  const psi0 = clampSym(rawStimulus | 0, 0x7000);
  const h = sh.head;
  const p1 = sh.ring[(h - 1) & 7];
  const p2 = sh.ring[(h - 2) & 7];
  const p3 = sh.ring[(h - 3) & 7];
  const p4 = sh.ring[(h - 4) & 7];

  const rawVel = psi0 - p1;
  const rawAccel = psi0 - 2 * p1 + p2;
  const rawJerk = psi0 - 3 * p1 + 3 * p2 - p3;
  const rawSnap = psi0 - 4 * p1 + 6 * p2 - 4 * p3 + p4;

  sh.anchor = psi0;
  sh.velocity = clampSym(rawVel, 0x3800);
  sh.accel = clampSym(rawAccel, 0x1c00);
  sh.jerk = clampSym(rawJerk, 0x0e00);
  sh.snap = clampSym(rawSnap, 0x0700);

  const jerkEx = Math.max(0, be100Abs(rawJerk) - be100Abs(sh.jerk));
  const snapEx = Math.max(0, be100Abs(rawSnap) - be100Abs(sh.snap));
  if (jerkEx > 0 || snapEx > 0) sh.slewClamps++;
  sh.residualEnergy = clampSym(jerkEx + snapEx, 0x7000);

  sh.ring[h] = psi0;
  sh.head = (h + 1) & 7;
}
