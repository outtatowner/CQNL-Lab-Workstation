/**
 * volumetric4d.ts
 * Unified 4D volumetric model for Be <> and all HWAs, projected down to 2.5D+t
 * for human interface rendering on a strictly non-critical-path graphics layer.
 *
 * Design invariant:
 *   criticalPath = false — deterministic state, Q16.16/BAN3 math, I/O mailboxes,
 *   and HWA := (. HWA HWA[]) / (. ASM (. LISP ())) => () never block on or depend
 *   upon 2.5D+t projection or pixel raymarching.
 */

import { Q16_BAN3 } from './cqnlMath';
import { BeFaceMorph, BeSpeechOverlayState } from './ebbeSpeechEngine';
import { StandingWaveState } from './standingWave';

export type BeVoiceState = 'idle' | 'listening' | 'thinking' | 'vocalizing' | 'phase_locked';

export interface Vec4 {
  x: number;
  y: number;
  z: number;
  w: number;
}

export interface Vec25D {
  x: number;
  y: number;
  depthZ: number;
  sliceW: number;
  scale: number;
  alpha: number;
  parallaxX: number;
  parallaxY: number;
}

export interface Volumetric4dDescriptor {
  entityKind: 'be' | 'hwa';
  symbolName: string;
  center4d: Vec4;
  extents4d: Vec4;
  rotXW: number;
  rotYW: number;
  rotZW: number;
  sliceW: number;
  phaseT: number;
  depthLayers: number;
  criticalPath: false;
  ban3Bounded: true;
  projectionMode: '2.5d+t';
}

export interface Projected25dEdge {
  a: number;
  b: number;
  depthAvg: number;
  sliceFactor: number;
  isCrossW: boolean;
}

export interface Projected4dBox {
  corners: Vec25D[];
  edges: Projected25dEdge[];
  depthSortKey: number;
  sliceW: number;
  scale: number;
  shadowOffsetX: number;
  shadowOffsetY: number;
  layers: Array<{
    layerIndex: number;
    label: string;
    zOrder: number;
    sliceW: number;
    scale: number;
    offsetX: number;
    offsetY: number;
    opacity: number;
  }>;
}

export interface BeVoiceMetrics {
  state: BeVoiceState;
  lipOpen01: number;
  thinkCoherence01: number;
  pureWave01: number;
  fwdEnergy01: number;
  bwdEnergy01: number;
  vocalizationEnergyQ16: number;
  phaseLocked: boolean;
  wSliceOffset: number;
  freqBands8: number[];
}

export interface BeWaveOverlayParams {
  wave?: StandingWaveState;
  nonCriticalGraphics?: boolean;
  totalHwas?: number;
  speech?: BeSpeechOverlayState;
  muted?: boolean;
}

// 16 vertices of a canonical 4D hypercube (tesseract) in [-1, 1]^4
const TESSERACT_VERTICES: readonly Vec4[] = Array.from({ length: 16 }, (_, i) => ({
  x: i & 1 ? 1 : -1,
  y: i & 2 ? 1 : -1,
  z: i & 4 ? 1 : -1,
  w: i & 8 ? 1 : -1,
}));

// 32 edges connecting vertices differing in exactly 1 bit
const TESSERACT_EDGES: readonly [number, number, boolean][] = (() => {
  const out: [number, number, boolean][] = [];
  for (let a = 0; a < 16; a++) {
    for (let bit = 0; bit < 4; bit++) {
      const b = a ^ (1 << bit);
      if (b > a) {
        out.push([a, b, bit === 3]);
      }
    }
  }
  return out;
})();

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/**
 * Projects a single 4D point (x, y, z, w) through XW, YW, ZW rotations,
 * 4D→3D perspective division, and 3D→2.5D+t oblique/parallax projection.
 */
