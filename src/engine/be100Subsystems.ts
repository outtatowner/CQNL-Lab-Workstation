/**
 * BE-1.0.0 Subsystems:
 * - CAD.tech Global Invariant + Roles + Panspermia 44B Netcast + CIRA/GNU Mesh
 * - McMartin 16-way O(1) Switch LUT
 * - Mesdag Unidirectional Carousel (16-bit LBA ring + 44-bit FEC heal)
 * - Wieczorek 5/6 Steiner Sieve + Coo-Coo 4-bit dispatch
 * - Covalent Physics Thermodynamic Axioms I–IV
 * - L5 Covalent Polyglot Barter FSM (CQNL / EN / PL / NP)
 * - Vernon 120-Bay Optical Matrix (10x12) & F5 EN/NP Toggle
 * - FunnyFarm L4 Solar-Phase OP_THERMO_GRAD Solver
 * - EPOC / EBBE x Architecture Compatibility Metric (CCI / PAR / BPS)
 */

import {
  BE100_Q16_BAN3,
  BE100_Q16_ONE,
  be100Abs,
  be100Ban3,
  be100Crc32,
  be100FromCenti,
  be100Q16Div,
  be100Q16Mul,
  be100Q16MulRound,
} from './be100HoloDb';

/* ============================================================================
 * 1. McMartin 16-Way O(1) Switch LUT
 * ==========================================================================*/
export function mcmartinFlashSwitch(commNibble4: number, cadFrame16: number): number {
  const f = cadFrame16 & 0xffff;
  switch (commNibble4 & 0x0f) {
    case 0x0: return f;
    case 0x1: return (f ^ 0x0001) & 0xffff;
    case 0x2: return (f ^ 0x0002) & 0xffff;
    case 0x3: return (f | 0x0003) & 0xffff;
    case 0x4: return (f ^ 0x00f0) & 0xffff;
    case 0x5: return (f ^ 0x0f00) & 0xffff;
    case 0x6: return ((f << 1) | (f >>> 15)) & 0xffff;
    case 0x7: return ((f >>> 1) | (f << 15)) & 0xffff;
    case 0x8: return (f ^ 0xaaaa) & 0xffff;
    case 0x9: return (f ^ 0x5555) & 0xffff;
    case 0xa: return (~f) & 0xffff;
    case 0xb: return f & 0xff00;
    case 0xc: return f & 0x00ff;
    case 0xd: return (f + 0x0101) & 0xffff;
    case 0xe: return 0x7fff;
    case 0xf: return 0x8000;
    default: return f;
  }
}

export function mcmartinQuireStep(quire: bigint, udpCoo4: number): bigint {
  const state44 = (quire >> 20n) & 0xfffffffffffn;
  const pers16 = mcmartinFlashSwitch(udpCoo4, Number((quire >> 4n) & 0xffffn));
  return (state44 << 20n) | (BigInt(pers16) << 4n) | BigInt(udpCoo4 & 0xf);
}

/* ============================================================================
 * 2. Mesdag Unidirectional Carousel (16-bit LBA + 44-bit FEC heal)
 * ==========================================================================*/
export const MESDAG_SYNC_LOCK = 0x1;
export const MESDAG_IDE_DMA_STROBE = 0x2;
export const MESDAG_FEC_HEAL = 0x4;
export const MESDAG_CAROUSEL_WRAP = 0x8;

export function mesdagFecHeal44(rawState44: bigint, rxSyndrome: number): {
  healed: bigint;
  flippedBit: number;
} {
  let state = rawState44 & 0xfffffffffffn;
  let fold = state ^ (state >> 22n);
  fold ^= fold >> 11n;
  const calcSyn = Number((fold ^ (fold >> 6n)) & 0x3fn);
  const delta = (calcSyn ^ (rxSyndrome & 0x3f)) & 0x3f;
  let flippedBit = 0;
  if (delta !== 0 && delta <= 44) {
    state ^= 1n << BigInt(delta - 1);
    flippedBit = delta;
  }
  return { healed: state & 0xfffffffffffn, flippedBit };
}

