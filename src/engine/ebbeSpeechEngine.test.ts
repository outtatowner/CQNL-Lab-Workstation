import assert from 'node:assert/strict';
import test from 'node:test';
import { Q16_BAN3 } from './cqnlMath';
import {
  EBBE_SPEECH_ORGANS,
  EbbeWebAudioBridge,
  PERSONA_VOICE_PROFILES,
  buildSpeechOverlayState,
  compileSpeechPlan,
  sampleSpeechState,
} from './ebbeSpeechEngine';
import { evaluateTriadFaceRayBuffer } from './volumetric4d';
import { createDesktopHwaForgeState, dispatchHwaIoEvent } from './fb0HwaForge';
import { processFb0ConsoleInput } from './minGgufSet';

test('ebbeSpeechEngine maps native ebbe organs and compiles BAN3-bounded formant plans', () => {
  assert.equal(EBBE_SPEECH_ORGANS.voice.name, 'ebbe_voice');
  assert.equal(EBBE_SPEECH_ORGANS.voice.hexId, 0x9e3f);
  assert.equal(EBBE_SPEECH_ORGANS.face.hexId, 0x9e3b);
  assert.equal(EBBE_SPEECH_ORGANS.be.hexId, 0x9e52);

  const dipPlan = compileSpeechPlan('Hello world! How are you?', 'diplomat');
  const engPlan = compileSpeechPlan('Hello world! How are you?', 'engineer');

  assert.ok(dipPlan.frames.length > 8);
  assert.ok(dipPlan.totalDurationMs > 400);
  assert.ok(dipPlan.words.length === 5);
  assert.ok(PERSONA_VOICE_PROFILES.diplomat.baseF0Hz !== PERSONA_VOICE_PROFILES.engineer.baseF0Hz);
  assert.ok(engPlan.totalDurationMs < dipPlan.totalDurationMs);

  for (const frame of dipPlan.frames) {
    assert.ok(Math.abs(frame.energyQ16) <= Q16_BAN3);
    assert.ok(frame.morph.lipOpen01 >= 0 && frame.morph.lipOpen01 <= 1);
    assert.ok(frame.morph.lipWidth01 >= 0 && frame.morph.lipWidth01 <= 1);
    assert.ok(frame.morph.lipRound01 >= 0 && frame.morph.lipRound01 <= 1);
    assert.ok(frame.morph.jawDrop01 >= 0 && frame.morph.jawDrop01 <= 1);
  }
});

test('sampleSpeechState and buildSpeechOverlayState stay sync-interactive when muted', () => {
  const plan = compileSpeechPlan('Open vowel ah and round oo', 'diplomat');
  const mid = sampleSpeechState(plan, Math.floor(plan.totalDurationMs * 0.4));
  assert.equal(mid.active, true);
  assert.ok(mid.activeWordIndex >= 0 && mid.activeWord.length > 0);
  assert.ok(mid.progress01 > 0.1 && mid.progress01 < 0.9);

  const mutedOverlay = buildSpeechOverlayState(plan, Math.floor(plan.totalDurationMs * 0.4), true);
  assert.equal(mutedOverlay.muted, true);
  assert.equal(mutedOverlay.active, true);
  assert.equal(mutedOverlay.activeWord, mid.activeWord);
  assert.equal(mutedOverlay.captionFull, plan.cleanText);

  const done = sampleSpeechState(plan, plan.totalDurationMs + 250);
  assert.equal(done.active, false);
  assert.equal(done.progress01, 1);

  // Audio bridge no-ops cleanly in Node and tracks mute state
  const bridge = new EbbeWebAudioBridge();
  assert.equal(bridge.isMuted(), false);
  bridge.setMuted(true);
  assert.equal(bridge.isMuted(), true);
  bridge.playPlan(plan); // must not throw when muted / headless
  bridge.stop();
});

