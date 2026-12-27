import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  BE100_AXIS_VOXEL_3D,
  BE100_GENESIS_CRC,
  BE100_Q16_BAN3,
  BE100_Q16_INF,
  BE100_Q16_ONE,
  be100Crc32,
  be100FromCenti,
  commit6nfFact,
  createExoscaleGovernor,
  createHoloDbState,
  createSienkiewiczJet,
  encodeMorton3D,
  liftSensorsTo4DPose,
  readForwardSpine,
  readInvertedHead,
  runCrashRecoverySimulation,
  seedDefaultHoloDb,
  stepExoscaleGovernor,
  stepSienkiewiczJet,
} from './be100HoloDb.ts';
import {
  createBe200FrontierState,
  createInterposerProvingGround,
  interposerRowEnergy,
  runInterposerProvingDemo,
  stepBe200Frontier,
} from './be100Interposer.ts';
import {
  CIRA_HEAVY_SEED_MAGIC,
  CIRA_STEWARD_TAG,
  COO_DRUM_BIAS_LOCK,
  MESDAG_IDE_DMA_STROBE,
  MESDAG_SYNC_LOCK,
  PANSPERMIA_NET_MAGIC,
  cadTechGlobalHolds,
  computeArchCompatMatrix,
  covalentCrystallize,
  covalentMelt,
  covalentNucleate,
  covalentReleaseVoid,
  covalentThermoTick,
  covalentTotalInfo,
  createCadTechGlobal,
  createCovalentThermo,
  createVernonMatrix,
  evaluateCiraMeshClaim,
  mcmartinFlashSwitch,
  mesdagCarouselStep,
  mesdagFecHeal44,
  packPanspermiaFrame,
  runThermoGradSweep,
  stepL5BarterFsm,
  wieczorekCooDispatch,
  wieczorekSieve5of6,
} from './be100Subsystems.ts';

test('CRC32 IEEE & Castagnoli standard test vectors', () => {
  const bytes = new TextEncoder().encode('123456789');
  assert.equal(be100Crc32(bytes, 0, 'ieee'), 0xcbf43926);
  assert.equal(be100Crc32(bytes, 0, 'castagnoli'), 0xe3069283);
});

test('HoloDB 6NF commit, forward spine, inverted index, and Morton3D', () => {
  const db = createHoloDbState();
  seedDefaultHoloDb(db);
  assert.equal(db.commitCount, 8);
  assert.equal(db.rejectCount, 0);
  const res = commit6nfFact(db, {
    kHolon: 0x0109,
    axisId: BE100_AXIS_VOXEL_3D,
    opcode: 3,
    valQ16: 0x1234,
    lambdaStart: 0x00d50000,
    lambdaEnd: BE100_Q16_INF,
    sourceId: 0xca170009,
  });
  assert.equal(res.committed, true);
  assert.ok(res.dVQ16 <= 0);
  assert.equal(readForwardSpine(db, 0x0109, BE100_AXIS_VOXEL_3D), 0x1234);
  assert.equal(readInvertedHead(db, BE100_AXIS_VOXEL_3D, 0x1234), 0x0109);
  assert.ok(encodeMorton3D(0x1000, -0x2000, 0x0500) >= 0);
  assert.notEqual(db.slots[0].currSlotCrc32, BE100_GENESIS_CRC);
});

test('HoloDB crash recovery detects fault injection and rescues DMA-shifted frames', () => {
  const { report } = runCrashRecoverySimulation();
  assert.equal(report.palindromeHits, 8);
  assert.equal(report.crc32VerifiedFrames, 7);
  assert.equal(report.unalignedFramesRescued, 2);
  assert.equal(report.corruptedFramesDropped, 1);
  assert.equal(report.causalChainLength, 5);
  assert.equal(report.bitExactMatch, true);
  assert.equal(report.recoveredRootCrc32, report.pristineSlot5Crc32);
});