export function project4dTo25d(
  p: Vec4,
  rotXW: number,
  rotYW: number,
  rotZW: number,
  wCamDist = 3.2,
  zCamDist = 3.8
): Vec25D {
  const cXW = Math.cos(rotXW);
  const sXW = Math.sin(rotXW);
  let x = p.x * cXW - p.w * sXW;
  let w = p.x * sXW + p.w * cXW;

  const cYW = Math.cos(rotYW);
  const sYW = Math.sin(rotYW);
  let y = p.y * cYW - w * sYW;
  w = p.y * sYW + w * cYW;

  const cZW = Math.cos(rotZW);
  const sZW = Math.sin(rotZW);
  const z = p.z * cZW - w * sZW;
  w = p.z * sZW + w * cZW;

  const wScale = wCamDist / Math.max(0.85, wCamDist - w);
  const x3 = x * wScale;
  const y3 = y * wScale;
  const z3 = z * wScale;

  const zScale = zCamDist / Math.max(0.95, zCamDist - z3);
  // Subtle 2.5D oblique parallax offset driven by (z, w)
  const parallaxX = z3 * 0.14 + w * 0.08;
  const parallaxY = -z3 * 0.1 + w * 0.06;

  return {
    x: x3 * zScale + parallaxX,
    y: y3 * zScale + parallaxY,
    depthZ: z3,
    sliceW: w,
    scale: wScale * zScale,
    alpha: clamp01(0.28 + (w + 1.5) * 0.24),
    parallaxX,
    parallaxY,
  };
}

/**
 * Derives Be <>'s vocalization/thinking state and lip aperture directly from the
 * Standing-Wave Converse engine: model_pure_wave = ban3(ψ⁻ - (ψ⁺ >> 1)).
 */
export function deriveBeVoiceMetrics(
  wave: StandingWaveState | undefined,
  hintState?: BeVoiceState
): BeVoiceMetrics {
  if (!wave) {
    return {
      state: hintState ?? 'listening',
      lipOpen01: 0.08,
      thinkCoherence01: 0.2,
      pureWave01: 0.1,
      fwdEnergy01: 0.05,
      bwdEnergy01: 0.1,
      vocalizationEnergyQ16: 0,
      phaseLocked: false,
      wSliceOffset: 0,
      freqBands8: [0.08, 0.1, 0.12, 0.14, 0.12, 0.1, 0.08, 0.06],
    };
  }

  let fwdSum = 0;
  let bwdSum = 0;
  let pureSum = 0;
  const bands: number[] = new Array(8).fill(0);

  for (let i = 0; i < 64; i++) {
    const f = Math.abs(wave.forwardWave[i]) / Q16_BAN3;
    const b = Math.abs(wave.backwardWave[i]) / Q16_BAN3;
    const p = Math.abs(wave.modelPureWave[i]) / Q16_BAN3;
    const e = Math.abs(wave.standingEnv[i]) / Q16_BAN3;
    fwdSum += f;
    bwdSum += b;
    pureSum += p;
    bands[i >> 3] += e;
  }

  const fwdEnergy01 = clamp01((fwdSum / 64) * 2.2);
  const bwdEnergy01 = clamp01((bwdSum / 64) * 1.8);
  const pureWave01 = clamp01((pureSum / 64) * 2.0);
  const thinkCoherence01 = clamp01(wave.coherenceQ16 / Q16_BAN3);
  const peak01 = clamp01(wave.peakEnvQ16 / Q16_BAN3);
  const freqBands8 = bands.map((sum) => clamp01((sum / 8) * 1.65));

  const hasDraft = wave.draft.trim().length > 0;
  const lipOpen01 = clamp01(
    hasDraft
      ? 0.22 + peak01 * 0.55 + fwdEnergy01 * 0.25
      : wave.phaseLocked
        ? 0.16 + pureWave01 * 0.55
        : peak01 * 0.45 + bwdEnergy01 * 0.2
  );

  let state: BeVoiceState = 'listening';
  if (wave.phaseLocked && peak01 > 0.12) {
    state = 'vocalizing';
  } else if (wave.phaseLocked) {
    state = 'phase_locked';
  } else if (hasDraft && fwdEnergy01 > 0.08) {
    state = 'thinking';
  } else if (hintState && hintState !== 'idle') {
    state = hintState;
  } else if (peak01 > 0.18 || pureWave01 > 0.22) {
    state = 'vocalizing';
  }

  const wSliceOffset = Math.max(-0.9, Math.min(0.9, (pureWave01 - fwdEnergy01) * 1.1));

  return {
    state,
    lipOpen01,
    thinkCoherence01,
    pureWave01,
    fwdEnergy01,
    bwdEnergy01,
    vocalizationEnergyQ16: wave.peakEnvQ16,
    phaseLocked: wave.phaseLocked,
    wSliceOffset,
    freqBands8,
  };
}

/**
 * Builds the 4D volumetric descriptor for Be <>, driven by Standing-Wave Converse
 * coherence (rotations), w-slice hyperplane, and elapsed time t.
 */