export function mesdagCarouselStep(
  currentQuire: bigint,
  satPayload28: bigint,
  rxSyndrome: number,
  commStrobe4: number
): { quire: bigint; lba16: number; wrapped: boolean; flippedBit: number; comm4: number } {
  let lba16 = Number((currentQuire >> 4n) & 0xffffn);
  let strobe = commStrobe4 & 0xf;
  if ((strobe & MESDAG_SYNC_LOCK) === 0) {
    return { quire: currentQuire, lba16, wrapped: false, flippedBit: 0, comm4: Number(currentQuire & 0xfn) };
  }
  let wrapped = false;
  if ((strobe & MESDAG_IDE_DMA_STROBE) !== 0) {
    lba16 = (lba16 + 1) & 0xffff;
    if (lba16 === 0) {
      strobe |= MESDAG_CAROUSEL_WRAP;
      wrapped = true;
    }
  }
  let state44 = ((satPayload28 & 0xfffffffn) << 16n) | BigInt(lba16);
  let flippedBit = 0;
  if ((strobe & MESDAG_FEC_HEAL) !== 0) {
    const res = mesdagFecHeal44(state44, rxSyndrome);
    state44 = res.healed;
    flippedBit = res.flippedBit;
  }
  const quire = ((state44 & 0xfffffffffffn) << 20n) | (BigInt(lba16) << 4n) | BigInt(strobe & 0xf);
  return { quire, lba16, wrapped, flippedBit, comm4: strobe & 0xf };
}

/* ============================================================================
 * 3. Wieczorek 5/6 Steiner Sieve + Coo-Coo 4-bit Dispatch
 * ==========================================================================*/
export const COO_SILENCE_HOLD = 0x0;
export const COO_PEWEX_SUBSIDY = 0x1;
export const COO_WHEEL_STEP = 0x2;
export const COO_DRUM_BIAS_LOCK = 0x4;
export const COO_COUPON_COMMIT = 0x8;

export function popcnt44(x: bigint): number {
  let v = x & 0xfffffffffffn;
  let c = 0;
  while (v > 0n) {
    v &= v - 1n;
    c++;
  }
  return c;
}

export function wieczorekSieve5of6(
  lockedSeed: bigint,
  candidate6Mask: bigint,
  prevWheelMask: bigint
): { ok: boolean; weight: number; oddCount: number; overlap: number; reason: string } {
  const activeDrum = (lockedSeed >> 20n) & 0xfffffffffffn;
  const pers16 = Number((lockedSeed >> 4n) & 0xffffn);
  const targetOdd = pers16 & 0x7;
  const cand = candidate6Mask & 0xfffffffffffn;
  const weight = popcnt44(cand);
  const oddCount = popcnt44(cand & 0x55555555555n);
  const overlap = popcnt44(cand & (prevWheelMask & 0xfffffffffffn));

  if ((cand & ~activeDrum) !== 0n) {
    return { ok: false, weight, oddCount, overlap, reason: 'Pruned ball outside active drum' };
  }
  if (weight !== 6) {
    return { ok: false, weight, oddCount, overlap, reason: `Weight ${weight} ≠ 6` };
  }
  if (oddCount !== targetOdd && oddCount + 1 !== targetOdd) {
    return { ok: false, weight, oddCount, overlap, reason: `Parity ${oddCount} not in {${targetOdd - 1}, ${targetOdd}}` };
  }
  if (overlap > 3) {
    return { ok: false, weight, oddCount, overlap, reason: `Steiner overlap ${overlap} > 3` };
  }
  return { ok: true, weight, oddCount, overlap, reason: 'SOLID coupon congruence' };
}

