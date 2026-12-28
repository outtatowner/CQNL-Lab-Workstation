/**
 * ebbeSpeechEngine.ts
 * Native ebbe-organ speech synthesis engine (deterministic, zero external API calls).
 *
 * Wired directly to the repository's canonical organ IDs:
 *   - ebbe_voice        (0x9E3F): glottal + 3-formant resonator audio bridge (Web Audio)
 *   - ebbe_personality  (0x9E40): speaker tone / pitch / rate shaping
 *   - ebbe_face         (0x9E3B): phoneme → viseme → Triad Replicant Face morphism
 *   - ebbe_be           (0x9E52): Be <> vocalization state machine
 *   - ebbe_haptic_engine(0x9E4F): syllable impulse envelope clamped to BAN3 (±0x7000)
 *   - ebbe_hid          (0x9E3E): mute/unmute & live caption sync-interactivity
 *
 * Invariant: Even when speakers are muted or Web Audio is blocked, the SpeechPlan
 * timeline, face morphism, Standing-Wave Converse injection, and live caption bubble
 * continue running in deterministic lockstep.
 */

import { Q16_BAN3, q16ClampBan3 } from './cqnlMath';

export const EBBE_SPEECH_ORGANS = {
  face: { name: 'ebbe_face', hexId: 0x9e3b },
  hid: { name: 'ebbe_hid', hexId: 0x9e3e },
  voice: { name: 'ebbe_voice', hexId: 0x9e3f },
  personality: { name: 'ebbe_personality', hexId: 0x9e40 },
  haptic: { name: 'ebbe_haptic_engine', hexId: 0x9e4f },
  be: { name: 'ebbe_be', hexId: 0x9e52 },
} as const;

export type BeSpeakerPersona = 'diplomat' | 'researcher' | 'professor' | 'engineer' | 'system' | 'user';

export type BeViseme =
  | 'rest'
  | 'AA'
  | 'EE'
  | 'II'
  | 'OO'
  | 'UU'
  | 'MBP'
  | 'FV'
  | 'TH'
  | 'SZ'
  | 'LN'
  | 'KGH';

export interface BeFaceMorph {
  lipOpen01: number;
  lipWidth01: number;
  lipRound01: number;
  jawDrop01: number;
  browLift01: number;
  cheekPuff01: number;
  earPulse01: number;
  headNodRad: number;
}

export interface PersonaVoiceProfile {
  persona: BeSpeakerPersona;
  label: string;
  organHex: number;
  baseF0Hz: number;
  formantScale: number;
  rateScale: number;
  waveType: 'triangle' | 'sawtooth';
  gainScale: number;
  accentHex: string;
}

export const PERSONA_VOICE_PROFILES: Record<BeSpeakerPersona, PersonaVoiceProfile> = {
  diplomat: {
    persona: 'diplomat',
    label: 'Diplomat',
    organHex: 0x9e40,
    baseF0Hz: 192,
    formantScale: 1.0,
    rateScale: 1.0,
    waveType: 'triangle',
    gainScale: 0.95,
    accentHex: '#22d3ee',
  },
  researcher: {
    persona: 'researcher',
    label: 'Researcher',
    organHex: 0x9e51,
    baseF0Hz: 214,
    formantScale: 1.06,
    rateScale: 1.08,
    waveType: 'triangle',
    gainScale: 0.85,
    accentHex: '#34d399',
  },
  professor: {
    persona: 'professor',
    label: 'Professor',
    organHex: 0x9e51,
    baseF0Hz: 156,
    formantScale: 0.94,
    rateScale: 0.88,
    waveType: 'sawtooth',
    gainScale: 0.72,
    accentHex: '#a78bfa',
  },
  engineer: {
    persona: 'engineer',
    label: 'Engineer',
    organHex: 0x9e3f,
    baseF0Hz: 142,
    formantScale: 0.92,
    rateScale: 1.12,
    waveType: 'sawtooth',
    gainScale: 0.75,
    accentHex: '#fbbf24',
  },
  system: {
    persona: 'system',
    label: 'Be <>',
    organHex: 0x9e52,
    baseF0Hz: 178,
    formantScale: 1.02,
    rateScale: 1.05,
    waveType: 'triangle',
    gainScale: 0.8,
    accentHex: '#38bdf8',
  },
  user: {
    persona: 'user',
    label: 'User',
    organHex: 0x9e3e,
    baseF0Hz: 170,
    formantScale: 1.0,
    rateScale: 1.0,
    waveType: 'triangle',
    gainScale: 0.0,
    accentHex: '#94a3b8',
  },
};