export function buildVolumetric4dForBe(
  wave: StandingWaveState | undefined,
  tick: number,
  options: { yaw?: number; sliceW?: number } = {}
): Volumetric4dDescriptor {
  const voice = deriveBeVoiceMetrics(wave);
  const t = tick * 0.04;
  const baseYaw = options.yaw ?? -0.22;
  const sliceW = Math.max(-1, Math.min(1, (options.sliceW ?? 0) + voice.wSliceOffset * 0.35));

  return {
    entityKind: 'be',
    symbolName: 'BE_<>',
    center4d: { x: 0, y: 0, z: 0, w: sliceW },
    extents4d: {
      x: 0.92 + voice.lipOpen01 * 0.12,
      y: 0.98 + voice.thinkCoherence01 * 0.1,
      z: 0.88 + voice.bwdEnergy01 * 0.14,
      w: 0.72 + voice.pureWave01 * 0.26,
    },
    rotXW: t * 0.65 + baseYaw * 0.8,
    rotYW: t * 0.38 + voice.thinkCoherence01 * 0.6,
    rotZW: t * 0.22 + sliceW * 0.5,
    sliceW,
    phaseT: t,
    depthLayers: 4,
    criticalPath: false,
    ban3Bounded: true,
    projectionMode: '2.5d+t',
  };
}

/**
 * Builds the 4D volumetric descriptor for any HWA on /dev/fb0, connecting
 * HWA := (. HWA HWA[]) additive depth and BAN3 energy directly to 2.5D+t depth strata.
 */
export function buildVolumetric4dForHwa(params: {
  symbolName: string;
  slot: number;
  additiveDepth: number;
  stackSize: number;
  energyQ16: number;
  tickCount: number;
  wave?: StandingWaveState;
  tick: number;
}): Volumetric4dDescriptor {
  const normEnergy = clamp01(Math.abs(params.energyQ16) / Q16_BAN3);
  const stackSpan = Math.max(1, params.stackSize);
  const wNorm = ((params.additiveDepth + 0.5) / stackSpan) * 2 - 1;
  const coh = params.wave ? clamp01(params.wave.coherenceQ16 / Q16_BAN3) : 0.25;
  const t = params.tick * 0.03 + params.slot * 0.55;

  return {
    entityKind: 'hwa',
    symbolName: params.symbolName,
    center4d: {
      x: (params.slot % 4 - 1.5) * 0.25,
      y: (Math.floor(params.slot / 4) - 0.5) * 0.25,
      z: normEnergy * 0.3,
      w: wNorm * 0.75,
    },
    extents4d: {
      x: 0.9,
      y: 0.9,
      z: 0.55 + normEnergy * 0.35,
      w: 0.45 + (1 - Math.abs(wNorm)) * 0.35,
    },
    rotXW: t * 0.45 + coh * 0.35,
    rotYW: t * 0.25 + normEnergy * 0.4,
    rotZW: params.slot * 0.18 + wNorm * 0.22,
    sliceW: wNorm,
    phaseT: t,
    depthLayers: Math.min(4, Math.max(2, params.additiveDepth + 2)),
    criticalPath: false,
    ban3Bounded: true,
    projectionMode: '2.5d+t',
  };
}

/**
 * Projects a 4D volumetric descriptor into a 2.5D+t hypercube box with layered
 * strata (L1 Structure / L2 FSM / L3 Q<T> / W-slice) and depth shadow offsets.
 */