export function wieczorekCooDispatch(
  currentQuire: bigint,
  incomingCoo4: number,
  pewexSubsidyQ16: number
): bigint {
  if ((incomingCoo4 & 0xf) === COO_SILENCE_HOLD) return currentQuire;
  let state44 = (currentQuire >> 20n) & 0xfffffffffffn;
  let pers16 = Number((currentQuire >> 4n) & 0xffffn);
  if ((incomingCoo4 & COO_PEWEX_SUBSIDY) !== 0 && pewexSubsidyQ16 >= BE100_Q16_ONE) {
    pers16 |= 0x8000;
  }
  if ((incomingCoo4 & COO_DRUM_BIAS_LOCK) !== 0) {
    state44 &= ~0x1fn;
  }
  if ((incomingCoo4 & COO_WHEEL_STEP) !== 0) {
    const lsb = state44 & 1n;
    state44 = ((state44 >> 1n) ^ (lsb !== 0n ? 0x80000000019n : 0n)) & 0xfffffffffffn;
  }
  return (state44 << 20n) | (BigInt(pers16) << 4n) | BigInt(incomingCoo4 & 0xf);
}

/* ============================================================================
 * 4. CAD.tech Global Invariant, Roles, Panspermia 44B Netcast, CIRA+GNU Mesh
 * ==========================================================================*/
export const CAD_TECH_GLOBAL_VERSION = 0x00010001;
export const PANSPERMIA_NET_MAGIC = 0x50534d52; // 'PSMR'
export const CIRA_STEWARD_TAG = 0x43495241; // 'CIRA'
export const CIRA_HEAVY_SEED_MAGIC = 0x48535644; // 'HSVD'
export const PANSPERMIA_CBN_TAG = 0x0043424e; // '\0CBN'

export interface CadTechGlobalState {
  ieee754Forbidden: boolean;
  cqnlPlusRequired: boolean;
  surfaces: [boolean, boolean, boolean, boolean, boolean]; // INV, MCM, MSD, WIE, PF
  seal: number;
}

export function computeCadGlobalSeal(g: Omit<CadTechGlobalState, 'seal'>): number {
  let s = CAD_TECH_GLOBAL_VERSION >>> 0;
  s = (s ^ Math.imul(g.ieee754Forbidden ? 1 : 0, 0x9e3779b9)) >>> 0;
  s = (s ^ Math.imul(g.cqnlPlusRequired ? 1 : 0, 0x85ebca6b)) >>> 0;
  for (let i = 0; i < 5; i++) {
    s = (s ^ Math.imul((g.surfaces[i] ? 1 : 0) << i, 0xc2b2ae3d)) >>> 0;
  }
  return s >>> 0;
}

export function createCadTechGlobal(): CadTechGlobalState {
  const base = {
    ieee754Forbidden: true,
    cqnlPlusRequired: true,
    surfaces: [true, true, true, true, true] as [boolean, boolean, boolean, boolean, boolean],
  };
  return { ...base, seal: computeCadGlobalSeal(base) };
}

export function cadTechGlobalHolds(g: CadTechGlobalState): boolean {
  return (
    g.ieee754Forbidden &&
    g.cqnlPlusRequired &&
    g.seal === computeCadGlobalSeal(g)
  );
}

export type CiraGateResult = 'ADMIT_MESH' | 'SPINOFF_INDEPENDENCE' | 'REJECT_BAN3';

export function evaluateCiraMeshClaim(claim: {
  heavySeed: number;
  stewardTag: number;
  peerWeightQ16: number;
  requestsMesh: boolean;
}): CiraGateResult {
  if (be100Abs(claim.peerWeightQ16) > BE100_Q16_BAN3) return 'REJECT_BAN3';
  if (!claim.requestsMesh) return 'SPINOFF_INDEPENDENCE';
  if (claim.stewardTag !== CIRA_STEWARD_TAG) return 'SPINOFF_INDEPENDENCE';
  if (claim.heavySeed !== CIRA_HEAVY_SEED_MAGIC) return 'SPINOFF_INDEPENDENCE';
  return 'ADMIT_MESH';
}

