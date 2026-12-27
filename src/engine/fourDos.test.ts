import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PERS16_DEFAULT_BITS,
  Q16_BAN3,
  Q16_UNITY,
  ban3BallCorrect,
  ban3Clamp,
  createBan3Mlp,
  createMotionFrame,
  createPers16,
  createQuadbit,
  createVqcState,
  fourDosSelfTest,
  gateCX4,
  gateH4,
  gateRZ4,
  getPersNibble,
  isMotionValid,
  measure4,
  mlpAllWeightsInsideBan3,
  mlpTrainStep,
  mutatePersLearned,
  persAdmissionScore,
  q16MmToSteps,
  runBan3AirgapAudit,
  runBitFlip3Qec,
  runPhaseFlip3Qec,
  runShor9Qec,
  runSteane7Qec,
  vqcStep,
} from './fourDosCore';
import {
  BUNDLE_MANIFEST_LAYERS,
  BUNDLE_MANIFEST_TOTAL,
  CODEGEN_LANGUAGES,
  MAGIC_HQ6T,
  NOTEPAD_PARITY_ITEMS,
  QT6_PARITY_WIDGETS,
  QT6_ROLE_DAG,
  TAG_HOLON_QT6_T,
  absorbHolonPeer,
  collapseHwaMesh,
  covalentAmSelfCheck,
  createAutopoieticUniverse,
  createEnclaveState,
  createHolonMesh,
  createHwaMesh,
  createLifeDayState,
  createSelfClosureKernel,
  emitCqnlSource,
  emitWasmBinaryAdd,
  enclaveExtendPcr,
  enclaveSeal,
  enclaveUnseal,
  evaluateEpocHazard,
  extendClosureSelf,
  importSourceToCqnlIr,
  minstrelProject,
  mutateClosureOrgan,
  pushHwaMeshEntry,
  renderRay4Frame,
  renderSwRastFrame,
  runWasmAddPrimitives,
  scribeObserve,
  seedAutopoieticPlanet,
  setHolonModel,
  spawnHolonNode,
  tickHolonMesh,
} from './fourDosOrgans';

test('4dOS core selftest, BAN3 clamp, Q16 steps, and MotionFrame XOR checksum', () => {
  assert.equal(fourDosSelfTest(), true);
  assert.equal(ban3Clamp(0x8000), Q16_BAN3);
  assert.equal(ban3Clamp(-0x8000), -Q16_BAN3);
  assert.equal(q16MmToSteps(Q16_UNITY, 80), 80);

  const f = createMotionFrame(0x1000, -0x2000, 0x9999, 0x4000);
  assert.equal(f.z, Q16_BAN3);
  assert.equal(isMotionValid(f), true);
  assert.equal(isMotionValid({ ...f, checksum: f.checksum ^ 0xff }), false);
});

test('Quadbit gates (H4, RZ4, CX4, MEASURE4) and QEC codes recover cleanly', () => {
  let q = createQuadbit(0);
  q = gateH4(q);
  for (const a of q.amp) {
    assert.ok(Math.abs(a) <= Q16_BAN3);
  }
  q = gateRZ4(q, 0x2000);
  const { target } = gateCX4(createQuadbit(1), createQuadbit(0));
  assert.equal(target.amp[1], Q16_BAN3);

  const m = measure4(q, 0x12345678);
  assert.ok(['|0⟩', '|1⟩', '|U⟩', '|X⟩'].includes(m.basis));

  const overflow = { ...createQuadbit(0), amp: [0x9000, 0, -0x9000, 0] as [number, number, number, number] };
  const fixed = ban3BallCorrect(overflow);
  assert.equal(fixed.violated, true);
  assert.equal(fixed.violations, 2);
  assert.ok(fixed.maxAfter <= Q16_BAN3);

  assert.equal(runBitFlip3Qec(1, 0).corrected, true);
  assert.equal(runBitFlip3Qec(0, 2).corrected, true);
  assert.equal(runPhaseFlip3Qec(1, 1).corrected, true);
  assert.equal(runShor9Qec(7).corrected, true);
  for (let i = 0; i < 7; i++) {
    assert.equal(runSteane7Qec(i).corrected, true);
  }
});

test('PERS16, BAN3 MLP 4->8->2, and VQC remain strictly BAN3-bounded', () => {
  const p0 = createPers16();
  assert.equal(p0.bits, PERS16_DEFAULT_BITS);
  const p1 = mutatePersLearned(p0, 0x4000);
  assert.ok(getPersNibble(p1, 'rigor') >= getPersNibble(p0, 'rigor'));
  assert.ok(Math.abs(persAdmissionScore(p1)) <= Q16_BAN3);

  let mlp = createBan3Mlp();
  const x: [number, number, number, number] = [0x2000, -0x1800, 0x1000, 0x2800];
  const target: [number, number] = [0x3000, -0x2000];
  for (let i = 0; i < 48; i++) {
    mlp = mlpTrainStep(mlp, x, target).next;
  }
  assert.equal(mlp.stepCount, 48);
  assert.equal(mlpAllWeightsInsideBan3(mlp), true);
  assert.ok(mlp.lossHistory[mlp.lossHistory.length - 1] <= Q16_BAN3);

  let vqc = createVqcState();
  vqc = vqcStep(vqc, 'shift');
  vqc = vqcStep(vqc, 'analytic');
  assert.equal(vqc.steps, 2);
  assert.ok(Math.abs(vqc.lastEnergyQ16) <= Q16_BAN3);
});