test('4D-Only lift, Exoscale governor P-state lifecycle, and Sienkiewicz 5-order bounds', () => {
  const pose = liftSensorsTo4DPose(
    [0x2000, 0x3000, 0x4000, 0x1000, 0x0800, 0x0400, 0x0200, 0x0100],
    0x5000
  );
  assert.ok(Math.abs(pose.xQ16) <= BE100_Q16_BAN3);
  assert.ok(Math.abs(pose.yQ16) <= BE100_Q16_BAN3);
  assert.ok(Math.abs(pose.zQ16) <= BE100_Q16_BAN3);
  assert.ok(Math.abs(pose.wQ16) <= BE100_Q16_BAN3);

  const gov = createExoscaleGovernor(42);
  assert.equal(stepExoscaleGovernor(gov, 16, 48), 'EXOSCALE_BURST');
  // 78C enables thermal gamma 0.50: 16 -> 8 (still EXOSCALE_BURST) -> 4 (ACTIVE_60HZ)
  assert.equal(stepExoscaleGovernor(gov, 0, 78), 'EXOSCALE_BURST');
  assert.equal(gov.effectiveGammaQ16, 0x00008000);
  assert.equal(stepExoscaleGovernor(gov, 0, 78), 'ACTIVE_60HZ');
  assert.equal(stepExoscaleGovernor(gov, 0, 92), 'THERMAL_CLAMP');
  let p = gov.pstate;
  for (let i = 0; i < 220; i++) p = stepExoscaleGovernor(gov, 0, 42);
  assert.equal(p, 'DEEP_HALT');

  const jet = createSienkiewiczJet();
  stepSienkiewiczJet(jet, 0x7000);
  stepSienkiewiczJet(jet, -0x7000);
  assert.ok(Math.abs(jet.velocity) <= 0x3800);
  assert.ok(Math.abs(jet.accel) <= 0x1c00);
  assert.ok(Math.abs(jet.jerk) <= 0x0e00);
  assert.ok(Math.abs(jet.snap) <= 0x0700);
  assert.ok(jet.slewClamps >= 1);
});

test('Interposer FunnyFarm proving ground & Be-2.0.0 8-specialist runtime', () => {
  const ip = createInterposerProvingGround();
  const initialW2 = interposerRowEnergy(ip, 2);
  const res = runInterposerProvingDemo(ip, 40);
  assert.equal(res.admittedBySieve[5], false);
  assert.ok(ip.sieveMaskedCount >= 6);
  assert.equal(ip.promotionsCount, 46);
  assert.notEqual(interposerRowEnergy(ip, 2), initialW2);
  assert.equal(res.selectedActionIdx, 2);

  const rt = createBe200FrontierState();
  assert.equal(rt.specialists.length, 8);
  assert.equal(rt.cobol, 0);
  assert.equal(rt.fortran, 0);
  assert.equal(rt.fpuOracle, 0);
  for (let i = 0; i < 12; i++) stepBe200Frontier(rt);
  assert.ok(Math.abs(rt.meshCoherenceQ16) <= BE100_Q16_BAN3);
  assert.equal(rt.ticks, 12);
});

test('McMartin LUT, Mesdag carousel 65536 wrap + FEC heal, Wieczorek 5/6 sieve', () => {
  assert.equal(mcmartinFlashSwitch(0x0, 0x1234), 0x1234);
  assert.equal(mcmartinFlashSwitch(0x1, 0x1234), 0x1235);
  assert.equal(mcmartinFlashSwitch(0xa, 0x00ff), 0xff00);
  assert.equal(mcmartinFlashSwitch(0xe, 0x1111), 0x7fff);
  assert.equal(mcmartinFlashSwitch(0xf, 0x1111), 0x8000);

  let q = 0x123400n;
  const startLba = Number((q >> 4n) & 0xffffn);
  const held = mesdagCarouselStep(q, 0xaaabn, 0, 0);
  assert.equal(held.quire, q);
  let wraps = 0;
  for (let i = 0; i < 65536; i++) {
    const step = mesdagCarouselStep(q, 0x101n, 0, MESDAG_SYNC_LOCK | MESDAG_IDE_DMA_STROBE);
    q = step.quire;
    if (step.wrapped) wraps++;
  }
  assert.equal(wraps, 1);
  assert.equal(Number((q >> 4n) & 0xffffn), startLba);

  const clean = 0x0abc1234567n;
  let fold = clean ^ (clean >> 22n);
  fold ^= fold >> 11n;
  const syn = Number((fold ^ (fold >> 6n)) & 0x3fn);
  const unchanged = mesdagFecHeal44(clean, syn);
  assert.equal(unchanged.healed, clean);
  assert.equal(unchanged.flippedBit, 0);
  const flipped = mesdagFecHeal44(clean, syn ^ 8);
  assert.equal(flipped.flippedBit, 8);
  assert.equal(flipped.healed, clean ^ (1n << 7n));

  const drum = 0xfffffffffffn;
  const seed = (drum << 20n) | (3n << 4n);
  const draw = (1n << 0n) | (1n << 2n) | (1n << 4n) | (1n << 1n) | (1n << 3n) | (1n << 5n);
  const ok = wieczorekSieve5of6(seed, draw, 0n);
  assert.equal(ok.ok, true);
  assert.equal(ok.oddCount, 3);
  assert.equal(wieczorekSieve5of6(seed, draw, draw).ok, false);
  assert.equal(wieczorekSieve5of6(seed, 0x1fn, 0n).ok, false);
  const locked = wieczorekCooDispatch(seed, COO_DRUM_BIAS_LOCK, 0);
  assert.equal((locked >> 20n) & 0x1fn, 0n);
});

