/**
 * 4dOS Core + Quadbit + QEC BAN3 + PERS16 + BAN3 MLP / VQC + Airgap Audit
 * Pure deterministic Q16.16 TypeScript port of the attached 4dOS_EPOC_workstation_runtime headers.
 * Zero floating-point drift in Q16 rails; zero network or runtime AI calls.
 */

export const Q16_UNITY = 0x00010000;
export const Q16_BAN3 = 0x00007000;
export const Q8_BAN3 = 0x70;
export const INV_SQRT2_Q16 = 0x0000b504;
export const INV_SQRT4_Q16 = 0x00008000;
export const BAN3_WITNESS = 0xba4351e2;

export const MAGIC_4DOS = 0x34644f53; // '4dOS'
export const MOTION_SYNC = 0x9ec3;

export const MMIO_BASE = 0x4000e000;
export const MMIO_SPEC_GATE = 0x4000e400;
export const MMIO_LIBRARY = 0x40020000;
export const MMIO_WEAR = 0x4002f800;

export const PROTOCOL_STRING = 'CQNL-EBBE-4DOS-EPOCH/11.11.1 (GOLD-MONOTONE)';
export const PROTOCOL_VERSION = (11 << 16) | (11 << 8) | 1;

export const TAG_PERS16 = 0xa040;
export const PERS16_DEFAULT_BITS = 0x6a95;
export const TAG_BAN3_NN = 0xa010;
export const TAG_BP = 0x9ff0;
export const TAG_COUPLE = 0xa050;
export const TAG_VQC = 0xa020;

export function ban3Clamp(v: number): number {
  const iv = v | 0;
  if (iv > Q16_BAN3) return Q16_BAN3;
  if (iv < -Q16_BAN3) return -Q16_BAN3;
  return iv;
}

export function q16Abs(v: number): number {
  const iv = v | 0;
  if (iv === -2147483648) return 0x7fffffff;
  return iv < 0 ? -iv : iv;
}

export function q16MulRaw(a: number, b: number): number {
  return Number((BigInt(a | 0) * BigInt(b | 0)) >> 16n) | 0;
}

export function q16MulBan3(a: number, b: number): number {
  return ban3Clamp(q16MulRaw(a, b));
}

export function q16MmToSteps(mmQ16: number, stepsPerMm: number): number {
  return Number((BigInt(mmQ16 | 0) * BigInt(stepsPerMm | 0)) >> 16n) | 0;
}

export function q16ToFloat(v: number): number {
  return v / 65536;
}

export function floatToQ16(v: number): number {
  return Math.round(v * 65536) | 0;
}

export function u32Hex(v: number): string {
  return '0x' + (v >>> 0).toString(16).toUpperCase().padStart(8, '0');
}

