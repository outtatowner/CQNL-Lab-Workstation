/**
 * Core Q16.16 / Q8.8 fixed-point algebra, BAN3 bounds, Gauss-Kuzmin quire,
 * planets, visualization modes, and personality archetypes ported faithfully
 * from windows/workstation/cqnl_tri_cameral_vm.hpp.
 */

export const Q16_ONE = 0x00010000;
export const Q16_BAN3 = 0x00007000; // +/- 0.4375 in Q16.16
export const Q8_BAN3 = 0x0070;      // +/- 112 in Q8.8
export const BAN3_WITNESS = 0xba4351e2;
export const MAGIC_4DOS = 0x534f4434;
export const MAGIC_GGUF = 0x46554747;
export const Q16_MAX = 0x7fffffff;
export const Q16_MIN = -0x80000000;
export const BANACH_BOUNDARY_HEX = 0x0000d5df;

export const QCNL10_MAGIC = 0x4c4e4351; // "QCNL" LE
export const QCNL10_VERSION_CODE = 0x0100;

export enum QuadbitOp {
  STAS = 0x0,
  SADD = 0x1,
  SSUB = 0x2,
  SMUL = 0x3,
  CORDIC = 0x4,
  LYAP = 0x5,
  LYAP_U = 0x6,
  THAL = 0x7,
  BOND = 0x8,
  MESH = 0x9,
  QUORUM = 0xa,
  HALT = 0xe,
  BAN3 = 0xf,
}

export function q8ClampBan3(v: number): number {
  const iv = Math.trunc(v);
  if (iv > Q8_BAN3) return Q8_BAN3;
  if (iv < -Q8_BAN3) return -Q8_BAN3;
  return iv;
}

export function q16ClampBan3(v: number): number {
  const iv = v | 0;
  if (iv > Q16_BAN3) return Q16_BAN3;
  if (iv < -Q16_BAN3) return -Q16_BAN3;
  return iv;
}

export function q16SatAdd(a: number, b: number): number {
  const sum = (a | 0) + (b | 0);
  if (sum > Q16_MAX) return Q16_MAX;
  if (sum < Q16_MIN) return Q16_MIN;
  return sum | 0;
}

export function q16SatSub(a: number, b: number): number {
  const diff = BigInt(a | 0) - BigInt(b | 0);
  if (diff > BigInt(Q16_MAX)) return Q16_MAX;
  if (diff < BigInt(Q16_MIN)) return Q16_MIN;
  return Number(diff) | 0;
}

export function q16Mul(a: number, b: number): number {
  const prod = (BigInt(a | 0) * BigInt(b | 0)) >> 16n;
  if (prod > BigInt(Q16_MAX)) return Q16_MAX;
  if (prod < BigInt(Q16_MIN)) return Q16_MIN;
  return Number(prod) | 0;
}

export function q16ToDouble(v: number): number {
  return (v | 0) / 65536.0;
}

export function formatHex32(v: number): string {
  return `0x${(v >>> 0).toString(16).toUpperCase().padStart(8, '0')}`;
}

export function formatHex8(v: number): string {
  return (v >>> 0).toString(16).toUpperCase().padStart(8, '0');
}