interface FormantTarget {
  f1: number;
  f2: number;
  f3: number;
  voiced: boolean;
  noiseGain: number;
  open: number;
  width: number;
  round: number;
  jaw: number;
  brow: number;
  cheek: number;
  durMs: number;
}

const VISEME_FORMANTS: Record<BeViseme, FormantTarget> = {
  rest: { f1: 300, f2: 1200, f3: 2500, voiced: false, noiseGain: 0, open: 0.04, width: 0.5, round: 0.0, jaw: 0.0, brow: 0.05, cheek: 0.0, durMs: 55 },
  AA: { f1: 730, f2: 1090, f3: 2440, voiced: true, noiseGain: 0.0, open: 0.92, width: 0.52, round: 0.14, jaw: 0.92, brow: 0.25, cheek: 0.15, durMs: 105 },
  EE: { f1: 530, f2: 1840, f3: 2480, voiced: true, noiseGain: 0.0, open: 0.58, width: 0.88, round: 0.04, jaw: 0.48, brow: 0.32, cheek: 0.22, durMs: 92 },
  II: { f1: 270, f2: 2290, f3: 3010, voiced: true, noiseGain: 0.0, open: 0.34, width: 0.96, round: 0.02, jaw: 0.25, brow: 0.42, cheek: 0.18, durMs: 88 },
  OO: { f1: 570, f2: 840, f3: 2410, voiced: true, noiseGain: 0.0, open: 0.62, width: 0.32, round: 0.88, jaw: 0.56, brow: 0.22, cheek: 0.32, durMs: 98 },
  UU: { f1: 300, f2: 870, f3: 2240, voiced: true, noiseGain: 0.0, open: 0.36, width: 0.22, round: 0.98, jaw: 0.28, brow: 0.18, cheek: 0.42, durMs: 94 },
  MBP: { f1: 220, f2: 1050, f3: 2200, voiced: true, noiseGain: 0.06, open: 0.02, width: 0.62, round: 0.15, jaw: 0.05, brow: 0.12, cheek: 0.62, durMs: 68 },
  FV: { f1: 360, f2: 1450, f3: 2550, voiced: false, noiseGain: 0.28, open: 0.16, width: 0.72, round: 0.08, jaw: 0.14, brow: 0.14, cheek: 0.12, durMs: 74 },
  TH: { f1: 400, f2: 1650, f3: 2650, voiced: false, noiseGain: 0.22, open: 0.28, width: 0.68, round: 0.10, jaw: 0.24, brow: 0.16, cheek: 0.08, durMs: 70 },
  SZ: { f1: 340, f2: 1900, f3: 2950, voiced: false, noiseGain: 0.36, open: 0.22, width: 0.82, round: 0.04, jaw: 0.16, brow: 0.20, cheek: 0.10, durMs: 78 },
  LN: { f1: 420, f2: 1450, f3: 2600, voiced: true, noiseGain: 0.04, open: 0.44, width: 0.60, round: 0.12, jaw: 0.36, brow: 0.18, cheek: 0.12, durMs: 70 },
  KGH: { f1: 380, f2: 1600, f3: 2450, voiced: true, noiseGain: 0.18, open: 0.50, width: 0.54, round: 0.22, jaw: 0.44, brow: 0.28, cheek: 0.26, durMs: 72 },
};

export interface PhonemeFrame {
  index: number;
  symbol: string;
  viseme: BeViseme;
  startMs: number;
  endMs: number;
  durationMs: number;
  f0Hz: number;
  f1Hz: number;
  f2Hz: number;
  f3Hz: number;
  voiced: boolean;
  noiseGain: number;
  amplitude01: number;
  energyQ16: number;
  word: string;
  wordIndex: number;
  morph: BeFaceMorph;
}

export interface SpeechPlan {
  id: number;
  text: string;
  cleanText: string;
  persona: BeSpeakerPersona;
  words: string[];
  frames: PhonemeFrame[];
  totalDurationMs: number;
  organTag: string;
  createdAtMs: number;
}

export interface SpeechPlaybackSnapshot {
  active: boolean;
  progress01: number;
  elapsedMs: number;
  totalDurationMs: number;
  captionFull: string;
  words: string[];
  activeWordIndex: number;
  activeWord: string;
  phoneme: string;
  viseme: BeViseme;
  f1Hz: number;
  f2Hz: number;
  energyQ16: number;
  morph: BeFaceMorph;
  persona: BeSpeakerPersona;
  organTag: string;
}