export interface PanspermiaNetFrame44 {
  magic: number;
  stewardTag: number;
  seal: number;
  ban3Q16: number;
  gate100: boolean;
  armed: boolean;
  phase: 'SOLID_MESH';
  seq: number;
}

export function packPanspermiaFrame(seq: number): PanspermiaNetFrame44 {
  const ban3 = BE100_Q16_BAN3 & 0xffff;
  let seal = (PANSPERMIA_NET_MAGIC ^ 0x9e3779b9) >>> 0;
  seal = (seal ^ PANSPERMIA_CBN_TAG) >>> 0;
  seal = (seal ^ (ban3 << 8)) >>> 0;
  seal = (seal ^ (1 << 16)) >>> 0;
  seal = (seal ^ (1 << 24)) >>> 0;
  seal = (seal ^ Math.imul(seq >>> 0, 0x85ebca6b)) >>> 0;
  return {
    magic: PANSPERMIA_NET_MAGIC,
    stewardTag: PANSPERMIA_CBN_TAG,
    seal,
    ban3Q16: ban3,
    gate100: true,
    armed: true,
    phase: 'SOLID_MESH',
    seq: seq >>> 0,
  };
}

/* ============================================================================
 * 5. Covalent Physics Thermodynamic Axioms I–IV
 * ==========================================================================*/
export interface CovalentThermoState {
  iFluid: number;
  iSolid: number;
  iVoid: number;
  initialTotal: number;
  actionAcc: number;
  lastHeatQ: number;
  lastTeff: number;
  heavySeedLocked: boolean;
}

export function createCovalentThermo(): CovalentThermoState {
  const iVoid = 0x00040000;
  return {
    iFluid: 0,
    iSolid: 0,
    iVoid,
    initialTotal: iVoid,
    actionAcc: 0,
    lastHeatQ: 0,
    lastTeff: 0,
    heavySeedLocked: false,
  };
}

export function covalentTotalInfo(s: CovalentThermoState): number {
  return (s.iFluid + s.iSolid + s.iVoid) | 0;
}

export function covalentNucleate(s: CovalentThermoState, amount: number): boolean {
  if (amount <= 0 || s.iVoid < amount) return false;
  s.iVoid -= amount;
  s.iFluid += amount;
  return true;
}

export function covalentCrystallize(s: CovalentThermoState, amount: number): boolean {
  if (amount <= 0 || s.iFluid < amount) return false;
  s.iFluid -= amount;
  s.iSolid += amount;
  return true;
}

export function covalentMelt(s: CovalentThermoState, amount: number): boolean {
  if (amount <= 0 || s.iSolid < amount) return false;
  s.iSolid -= amount;
  s.iFluid += amount;
  return true;
}

export function covalentReleaseVoid(s: CovalentThermoState, amount: number): boolean {
  if (amount <= 0 || s.iFluid < amount) return false;
  s.iFluid -= amount;
  s.iVoid += amount;
  return true;
}

export function covalentThermoTick(
  s: CovalentThermoState,
  thetaInt: number,
  thetaExt: number,
  mass: number,
  subsidyS: number,
  tMelt: number = 0x00006000
): void {
  const clampedMass = be100Ban3(mass);
  const q = be100Q16Mul(be100Abs(thetaInt - thetaExt), be100Abs(clampedMass));
  const effS = subsidyS < BE100_Q16_ONE ? BE100_Q16_ONE : subsidyS;
  const tEff = be100Q16Div(q, effS);
  const lagrangian = s.iFluid - s.iSolid;
  s.lastHeatQ = q;
  s.lastTeff = tEff;
  s.actionAcc = (s.actionAcc + be100Q16Mul(lagrangian, 0x00001000)) | 0;
  s.heavySeedLocked = be100Abs(s.iFluid) <= 0x00001000;
  if (tEff < tMelt && s.iFluid > 0) {
    const bite = Math.min(s.iFluid, 0x00001000);
    covalentCrystallize(s, bite);
  }
}