export function fnv1a32Bytes(bytes: Uint8Array, seed = 0x811c9dc5): number {
  let h = seed >>> 0;
  for (let i = 0; i < bytes.length; i++) {
    h ^= bytes[i];
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

export function fnv1a32String(text: string, seed = 0x811c9dc5): number {
  const encoder = new TextEncoder();
  return fnv1a32Bytes(encoder.encode(text), seed);
}

export function fnv1a32Int32(value: number, seed = 0x811c9dc5): number {
  const buf = new Uint8Array(4);
  const dv = new DataView(buf.buffer);
  dv.setInt32(0, value | 0, true);
  return fnv1a32Bytes(buf, seed);
}

export function q64FunctE(scaleQ16: number = Q16_ONE): bigint {
  let e = 1.0;
  let term = 1.0;
  for (let n = 1; n <= 24; n++) {
    term /= n;
    e += term;
  }
  return BigInt(Math.trunc(e * scaleQ16));
}

export function q64FunctPi(scaleQ16: number = Q16_ONE): bigint {
  let pi = 3.0;
  for (let k = 1; k <= 40; k++) {
    const den = 2 * k * (2 * k + 1) * (2 * k + 2);
    const term = 4.0 / den;
    pi = (k & 1) !== 0 ? pi + term : pi - term;
  }
  return BigInt(Math.trunc(pi * scaleQ16));
}

export interface GaussKuzminQuire {
  gkRemainderQ16: bigint;
  eAnchor: bigint;
  piAnchor: bigint;
  cassini: bigint;
  scaleVec: number;
  stateHash: number;
}

export function rebuildQuire(scaleQ16: number = Q16_ONE): GaussKuzminQuire {
  const eAnchor = q64FunctE(scaleQ16);
  const piAnchor = q64FunctPi(scaleQ16);
  const e = Number(eAnchor) / scaleQ16;
  const pi = Number(piAnchor) / scaleQ16;
  const cassini = BigInt(Math.trunc((pi * pi - e * pi - e * e) * scaleQ16));
  const gkRemainderQ16 = (eAnchor ^ piAnchor) + cassini;

  const buf = new Uint8Array(24);
  const dv = new DataView(buf.buffer);
  dv.setBigInt64(0, eAnchor, true);
  dv.setBigInt64(8, piAnchor, true);
  dv.setBigInt64(16, cassini, true);

  return {
    gkRemainderQ16,
    eAnchor,
    piAnchor,
    cassini,
    scaleVec: scaleQ16,
    stateHash: fnv1a32Bytes(buf, 0x811c9dc5),
  };
}

export interface Quanta7 {
  anchor: number;
  velocity: number;
  accel: number;
  jerk: number;
  snap: number;
  crackle: number;
  pop: number;
}

export function createQuanta7(): Quanta7 {
  return { anchor: 0, velocity: 0, accel: 0, jerk: 0, snap: 0, crackle: 0, pop: 0 };
}

export function tickQuanta7(q: Quanta7, input: number, dt: number): Quanta7 {
  const pA = q.accel;
  const pJ = q.jerk;
  const pS = q.snap;
  const pC = q.crackle;
  const velocity = (q.velocity + q16Mul(input, dt)) | 0;
  const accel = (q.accel + q16Mul(velocity, dt)) | 0;
  const jerk = (accel - pA) | 0;
  const snap = (jerk - pJ) | 0;
  const crackle = (snap - pS) | 0;
  const pop = (crackle - pC) | 0;
  const anchor = q16ClampBan3(input);
  return { anchor, velocity, accel, jerk, snap, crackle, pop };
}

export type EbbePlanetId =
  | 'terra'
  | 'luna'
  | 'mars'
  | 'jupiter_l4'
  | 'titan'
  | 'sol';

export interface PlanetSpec {
  id: EbbePlanetId;
  code: string;
  label: string;
  gQ16: number;
  aAuQ16: number;
  note: string;
}

export const PLANET_SPECS: readonly PlanetSpec[] = [
  { id: 'terra', code: 'EBBE_PLANET_TERRA_OTTAWA', label: 'Terra (Ottawa)', gQ16: 0x0009ce77, aAuQ16: 0x00010000, note: 'g=9.8065 m/s²' },
  { id: 'luna', code: 'EBBE_PLANET_LUNA', label: 'Luna', gQ16: 0x0001a000, aAuQ16: 0x000000a8, note: 'g=1.625 m/s²' },
  { id: 'mars', code: 'EBBE_PLANET_MARS', label: 'Mars', gQ16: 0x0003b883, aAuQ16: 0x000186a0, note: 'g=3.7207 m/s²' },
  { id: 'jupiter_l4', code: 'EBBE_PLANET_JUPITER_L4_TROJAN', label: 'Jupiter L4', gQ16: 0x0018ca3d, aAuQ16: 0x00053333, note: 'g=24.79 m/s²' },
  { id: 'titan', code: 'EBBE_PLANET_TITAN', label: 'Titan', gQ16: 0x00015a1c, aAuQ16: 0x0009999a, note: 'g=1.352 m/s²' },
  { id: 'sol', code: 'EBBE_PLANET_SOL_BARYCENTER', label: 'Sol Barycenter', gQ16: 0x00640000, aAuQ16: 0x00000000, note: 'heliocentric' },
];

export type CqnlModeId =
  | 'mode_a'
  | 'mode_b'
  | 'mode_c'
  | 'mode_d'
  | 'mode_e'
  | 'mode_f'
  | 'mode_g'
  | 'mode_h'
  | 'mode_i';

export interface CqnlModeSpec {
  id: CqnlModeId;
  short: string;
  label: string;
  description: string;
}

export const CQNL_MODES: readonly CqnlModeSpec[] = [
  { id: 'mode_a', short: 'A', label: 'Mode A: 21-Sphere', description: 'Nested 21-node phase shell lattice' },
  { id: 'mode_b', short: 'B', label: 'Mode B: Air-Jet + Laser', description: 'Collimated optical nozzle geometry' },
  { id: 'mode_c', short: 'C', label: 'Mode C: Hydro Governor', description: '4-vane centrifugal damping wheel' },
  { id: 'mode_d', short: 'D', label: 'Mode D: Mobius Toroid', description: 'Single-sided phase-folded toroid' },
  { id: 'mode_e', short: 'E', label: 'Mode E: Spine / Bellows', description: '21-vertebra axial bellows stack' },
  { id: 'mode_f', short: 'F', label: 'Mode F: SCARA Robot', description: 'Planar articulated 3-link arm' },
  { id: 'mode_g', short: 'G', label: 'Mode G: Fusion Pinch', description: '32-ray radial magnetic containment' },
  { id: 'mode_h', short: 'H', label: 'Mode H: C <-> Si Love', description: 'Dual-helix harmonic entanglement' },
  { id: 'mode_i', short: 'I', label: 'Mode I: Sol Orrery', description: '8-ring heliocentric harmonic orrery' },
];

export type PersonalityArchetypeId =
  | 'diplomat'
  | 'professor'
  | 'engineer'
  | 'arioch';

export interface ArchetypeSpec {
  id: PersonalityArchetypeId;
  code: string;
  label: string;
  biasQ16: number;
  note: string;
}

export const ARCHETYPES: readonly ArchetypeSpec[] = [
  { id: 'diplomat', code: 'DIPLOMAT_SOVEREIGN', label: 'Diplomat Sovereign', biasQ16: 0x00004800, note: 'Balanced phase mediation' },
  { id: 'professor', code: 'PROFESSOR_SOCRATIC', label: 'Professor Socratic', biasQ16: 0x00005400, note: 'Canonical topology scan' },
  { id: 'engineer', code: 'ENGINEER_BURNS', label: 'Engineer Burns', biasQ16: 0x00003e00, note: 'In-place Hebbian fusion' },
  { id: 'arioch', code: 'ARIOCH_MULTIVERSE', label: 'Arioch Navigator', biasQ16: 0x00006200, note: 'Temporal coordinate fold' },
];

export type AriochTemporalKey = 'Here' | 'Now' | 'Before' | 'There' | 'After' | 'Inversion';

export const ARIOCH_KEYS: readonly AriochTemporalKey[] = [
  'Here',
  'Now',
  'Before',
  'There',
  'After',
  'Inversion',
];