test('CAD.tech seal, CIRA/GNU mesh gate, Panspermia 44B, Covalent Axiom I', () => {
  const g = createCadTechGlobal();
  assert.equal(cadTechGlobalHolds(g), true);
  g.ieee754Forbidden = false;
  assert.equal(cadTechGlobalHolds(g), false);

  assert.equal(
    evaluateCiraMeshClaim({
      heavySeed: CIRA_HEAVY_SEED_MAGIC,
      stewardTag: CIRA_STEWARD_TAG,
      peerWeightQ16: BE100_Q16_BAN3,
      requestsMesh: true,
    }),
    'ADMIT_MESH'
  );
  assert.equal(
    evaluateCiraMeshClaim({
      heavySeed: CIRA_HEAVY_SEED_MAGIC,
      stewardTag: 0,
      peerWeightQ16: 0x1000,
      requestsMesh: true,
    }),
    'SPINOFF_INDEPENDENCE'
  );
  assert.equal(
    evaluateCiraMeshClaim({
      heavySeed: CIRA_HEAVY_SEED_MAGIC,
      stewardTag: CIRA_STEWARD_TAG,
      peerWeightQ16: BE100_Q16_BAN3 + 1,
      requestsMesh: true,
    }),
    'REJECT_BAN3'
  );

  const frame = packPanspermiaFrame(7);
  assert.equal(frame.magic, PANSPERMIA_NET_MAGIC);
  assert.equal(frame.phase, 'SOLID_MESH');
  assert.equal(frame.seq, 7);

  const th = createCovalentThermo();
  assert.equal(covalentNucleate(th, 0x00010000), true);
  assert.equal(covalentCrystallize(th, 0x00008000), true);
  assert.equal(covalentMelt(th, 0x00002000), true);
  assert.equal(covalentReleaseVoid(th, 0x00001000), true);
  covalentThermoTick(th, 0x00020000, 0x00010000, 0x00004000, BE100_Q16_ONE);
  assert.equal(covalentTotalInfo(th), th.initialTotal);
});

test('L5 Polyglot FSM, Vernon 120-Bay matrix, Thermo-Grad sweep, Arch Compat Matrix', () => {
  const kotek = stepL5BarterFsm({
    state: 'IDLE',
    nuOutQ16: BE100_Q16_ONE,
    valenceOutQ16: BE100_Q16_ONE,
    nuInQ16: BE100_Q16_ONE,
    valenceInQ16: BE100_Q16_ONE,
    yieldQ16: 2 << 16,
    impulseQ16: 500 << 16,
  });
  assert.equal(kotek.nextState, 'ABORT');
  assert.equal(kotek.conceptKey, 'KOTEK');

  const deficit = stepL5BarterFsm({
    state: 'PROPOSE',
    nuOutQ16: be100FromCenti(200),
    valenceOutQ16: be100FromCenti(100),
    nuInQ16: be100FromCenti(100),
    valenceInQ16: be100FromCenti(100),
    yieldQ16: 0,
    impulseQ16: 0,
  });
  assert.equal(deficit.conceptKey, 'DEFICIT');

  const ok = stepL5BarterFsm({
    state: 'ESCROW',
    nuOutQ16: be100FromCenti(200),
    valenceOutQ16: be100FromCenti(150),
    nuInQ16: be100FromCenti(300),
    valenceInQ16: be100FromCenti(100),
    yieldQ16: 10 << 16,
    impulseQ16: 1 << 16,
  });
  assert.equal(ok.nextState, 'DUAL_CRC');
  assert.equal(ok.conceptKey, 'BALANCED');

  const vm = createVernonMatrix();
  assert.equal(vm.bays.length, 120);
  assert.equal(vm.lastCommittedFacts, 3);
  assert.equal(vm.lastIdempotentSkips, 117);
  assert.equal(vm.lowStockBays, 1);

  const sweep = runThermoGradSweep();
  assert.equal(sweep.length, 15);
  assert.ok(sweep.some((r) => r.kitStatus === 'ARMED' || r.kitStatus === 'DEPLOY_FB0'));

  const mat = computeArchCompatMatrix();
  assert.equal(mat.length, 8);
  assert.ok(mat.find((r) => r.arch === 'CUDA-H100')!.fullCount >= 6);
  assert.ok(mat.find((r) => r.arch === 'PIC16F')!.fullCount >= 2);
});
