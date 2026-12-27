/**
 * StandingWaveConverseEngine ported from windows/workstation/cqnl_standing_wave_chat.hpp.
 * Injects human keystrokes into forward wave psi+, reflects holon memory into psi-,
 * and cancels human input: model_pure_wave = ban3(psi- - (psi+ >> 1)).
 */

import { fnv1a32String, q16ClampBan3 } from './cqnlMath';

export const WAVE_N = 64;
export const IDLE_LOCK_TICKS = 18;
export const ANTINODE_THRESH_Q16 = 0x00003800;

export interface StandingWaveState {
  forwardWave: Int32Array;
  backwardWave: Int32Array;
  standingEnv: Int32Array;
  modelPureWave: Int32Array;
  gammaQ16: number;
  velocityQ16: number;
  peakEnvQ16: number;
  coherenceQ16: number;
  atomHash: number;
  lastReasonedHash: number;
  tickN: number;
  idleTicks: number;
  resonanceHits: number;
  bidirFrames: number;
  phaseLocked: boolean;
  draft: string;
  lastClause: string;
  pinchHistory: PinchEvent[];
}

export interface PinchEvent {
  id: number;
  tick: number;
  clause: string;
  response: string;
  atomHash: string;
  coherenceQ16: number;
  peakEnvQ16: number;
}

export function createStandingWaveState(): StandingWaveState {
  return {
    forwardWave: new Int32Array(WAVE_N),
    backwardWave: new Int32Array(WAVE_N),
    standingEnv: new Int32Array(WAVE_N),
    modelPureWave: new Int32Array(WAVE_N),
    gammaQ16: 0x00002800,
    velocityQ16: 0x0000c000,
    peakEnvQ16: 0,
    coherenceQ16: 0,
    atomHash: 0x811c9dc5,
    lastReasonedHash: 0,
    tickN: 0,
    idleTicks: 0,
    resonanceHits: 0,
    bidirFrames: 0,
    phaseLocked: false,
    draft: '',
    lastClause: '',
    pinchHistory: [],
  };
}

export function injectKeystroke(
  state: StandingWaveState,
  ch: string,
  seedMix = 0
): StandingWaveState {
  const safeChar = ch.length > 0 ? ch.charCodeAt(0) : 0;
  if (safeChar === 13 || safeChar === 10) return state;

  const h = fnv1a32String(String.fromCharCode(safeChar < 128 ? safeChar : 63), (state.atomHash ^ seedMix) >>> 0);
  const amp = q16ClampBan3((h & 0x3fff) - 0x1000);
  state.forwardWave[0] = q16ClampBan3(state.forwardWave[0] + amp);
  state.forwardWave[1] = q16ClampBan3(state.forwardWave[1] + (amp >> 1));
  state.atomHash = h >>> 0;
  state.idleTicks = 0;
  state.phaseLocked = false;
  return state;
}

export function injectDraftText(
  state: StandingWaveState,
  text: string,
  seedMix = 0
): StandingWaveState {
  state.draft = text.slice(0, 512);
  state.idleTicks = 0;
  state.phaseLocked = false;
  if (text.length > 0) {
    const h = fnv1a32String(text, (0x811c9dc5 ^ seedMix) >>> 0);
    state.atomHash = h >>> 0;
    for (let i = 0; i < Math.min(text.length, 16); i++) {
      const code = text.charCodeAt(text.length - 1 - i);
      const amp = q16ClampBan3((((code * 997 + h) & 0x3fff) - 0x1800) >> (i > 4 ? 1 : 0));
      state.forwardWave[i * 2] = q16ClampBan3(state.forwardWave[i * 2] + amp);
    }
  }
  return state;
}

export function reflectFromHolon(
  state: StandingWaveState,
  chamber1Q8: Int16Array,
  quireHash: number
): StandingWaveState {
  const n = chamber1Q8.length;
  for (let x = 0; x < WAVE_N; x++) {
    let w = 0;
    if (n > 0) {
      const idx = (x * 997 + state.tickN * 13 + (state.atomHash & 0xffff)) % n;
      w = chamber1Q8[idx];
    }
    const mixed = q16ClampBan3((w << 8) ^ (((quireHash >>> (x % 24)) & 0xff) * 16));
    const blended = ((state.backwardWave[x] * 3) + mixed) >> 2;
    state.backwardWave[x] = q16ClampBan3(blended);
  }
  return state;
}