export interface BeSpeechOverlayState extends SpeechPlaybackSnapshot {
  muted: boolean;
  speakerLabel: string;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function createIdleFaceMorph(): BeFaceMorph {
  return {
    lipOpen01: 0.04,
    lipWidth01: 0.52,
    lipRound01: 0.04,
    jawDrop01: 0.02,
    browLift01: 0.08,
    cheekPuff01: 0.0,
    earPulse01: 0.08,
    headNodRad: 0.0,
  };
}

/**
 * Strips heavy markdown/symbol noise while preserving readable caption phrasing.
 */
export function sanitizeSpeechText(raw: string, maxChars = 220): string {
  const cleaned = raw
    .replace(/```[\s\S]*?```/g, ' code block emitted ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/[•·]+/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleaned.length <= maxChars) return cleaned;
  const slice = cleaned.slice(0, maxChars);
  const lastSpace = slice.lastIndexOf(' ');
  return `${lastSpace > 40 ? slice.slice(0, lastSpace) : slice}…`;
}

function charPairToViseme(pair: string): { symbol: string; viseme: BeViseme; consume: number } {
  const p = pair.toLowerCase();
  if (p.startsWith('th')) return { symbol: 'TH', viseme: 'TH', consume: 2 };
  if (p.startsWith('sh') || p.startsWith('ch')) return { symbol: p.slice(0, 2).toUpperCase(), viseme: 'SZ', consume: 2 };
  if (p.startsWith('oo')) return { symbol: 'OO', viseme: 'UU', consume: 2 };
  if (p.startsWith('ee') || p.startsWith('ea')) return { symbol: 'EE', viseme: 'II', consume: 2 };
  if (p.startsWith('ou') || p.startsWith('ow')) return { symbol: 'OW', viseme: 'OO', consume: 2 };
  if (p.startsWith('ng')) return { symbol: 'NG', viseme: 'KGH', consume: 2 };

  const c = p[0];
  if (c === 'a') return { symbol: 'AH', viseme: 'AA', consume: 1 };
  if (c === 'e') return { symbol: 'EH', viseme: 'EE', consume: 1 };
  if (c === 'i' || c === 'y') return { symbol: 'IH', viseme: 'II', consume: 1 };
  if (c === 'o') return { symbol: 'OH', viseme: 'OO', consume: 1 };
  if (c === 'u') return { symbol: 'UH', viseme: 'UU', consume: 1 };
  if (c === 'm' || c === 'b' || c === 'p') return { symbol: c.toUpperCase(), viseme: 'MBP', consume: 1 };
  if (c === 'f' || c === 'v' || c === 'w') return { symbol: c.toUpperCase(), viseme: 'FV', consume: 1 };
  if (c === 's' || c === 'z' || c === 'c' || c === 'x') return { symbol: c.toUpperCase(), viseme: 'SZ', consume: 1 };
  if (c === 'l' || c === 'n' || c === 'r' || c === 'd' || c === 't') return { symbol: c.toUpperCase(), viseme: 'LN', consume: 1 };
  if (c === 'k' || c === 'g' || c === 'q' || c === 'h' || c === 'j') return { symbol: c.toUpperCase(), viseme: 'KGH', consume: 1 };
  if (c === ',' || c === ';' || c === ':') return { symbol: 'PAUSE', viseme: 'rest', consume: 1 };
  if (c === '.' || c === '!' || c === '?') return { symbol: 'STOP', viseme: 'rest', consume: 1 };
  return { symbol: '', viseme: 'rest', consume: 1 };
}

let speechPlanSeq = 0;

/**
 * Compiles arbitrary English / console text into a deterministic timed SpeechPlan
 * with formant targets and exact Triad Replicant Face morph frames.
 */
export function compileSpeechPlan(
  rawText: string,
  persona: BeSpeakerPersona = 'diplomat',
  nowMs = Date.now()
): SpeechPlan {
  speechPlanSeq += 1;
  const profile = PERSONA_VOICE_PROFILES[persona] ?? PERSONA_VOICE_PROFILES.diplomat;
  const cleanText = sanitizeSpeechText(rawText);
  const words = cleanText.split(/\s+/).filter(Boolean);
  const frames: PhonemeFrame[] = [];

  let cursorMs = 0;
  let frameIdx = 0;

  for (let wIdx = 0; wIdx < words.length; wIdx++) {
    const word = words[wIdx];
    const isQuestion = word.endsWith('?');
    let pos = 0;
    let syllableCount = 0;

    while (pos < word.length) {
      const pair = word.slice(pos, pos + 2);
      const mapped = charPairToViseme(pair);
      pos += mapped.consume;
      if (!mapped.symbol) continue;

      const target = VISEME_FORMANTS[mapped.viseme];
      const isPause = mapped.symbol === 'PAUSE' || mapped.symbol === 'STOP';
      const durBase = mapped.symbol === 'STOP' ? 140 : mapped.symbol === 'PAUSE' ? 90 : target.durMs;
      const durationMs = Math.max(36, Math.round(durBase / profile.rateScale));

      // Natural intonation contour driven by word index & question rise
      const sentencePos = words.length <= 1 ? 0 : wIdx / (words.length - 1);
      const pitchContour = isQuestion
        ? 1.0 + sentencePos * 0.24
        : 1.08 - sentencePos * 0.14 + Math.sin(frameIdx * 0.65) * 0.05;
      const f0Hz = Math.round(profile.baseF0Hz * pitchContour);

      const amp = isPause
        ? 0.04
        : clamp01((target.voiced ? 0.85 : 0.48) * (syllableCount % 2 === 0 ? 1.0 : 0.82));
      syllableCount += target.voiced ? 1 : 0;

      const energyQ16 = q16ClampBan3(Math.round(amp * Q16_BAN3 * 0.92));
      const morph: BeFaceMorph = {
        lipOpen01: clamp01(target.open * (0.78 + amp * 0.28)),
        lipWidth01: clamp01(target.width),
        lipRound01: clamp01(target.round),
        jawDrop01: clamp01(target.jaw * (0.8 + amp * 0.25)),
        browLift01: clamp01(target.brow + (isQuestion ? 0.26 : 0) + (amp * 0.15)),
        cheekPuff01: clamp01(target.cheek * (0.65 + amp * 0.35)),
        earPulse01: clamp01(amp * 0.95),
        headNodRad: isPause ? 0 : Math.sin(frameIdx * 0.85) * 0.07 * amp,
      };

      frames.push({
        index: frameIdx,
        symbol: mapped.symbol,
        viseme: mapped.viseme,
        startMs: cursorMs,
        endMs: cursorMs + durationMs,
        durationMs,
        f0Hz,
        f1Hz: Math.round(target.f1 * profile.formantScale),
        f2Hz: Math.round(target.f2 * profile.formantScale),
        f3Hz: Math.round(target.f3 * profile.formantScale),
        voiced: target.voiced,
        noiseGain: target.noiseGain,
        amplitude01: amp,
        energyQ16,
        word,
        wordIndex: wIdx,
        morph,
      });

      cursorMs += durationMs;
      frameIdx += 1;
      if (frames.length >= 160) break;
    }

    if (frames.length >= 160) break;
    // Short inter-word rest gap for clean lip closure
    if (wIdx < words.length - 1) {
      const gapMs = Math.max(24, Math.round(32 / profile.rateScale));
      frames.push({
        index: frameIdx,
        symbol: '_',
        viseme: 'rest',
        startMs: cursorMs,
        endMs: cursorMs + gapMs,
        durationMs: gapMs,
        f0Hz: profile.baseF0Hz,
        f1Hz: 300,
        f2Hz: 1200,
        f3Hz: 2500,
        voiced: false,
        noiseGain: 0,
        amplitude01: 0.04,
        energyQ16: 0,
        word,
        wordIndex: wIdx,
        morph: createIdleFaceMorph(),
      });
      cursorMs += gapMs;
      frameIdx += 1;
    }
  }

  return {
    id: speechPlanSeq,
    text: rawText,
    cleanText,
    persona,
    words,
    frames,
    totalDurationMs: cursorMs,
    organTag: `ebbe_voice 0x${profile.organHex.toString(16).toUpperCase()}`,
    createdAtMs: nowMs,
  };
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Samples a SpeechPlan at elapsedMs with smooth intra-phoneme morph interpolation.
 */
export function sampleSpeechState(
  plan: SpeechPlan | null,
  elapsedMs: number
): SpeechPlaybackSnapshot {
  if (!plan || plan.frames.length === 0) {
    return {
      active: false,
      progress01: 0,
      elapsedMs: 0,
      totalDurationMs: 0,
      captionFull: '',
      words: [],
      activeWordIndex: -1,
      activeWord: '',
      phoneme: '',
      viseme: 'rest',
      f1Hz: 300,
      f2Hz: 1200,
      energyQ16: 0,
      morph: createIdleFaceMorph(),
      persona: 'diplomat',
      organTag: 'ebbe_voice 0x9E3F',
    };
  }

  const clamped = Math.max(0, elapsedMs);
  const finished = clamped >= plan.totalDurationMs;
  const progress01 = plan.totalDurationMs > 0 ? clamp01(clamped / plan.totalDurationMs) : 1;

  if (finished) {
    return {
      active: false,
      progress01: 1,
      elapsedMs: plan.totalDurationMs,
      totalDurationMs: plan.totalDurationMs,
      captionFull: plan.cleanText,
      words: plan.words,
      activeWordIndex: Math.max(0, plan.words.length - 1),
      activeWord: '',
      phoneme: 'DONE',
      viseme: 'rest',
      f1Hz: 300,
      f2Hz: 1200,
      energyQ16: 0,
      morph: createIdleFaceMorph(),
      persona: plan.persona,
      organTag: plan.organTag,
    };
  }

  let frame = plan.frames[plan.frames.length - 1];
  let nextFrame: PhonemeFrame | null = null;
  for (let i = 0; i < plan.frames.length; i++) {
    const f = plan.frames[i];
    if (clamped >= f.startMs && clamped < f.endMs) {
      frame = f;
      nextFrame = plan.frames[i + 1] ?? null;
      break;
    }
  }

  const localT = frame.durationMs > 0 ? clamp01((clamped - frame.startMs) / frame.durationMs) : 0;
  // Blend last 35% of each phoneme smoothly into the next viseme
  const blend = nextFrame && localT > 0.65 ? (localT - 0.65) / 0.35 : 0;
  const targetMorph = nextFrame ? nextFrame.morph : createIdleFaceMorph();

  const morph: BeFaceMorph = {
    lipOpen01: lerp(frame.morph.lipOpen01, targetMorph.lipOpen01, blend),
    lipWidth01: lerp(frame.morph.lipWidth01, targetMorph.lipWidth01, blend),
    lipRound01: lerp(frame.morph.lipRound01, targetMorph.lipRound01, blend),
    jawDrop01: lerp(frame.morph.jawDrop01, targetMorph.jawDrop01, blend),
    browLift01: lerp(frame.morph.browLift01, targetMorph.browLift01, blend),
    cheekPuff01: lerp(frame.morph.cheekPuff01, targetMorph.cheekPuff01, blend),
    earPulse01: lerp(frame.morph.earPulse01, targetMorph.earPulse01, blend),
    headNodRad: lerp(frame.morph.headNodRad, targetMorph.headNodRad, blend),
  };

  return {
    active: true,
    progress01,
    elapsedMs: clamped,
    totalDurationMs: plan.totalDurationMs,
    captionFull: plan.cleanText,
    words: plan.words,
    activeWordIndex: frame.wordIndex,
    activeWord: frame.word,
    phoneme: frame.symbol,
    viseme: frame.viseme,
    f1Hz: frame.f1Hz,
    f2Hz: frame.f2Hz,
    energyQ16: frame.energyQ16,
    morph,
    persona: plan.persona,
    organTag: plan.organTag,
  };
}

/**
 * Browser Web Audio formant synthesizer representing native ebbe_voice (0x9E3F).
 * Safe to instantiate in Node (no-ops cleanly if AudioContext is absent).
 */
export class EbbeWebAudioBridge {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;
  private activeNodes: AudioNode[] = [];

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return null;
      try {
        this.ctx = new AudioCtor();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 0.22;
        this.masterGain.connect(this.ctx.destination);
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        // Autoplay restriction ignored cleanly — caption & face remain synced
      });
    }
    return this.ctx;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.22, now, 0.015);
    }
    if (muted) {
      this.stop();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public stop(): void {
    for (const node of this.activeNodes) {
      try {
        if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
          (node as OscillatorNode).stop();
        }
        node.disconnect();
      } catch {
        // Already stopped/disconnected
      }
    }
    this.activeNodes = [];
  }

  public playPlan(plan: SpeechPlan): void {
    this.stop();
    if (this.muted || plan.frames.length === 0) return;

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const profile = PERSONA_VOICE_PROFILES[plan.persona] ?? PERSONA_VOICE_PROFILES.diplomat;
    const t0 = ctx.currentTime + 0.02;
    const totalSec = plan.totalDurationMs / 1000;

    // Glottal pulse oscillator shaped by ebbe_personality
    const osc = ctx.createOscillator();
    osc.type = profile.waveType;
    const voiceEnv = ctx.createGain();
    voiceEnv.gain.setValueAtTime(0.0001, t0);

    // 3 parallel bandpass formant resonators (F1, F2, F3)
    const f1 = ctx.createBiquadFilter();
    f1.type = 'bandpass';
    f1.Q.value = 5.5;
    const f2 = ctx.createBiquadFilter();
    f2.type = 'bandpass';
    f2.Q.value = 7.5;
    const f3 = ctx.createBiquadFilter();
    f3.type = 'bandpass';
    f3.Q.value = 9.0;

    const g1 = ctx.createGain();
    g1.gain.value = 0.65 * profile.gainScale;
    const g2 = ctx.createGain();
    g2.gain.value = 0.42 * profile.gainScale;
    const g3 = ctx.createGain();
    g3.gain.value = 0.18 * profile.gainScale;

    osc.connect(f1);
    osc.connect(f2);
    osc.connect(f3);
    f1.connect(g1);
    f2.connect(g2);
    f3.connect(g3);
    g1.connect(voiceEnv);
    g2.connect(voiceEnv);
    g3.connect(voiceEnv);
    voiceEnv.connect(this.masterGain);

    // Short noise burst buffer for fricatives (S/Z/F/V/TH)
    const noiseBufLen = Math.max(256, Math.floor(ctx.sampleRate * 0.4));
    const noiseBuf = ctx.createBuffer(1, noiseBufLen, ctx.sampleRate);
    const noiseData = noiseBuf.getChannelData(0);
    for (let i = 0; i < noiseBufLen; i++) {
      // Deterministic PRNG for repeatable airgap synthesis
      noiseData[i] = Math.sin(i * 12.9898) * 43758.5453;
      noiseData[i] = (noiseData[i] - Math.floor(noiseData[i])) * 2 - 1;
    }
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuf;
    noiseSrc.loop = true;
    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'highpass';
    noiseFilter.frequency.value = 2200;
    const noiseEnv = ctx.createGain();
    noiseEnv.gain.setValueAtTime(0.0001, t0);

    noiseSrc.connect(noiseFilter);
    noiseFilter.connect(noiseEnv);
    noiseEnv.connect(this.masterGain);

    // Schedule phoneme-exact formant & amplitude automation
    for (const frame of plan.frames) {
      const ft = t0 + frame.startMs / 1000;
      const dur = Math.max(0.025, frame.durationMs / 1000);
      osc.frequency.setTargetAtTime(frame.f0Hz, ft, 0.015);
      f1.frequency.setTargetAtTime(frame.f1Hz, ft, 0.012);
      f2.frequency.setTargetAtTime(frame.f2Hz, ft, 0.012);
      f3.frequency.setTargetAtTime(frame.f3Hz, ft, 0.012);

      const vGain = frame.voiced ? Math.max(0.001, frame.amplitude01 * 0.45) : 0.0001;
      const nGain = frame.noiseGain > 0 ? Math.max(0.001, frame.noiseGain * 0.16 * profile.gainScale) : 0.0001;
      voiceEnv.gain.setTargetAtTime(vGain, ft, Math.min(0.015, dur * 0.25));
      noiseEnv.gain.setTargetAtTime(nGain, ft, 0.008);
    }

    const endSec = t0 + totalSec + 0.05;
    voiceEnv.gain.setTargetAtTime(0.0001, t0 + totalSec, 0.02);
    noiseEnv.gain.setTargetAtTime(0.0001, t0 + totalSec, 0.015);

    osc.start(t0);
    noiseSrc.start(t0);
    osc.stop(endSec);
    noiseSrc.stop(endSec);

    this.activeNodes = [osc, noiseSrc, f1, f2, f3, g1, g2, g3, voiceEnv, noiseFilter, noiseEnv];
  }
}

export function buildSpeechOverlayState(
  plan: SpeechPlan | null,
  elapsedMs: number,
  muted: boolean
): BeSpeechOverlayState {
  const snap = sampleSpeechState(plan, elapsedMs);
  const profile = PERSONA_VOICE_PROFILES[snap.persona] ?? PERSONA_VOICE_PROFILES.diplomat;
  return {
    ...snap,
    muted,
    speakerLabel: profile.label,
  };
}