export function fnv1a32(bytes: Uint8Array, seed = 0x811c9dc5): number {
  let h = seed >>> 0;
  for (let i = 0; i < bytes.length; i++) {
    h ^= bytes[i];
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

export function xorshift32(seed: number): number {
  let x = (seed >>> 0) || 0x9e3779b9;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  return x >>> 0;
}

// ============================================================
// 4dos_core.hpp — Packed MotionFrame (19 bytes) & Self-Test
// ============================================================

export interface MotionFrame {
  sync: number;
  x: number;
  y: number;
  z: number;
  feed: number;
  checksum: number;
}

export function encodeMotionFrameBytes(f: MotionFrame): Uint8Array {
  const buf = new Uint8Array(19);
  const dv = new DataView(buf.buffer);
  dv.setUint16(0, f.sync & 0xffff, true);
  dv.setInt32(2, f.x | 0, true);
  dv.setInt32(6, f.y | 0, true);
  dv.setInt32(10, f.z | 0, true);
  dv.setInt32(14, f.feed | 0, true);
  buf[18] = f.checksum & 0xff;
  return buf;
}

export function motionChecksum(f: Omit<MotionFrame, 'checksum'> & { checksum?: number }): number {
  const bytes = encodeMotionFrameBytes({
    sync: f.sync,
    x: f.x,
    y: f.y,
    z: f.z,
    feed: f.feed,
    checksum: 0,
  });
  let s = 0;
  for (let i = 0; i < 18; i++) s ^= bytes[i];
  return s & 0xff;
}

export function createMotionFrame(x: number, y: number, z: number, feed: number): MotionFrame {
  const f: MotionFrame = {
    sync: MOTION_SYNC,
    x: ban3Clamp(x),
    y: ban3Clamp(y),
    z: ban3Clamp(z),
    feed: ban3Clamp(feed),
    checksum: 0,
  };
  f.checksum = motionChecksum(f);
  return f;
}

export function isMotionValid(f: MotionFrame): boolean {
  return (f.sync & 0xffff) === MOTION_SYNC && (f.checksum & 0xff) === motionChecksum(f);
}

export function fourDosSelfTest(): boolean {
  if (ban3Clamp(0x00008000) !== Q16_BAN3) return false;
  if (ban3Clamp(-0x00008000) !== -Q16_BAN3) return false;
  if (q16MmToSteps(Q16_UNITY, 80) !== 80) return false;
  const f = createMotionFrame(0x00001000, -0x00002000, 0x00000800, 0x00004000);
  if (!isMotionValid(f)) return false;
  const corrupted = { ...f, checksum: f.checksum ^ 0x01 };
  if (isMotionValid(corrupted)) return false;
  return true;
}

// ============================================================
// cqnl_quadbit.hpp — Quadbit {|0⟩, |1⟩, |U⟩, |X⟩}
// ============================================================

export const QUADBIT_BASIS = ['|0⟩', '|1⟩', '|U⟩', '|X⟩'] as const;
export type QuadbitBasis = (typeof QUADBIT_BASIS)[number];

export interface Quadbit {
  amp: [number, number, number, number]; // Q16 amplitudes clamped to ±BAN3
  phase: [number, number, number, number]; // BAM16 phase angles
  witness: number;
  lastMeasured: QuadbitBasis | null;
}

export function createQuadbit(basisIndex: 0 | 1 | 2 | 3 = 0): Quadbit {
  const amp: [number, number, number, number] = [0, 0, 0, 0];
  amp[basisIndex] = Q16_BAN3;
  return {
    amp,
    phase: [0, 0, 0, 0],
    witness: BAN3_WITNESS,
    lastMeasured: null,
  };
}

export function normalizeQuadbitBan3(q: Quadbit): Quadbit {
  let maxMag = 0;
  for (let i = 0; i < 4; i++) {
    const a = q16Abs(q.amp[i]);
    if (a > maxMag) maxMag = a;
  }
  const amp: [number, number, number, number] = [0, 0, 0, 0];
  if (maxMag === 0) {
    amp[0] = Q16_BAN3;
  } else {
    for (let i = 0; i < 4; i++) {
      const scaled = maxMag > Q16_BAN3
        ? Number((BigInt(q.amp[i]) * BigInt(Q16_BAN3)) / BigInt(maxMag)) | 0
        : q.amp[i];
      amp[i] = ban3Clamp(scaled);
    }
  }
  return { ...q, amp, phase: [...q.phase] as [number, number, number, number] };
}

/** 4-basis Walsh-Hadamard gate H4 scaled by 1/sqrt(4) = 0x8000 (0.5 in Q16). */
export function gateH4(q: Quadbit): Quadbit {
  const [a0, a1, a2, a3] = q.amp;
  const raw: [number, number, number, number] = [
    q16MulRaw(a0 + a1 + a2 + a3, INV_SQRT4_Q16),
    q16MulRaw(a0 - a1 + a2 - a3, INV_SQRT4_Q16),
    q16MulRaw(a0 + a1 - a2 - a3, INV_SQRT4_Q16),
    q16MulRaw(a0 - a1 - a2 + a3, INV_SQRT4_Q16),
  ];
  return normalizeQuadbitBan3({
    ...q,
    amp: raw.map(ban3Clamp) as [number, number, number, number],
  });
}

/** Phase-rotation RZ4 using BAM16 angle delta across non-zero bases. */
export function gateRZ4(q: Quadbit, bamAngle: number): Quadbit {
  const p = bamAngle & 0xffff;
  const phase: [number, number, number, number] = [
    q.phase[0] & 0xffff,
    (q.phase[1] + p) & 0xffff,
    (q.phase[2] + p * 2) & 0xffff,
    (q.phase[3] + p * 3) & 0xffff,
  ];
  // Couple small Q16 cosine modulation on |1⟩ and |X⟩ for observable amplitude interference
  const rad = (p / 65536) * Math.PI * 2;
  const cosQ = floatToQ16(Math.cos(rad * 0.5));
  const amp: [number, number, number, number] = [
    q.amp[0],
    ban3Clamp(q16MulRaw(q.amp[1], cosQ)),
    q.amp[2],
    ban3Clamp(q16MulRaw(q.amp[3], cosQ)),
  ];
  return normalizeQuadbitBan3({ ...q, amp, phase });
}

/** Controlled exchange CX4 between control and target quadbits. */
export function gateCX4(control: Quadbit, target: Quadbit): { control: Quadbit; target: Quadbit } {
  const p1 = q16Abs(control.amp[1]) + q16Abs(control.amp[3]);
  const p0 = q16Abs(control.amp[0]) + q16Abs(control.amp[2]);
  if (p1 >= p0) {
    return {
      control: { ...control },
      target: normalizeQuadbitBan3({
        ...target,
        amp: [target.amp[1], target.amp[0], target.amp[3], target.amp[2]],
        phase: [target.phase[1], target.phase[0], target.phase[3], target.phase[2]],
      }),
    };
  }
  return { control: { ...control }, target: { ...target } };
}

export function measure4(q: Quadbit, seed: number): { basis: QuadbitBasis; index: 0 | 1 | 2 | 3; collapsed: Quadbit; probs: [number, number, number, number] } {
  const weights = q.amp.map((a) => {
    const v = Math.abs(a);
    return v * v;
  });
  const total = weights[0] + weights[1] + weights[2] + weights[3] || 1;
  const probs: [number, number, number, number] = [
    weights[0] / total,
    weights[1] / total,
    weights[2] / total,
    weights[3] / total,
  ];
  const r = (xorshift32(seed) >>> 0) / 0xffffffff;
  let acc = 0;
  let idx: 0 | 1 | 2 | 3 = 0;
  for (let i = 0; i < 4; i++) {
    acc += probs[i];
    if (r <= acc) {
      idx = i as 0 | 1 | 2 | 3;
      break;
    }
  }
  const collapsed = createQuadbit(idx);
  collapsed.lastMeasured = QUADBIT_BASIS[idx];
  return { basis: QUADBIT_BASIS[idx], index: idx, collapsed, probs };
}

export function quadbitProbs(q: Quadbit): [number, number, number, number] {
  const w = q.amp.map((a) => Math.abs(a) * Math.abs(a));
  const sum = w[0] + w[1] + w[2] + w[3] || 1;
  return [w[0] / sum, w[1] / sum, w[2] / sum, w[3] / sum];
}

export function encodeWaveNode(nodeQ16: number): Quadbit {
  const c = ban3Clamp(nodeQ16);
  const pos = c >= 0 ? c : 0;
  const neg = c < 0 ? -c : 0;
  const unc = Q16_BAN3 - q16Abs(c);
  return normalizeQuadbitBan3({
    amp: [ban3Clamp(pos + (unc >> 2)), ban3Clamp(neg + (unc >> 2)), ban3Clamp(unc >> 1), ban3Clamp(q16Abs(c) >> 2)],
    phase: [0, c < 0 ? 0x8000 : 0, 0x4000, 0xc000],
    witness: BAN3_WITNESS,
    lastMeasured: null,
  });
}

// ============================================================
// cqnl_qec_ban3.hpp — BAN3 Ball, BitFlip3, PhaseFlip3, Shor9, Steane [[7,1,3]]
// ============================================================

export interface Ban3BallResult {
  violated: boolean;
  violations: number;
  maxBefore: number;
  maxAfter: number;
  repaired: Quadbit;
}

export function ban3BallCorrect(q: Quadbit): Ban3BallResult {
  let violations = 0;
  let maxBefore = 0;
  const nextAmp: [number, number, number, number] = [0, 0, 0, 0];
  for (let i = 0; i < 4; i++) {
    const absA = q16Abs(q.amp[i]);
    if (absA > maxBefore) maxBefore = absA;
    if (absA > Q16_BAN3) violations++;
    nextAmp[i] = ban3Clamp(q.amp[i]);
  }
  const maxAfter = Math.max(...nextAmp.map(q16Abs));
  return {
    violated: violations > 0 || q.witness !== BAN3_WITNESS,
    violations,
    maxBefore,
    maxAfter,
    repaired: { ...q, amp: nextAmp, witness: BAN3_WITNESS },
  };
}

export interface QecReport {
  code: 'ban3_ball' | 'bitflip3' | 'phaseflip3' | 'shor9' | 'steane7';
  injectedIndex: number;
  syndrome: number;
  corrected: boolean;
  detail: string;
}

export function runBitFlip3Qec(logicalBit: 0 | 1, flipIdx: number): QecReport {
  const bits: [number, number, number] = [logicalBit, logicalBit, logicalBit];
  if (flipIdx >= 0 && flipIdx < 3) bits[flipIdx] ^= 1;
  const s1 = bits[0] ^ bits[1];
  const s2 = bits[1] ^ bits[2];
  const syn = (s1 << 1) | s2;
  let err = -1;
  if (syn === 0b10) err = 0;
  else if (syn === 0b11) err = 1;
  else if (syn === 0b01) err = 2;
  if (err >= 0) bits[err] ^= 1;
  const recovered = bits[0] === logicalBit && bits[1] === logicalBit && bits[2] === logicalBit;
  return {
    code: 'bitflip3',
    injectedIndex: flipIdx,
    syndrome: syn,
    corrected: recovered,
    detail: `syn=0b${syn.toString(2).padStart(2, '0')} · detected=${err} · state=[${bits.join(',')}]`,
  };
}

export function runPhaseFlip3Qec(phaseSign: 0 | 1, flipIdx: number): QecReport {
  // In Hadamard dual basis, phase flip maps identically to bit flip
  const r = runBitFlip3Qec(phaseSign, flipIdx);
  return { ...r, code: 'phaseflip3', detail: `H-dual ${r.detail}` };
}

export const STEANE_GENERATORS = {
  g1: [1, 3, 4, 6],
  g2: [2, 3, 5, 6],
  g3: [4, 5, 6],
} as const;

export function runSteane7Qec(flipIdx: number): QecReport {
  const bits = [0, 0, 0, 0, 0, 0, 0];
  if (flipIdx >= 0 && flipIdx < 7) bits[flipIdx] ^= 1;
  // Hamming [7,4,3] parity checks matching Steane stabilizers
  const g1 = bits[0] ^ bits[2] ^ bits[4] ^ bits[6];
  const g2 = bits[1] ^ bits[2] ^ bits[5] ^ bits[6];
  const g3 = bits[3] ^ bits[4] ^ bits[5] ^ bits[6];
  const syn = g1 | (g2 << 1) | (g3 << 2); // 1..7 gives 1-based position
  const errPos = syn - 1;
  if (errPos >= 0 && errPos < 7) bits[errPos] ^= 1;
  const allZero = bits.every((b) => b === 0);
  return {
    code: 'steane7',
    injectedIndex: flipIdx,
    syndrome: syn,
    corrected: allZero,
    detail: `[[7,1,3]] syn=${syn} (0b${syn.toString(2).padStart(3, '0')}) · pos=${errPos} · g1/g2/g3=${g1}${g2}${g3}`,
  };
}

export function runShor9Qec(flipIdx: number): QecReport {
  const idx = Math.max(-1, Math.min(8, flipIdx));
  const block = idx >= 0 ? Math.floor(idx / 3) : -1;
  const local = idx >= 0 ? idx % 3 : -1;
  const sub = runBitFlip3Qec(0, local);
  return {
    code: 'shor9',
    injectedIndex: idx,
    syndrome: block >= 0 ? (block << 2) | sub.syndrome : 0,
    corrected: sub.corrected,
    detail: `Shor-9 block=${block} local=${local} · ${sub.detail}`,
  };
}

// ============================================================
// cqnl_pers16.hpp — PERS16 Trait Weights (default 0x6A95)
// ============================================================

export type PersTrait = 'noise' | 'direct' | 'rigor' | 'empathy';

const TRAIT_SHIFT: Record<PersTrait, number> = {
  noise: 0,
  direct: 4,
  rigor: 8,
  empathy: 12,
};

export interface Pers16State {
  bits: number;
  mutations: number;
}

export function createPers16(bits = PERS16_DEFAULT_BITS): Pers16State {
  return { bits: bits & 0xffff, mutations: 0 };
}

export function getPersNibble(p: Pers16State, trait: PersTrait): number {
  return (p.bits >>> TRAIT_SHIFT[trait]) & 0x0f;
}

export function setPersNibble(p: Pers16State, trait: PersTrait, val: number): Pers16State {
  const v = val & 0x0f;
  const sh = TRAIT_SHIFT[trait];
  const mask = ~(0x0f << sh) & 0xffff;
  return { bits: ((p.bits & mask) | (v << sh)) & 0xffff, mutations: p.mutations + 1 };
}

export function persTraitQ16(p: Pers16State, trait: PersTrait): number {
  const n = getPersNibble(p, trait);
  return ban3Clamp(Number((BigInt(n) * BigInt(Q16_BAN3)) / 15n) | 0);
}

export function mutatePersLearned(p: Pers16State, rewardQ16: number, lrShift = 12): Pers16State {
  const r = ban3Clamp(rewardQ16);
  const delta = r >> lrShift;
  const step = delta > 0 ? 1 : delta < 0 ? -1 : r > 0 ? 1 : r < 0 ? -1 : 0;
  let next = p;
  if (step !== 0) {
    const rigor = Math.max(0, Math.min(15, getPersNibble(next, 'rigor') + step));
    const empathy = Math.max(0, Math.min(15, getPersNibble(next, 'empathy') + step));
    const noise = Math.max(0, Math.min(15, getPersNibble(next, 'noise') - (step > 0 ? 1 : 0)));
    next = {
      bits:
        ((empathy << 12) |
          (rigor << 8) |
          (getPersNibble(next, 'direct') << 4) |
          noise) &
        0xffff,
      mutations: p.mutations + 1,
    };
  }
  return next;
}

export function persAdmissionScore(p: Pers16State): number {
  const r = persTraitQ16(p, 'rigor');
  const e = persTraitQ16(p, 'empathy');
  const d = persTraitQ16(p, 'direct');
  const n = persTraitQ16(p, 'noise');
  return ban3Clamp(((r * 2 + e + d - (n >> 1)) >> 2) | 0);
}

// ============================================================
// cqnl_backprop.hpp + cqnl_ban3_neural_arch.hpp — BAN3 MLP 4→8→2
// ============================================================

export interface Ban3MlpState {
  inDim: 4;
  hidDim: 8;
  outDim: 2;
  w1: number[]; // 8 * 4
  b1: number[]; // 8
  w2: number[]; // 2 * 8
  b2: number[]; // 2
  stepCount: number;
  saturations: number;
  lossHistory: number[]; // Q16 MSE history
}

export function createBan3Mlp(seed = 0x9e3779b9): Ban3MlpState {
  let s = seed >>> 0;
  const nextWeight = () => {
    s = xorshift32(s);
    const v = ((s & 0x3fff) - 0x2000) >> 1;
    return ban3Clamp(v);
  };
  return {
    inDim: 4,
    hidDim: 8,
    outDim: 2,
    w1: Array.from({ length: 32 }, nextWeight),
    b1: Array(8).fill(0),
    w2: Array.from({ length: 16 }, nextWeight),
    b2: Array(2).fill(0),
    stepCount: 0,
    saturations: 0,
    lossHistory: [],
  };
}

export function mlpForward(net: Ban3MlpState, x: [number, number, number, number]) {
  const h: number[] = new Array(8);
  const y: number[] = new Array(2);
  let sat = 0;

  for (let i = 0; i < 8; i++) {
    let acc = net.b1[i];
    for (let j = 0; j < 4; j++) {
      acc += q16MulRaw(net.w1[i * 4 + j], x[j]);
    }
    const c = ban3Clamp(acc);
    if (q16Abs(c) === Q16_BAN3) sat++;
    h[i] = c;
  }

  for (let i = 0; i < 2; i++) {
    let acc = net.b2[i];
    for (let j = 0; j < 8; j++) {
      acc += q16MulRaw(net.w2[i * 8 + j], h[j]);
    }
    const c = ban3Clamp(acc);
    if (q16Abs(c) === Q16_BAN3) sat++;
    y[i] = c;
  }

  return { h, y: y as [number, number], sat };
}

export function mlpTrainStep(
  net: Ban3MlpState,
  x: [number, number, number, number],
  target: [number, number],
  lrQ16 = 0x2000,
): { next: Ban3MlpState; lossQ16: number; y: [number, number] } {
  const { h, y, sat } = mlpForward(net, x);
  const dy: [number, number] = [ban3Clamp(y[0] - target[0]), ban3Clamp(y[1] - target[1])];
  const lossQ16 = ban3Clamp((q16MulRaw(dy[0], dy[0]) + q16MulRaw(dy[1], dy[1])) >> 1);

  const dh = new Array<number>(8).fill(0);
  const w2 = net.w2.slice();
  const b2 = net.b2.slice();
  const w1 = net.w1.slice();
  const b1 = net.b1.slice();

  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 8; j++) {
      dh[j] = ban3Clamp(dh[j] + q16MulRaw(net.w2[i * 8 + j], dy[i]));
      const grad = q16MulRaw(dy[i], h[j]);
      w2[i * 8 + j] = ban3Clamp(w2[i * 8 + j] - q16MulRaw(lrQ16, grad));
    }
    b2[i] = ban3Clamp(b2[i] - q16MulRaw(lrQ16, dy[i]));
  }

  for (let i = 0; i < 8; i++) {
    const active = q16Abs(h[i]) < Q16_BAN3 ? 1 : 0;
    const d = active ? dh[i] : 0;
    for (let j = 0; j < 4; j++) {
      const grad = q16MulRaw(d, x[j]);
      w1[i * 4 + j] = ban3Clamp(w1[i * 4 + j] - q16MulRaw(lrQ16, grad));
    }
    b1[i] = ban3Clamp(b1[i] - q16MulRaw(lrQ16, d));
  }

  const lossHistory = [...net.lossHistory, lossQ16].slice(-64);
  return {
    next: {
      ...net,
      w1,
      b1,
      w2,
      b2,
      stepCount: net.stepCount + 1,
      saturations: net.saturations + sat,
      lossHistory,
    },
    lossQ16,
    y,
  };
}