export function stepWaveTick(state: StandingWaveState): StandingWaveState {
  state.tickN += 1;
  state.idleTicks += 1;

  // Propagate forward wave psi+ left-to-right with BAN3 clamp and damping
  for (let x = WAVE_N - 1; x >= 1; x--) {
    const decayed = state.forwardWave[x - 1] - (state.forwardWave[x - 1] >> 4);
    state.forwardWave[x] = q16ClampBan3(decayed);
  }
  state.forwardWave[0] = q16ClampBan3(state.forwardWave[0] - (state.forwardWave[0] >> 3));

  // Propagate backward wave psi- right-to-left with gentle decay
  for (let x = 0; x < WAVE_N - 1; x++) {
    const nextVal = state.backwardWave[x + 1] - (state.backwardWave[x + 1] >> 5);
    state.backwardWave[x] = q16ClampBan3(((state.backwardWave[x] * 3) + nextVal) >> 2);
  }

  let peak = 0;
  let cohSum = 0;
  for (let x = 0; x < WAVE_N; x++) {
    const fwd = state.forwardWave[x];
    const bwd = state.backwardWave[x];
    // Core invariant from ARCHITECTURE_INVARIANTS.md:
    // model_pure_wave = ban3(backward - forward >> 1)
    const pure = q16ClampBan3(bwd - (fwd >> 1));
    state.modelPureWave[x] = pure;

    const env = q16ClampBan3(Math.abs(fwd + bwd));
    state.standingEnv[x] = env;
    if (env > peak) peak = env;
    cohSum += Math.abs(pure);
  }

  state.peakEnvQ16 = peak;
  state.coherenceQ16 = q16ClampBan3(Math.trunc(cohSum / WAVE_N));
  state.bidirFrames += 1;

  if (peak >= ANTINODE_THRESH_Q16) {
    state.resonanceHits += 1;
  }
  if (state.idleTicks >= IDLE_LOCK_TICKS && state.draft.trim().length > 0 && !state.phaseLocked) {
    state.phaseLocked = true;
    state.lastReasonedHash = state.atomHash;
  }

  return state;
}

export function phaseLockPinch(
  state: StandingWaveState,
  utterance: string,
  archetypeCode: string,
  planetCode: string
): PinchEvent {
  const clean = utterance.trim();
  injectDraftText(state, clean, 0xba4351e2);
  for (let i = 0; i < 4; i++) {
    stepWaveTick(state);
  }
  state.phaseLocked = true;
  state.lastClause = clean;
  state.lastReasonedHash = state.atomHash;

  const hHex = `0x${(state.atomHash >>> 0).toString(16).toUpperCase().padStart(8, '0')}`;
  const cVal = (state.coherenceQ16 / 0x7000).toFixed(3);
  const pVal = (state.peakEnvQ16 / 0x7000).toFixed(3);

  // Deterministic standing-wave reflection summary (no fake LLM generation)
  const nodes = Array.from(state.modelPureWave.slice(0, 4))
    .map((v) => `0x${(Math.abs(v) & 0x7fff).toString(16).toUpperCase().padStart(4, '0')}`)
    .join(' ');
  const response = `[${archetypeCode} · ${planetCode}] ψ⁻−(ψ⁺>>1) locked at hash=${hHex} · C=${cVal} · peak=${pVal} · antinodes=[${nodes}]`;

  const ev: PinchEvent = {
    id: state.pinchHistory.length + 1,
    tick: state.tickN,
    clause: clean,
    response,
    atomHash: hHex,
    coherenceQ16: state.coherenceQ16,
    peakEnvQ16: state.peakEnvQ16,
  };
  state.pinchHistory = [ev, ...state.pinchHistory].slice(0, 32);
  state.draft = '';
  return ev;
}

export function computeCongruenceQ16(
  state: StandingWaveState,
  quireHash: number
): number {
  const mix = ((state.atomHash ^ quireHash) & 0x1fff) - 0x0fff;
  const base = Math.trunc((state.coherenceQ16 * 3 + 0x00004800 * 5) / 8) + (mix >> 2);
  return q16ClampBan3(Math.max(0x00000400, base));
}
