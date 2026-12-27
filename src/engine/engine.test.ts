import test from 'node:test';
import assert from 'node:assert/strict';

import {
  Q16_BAN3,
  Q8_BAN3,
  q16ClampBan3,
  q8ClampBan3,
  rebuildQuire,
  createQuanta7,
  tickQuanta7,
  formatHex8,
} from './cqnlMath';
import {
  createStandingWaveState,
  injectDraftText,
  reflectFromHolon,
  stepWaveTick,
  phaseLockPinch,
  WAVE_N,
} from './standingWave';
import {
  classifyTensorOrgan,
  createDualHolonState,
  appendFrontalShard,
  runFullStormPass,
  annealCalcifyFrontalToInfinity,
} from './stormRedux';
import {
  HolonNetworkBus,
  crc32Mpeg2,
  quadbitTo16Qam,
  qam16ToQuadbit,
  q16CordicCircular,
  SCALE_4D4F_Q16,
} from './holonNetwork';
import {
  createCapabilities,
  tickCapabilities,
  setDomainEnabled,
} from './capabilities';

test('BAN3 clamping enforces exact Q16.16 and Q8.8 bounds', () => {
  assert.equal(q16ClampBan3(0x00010000), Q16_BAN3);
  assert.equal(q16ClampBan3(-0x00010000), -Q16_BAN3);
  assert.equal(q16ClampBan3(0x00003333), 0x00003333);

  assert.equal(q8ClampBan3(250), Q8_BAN3);
  assert.equal(q8ClampBan3(-250), -Q8_BAN3);
  assert.equal(q8ClampBan3(-42), -42);
});

test('Gauss-Kuzmin quire rebuild produces deterministic hash', () => {
  const q1 = rebuildQuire();
  const q2 = rebuildQuire();
  assert.equal(q1.stateHash, q2.stateHash);
  assert.equal(formatHex8(q1.stateHash).length, 8);
  assert.ok(q1.eAnchor > 0n);
  assert.ok(q1.piAnchor > q1.eAnchor);
});

test('Quanta7 derivative chain clamps anchor within BAN3', () => {
  const q0 = createQuanta7();
  const q1 = tickQuanta7(q0, 0x00020000, 0x00001000);
  assert.equal(q1.anchor, Q16_BAN3);
  assert.ok(q1.velocity > 0);
});

test('Standing wave cancels forward wave and stays inside BAN3', () => {
  const st = createStandingWaveState();
  const c1 = new Int16Array(512).fill(48);
  injectDraftText(st, 'phase lock test', 0x1234);
  reflectFromHolon(st, c1, 0xdeadbeef);
  stepWaveTick(st);

  for (let i = 0; i < WAVE_N; i++) {
    assert.ok(Math.abs(st.forwardWave[i]) <= Q16_BAN3);
    assert.ok(Math.abs(st.backwardWave[i]) <= Q16_BAN3);
    assert.ok(Math.abs(st.modelPureWave[i]) <= Q16_BAN3);
    assert.equal(
      st.modelPureWave[i],
      q16ClampBan3(st.backwardWave[i] - (st.forwardWave[i] >> 1))
    );
  }

  const ev = phaseLockPinch(st, 'hello holon', 'DIPLOMAT_SOVEREIGN', 'EBBE_PLANET_TERRA_OTTAWA');
  assert.equal(ev.id, 1);
  assert.equal(st.phaseLocked, true);
  assert.equal(st.pinchHistory.length, 1);
});

test('STORM tensor classifier separates vision, bias, and MoE sub-roles', () => {
  const lang = classifyTensorOrgan('blk.3.ffn_gate.weight');
  const vis = classifyTensorOrgan('v.blk.3.ffn_gate.weight');
  assert.equal(lang.layer, 3);
  assert.equal(vis.layer, 1003);
  assert.equal(vis.isVision, true);

  const w = classifyTensorOrgan('blk.1.attn_q.weight');
  const b = classifyTensorOrgan('blk.1.attn_q.bias');
  assert.equal(w.isBias, false);
  assert.equal(b.isBias, true);
  assert.notEqual(w.subRole, b.subRole);

  const moe = classifyTensorOrgan('blk.4.ffn_up_exps.weight');
  assert.equal(moe.moeKind, 'exps');
});

test('Dual-Holon protects frozen Infinity and enforces FrontalMaxRamMB', () => {
  const dh = createDualHolonState();
  const initialInfHash = dh.infinity.lastHash;

  dh.frontalMaxRamMB = 300;
  appendFrontalShard(dh, 128);
  assert.equal(dh.frontal.sizeMB, 256); // blocked by quota

  dh.frontalMaxRamMB = 0; // unlimited NVMe
  appendFrontalShard(dh, 128);
  assert.equal(dh.frontal.sizeMB, 384);
  assert.equal(dh.infinity.lastHash, initialInfHash);

  runFullStormPass(dh);
  assert.equal(dh.stormPasses, 1);
  assert.equal(dh.infinity.lastHash, initialInfHash);

  annealCalcifyFrontalToInfinity(dh, 64);
  assert.equal(dh.annealCount, 1);
  assert.equal(dh.infinity.mapping, 'RO');
  assert.notEqual(dh.infinity.lastHash, initialInfHash);
});

test('0x4D4F Holon Network round-trips QAM, enforces CRC-32, and stays idempotent', () => {
  for (let nib = 0; nib < 16; nib++) {
    const pt = quadbitTo16Qam(nib);
    assert.equal(qam16ToQuadbit(pt.iQ16, pt.qQ16), nib);
  }

  const sc = q16CordicCircular(0);
  assert.ok(sc.cosQ16 > 0x00009000);
  assert.ok(Math.abs(sc.sinQ16) < 0x00000400);

  const sample = new Uint8Array([0x47, 0x0d, 0x4f, 0x10]);
  assert.notEqual(crc32Mpeg2(sample), 0);

  const bus = new HolonNetworkBus();
  const ev1 = bus.projectSporeOverDefaultNet(SCALE_4D4F_Q16);
  assert.equal(ev1.verdict, 'VALID_STEPPED');
  assert.equal(bus.bofhRegs[0], bus.pfyRegs[0]);

  const ev2 = bus.projectSporeOverDefaultNet(SCALE_4D4F_Q16, { repeatCarousel: true });
  assert.equal(ev2.verdict, 'IDEMPOTENT_NOP');

  const r0BeforeNoise = bus.pfyRegs[0];
  const ev3 = bus.projectSporeOverDefaultNet(SCALE_4D4F_Q16, { injectBitNoise: true });
  assert.equal(ev3.verdict, 'NOISE_DROPPED');
  assert.equal(bus.pfyRegs[0], r0BeforeNoise);
});

test('Capability registry loads 128 ebbe_* organs and ticks cleanly within BAN3', () => {
  const caps = createCapabilities();
  assert.equal(caps.length, 128);
  const ticked = tickCapabilities(caps, 0x00004000);
  const core = ticked.find((c) => c.id === 'ebbe_core');
  assert.ok(core && core.ticks === 1 && Math.abs(core.energyQ16) <= Q16_BAN3);

  const toggled = setDomainEnabled(caps, 'verify', true);
  assert.ok(toggled.filter((c) => c.domain === 'verify').every((c) => c.enabled));
});