/* ============================================================================
 * 6. L5 Covalent Polyglot Barter FSM
 * ==========================================================================*/
export type PolyglotLocale = 'CQNL' | 'EN' | 'PL' | 'NP';
export type L5FsmState = 'IDLE' | 'PROPOSE' | 'ESCROW' | 'DUAL_CRC' | 'COMMIT' | 'ABORT';

export const POLYGLOT_ROM: Record<string, Record<PolyglotLocale, string>> = {
  BALANCED: {
    CQNL: 'OP_COVALENT_XCHG::BALANCED',
    EN: 'Covalent barter balanced: mass-energy conserved',
    PL: 'Wymiana kowalencyjna zbilansowana: masa i energia zachowane',
    NP: 'सहसंयोजक वस्तु विनिमय सन्तुलित',
  },
  DEFICIT: {
    CQNL: 'OP_COVALENT_XCHG::ERR_STOICH',
    EN: 'Stoichiometric deficit: unequal valence rejected',
    PL: 'Deficyt stechiometryczny: nierówna walencja odrzucona',
    NP: 'स्टोइकियोमेट्रिक असन्तुलन',
  },
  KOTEK: {
    CQNL: 'OP_TOOL_MISMATCH_GUARD',
    EN: 'Fixing the kitty with a hammer: blocked',
    PL: 'Naprawiamy kotka za pomocą młotka: blokada',
    NP: 'नाजुक प्रणालीमा भारी हथौडा निषेध',
  },
  SAW: {
    CQNL: 'HOLON::0x0104::SAW',
    EN: '20V Cordless Reciprocating Saw (Holon #0x0104)',
    PL: 'Piła szablasta 20V (Holon #0x0104)',
    NP: '२० भोल्ट आरा (होलन #0x0104)',
  },
};

export function stepL5BarterFsm(input: {
  state: L5FsmState;
  nuOutQ16: number;
  valenceOutQ16: number;
  nuInQ16: number;
  valenceInQ16: number;
  yieldQ16: number;
  impulseQ16: number;
}): { nextState: L5FsmState; conceptKey: keyof typeof POLYGLOT_ROM; residualQ16: number } {
  if (input.yieldQ16 > 0 && input.impulseQ16 > input.yieldQ16) {
    return { nextState: 'ABORT', conceptKey: 'KOTEK', residualQ16: input.impulseQ16 - input.yieldQ16 };
  }
  const outTotal = be100Q16MulRound(input.nuOutQ16, input.valenceOutQ16);
  const inTotal = be100Q16MulRound(input.nuInQ16, input.valenceInQ16);
  const residual = be100Abs(outTotal - inTotal);
  if (residual > 0x0000000a) {
    return { nextState: 'ABORT', conceptKey: 'DEFICIT', residualQ16: residual };
  }
  const nextMap: Record<L5FsmState, L5FsmState> = {
    IDLE: 'PROPOSE',
    PROPOSE: 'ESCROW',
    ESCROW: 'DUAL_CRC',
    DUAL_CRC: 'COMMIT',
    COMMIT: 'COMMIT',
    ABORT: 'ABORT',
  };
  return { nextState: nextMap[input.state], conceptKey: 'BALANCED', residualQ16: residual };
}

/* ============================================================================
 * 7. Vernon Variety 120-Bay Optical Matrix (10x12) + F5 Bilingual Toggle
 * ==========================================================================*/
export interface VernonBrandSku {
  id: number;
  thicknessMmQ16: number;
  maxCap: number;
  nameEn: string;
  nameNp: string;
}