export function projectHypervolume25d(
  desc: Volumetric4dDescriptor,
  cx: number,
  cy: number,
  scalePx: number
): Projected4dBox {
  const corners = TESSERACT_VERTICES.map((v) => {
    const p4: Vec4 = {
      x: v.x * desc.extents4d.x,
      y: v.y * desc.extents4d.y,
      z: v.z * desc.extents4d.z,
      w: v.w * desc.extents4d.w + desc.sliceW * 0.2,
    };
    const pr = project4dTo25d(p4, desc.rotXW, desc.rotYW, desc.rotZW);
    return {
      ...pr,
      x: cx + pr.x * scalePx,
      y: cy + pr.y * scalePx,
    };
  });

  const edges: Projected25dEdge[] = TESSERACT_EDGES.map(([a, b, isCrossW]) => ({
    a,
    b,
    depthAvg: (corners[a].depthZ + corners[b].depthZ) * 0.5,
    sliceFactor: clamp01(1 - Math.abs((corners[a].sliceW + corners[b].sliceW) * 0.5 - desc.sliceW) * 0.45),
    isCrossW,
  })).sort((e1, e2) => e1.depthAvg - e2.depthAvg);

  const labels = ['L1 Struct', 'L2 FSM', 'L3 Q<T>', 'W-Slice'];
  const layers = Array.from({ length: desc.depthLayers }, (_, i) => {
    const frac = desc.depthLayers <= 1 ? 0 : i / (desc.depthLayers - 1);
    const layerSlice = desc.sliceW + (frac - 0.5) * 0.6;
    return {
      layerIndex: i,
      label: labels[i] ?? `D${i}`,
      zOrder: i,
      sliceW: layerSlice,
      scale: 0.92 + frac * 0.1,
      offsetX: (desc.depthLayers - 1 - i) * 2.5 + desc.center4d.w * 2,
      offsetY: (desc.depthLayers - 1 - i) * 2.5,
      opacity: 0.2 + frac * 0.65,
    };
  });

  const depthSortKey = desc.center4d.z * 0.6 + desc.center4d.w * 0.4;
  return {
    corners,
    edges,
    depthSortKey,
    sliceW: desc.sliceW,
    scale: 1 + desc.center4d.z * 0.12,
    shadowOffsetX: Math.round(3 + (desc.sliceW + 1) * 2.5),
    shadowOffsetY: Math.round(4 + Math.abs(desc.center4d.z) * 4),
    layers,
  };
}

/**
 * Software raymarcher for the Koubo / Triad Replicant Face (Be <>), ported
 * from qt/src/FaceWidget.cpp & cqnl_triad_replicant_raytracer.hpp with 4D
 * w-slice modulation for thinking & vocalization states.
 */