test('HolonMesh<T>, RoleDag, HwaMesh, Notepad parity, and Qt6 widget surface', () => {
  assert.ok(QT6_PARITY_WIDGETS.length >= 40);
  assert.equal(QT6_ROLE_DAG.length, 7);

  let mesh = createHolonMesh();
  assert.equal(mesh.nodes[0].magic, MAGIC_HQ6T);
  assert.equal(mesh.nodes[0].tag, TAG_HOLON_QT6_T);
  mesh = spawnHolonNode(mesh, 'Qt<i32> Gamma');
  mesh = setHolonModel(mesh, mesh.nodes[2].id, 'WAVE_LOCK');
  mesh = tickHolonMesh(mesh);
  mesh = absorbHolonPeer(mesh, mesh.nodes[0].id, mesh.nodes[2].id);
  assert.equal(mesh.nodes.length, 3);
  assert.equal(mesh.meshTicks, 1);
  assert.equal(mesh.absorbedLinks, 2);

  let hwa = createHwaMesh();
  const d0 = hwa.collapsedDigest;
  hwa = pushHwaMeshEntry(hwa, 'AtomRuntime', 0x2200);
  hwa = collapseHwaMesh(hwa);
  assert.notEqual(hwa.collapsedDigest, d0);

  const presentCount = NOTEPAD_PARITY_ITEMS.filter((i) => i.present).length;
  assert.equal(presentCount, 13);
  assert.equal(NOTEPAD_PARITY_ITEMS.length, 15);
});

test('SelfClosureKernel blocks CoreIdentity & Scribe while allowing plastic organs', () => {
  const k0 = createSelfClosureKernel();
  assert.equal(k0.organs.length, 12);

  const rCore = mutateClosureOrgan(k0, 'CoreIdentity', 0x1000);
  assert.equal(rCore.allowed, false);
  const rScribe = mutateClosureOrgan(rCore.kernel, 'Scribe', 0x1000);
  assert.equal(rScribe.allowed, false);

  const rStorm = mutateClosureOrgan(rScribe.kernel, 'StormFuse', 0x0800);
  assert.equal(rStorm.allowed, true);
  assert.equal(rStorm.kernel.blockedAttempts, 2);

  const ext = extendClosureSelf(rStorm.kernel);
  assert.equal(ext.organs.length, 13);
});

test('12-language codegen, roundtrip IR, and freestanding WASM add_primitives(40,2) === 42', async () => {
  assert.equal(CODEGEN_LANGUAGES.length, 12);
  for (const lang of CODEGEN_LANGUAGES) {
    const src = emitCqnlSource(lang, 'ebbe_probe');
    const ir = importSourceToCqnlIr(lang, src);
    assert.equal(ir.roundtripOk, true, `roundtrip failed for ${lang}`);
  }

  const wasmBytes = emitWasmBinaryAdd();
  assert.equal(wasmBytes[0], 0x00);
  assert.equal(wasmBytes[1], 0x61);
  assert.equal(wasmBytes[2], 0x73);
  assert.equal(wasmBytes[3], 0x6d);
  const run = await runWasmAddPrimitives(40, 2);
  assert.equal(run.result, 42);
});

test('6NF ledger monotonicity, SecureEnclave PCR seal/unseal, Covalent AM, EPOC hazard gate', () => {
  let ld = createLifeDayState();
  ld = scribeObserve(ld, 'regression probe with soul', 3);
  const last = ld.entries[ld.entries.length - 1];
  assert.equal(last.epoch, 12);
  assert.equal(last.coercedMonotone, true);
  assert.ok(minstrelProject(ld, 'json').includes('"maxEpoch": 12'));

  let enc = createEnclaveState();
  enc = enclaveSeal(enc, 'EPOC_exascale', 'seal-payload');
  enc = enclaveUnseal(enc);
  assert.equal(enc.lastVerifyOk, true);
  enc = enclaveExtendPcr(enc, 0, 'tamper-event');
  enc = enclaveUnseal(enc);
  assert.equal(enc.lastVerifyOk, false);

  const cam = covalentAmSelfCheck();
  assert.equal(cam.axiomOneEqOne, true);
  assert.equal(cam.ratOk, true);

  assert.equal(evaluateEpocHazard('EPOC', false).valid, true);
  assert.equal(evaluateEpocHazard('POSIX_HOST', false).valid, false);
  assert.equal(evaluateEpocHazard('POSIX_HOST', true, 6).valid, true);

  const uni = seedAutopoieticPlanet(createAutopoieticUniverse(), 'titan-ban3');
  assert.equal(uni.planets.length, 3);
});

test('SwRast, Ray4, bundle manifest sum, and full BAN3/Airgap audit', () => {
  const sw = renderSwRastFrame(48, 36, 0.4);
  assert.equal(sw.length, 48 * 36 * 4);
  const r4 = renderRay4Frame(48, 36, 0.0);
  const center = (18 * 48 + 24) * 4;
  // Center pixel hits hypersphere surface (brighter than #070a12 bg)
  assert.ok(r4[center + 2] > 20);

  const sumLayers = BUNDLE_MANIFEST_LAYERS.reduce((s, l) => s + l.skippedFiles, 0);
  assert.equal(sumLayers, BUNDLE_MANIFEST_TOTAL);

  const audit = runBan3AirgapAudit();
  assert.ok(audit.every((row) => row.ok));
});