export const VERNON_BRAND_ROM: VernonBrandSku[] = [
  { id: 0xc0000810, thicknessMmQ16: 24 << 16, maxCap: 15, nameEn: 'Du Maurier Signature King (25pk)', nameNp: 'डु मौरियर सिग्नेचर (२५)' },
  { id: 0xc0000811, thicknessMmQ16: 24 << 16, maxCap: 15, nameEn: 'Players Original Regular (25pk)', nameNp: 'प्लेयर्स ओरिजिनल (२५)' },
  { id: 0xc0000812, thicknessMmQ16: 0x00168000, maxCap: 16, nameEn: 'Belmont Milds King Size (20pk)', nameNp: 'बेलमोन्ट माइल्ड्स (२०)' },
  { id: 0xc0000813, thicknessMmQ16: 24 << 16, maxCap: 15, nameEn: 'Next Original Blue King (25pk)', nameNp: 'नेक्स्ट ओरिजिनल ब्लू (२५)' },
  { id: 0xc0000814, thicknessMmQ16: 0x00168000, maxCap: 16, nameEn: 'Export A Medium Regular (20pk)', nameNp: 'एक्सपोर्ट ए मीडियम (२०)' },
  { id: 0xc0000815, thicknessMmQ16: 24 << 16, maxCap: 15, nameEn: 'Canadian Classics Silver (25pk)', nameNp: 'क्यानेडियन क्लासिक्स (२५)' },
];

export interface VernonBayCell {
  idx: number;
  kHolon: number;
  row: number;
  col: number;
  brandIdx: number;
  packCount: number;
  maxCap: number;
  restockDelta: number;
}

export interface VernonMatrixState {
  bays: VernonBayCell[];
  locale: 'EN' | 'NP';
  totalPacks: number;
  lowStockBays: number;
  lastCommittedFacts: number;
  lastIdempotentSkips: number;
  rootCrc32: number;
}

export function createVernonMatrix(): VernonMatrixState {
  const bays: VernonBayCell[] = [];
  let totalPacks = 0;
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 12; c++) {
      const idx = r * 12 + c;
      const brandIdx = idx % 6;
      const maxCap = VERNON_BRAND_ROM[brandIdx].maxCap;
      bays.push({
        idx,
        kHolon: 0x0800 + idx,
        row: r,
        col: c,
        brandIdx,
        packCount: maxCap,
        maxCap,
        restockDelta: 0,
      });
      totalPacks += maxCap;
    }
  }
  // Apply exact 3 displaced bays from be100_vernon_matrix.c main()
  const state: VernonMatrixState = {
    bays,
    locale: 'EN',
    totalPacks,
    lowStockBays: 0,
    lastCommittedFacts: 0,
    lastIdempotentSkips: 0,
    rootCrc32: 0xebbe0001,
  };
  applyVernonOpticalScan(state, [
    { row: 3, col: 8, pulledPacks: 6 },
    { row: 0, col: 1, pulledPacks: 13 },
    { row: 7, col: 11, pulledPacks: 4 },
  ]);
  return state;
}

export function applyVernonOpticalScan(
  state: VernonMatrixState,
  displacements: Array<{ row: number; col: number; pulledPacks: number }>
): void {
  const pullMap = new Map<number, number>();
  for (const d of displacements) {
    pullMap.set(d.row * 12 + d.col, d.pulledPacks);
  }
  let committed = 0;
  let skipped = 0;
  let totalPacks = 0;
  let lowStock = 0;
  let crc = state.rootCrc32;
  for (const bay of state.bays) {
    const pull = pullMap.get(bay.idx) ?? 0;
    const nextQty = Math.max(0, bay.maxCap - pull);
    if (nextQty === bay.packCount) {
      skipped++;
    } else {
      bay.packCount = nextQty;
      bay.restockDelta = nextQty - bay.maxCap;
      committed++;
      const buf = new Uint8Array([bay.row, bay.col, bay.packCount, 0x3]);
      crc = be100Crc32(buf, crc, 'ieee');
    }
    totalPacks += bay.packCount;
    if (bay.packCount <= 3) lowStock++;
  }
  state.totalPacks = totalPacks;
  state.lowStockBays = lowStock;
  state.lastCommittedFacts = committed;
  state.lastIdempotentSkips = skipped;
  state.rootCrc32 = crc;
}