export function evaluateTriadFaceRayBuffer(
  data: Uint8ClampedArray,
  rw: number,
  rh: number,
  params: {
    lipOpen01: number;
    dualityPhase01: number;
    phase: number;
    yaw: number;
    sliceW?: number;
    think01?: number;
    voiceState?: BeVoiceState;
    morph?: BeFaceMorph;
  }
): void {
  const { lipOpen01, dualityPhase01, phase, yaw } = params;
  const sliceW = params.sliceW ?? 0;
  const think01 = params.think01 ?? 0;
  const morph = params.morph;
  const isThinking = params.voiceState === 'thinking';
  const isLocked = params.voiceState === 'phase_locked';
  const isVocalizing = params.voiceState === 'vocalizing';

  const mOpen = morph ? Math.max(lipOpen01 * 0.65, morph.lipOpen01) : lipOpen01;
  const mWidth = morph ? morph.lipWidth01 : 0.54;
  const mRound = morph ? morph.lipRound01 : 0.08;
  const mJaw = morph ? morph.jawDrop01 : lipOpen01 * 0.5;
  const mBrow = morph ? morph.browLift01 : think01 * 0.2;
  const mCheek = morph ? morph.cheekPuff01 : 0;
  const mEar = morph ? morph.earPulse01 : mOpen * 0.65;
  const mNod = morph ? morph.headNodRad : 0;

  const sdRoundBox = (
    px: number,
    py: number,
    pz: number,
    bx: number,
    by: number,
    bz: number,
    r: number
  ) => {
    const qx = Math.abs(px) - bx;
    const qy = Math.abs(py) - by;
    const qz = Math.abs(pz) - bz;
    const mx = Math.max(qx, 0);
    const my = Math.max(qy, 0);
    const mz = Math.max(qz, 0);
    return Math.sqrt(mx * mx + my * my + mz * mz) + Math.min(Math.max(qx, qy, qz), 0) - r;
  };

  // Subtle 4D w-slice breathing & head proportion shift + jaw/cheek acoustic morphism
  const wScale = 1 + sliceW * 0.06;
  const cheekFlare = 1 + mCheek * 0.09;
  const cosNod = Math.cos(mNod);
  const sinNod = Math.sin(mNod);
  const evalSdf = (x: number, y: number, z: number): [number, number] => {
    // Apply subtle pitch nod for stressed syllables
    const ryN = y * cosNod - z * sinNod;
    const rzN = y * sinNod + z * cosNod;
    const py = ryN - Math.sin(phase) * 0.03;
    const jawDropY = mJaw * 0.065;

    // Helmet stretches slightly with jaw drop and cheek puff
    const dHelmet = sdRoundBox(
      x,
      py - 0.14 + jawDropY * 0.35,
      rzN,
      0.50 * wScale * cheekFlare,
      0.34 + jawDropY * 0.45,
      0.32,
      0.22
    );
    const dVisor = sdRoundBox(
      x,
      py - 0.14 + jawDropY * 0.45,
      rzN + 0.34,
      0.41 * wScale * (1 + mCheek * 0.04),
      0.23 + jawDropY * 0.4,
      0.12,
      0.10
    );

    // Eyes widen/lift smoothly with prosody & browLift
    const ex = Math.abs(x) - 0.19;
    const eyeYScale = isThinking ? 1.15 : Math.max(0.68, 0.90 - mBrow * 0.24);
    const ey = (py - (0.20 + mBrow * 0.045)) * eyeYScale;
    const ez = rzN + 0.47;
    const dEyes = Math.sqrt(ex * ex + ey * ey + ez * ez) - (0.085 + think01 * 0.012 + mBrow * 0.010);

    // Morphed mouth: width (EE/II wide vs OO/UU pursed), height (AA open), rounding protrusion
    const mouthHalfW = 0.065 + mWidth * 0.135 - mRound * 0.042;
    const mouthHalfH = 0.018 + mOpen * 0.082 + mRound * 0.020;
    const mouthProtrude = mRound * 0.042;
    const mouthCenterY = 0.04 - jawDropY * 0.88;
    const smile = mOpen < 0.16 && mRound < 0.25 ? x * x * 0.65 : 0;
    const mouthCornerR = 0.016 + mRound * 0.045;
    const dMouth = sdRoundBox(
      x,
      py - (mouthCenterY + smile),
      rzN + 0.48 + mouthProtrude,
      Math.max(0.045, mouthHalfW),
      mouthHalfH,
      0.03 + mouthProtrude * 0.45,
      mouthCornerR
    );

    const earX = 0.72 * wScale + mCheek * 0.025;
    const dEar = sdRoundBox(Math.abs(x) - earX, py - 0.14, rzN, 0.07, 0.15, 0.14, 0.05);
    const dEarGlow =
      Math.sqrt((Math.abs(x) - (0.79 * wScale + mCheek * 0.025)) ** 2 + (py - 0.14) ** 2 + rzN ** 2) -
      (0.095 + mEar * 0.038);
    const dNeck = sdRoundBox(x, py + 0.32 + jawDropY * 0.3, rzN, 0.13, 0.10, 0.13, 0.04);
    const dChest = sdRoundBox(x, py + 0.58, rzN, 0.40, 0.22, 0.24, 0.11);

    let dBest = dHelmet;
    let mat = 1;
    if (dEar < dBest) { dBest = dEar; mat = 1; }
    if (dEarGlow < dBest) { dBest = dEarGlow; mat = 4; }
    if (dNeck < dBest) { dBest = dNeck; mat = 2; }
    if (dChest < dBest) { dBest = dChest; mat = 1; }
    if (dVisor < dBest + 0.015) { dBest = dVisor; mat = 2; }
    if (dEyes < dBest + 0.012) { dBest = dEyes; mat = 3; }
    if (dMouth < dBest + 0.012) { dBest = dMouth; mat = 3; }
    return [dBest, mat];
  };

  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const camDist = 2.15;
  const ox = sinY * camDist;
  const oy = 0.04;
  const oz = -cosY * camDist;

  for (let py = 0; py < rh; py++) {
    const sy = (1 - (2 * (py + 0.5)) / rh) * 0.68;
    for (let px = 0; px < rw; px++) {
      const sx = ((2 * (px + 0.5)) / rw - 1) * (rw / rh) * 0.68;
      let rx = -sinY + sx * cosY;
      let ry = sy;
      let rz = cosY + sx * sinY;
      const rlen = Math.sqrt(rx * rx + ry * ry + rz * rz) || 1;
      rx /= rlen;
      ry /= rlen;
      rz /= rlen;

      let t = 0.45;
      let hit = false;
      let mat = 0;
      let d0 = 0;
      for (let step = 0; step < 18; step++) {
        const [d, m] = evalSdf(ox + rx * t, oy + ry * t, oz + rz * t);
        if (d < 0.025) {
          hit = true;
          mat = m;
          d0 = d;
          break;
        }
        t += d * 0.95;
        if (t > 3.9) break;
      }

      const idx = (py * rw + px) * 4;
      if (!hit) {
        const g = Math.floor(8 + (1 - py / rh) * 10);
        data[idx] = 6;
        data[idx + 1] = g;
        data[idx + 2] = 18;
        data[idx + 3] = 255;
        continue;
      }

      const hx = ox + rx * t;
      const hy = oy + ry * t;
      const hz = oz + rz * t;
      const eps = 0.024;
      const nx = evalSdf(hx + eps, hy, hz)[0] - d0;
      const ny = evalSdf(hx, hy + eps, hz)[0] - d0;
      const nz = evalSdf(hx, hy, hz + eps)[0] - d0;
      const nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      const nxx = nx / nl;
      const nyy = ny / nl;
      const nzz = nz / nl;

      const diff = Math.max(0.18, nxx * -0.4 + nyy * 0.5 + nzz * -0.75);
      const rim = Math.pow(Math.max(0, 1 - Math.abs(nxx * -rx + nyy * -ry + nzz * -rz)), 2.2);

      if (mat === 3) {
        // Eyes & vocalization mouth glow shift smoothly across listening/thinking/locked/speaking states
        if (isThinking) {
          data[idx] = Math.min(255, Math.floor(215 + think01 * 36));
          data[idx + 1] = Math.min(255, Math.floor(175 + mOpen * 48));
          data[idx + 2] = Math.min(255, Math.floor(48 + dualityPhase01 * 40));
        } else if (isLocked) {
          data[idx] = Math.min(255, Math.floor(28 + dualityPhase01 * 28));
          data[idx + 1] = Math.min(255, Math.floor(220 + mOpen * 32));
          data[idx + 2] = 175;
        } else if (isVocalizing) {
          data[idx] = Math.min(255, Math.floor(48 + mOpen * 95 + dualityPhase01 * 28));
          data[idx + 1] = Math.min(255, Math.floor(225 + mOpen * 30));
          data[idx + 2] = Math.min(255, Math.floor(240 + mRound * 15));
        } else {
          data[idx] = Math.min(255, Math.floor(34 + dualityPhase01 * 50));
          data[idx + 1] = Math.min(255, Math.floor(215 + mOpen * 38));
          data[idx + 2] = 238;
        }
      } else if (mat === 2) {
        data[idx] = Math.min(255, Math.floor(14 + rim * 42 + mEar * 18));
        data[idx + 1] = Math.min(255, Math.floor(24 + rim * 88 + mEar * 34));
        data[idx + 2] = Math.min(255, Math.floor(42 + rim * 112 + mEar * 40));
      } else if (mat === 4) {
        data[idx] = Math.min(255, Math.floor(30 + diff * 180 + mEar * 55));
        data[idx + 1] = Math.min(255, Math.floor(120 + diff * 90 + mEar * 105));
        data[idx + 2] = Math.min(255, Math.floor(110 + diff * 80 + mEar * 110));
      } else {
        data[idx] = Math.min(255, Math.floor(36 + diff * 124 + rim * 38));
        data[idx + 1] = Math.min(255, Math.floor(48 + diff * 138 + rim * 76));
        data[idx + 2] = Math.min(255, Math.floor(64 + diff * 150 + rim * 92));
      }
      data[idx + 3] = 255;
    }
  }
}

/**
 * Draws a crisp 2.5D+t volumetric wireframe tesseract projection onto a 2D canvas.
 */
export function drawVolumetric4dTesseract25d(
  ctx: CanvasRenderingContext2D,
  desc: Volumetric4dDescriptor,
  cx: number,
  cy: number,
  scalePx: number,
  accentHex: string
): Projected4dBox {
  const proj = projectHypervolume25d(desc, cx, cy, scalePx);
  ctx.save();
  for (const edge of proj.edges) {
    const p1 = proj.corners[edge.a];
    const p2 = proj.corners[edge.b];
    const alpha = Math.max(0.18, Math.min(0.92, edge.sliceFactor * (edge.isCrossW ? 0.52 : 0.85)));
    ctx.strokeStyle = edge.isCrossW ? '#a78bfa' : accentHex;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = edge.isCrossW ? 0.8 : 1.15;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = '#e2e8f0';
  for (const c of proj.corners) {
    if (c.sliceW >= desc.sliceW - 0.15) {
      ctx.fillRect(c.x - 1, c.y - 1, 2, 2);
    }
  }
  ctx.restore();
  return proj;
}
