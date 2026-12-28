import assert from 'node:assert/strict';
import test from 'node:test';
import { createStandingWaveState, injectDraftText, phaseLockPinch } from './standingWave';
import {
  buildVolumetric4dForBe,
  buildVolumetric4dForHwa,
  deriveBeVoiceMetrics,
  evaluateTriadFaceRayBuffer,
  project4dTo25d,
  projectHypervolume25d,
} from './volumetric4d';
import {
  classifyHwaArchetype,
  createDesktopHwaForgeState,
  createInitialHwaForgeState,
  dispatchHwaIoEvent,
  ensureBeEntityHwa,
  runFb0HwaSelfTest,
} from './fb0HwaForge';
import { processFb0ConsoleInput } from './minGgufSet';

test('project4dTo25d produces finite 2.5D+t coordinates with parallax and w-slice', () => {
  const p = project4dTo25d({ x: 1, y: -1, z: 0.5, w: 0.8 }, 0.3, 0.2, 0.1);
  assert.ok(Number.isFinite(p.x));
  assert.ok(Number.isFinite(p.y));
  assert.ok(Number.isFinite(p.depthZ));
  assert.ok(Number.isFinite(p.sliceW));
  assert.ok(p.scale > 0);
  assert.ok(p.alpha >= 0 && p.alpha <= 1);
  assert.notEqual(p.parallaxX, 0);
});

test('Be <> and HWA volumetric 4D descriptors are strictly non-critical-path 2.5D+t', () => {
  const wave = createStandingWaveState();
  const beDesc = buildVolumetric4dForBe(wave, 12, { yaw: 0.25, sliceW: -0.3 });
  assert.equal(beDesc.entityKind, 'be');
  assert.equal(beDesc.criticalPath, false);
  assert.equal(beDesc.ban3Bounded, true);
  assert.equal(beDesc.projectionMode, '2.5d+t');

  const hwaDesc = buildVolumetric4dForHwa({
    symbolName: 'HOLON_HWA__PAINT',
    slot: 1,
    additiveDepth: 1,
    stackSize: 4,
    energyQ16: 0x00003000,
    tickCount: 7,
    wave,
    tick: 12,
  });
  assert.equal(hwaDesc.entityKind, 'hwa');
  assert.equal(hwaDesc.criticalPath, false);
  assert.equal(hwaDesc.ban3Bounded, true);
  assert.equal(hwaDesc.projectionMode, '2.5d+t');

  const box = projectHypervolume25d(beDesc, 120, 120, 32);
  assert.equal(box.corners.length, 16);
  assert.equal(box.edges.length, 32);
  assert.ok(box.layers.length >= 2);
});

test('deriveBeVoiceMetrics tracks Standing-Wave Converse listening, thinking, and vocalizing states', () => {
  const wave = createStandingWaveState();
  const idleMetrics = deriveBeVoiceMetrics(wave, 'listening');
  assert.equal(idleMetrics.state, 'listening');
  assert.equal(idleMetrics.freqBands8.length, 8);

  injectDraftText(wave, 'hello world from standing wave', 0x00002000);
  const thinkMetrics = deriveBeVoiceMetrics(wave);
  assert.ok(
    thinkMetrics.state === 'thinking' || thinkMetrics.lipOpen01 > idleMetrics.lipOpen01,
    `expected thinking/active wave, got state=${thinkMetrics.state} lip=${thinkMetrics.lipOpen01}`
  );

  phaseLockPinch(wave, 'hello world from standing wave', 'DIPLOMAT', 'TERRA');
  const vocalMetrics = deriveBeVoiceMetrics(wave);
  assert.equal(vocalMetrics.phaseLocked, true);
  assert.ok(vocalMetrics.state === 'vocalizing' || vocalMetrics.state === 'phase_locked');
});