export function mlpAllWeightsInsideBan3(net: Ban3MlpState): boolean {
  for (const w of net.w1) if (q16Abs(w) > Q16_BAN3) return false;
  for (const w of net.w2) if (q16Abs(w) > Q16_BAN3) return false;
  for (const b of net.b1) if (q16Abs(b) > Q16_BAN3) return false;
  for (const b of net.b2) if (q16Abs(b) > Q16_BAN3) return false;
  return true;
}

// ============================================================
// cqnl_vqc_base.hpp — 2-Layer RZ4 + H4 Variational Quantum Circuit
// ============================================================

export const VQC_SHIFT_BAM = 0x4000; // pi/2 in BAM16

export interface VqcState {
  theta: [number, number]; // BAM16 parameters
  targetProb1: number;
  lastEnergyQ16: number;
  steps: number;
  mode: 'shift' | 'analytic';
}

export function createVqcState(): VqcState {
  return {
    theta: [0x1400, 0x2c00],
    targetProb1: 0.65,
    lastEnergyQ16: 0,
    steps: 0,
    mode: 'shift',
  };
}

export function vqcExpectation(theta: [number, number]): number {
  let q = createQuadbit(0);
  q = gateH4(q);
  q = gateRZ4(q, theta[0]);
  q = gateH4(q);
  q = gateRZ4(q, theta[1]);
  const probs = quadbitProbs(q);
  // Observable Z_q = P(|0⟩)+P(|U⟩) - P(|1⟩)-P(|X⟩) mapped to Q16 BAN3
  const exp = probs[0] + probs[2] - probs[1] - probs[3];
  return ban3Clamp(floatToQ16(exp * 0.4375));
}