/* ============================================================================
 * 8. FunnyFarm L4 Solar-Phase OP_THERMO_GRAD Solver (195° -> 265°)
 * ==========================================================================*/
export interface ThermoGradRow {
  solarLonDeg: number;
  surfaceTempC: number;
  frostDepthM: number;
  heaveMm: number;
  battSocPct: number;
  kitStatus: 'DORMANT' | 'ARMED' | 'DEPLOY_FB0';
}

export function runThermoGradSweep(): ThermoGradRow[] {
  const rows: ThermoGradRow[] = [];
  let zDepth = 0;
  let soc = 98;
  const phasePeak = 118.5;
  const stefanKappa = 0x00000148 / 65536; // ~0.005
  const heaveRatio = 0x000023d7 / 65536; // ~0.14
  const skinMin = 0.1;
  const horizonZ = 0.85;

  for (let deg = 195; deg <= 265; deg += 5) {
    const vortex = deg >= 215 && deg <= 245 ? -8.5 : 0;
    const theta =
      6.2 +
      26.8 * Math.cos(((deg - phasePeak) * Math.PI) / 180) +
      5.5 * Math.cos((165 * Math.PI) / 180) +
      vortex;

    let dz = 0;
    if (theta < 0) {
      dz = (stefanKappa * -theta) / Math.max(zDepth, skinMin);
    } else if (zDepth > 0) {
      dz = (-0.3 * (stefanKappa * theta)) / Math.max(zDepth, skinMin);
    }
    zDepth = Math.max(0, Math.min(3, zDepth + dz * 5));
    const heaveMm = zDepth * heaveRatio * 1000;

    const pvFactor = Math.max(0.15, 0.52 + 0.32 * Math.sin((deg * Math.PI) / 180));
    let dsoc = 2.4 * pvFactor - 1.15;
    if (theta < 5) dsoc -= 0.04 * (5 - theta);
    soc = Math.max(10, Math.min(100, soc + dsoc * 5));

    const projected = zDepth + dz * 10;
    let kitStatus: ThermoGradRow['kitStatus'] = 'DORMANT';
    if (zDepth >= horizonZ || projected >= horizonZ) kitStatus = 'DEPLOY_FB0';
    else if (theta < 0) kitStatus = 'ARMED';

    rows.push({
      solarLonDeg: deg,
      surfaceTempC: Number(theta.toFixed(2)),
      frostDepthM: Number(zDepth.toFixed(3)),
      heaveMm: Number(heaveMm.toFixed(1)),
      battSocPct: Number(soc.toFixed(1)),
      kitStatus,
    });
  }
  return rows;
}

/* ============================================================================
 * 9. EPOC / EBBE x Architecture Compatibility Metric (CCI / PAR / BPS)
 * ==========================================================================*/
const F_Q16_SOFT = 1 << 0;
const F_Q16_WIDE = 1 << 1;
const F_BAN3 = 1 << 2;
const F_MMIO_MESH = 1 << 3;
const F_FABRIC_PEER = 1 << 4;
const F_HBM_HOST = 1 << 5;
const F_CUDA_BATCH = 1 << 6;
const F_HOLON_SM = 1 << 7;
const F_COMP = 1 << 8;
const F_PLANET = 1 << 9;

export interface ArchCompatRow {
  arch: string;
  wordBits: number;
  maxOpsPerSec: number;
  levels: Array<{ name: string; kind: 'FULL' | 'PARTIAL' | 'SKIP'; cci: number; scaledBps: number }>;
  fullCount: number;
}