test('Triad Replicant Face visibly morphs pixels between closed rest and open AA / rounded OO phonemes', () => {
  const rw = 48;
  const rh = 36;
  const restBuf = new Uint8ClampedArray(rw * rh * 4);
  const openBuf = new Uint8ClampedArray(rw * rh * 4);
  const roundBuf = new Uint8ClampedArray(rw * rh * 4);

  evaluateTriadFaceRayBuffer(restBuf, rw, rh, {
    lipOpen01: 0.04,
    dualityPhase01: 0.5,
    phase: 0,
    yaw: 0,
    voiceState: 'listening',
    morph: {
      lipOpen01: 0.03,
      lipWidth01: 0.5,
      lipRound01: 0.02,
      jawDrop01: 0.0,
      browLift01: 0.05,
      cheekPuff01: 0.0,
      earPulse01: 0.05,
      headNodRad: 0,
    },
  });
  evaluateTriadFaceRayBuffer(openBuf, rw, rh, {
    lipOpen01: 0.92,
    dualityPhase01: 0.5,
    phase: 0,
    yaw: 0,
    voiceState: 'vocalizing',
    morph: {
      lipOpen01: 0.95,
      lipWidth01: 0.54,
      lipRound01: 0.14,
      jawDrop01: 0.92,
      browLift01: 0.35,
      cheekPuff01: 0.15,
      earPulse01: 0.95,
      headNodRad: 0.05,
    },
  });
  evaluateTriadFaceRayBuffer(roundBuf, rw, rh, {
    lipOpen01: 0.38,
    dualityPhase01: 0.5,
    phase: 0,
    yaw: 0,
    voiceState: 'vocalizing',
    morph: {
      lipOpen01: 0.38,
      lipWidth01: 0.22,
      lipRound01: 0.98,
      jawDrop01: 0.28,
      browLift01: 0.18,
      cheekPuff01: 0.42,
      earPulse01: 0.85,
      headNodRad: -0.04,
    },
  });

  const countDiff = (a: Uint8ClampedArray, b: Uint8ClampedArray) => {
    let diff = 0;
    for (let i = 0; i < rw * rh; i++) {
      const idx = i * 4;
      if (Math.abs(a[idx] - b[idx]) + Math.abs(a[idx + 1] - b[idx + 1]) + Math.abs(a[idx + 2] - b[idx + 2]) > 25) {
        diff += 1;
      }
    }
    return diff;
  };

  assert.ok(countDiff(restBuf, openBuf) > 35, 'expected distinct face morphism between rest and AA');
  assert.ok(countDiff(openBuf, roundBuf) > 25, 'expected distinct face morphism between AA and OO');
});

test('/speak, /mute, /unmute and Be <> M key keep caption & mute state synchronized', () => {
  const bounds = { w: 1280, h: 780 };
  let forge = createDesktopHwaForgeState(bounds);

  const speakRes = processFb0ConsoleInput('/speak Hello from Be', 'auto', forge, 0, { bounds });
  assert.equal(speakRes.requestedSpeechText, 'Hello from Be');
  const beAfterSpeak = speakRes.nextForge.hwas.find((h) => h.archetype === 'be_entity')!;
  assert.equal(beAfterSpeak.io.beVoiceState, 'vocalizing');
  assert.equal(beAfterSpeak.io.beCaptionText, 'Hello from Be');

  const muteRes = processFb0ConsoleInput('/mute', 'auto', speakRes.nextForge, 1, { bounds });
  assert.equal(muteRes.requestedSpeechMuted, true);
  assert.equal(muteRes.nextForge.hwas.find((h) => h.archetype === 'be_entity')!.io.beMuted, true);

  const unmuteRes = processFb0ConsoleInput('/unmute', 'auto', muteRes.nextForge, 2, { bounds });
  assert.equal(unmuteRes.requestedSpeechMuted, false);
  assert.equal(unmuteRes.nextForge.hwas.find((h) => h.archetype === 'be_entity')!.io.beMuted, false);

  forge = dispatchHwaIoEvent(unmuteRes.nextForge, beAfterSpeak.id, { type: 'key_down', key: 'm' }).state;
  assert.equal(forge.hwas.find((h) => h.archetype === 'be_entity')!.io.beMuted, true);
});