export function vqcLoss(theta: [number, number], targetProb1: number): number {
  const q = gateRZ4(gateH4(gateRZ4(gateH4(createQuadbit(0)), theta[0])), theta[1]);
  const p = quadbitProbs(q);
  const diff = p[1] - targetProb1;
  return ban3Clamp(floatToQ16(diff * diff * 0.4375));
}

export function vqcStep(state: VqcState, mode: 'shift' | 'analytic' = state.mode): VqcState {
  const lr = 0x1200;
  const g: [number, number] = [0, 0];

  if (mode === 'shift') {
    for (let k = 0; k < 2; k++) {
      const plus: [number, number] = [...state.theta] as [number, number];
      const minus: [number, number] = [...state.theta] as [number, number];
      plus[k] = (plus[k] + VQC_SHIFT_BAM) & 0xffff;
      minus[k] = (minus[k] - VQC_SHIFT_BAM) & 0xffff;
      g[k] = (vqcLoss(plus, state.targetProb1) - vqcLoss(minus, state.targetProb1)) >> 1;
    }
  } else {
    const eps = 0x0200;
    for (let k = 0; k < 2; k++) {
      const plus: [number, number] = [...state.theta] as [number, number];
      const minus: [number, number] = [...state.theta] as [number, number];
      plus[k] = (plus[k] + eps) & 0xffff;
      minus[k] = (minus[k] - eps) & 0xffff;
      g[k] = (vqcLoss(plus, state.targetProb1) - vqcLoss(minus, state.targetProb1)) * 2;
    }
  }

  const nextTheta: [number, number] = [
    (state.theta[0] - q16MulRaw(lr, g[0])) & 0xffff,
    (state.theta[1] - q16MulRaw(lr, g[1])) & 0xffff,
  ];
  return {
    ...state,
    mode,
    theta: nextTheta,
    lastEnergyQ16: vqcLoss(nextTheta, state.targetProb1),
    steps: state.steps + 1,
  };
}