test('evaluateTriadFaceRayBuffer writes opaque shaded RGBA pixels', () => {
  const rw = 32;
  const rh = 24;
  const buf = new Uint8ClampedArray(rw * rh * 4);
  evaluateTriadFaceRayBuffer(buf, rw, rh, {
    lipOpen01: 0.55,
    dualityPhase01: 0.4,
    phase: 0.2,
    yaw: -0.2,
    sliceW: 0.15,
    think01: 0.7,
    voiceState: 'thinking',
  });
  let nonBgPixels = 0;
  for (let i = 0; i < rw * rh; i++) {
    const idx = i * 4;
    assert.equal(buf[idx + 3], 255);
    if (buf[idx] > 20 || buf[idx + 1] > 30 || buf[idx + 2] > 30) {
      nonBgPixels += 1;
    }
  }
  assert.ok(nonBgPixels > 40, `expected face silhouette pixels, got ${nonBgPixels}`);
});

test('be_entity classifies, mounts on desktop /dev/fb0 within bounds, and handles 4D I/O events', () => {
  assert.equal(classifyHwaArchetype('Be <>').archetype, 'be_entity');
  assert.equal(classifyHwaArchetype('triad face replicant').archetype, 'be_entity');

  for (const bounds of [{ w: 1280, h: 780 }, { w: 390, h: 640 }]) {
    const forge = createDesktopHwaForgeState(bounds);
    const be = forge.hwas.find((h) => h.archetype === 'be_entity');
    assert.ok(be, `expected be_entity mounted for ${bounds.w}x${bounds.h}`);
    assert.equal(be.depth3.verified, true);
    assert.ok(be.x >= 0 && be.y >= 0 && be.x + be.w <= bounds.w && be.y + be.h <= bounds.h);
  }

  let forge = createDesktopHwaForgeState({ w: 1280, h: 780 });
  const beId = forge.hwas.find((h) => h.archetype === 'be_entity')!.id;
  const startYaw = forge.hwas.find((h) => h.id === beId)!.io.beYaw;

  forge = dispatchHwaIoEvent(forge, beId, { type: 'key_down', key: 'ArrowRight' }).state;
  assert.ok(forge.hwas.find((h) => h.id === beId)!.io.beYaw > startYaw);

  forge = dispatchHwaIoEvent(forge, beId, { type: 'wheel', deltaY: -100 }).state;
  assert.ok(forge.hwas.find((h) => h.id === beId)!.io.beSliceW > 0);

  forge = dispatchHwaIoEvent(forge, beId, { type: 'key_down', key: 'v' }).state;
  assert.equal(forge.hwas.find((h) => h.id === beId)!.io.beShowProjection, false);

  forge = dispatchHwaIoEvent(forge, beId, { type: 'key_down', key: 'g' }).state;
  assert.equal(forge.hwas.find((h) => h.id === beId)!.io.beNonCriticalEnabled, false);

  forge = dispatchHwaIoEvent(forge, beId, { type: 'pipeline_emit', text: 'TEST_VOCALIZE' }).state;
  assert.equal(forge.hwas.find((h) => h.id === beId)!.io.beVoiceState, 'vocalizing');
});

test('/be and /gfx console commands control Be <> and non-critical-path graphics cleanly', () => {
  const bounds = { w: 1280, h: 780 };
  const forge = createDesktopHwaForgeState(bounds);

  const beRes = processFb0ConsoleInput('/be', 'auto', forge, 0, { bounds });
  assert.match(beRes.reply, /Be <> active on \/dev\/fb0/);
  assert.ok(beRes.nextForge.hwas.some((h) => h.archetype === 'be_entity'));

  const gfxOff = processFb0ConsoleInput('/gfx off', 'auto', forge, 1, { bounds });
  assert.equal(gfxOff.requestedNcpGraphics, false);
  const gfxOn = processFb0ConsoleInput('/gfx on', 'auto', forge, 2, { bounds });
  assert.equal(gfxOn.requestedNcpGraphics, true);

  const respawned = ensureBeEntityHwa(
    { ...forge, hwas: forge.hwas.filter((h) => h.archetype !== 'be_entity') },
    bounds
  );
  assert.ok(respawned.hwas.some((h) => h.archetype === 'be_entity'));
});

test('runFb0HwaSelfTest includes passing hwa_volumetric_4d check', () => {
  const forge = createInitialHwaForgeState();
  const report = runFb0HwaSelfTest(forge);
  const volCheck = report.checks.find((c) => c.name === 'hwa_volumetric_4d');
  assert.ok(volCheck, 'expected hwa_volumetric_4d check');
  assert.equal(volCheck.passed, true);
  assert.equal(report.allPassed, true);
});