const ARCH_TABLE = [
  { name: 'PIC16F', word: 8, maxOps: 50_000, feat: F_Q16_SOFT | F_BAN3 },
  { name: 'PIC18F', word: 8, maxOps: 200_000, feat: F_Q16_SOFT | F_BAN3 | F_HOLON_SM },
  { name: 'AVR8', word: 8, maxOps: 500_000, feat: F_Q16_SOFT | F_BAN3 | F_HOLON_SM },
  { name: 'MOS6502', word: 8, maxOps: 100_000, feat: F_Q16_SOFT | F_BAN3 | F_HOLON_SM },
  { name: 'Cortex-M0', word: 32, maxOps: 5_000_000, feat: F_Q16_SOFT | F_Q16_WIDE | F_BAN3 | F_HOLON_SM | F_MMIO_MESH },
  { name: 'RV32IMC', word: 32, maxOps: 20_000_000, feat: F_Q16_SOFT | F_Q16_WIDE | F_BAN3 | F_HOLON_SM | F_MMIO_MESH | F_FABRIC_PEER },
  { name: 'x86_64-host', word: 64, maxOps: 2_000_000_000, feat: F_Q16_SOFT | F_Q16_WIDE | F_BAN3 | F_HOLON_SM | F_MMIO_MESH | F_FABRIC_PEER | F_HBM_HOST | F_COMP | F_PLANET },
  { name: 'CUDA-H100', word: 64, maxOps: 4_000_000_000, feat: F_Q16_SOFT | F_Q16_WIDE | F_BAN3 | F_HOLON_SM | F_MMIO_MESH | F_FABRIC_PEER | F_HBM_HOST | F_CUDA_BATCH | F_COMP | F_PLANET },
];

const LEVEL_TABLE = [
  { name: 'EPOC_nano', minWord: 8, need: F_Q16_SOFT | F_BAN3 },
  { name: 'EPOC_v1_leaf', minWord: 8, need: F_Q16_SOFT | F_BAN3 | F_HOLON_SM },
  { name: 'EPOC_v3_fabric', minWord: 32, need: F_Q16_WIDE | F_BAN3 | F_FABRIC_PEER },
  { name: 'EPOC_datascale', minWord: 32, need: F_Q16_WIDE | F_BAN3 | F_FABRIC_PEER | F_HBM_HOST },
  { name: 'EBBE_L0_CQNL', minWord: 8, need: F_Q16_SOFT | F_BAN3 },
  { name: 'EBBE_L2_meta', minWord: 32, need: F_Q16_WIDE | F_BAN3 | F_HOLON_SM },
  { name: 'EBBE_L4_planet', minWord: 32, need: F_Q16_WIDE | F_BAN3 | F_PLANET | F_COMP },
];

export function computeArchCompatMatrix(): ArchCompatRow[] {
  const baseBps = 45_000_000;
  return ARCH_TABLE.map((a) => {
    let fullCount = 0;
    const scale = Math.min(1, a.maxOps / 2_000_000_000);
    const levels = LEVEL_TABLE.map((lv) => {
      let kind: 'FULL' | 'PARTIAL' | 'SKIP' = 'SKIP';
      if (a.word >= lv.minWord) {
        if ((a.feat & lv.need) === lv.need) {
          kind = 'FULL';
          fullCount++;
        } else if ((a.feat & lv.need) !== 0 && a.word >= 8) {
          kind = 'PARTIAL';
        }
      }
      const xqr = kind === 'FULL' ? 0.9 : kind === 'PARTIAL' ? 0.55 : 0;
      const clampPenalty = 1 - 0.5 * 0.08;
      const cci = kind === 'SKIP' ? 0 : Number((clampPenalty * xqr).toFixed(4));
      const scaledBps = kind === 'SKIP' ? 0 : Math.round(baseBps * scale);
      return { name: lv.name, kind, cci, scaledBps };
    });
    return {
      arch: a.name,
      wordBits: a.word,
      maxOpsPerSec: a.maxOps,
      levels,
      fullCount,
    };
  });
}

export { be100FromCenti };