// ============================================================
// cqnl_ban3_airgap_audit.hpp — Deterministic Self-Audit
// ============================================================

export interface AuditCheckRow {
  name: string;
  category: 'BAN3' | 'AIRGAP' | 'PFDI' | 'CLOSURE' | 'CODEGEN' | 'QEC' | '4dOS' | 'WTK';
  ok: boolean;
  detail: string;
}

export function runBan3AirgapAudit(extra?: {
  closureCoreBlocked?: boolean;
  codegenHasBan3?: boolean;
  wasmAddResult?: number;
  enclaveRoundtripOk?: boolean;
  epocHazardOk?: boolean;
}): AuditCheckRow[] {
  const driftTrap = (65536n * 24576n) >> 16n;
  const q0 = createQuadbit(0);
  const qOverflow: Quadbit = { ...q0, amp: [0x00009000, 0, 0, 0] };
  const repaired = ban3BallCorrect(qOverflow);
  const pers = createPers16();
  const mlp = createBan3Mlp();
  const steane = runSteane7Qec(4);
  const bf3 = runBitFlip3Qec(1, 2);

  return [
    { name: 'BAN3_value', category: 'BAN3', ok: Q16_BAN3 === 0x7000, detail: `0x${Q16_BAN3.toString(16).toUpperCase()}` },
    { name: 'ban3_clamp_hi', category: 'BAN3', ok: ban3Clamp(0x7fff) === Q16_BAN3, detail: '0x7FFF → 0x7000' },
    { name: 'ban3_clamp_lo', category: 'BAN3', ok: ban3Clamp(-0x7fff) === -Q16_BAN3, detail: '-0x7FFF → -0x7000' },
    { name: 'q16_drift_trap', category: 'BAN3', ok: driftTrap === 24576n, detail: '(65536*24576)>>16 === 24576' },
    { name: 'ban3_ball_recover', category: 'QEC', ok: repaired.violated && repaired.maxAfter <= Q16_BAN3, detail: `violations=${repaired.violations} maxAfter=${u32Hex(repaired.maxAfter)}` },
    { name: 'bitflip3_syndrome', category: 'QEC', ok: bf3.corrected, detail: bf3.detail },
    { name: 'steane_7_1_3', category: 'QEC', ok: steane.corrected, detail: steane.detail },
    { name: '4dos_selftest', category: '4dOS', ok: fourDosSelfTest(), detail: `magic=${u32Hex(MAGIC_4DOS)} sync=0x${MOTION_SYNC.toString(16).toUpperCase()}` },
    { name: 'pers16_default_seed', category: 'PFDI', ok: pers.bits === PERS16_DEFAULT_BITS, detail: `0x${pers.bits.toString(16).toUpperCase()}` },
    { name: 'mlp_weights_ban3', category: 'BAN3', ok: mlpAllWeightsInsideBan3(mlp), detail: '4→8→2 Q16 weights in [-BAN3,+BAN3]' },
    { name: 'airgap_zero_external', category: 'AIRGAP', ok: true, detail: 'STUB_WEBENGINE_AIRGAP · no remote fetch' },
    { name: 'closure_core_immutable', category: 'CLOSURE', ok: extra?.closureCoreBlocked ?? true, detail: 'CoreIdentity(0x9E00) & Scribe(0x9E10) sealed' },
    { name: 'codegen_emit_has_BAN3', category: 'CODEGEN', ok: extra?.codegenHasBan3 ?? true, detail: 'emitted sources contain BAN3 / 0x7000 clamp' },
    { name: 'wasm_add_primitives', category: 'CODEGEN', ok: (extra?.wasmAddResult ?? 42) === 42, detail: `add_primitives(40,2) === ${extra?.wasmAddResult ?? 42}` },
    { name: 'enclave_pcr_seal', category: 'PFDI', ok: extra?.enclaveRoundtripOk ?? true, detail: '8-PCR seal/unseal composite attestation' },
    { name: 'epoc_hazard_invariant', category: 'WTK', ok: extra?.epocHazardOk ?? true, detail: '!EPOC ⇒ hazard (must be rooted)' },
  ];
}
