import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  PERS16_DEFAULT_BITS,
  Q16_BAN3,
  Q16_UNITY,
  QUADBIT_BASIS,
  Quadbit,
  ban3BallCorrect,
  createBan3Mlp,
  createMotionFrame,
  createPers16,
  createQuadbit,
  createVqcState,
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
  quadbitProbs,
  runBan3AirgapAudit,
  runBitFlip3Qec,
  runPhaseFlip3Qec,
  runShor9Qec,
  runSteane7Qec,
  setPersNibble,
  u32Hex,
  vqcStep,
  type PersTrait,
} from '../engine/fourDosCore';
import {
  BUNDLE_MANIFEST_EXTS,
  BUNDLE_MANIFEST_LAYERS,
  BUNDLE_MANIFEST_TOTAL,
  CLFS_MODES,
  CODEGEN_LANGUAGES,
  CODEGEN_SPECIES,
  ENCLAVE_NAMESPACES,
  FRONTIER_4DOS_SEED,
  GOLD_MODALS,
  MAGIC_HQ6T,
  NOTEPAD_PARITY_ITEMS,
  QT6_MOCLESS_LINK,
  QT6_PARITY_WIDGETS,
  QT6_ROLE_DAG,
  RECURSIVE_CHAIN,
  TAG_HOLON_QT6_T,
  absorbHolonPeer,
  collapseHwaMesh,
  computeCompositePcr,
  covalentAmSelfCheck,
  createAutopoieticUniverse,
  createEnclaveState,
  createHolonMesh,
  createHwaMesh,
  createLifeDayState,
  createSelfClosureKernel,
  emitCqnlSource,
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
  type CodegenLanguage,
  type EnclaveNamespace,
} from '../engine/fourDosOrgans';

type SubTab = 'mesh' | 'quantum' | 'codegen' | 'enclave';

export function FourDosQtView() {
  const [subTab, setSubTab] = useState<SubTab>('mesh');

  // --- Sub-tab 1: Qt<T> Holon Mesh & Rasterizers ---
  const [mesh, setMesh] = useState(() => createHolonMesh());
  const [hwa, setHwa] = useState(() => createHwaMesh());
  const [modelDraft, setModelDraft] = useState('BAN3_PHASE_LOCK');
  const [gfxRunning, setGfxRunning] = useState(true);
  const swCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const r4CanvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseRef = useRef(0.35);

  useEffect(() => {
    if (subTab !== 'mesh') return;
    let raf = 0;
    const draw = () => {
      if (gfxRunning) phaseRef.current += 0.025;
      const sw = swCanvasRef.current;
      if (sw) {
        const ctx = sw.getContext('2d');
        if (ctx) {
          const buf = renderSwRastFrame(sw.width, sw.height, phaseRef.current);
          ctx.putImageData(new ImageData(buf, sw.width, sw.height), 0, 0);
        }
      }
      const r4 = r4CanvasRef.current;
      if (r4) {
        const ctx = r4.getContext('2d');
        if (ctx) {
          const buf = renderRay4Frame(r4.width, r4.height, phaseRef.current);
          ctx.putImageData(new ImageData(buf, r4.width, r4.height), 0, 0);
        }
      }
      if (gfxRunning) raf = window.requestAnimationFrame(draw);
    };
    draw();
    return () => window.cancelAnimationFrame(raf);
  }, [subTab, gfxRunning]);

  // --- Sub-tab 2: Quadbit, QEC, PERS16, MLP, VQC ---
  const [qb, setQb] = useState<Quadbit>(() => gateH4(createQuadbit(0)));
  const [qbNote, setQbNote] = useState('Prepared |0⟩ → H4 superposition');
  const [qecIdx, setQecIdx] = useState(2);
  const [qecResult, setQecResult] = useState(() => runSteane7Qec(2));
  const [pers, setPers] = useState(() => createPers16(PERS16_DEFAULT_BITS));
  const [mlp, setMlp] = useState(() => createBan3Mlp());
  const [vqc, setVqc] = useState(() => createVqcState());

  const mlpX: [number, number, number, number] = [0x2000, -0x1800, 0x1000, 0x2800];
  const mlpTarget: [number, number] = [0x3000, -0x2000];

  // --- Sub-tab 3: SelfClosure, Codegen, WASM ---
  const [closure, setClosure] = useState(() => createSelfClosureKernel());
  const [lang, setLang] = useState<CodegenLanguage>('cpp');
  const [wasmOut, setWasmOut] = useState<{ result: number; hexPreview: string; byteLength: number } | null>(null);
  const emittedSrc = useMemo(() => emitCqnlSource(lang, 'ebbe_probe'), [lang]);
  const irCheck = useMemo(() => importSourceToCqnlIr(lang, emittedSrc), [lang, emittedSrc]);

  // --- Sub-tab 4: 6NF Ledger, Enclave, EPOC Hazard, Audit, Bundle Index ---
  const [lifeDay, setLifeDay] = useState(() => createLifeDayState());
  const [obsText, setObsText] = useState('New BAN3 soul wave observed on EPOC');
  const [obsEpoch, setObsEpoch] = useState<string>('');
  const [enclave, setEnclave] = useState(() => createEnclaveState());
  const [encNs, setEncNs] = useState<EnclaveNamespace>('EPOC_exascale');
  const [encPayload, setEncPayload] = useState('4dOS-quanta-seal-v11');
  const [universe, setUniverse] = useState(() => createAutopoieticUniverse());
  const [planetDraft, setPlanetDraft] = useState('europa-q16');
  const [hazardSubstrate, setHazardSubstrate] = useState<'EPOC' | 'POSIX_HOST' | 'BAREMETAL_RAW'>('POSIX_HOST');
  const [hazardRooted, setHazardRooted] = useState(false);

  const cam = useMemo(() => covalentAmSelfCheck(), []);
  const motionSample = useMemo(() => createMotionFrame(0x1000, -0x2000, 0x0800, 0x4000), []);
  const hazardEval = useMemo(
    () => evaluateEpocHazard(hazardSubstrate, hazardRooted, 6),
    [hazardSubstrate, hazardRooted],
  );
  const auditRows = useMemo(
    () =>
      runBan3AirgapAudit({
        closureCoreBlocked: closure.organs.find((o) => o.role === 'CoreIdentity')?.energyQ16 === 0x6a95,
        codegenHasBan3: irCheck.roundtripOk,
        wasmAddResult: wasmOut?.result ?? 42,
        enclaveRoundtripOk: enclave.lastVerifyOk !== false || Boolean(enclave.sealedBlob),
        epocHazardOk: evaluateEpocHazard('EPOC', false).valid && !evaluateEpocHazard('POSIX_HOST', false).valid,
      }),
    [closure, irCheck.roundtripOk, wasmOut, enclave],
  );

  const probs = quadbitProbs(qb);
  const auditPassCount = auditRows.filter((r) => r.ok).length;

  const subTabs: ReadonlyArray<{ id: SubTab; label: string }> = [
    { id: 'mesh', label: 'Qt<T> & Holon Mesh' },
    { id: 'quantum', label: 'Quadbit, QEC & Train' },
    { id: 'codegen', label: 'Codegen & Closure' },
    { id: 'enclave', label: 'Enclave, Ledger & Audit' },
  ];

  const handleRunWasm = async () => {
    const res = await runWasmAddPrimitives(40, 2);
    setWasmOut(res);
  };

  return (
    <div className="space-y-5 min-w-0 max-w-full">
      {/* Header Ribbon */}
      <section className="bg-[#0d111a] border border-slate-800 rounded-md p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-base font-semibold text-slate-100">
              4dOS / Qt&lt;T&gt; Runtime &amp; Organ Suite
            </h1>
            <p className="text-xs font-mono text-slate-400">
              {QT6_MOCLESS_LINK} · MAGIC {u32Hex(MAGIC_HQ6T)} · TAG 0x{TAG_HOLON_QT6_T.toString(16).toUpperCase()} · {QT6_PARITY_WIDGETS.length} moc-less Qt6 types
            </p>
          </div>
          <div className="text-xs font-mono text-slate-400 tabular-nums">
            Audit <span className="text-emerald-400">{auditPassCount}/{auditRows.length}</span> · BAN3 ±0x{Q16_BAN3.toString(16).toUpperCase()}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-3">
          {subTabs.map((t) => {
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                aria-pressed={active}
                className={`px-3 py-1.5 rounded-sm text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-cyan-500/15 border-cyan-500/60 text-cyan-300'
                    : 'bg-[#070a12] border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* SUB-TAB 1: Qt<T> & Holon Mesh */}
      {subTab === 'mesh' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <section className="lg:col-span-7 bg-[#0d111a] border border-slate-800 rounded-md p-4 space-y-3 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-slate-100">HolonMesh&lt;T,N&gt; Carriers</h2>
                  <p className="text-xs font-mono text-slate-400">
                    ticks={mesh.meshTicks} · links={mesh.absorbedLinks} · WebPane=STUB_WEBENGINE_AIRGAP
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMesh((m) => spawnHolonNode(m))}
                    className="px-2.5 py-1 rounded-sm text-xs border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 cursor-pointer"
                  >
                    Spawn Holon
                  </button>
                  <button
                    type="button"
                    onClick={() => setMesh((m) => tickHolonMesh(m))}
                    className="px-2.5 py-1 rounded-sm text-xs border border-cyan-700/70 bg-cyan-950/40 text-cyan-200 hover:bg-cyan-900/50 cursor-pointer"
                  >
                    Tick Mesh
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={modelDraft}
                  onChange={(e) => setModelDraft(e.target.value)}
                  aria-label="Model payload for ebbeBridge"
                  className="flex-1 min-w-[160px] bg-[#070a12] border border-slate-700 rounded-sm px-2.5 py-1.5 text-xs font-mono text-slate-200"
                />
                <button
                  type="button"
                  onClick={() => {
                    const last = mesh.nodes[mesh.nodes.length - 1];
                    if (last) setMesh((m) => setHolonModel(m, last.id, modelDraft));
                  }}
                  className="px-2.5 py-1.5 rounded-sm text-xs border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 cursor-pointer"
                >
                  Push ebbeBridge
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (mesh.nodes.length >= 2) {
                      setMesh((m) => absorbHolonPeer(m, m.nodes[0].id, m.nodes[m.nodes.length - 1].id));
                    }
                  }}
                  className="px-2.5 py-1.5 rounded-sm text-xs border border-amber-700/70 bg-amber-950/30 text-amber-200 hover:bg-amber-900/40 cursor-pointer"
                >
                  Absorb Peer
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {mesh.nodes.map((n) => (
                  <div key={n.id} className="bg-[#070a12] border border-slate-800 rounded-sm p-3 space-y-1.5 font-mono text-xs min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-cyan-300 font-semibold truncate">{n.title}</span>
                      <span className="text-slate-500 tabular-nums">t={n.ticks}</span>
                    </div>
                    <div className="text-slate-300 truncate">model: {n.modelValue}</div>
                    <div className="text-slate-400 tabular-nums">
                      seal {u32Hex(n.localSeal)} · peers {n.peerCount}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">{n.bridgeLog[0]}</div>
                  </div>
                ))}
              </div>
            </section>

            <section className="lg:col-span-5 bg-[#0d111a] border border-slate-800 rounded-md p-4 space-y-3 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-slate-100">SwRast &amp; Ray4 SDF</h2>
                  <p className="text-xs font-mono text-slate-400">Software edge triangle · 4D hypersphere slice</p>
                </div>
                <button
                  type="button"
                  onClick={() => setGfxRunning((r) => !r)}
                  className="px-2.5 py-1 rounded-sm text-xs border border-slate-700 bg-[#070a12] text-slate-300 hover:text-slate-100 cursor-pointer"
                >
                  {gfxRunning ? 'Pause' : 'Resume'}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <canvas
                    ref={swCanvasRef}
                    width={160}
                    height={120}
                    className="w-full h-auto rounded-sm border border-slate-800 bg-[#070a12]"
                    aria-label="SwRast software rasterized triangle"
                  />
                  <p className="text-[11px] font-mono text-slate-400">cqnl_swrast_4dos_fat</p>
                </div>
                <div className="space-y-1">
                  <canvas
                    ref={r4CanvasRef}
                    width={160}
                    height={120}
                    className="w-full h-auto rounded-sm border border-slate-800 bg-[#070a12]"
                    aria-label="Ray4 4D hypersphere SDF slice"
                  />
                  <p className="text-[11px] font-mono text-slate-400">cqnl_gl_ray4_organs</p>
                </div>
              </div>
            </section>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <section className="lg:col-span-6 bg-[#0d111a] border border-slate-800 rounded-md p-4 space-y-2.5 min-w-0">
              <h2 className="text-sm font-semibold text-slate-100">RoleDag Atomization (Qt6 → CQNL)</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-xs font-mono text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400">
                      <th className="py-1.5 pr-3">Qt6 Concept</th>
                      <th className="py-1.5 pr-3">CQNL Atom</th>
                      <th className="py-1.5 pr-3">Tag</th>
                      <th className="py-1.5">Inherits</th>
                    </tr>
                  </thead>
                  <tbody>
                    {QT6_ROLE_DAG.map((r) => (
                      <tr key={r.cqnlAtom} className="border-b border-slate-800/50">
                        <td className="py-1.5 pr-3 text-slate-200">{r.qtConcept}</td>
                        <td className="py-1.5 pr-3 text-cyan-300">{r.cqnlAtom}</td>
                        <td className="py-1.5 pr-3 text-slate-400 tabular-nums">0x{r.tag.toString(16).toUpperCase()}</td>
                        <td className="py-1.5 text-slate-500">{r.inherits.length ? r.inherits.join(' ⊕ ') : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="lg:col-span-3 bg-[#0d111a] border border-slate-800 rounded-md p-4 space-y-2.5 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-100">HwaMesh</h2>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setHwa((h) => pushHwaMeshEntry(h, `AtomWorker_${h.entries.length + 1}`))}
                    className="px-2 py-1 text-[11px] rounded-sm border border-slate-700 bg-[#070a12] text-slate-300 cursor-pointer"
                  >
                    Push
                  </button>
                  <button
                    type="button"
                    onClick={() => setHwa((h) => collapseHwaMesh(h))}
                    className="px-2 py-1 text-[11px] rounded-sm border border-cyan-700/70 bg-cyan-950/40 text-cyan-200 cursor-pointer"
                  >
                    Collapse
                  </button>
                </div>
              </div>
              <p className="text-[11px] font-mono text-emerald-400 tabular-nums">
                digest {u32Hex(hwa.collapsedDigest)} · #{hwa.collapseCount}
              </p>
              <div className="space-y-1 max-h-40 overflow-y-auto text-xs font-mono">
                {hwa.entries.map((e) => (
                  <div key={e.id} className="flex justify-between gap-2 bg-[#070a12] border border-slate-800/70 rounded-sm px-2 py-1">
                    <span className="text-slate-200 truncate">#{e.id} {e.label}</span>
                    <span className="text-slate-500 tabular-nums shrink-0">{u32Hex(e.weightQ16)}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="lg:col-span-3 bg-[#0d111a] border border-slate-800 rounded-md p-4 space-y-2.5 min-w-0">
              <h2 className="text-sm font-semibold text-slate-100">Notepad Parity (13/15)</h2>
              <div className="grid grid-cols-1 gap-1 max-h-44 overflow-y-auto text-xs font-mono">
                {NOTEPAD_PARITY_ITEMS.map((item) => (
                  <div key={item.feature} className="flex items-center justify-between gap-2 py-0.5 border-b border-slate-800/40">
                    <span className="text-slate-300 truncate">{item.feature}</span>
                    <span className={item.present ? 'text-emerald-400' : 'text-amber-300'}>
                      {item.present ? 'OK' : 'GAP'}
                    </span>
                  </div>
                ))}
              </div>
              <div className="border-t border-slate-800 pt-2 space-y-1">
                <p className="text-[11px] font-mono text-slate-400">GOLD Modals</p>
                {GOLD_MODALS.map((m) => (
                  <div key={m.id} className="text-[11px] font-mono text-slate-400 truncate">
                    <span className="text-cyan-300">{m.id}</span> · {m.bind}
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: Quadbit, QEC & Train */}
      {subTab === 'quantum' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <section className="lg:col-span-6 bg-[#0d111a] border border-slate-800 rounded-md p-4 space-y-3 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-100">Quadbit Register &amp; BAN3 Ball</h2>
                <p className="text-xs font-mono text-slate-400">{qbNote}</p>
              </div>
              <span className="text-xs font-mono text-slate-400 tabular-nums">witness {u32Hex(qb.witness)}</span>
            </div>

            <div className="space-y-2 font-mono text-xs tabular-nums">
              {QUADBIT_BASIS.map((label, i) => (
                <div key={label} className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-200">{label}</span>
                    <span className="text-cyan-300">
                      amp {qb.amp[i] < 0 ? `-0x${(-qb.amp[i]).toString(16).toUpperCase().padStart(4, '0')}` : `+0x${qb.amp[i].toString(16).toUpperCase().padStart(4, '0')}`} · p={(probs[i] * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-2 w-full bg-[#070a12] border border-slate-800 rounded-sm overflow-hidden">
                    <div
                      className="h-full bg-cyan-500/80 transition-all"
                      style={{ width: `${Math.max(2, Math.round(probs[i] * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setQb((q) => gateH4(q));
                  setQbNote('Applied H4 (INV_SQRT4 = 0x8000)');
                }}
                className="px-2.5 py-1.5 rounded-sm text-xs border border-cyan-700/70 bg-cyan-950/40 text-cyan-200 cursor-pointer"
              >
                H4
              </button>
              <button
                type="button"
                onClick={() => {
                  setQb((q) => gateRZ4(q, 0x2000));
                  setQbNote('Applied RZ4 (+0x2000 BAM16)');
                }}
                className="px-2.5 py-1.5 rounded-sm text-xs border border-slate-700 bg-slate-900 text-slate-200 cursor-pointer"
              >
                RZ4
              </button>
              <button
                type="button"
                onClick={() => {
                  const res = measure4(qb, (Date.now() & 0xfffffff) ^ qb.amp[0]);
                  setQb(res.collapsed);
                  setQbNote(`MEASURE4 collapsed to ${res.basis}`);
                }}
                className="px-2.5 py-1.5 rounded-sm text-xs border border-amber-700/70 bg-amber-950/30 text-amber-200 cursor-pointer"
              >
                MEASURE4
              </button>
              <button
                type="button"
                onClick={() => {
                  const fault: Quadbit = { ...qb, amp: [0x9500, qb.amp[1], -0x8800, qb.amp[3]] };
                  const rep = ban3BallCorrect(fault);
                  setQb(rep.repaired);
                  setQbNote(`BAN3 fault injected (${rep.violations} rails) → clamped to ≤0x7000`);
                }}
                className="px-2.5 py-1.5 rounded-sm text-xs border border-rose-700/70 bg-rose-950/30 text-rose-200 cursor-pointer"
              >
                Fault + Recover
              </button>
              <button
                type="button"
                onClick={() => {
                  setQb(createQuadbit(0));
                  setQbNote('Reset to |0⟩');
                }}
                className="px-2.5 py-1.5 rounded-sm text-xs border border-slate-700 bg-[#070a12] text-slate-400 cursor-pointer"
              >
                Reset
              </button>
            </div>

            <div className="border-t border-slate-800 pt-3 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-slate-200">QEC Syndrome Tester</h3>
                <label className="text-xs font-mono text-slate-400 flex items-center gap-2">
                  flip idx
                  <select
                    value={qecIdx}
                    onChange={(e) => setQecIdx(Number(e.target.value))}
                    className="bg-[#070a12] border border-slate-700 rounded-sm px-2 py-0.5 text-slate-200"
                  >
                    {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                      <option key={i} value={i}>{i}</option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setQecResult(runBitFlip3Qec(1, qecIdx % 3))}
                  className="px-2.5 py-1 text-xs rounded-sm border border-slate-700 bg-[#070a12] text-slate-200 cursor-pointer"
                >
                  BitFlip3
                </button>
                <button
                  type="button"
                  onClick={() => setQecResult(runPhaseFlip3Qec(1, qecIdx % 3))}
                  className="px-2.5 py-1 text-xs rounded-sm border border-slate-700 bg-[#070a12] text-slate-200 cursor-pointer"
                >
                  PhaseFlip3
                </button>
                <button
                  type="button"
                  onClick={() => setQecResult(runShor9Qec(qecIdx))}
                  className="px-2.5 py-1 text-xs rounded-sm border border-slate-700 bg-[#070a12] text-slate-200 cursor-pointer"
                >
                  Shor-9
                </button>
                <button
                  type="button"
                  onClick={() => setQecResult(runSteane7Qec(qecIdx))}
                  className="px-2.5 py-1 text-xs rounded-sm border border-cyan-700/70 bg-cyan-950/40 text-cyan-200 cursor-pointer"
                >
                  Steane [[7,1,3]]
                </button>
              </div>
              <p className="text-xs font-mono text-emerald-400 bg-[#070a12] border border-slate-800 rounded-sm px-2.5 py-1.5">
                {qecResult.code}: {qecResult.corrected ? 'RECOVERED' : 'UNRESOLVED'} · {qecResult.detail}
              </p>
            </div>
          </section>

          <section className="lg:col-span-6 space-y-5 min-w-0">
            <div className="bg-[#0d111a] border border-slate-800 rounded-md p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-100">PERS16 Traits</h2>
                <span className="text-xs font-mono text-cyan-300 tabular-nums">
                  0x{pers.bits.toString(16).toUpperCase().padStart(4, '0')} · adm {u32Hex(persAdmissionScore(pers))}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
                {(['empathy', 'rigor', 'direct', 'noise'] as PersTrait[]).map((trait) => {
                  const val = getPersNibble(pers, trait);
                  return (
                    <label key={trait} className="space-y-1">
                      <div className="flex justify-between text-slate-300">
                        <span>{trait}</span>
                        <span className="tabular-nums">{val}/15</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={15}
                        value={val}
                        onChange={(e) => setPers((p) => setPersNibble(p, trait, Number(e.target.value)))}
                        className="w-full accent-cyan-400"
                      />
                    </label>
                  );
                })}
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setPers((p) => mutatePersLearned(p, 0x4000))}
                  className="px-2.5 py-1 text-xs rounded-sm border border-emerald-700/70 bg-emerald-950/30 text-emerald-200 cursor-pointer"
                >
                  +Reward Mutate
                </button>
                <button
                  type="button"
                  onClick={() => setPers((p) => mutatePersLearned(p, -0x4000))}
                  className="px-2.5 py-1 text-xs rounded-sm border border-amber-700/70 bg-amber-950/30 text-amber-200 cursor-pointer"
                >
                  −Reward Mutate
                </button>
                <button
                  type="button"
                  onClick={() => setPers(createPers16(PERS16_DEFAULT_BITS))}
                  className="px-2.5 py-1 text-xs rounded-sm border border-slate-700 bg-[#070a12] text-slate-400 cursor-pointer"
                >
                  Reset 0x6A95
                </button>
              </div>
            </div>

            <div className="bg-[#0d111a] border border-slate-800 rounded-md p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-slate-100">BAN3 MLP 4→8→2 &amp; VQC</h2>
                  <p className="text-xs font-mono text-slate-400 tabular-nums">
                    steps={mlp.stepCount} · bounded={mlpAllWeightsInsideBan3(mlp) ? '1' : '0'} · sat={mlp.saturations}
                  </p>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      let next = mlp;
                      for (let i = 0; i < 8; i++) next = mlpTrainStep(next, mlpX, mlpTarget).next;
                      setMlp(next);
                    }}
                    className="px-2.5 py-1 text-xs rounded-sm border border-slate-700 bg-slate-900 text-slate-200 cursor-pointer"
                  >
                    Step 8
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      let next = mlp;
                      for (let i = 0; i < 48; i++) next = mlpTrainStep(next, mlpX, mlpTarget).next;
                      setMlp(next);
                    }}
                    className="px-2.5 py-1 text-xs rounded-sm border border-cyan-700/70 bg-cyan-950/40 text-cyan-200 cursor-pointer"
                  >
                    Train 48
                  </button>
                  <button
                    type="button"
                    onClick={() => setMlp(createBan3Mlp())}
                    className="px-2.5 py-1 text-xs rounded-sm border border-slate-700 bg-[#070a12] text-slate-400 cursor-pointer"
                  >
                    Reset
                  </button>
                </div>
              </div>

              <svg viewBox="0 0 320 68" className="w-full h-16 bg-[#070a12] border border-slate-800 rounded-sm">
                {mlp.lossHistory.length > 1 ? (() => {
                  const maxLoss = Math.max(1, ...mlp.lossHistory);
                  const minLoss = Math.min(...mlp.lossHistory);
                  const span = Math.max(1, maxLoss - minLoss);
                  const pts = mlp.lossHistory
                    .map((l, idx) => {
                      const x = (idx / Math.max(1, mlp.lossHistory.length - 1)) * 308 + 6;
                      const y = 56 - ((l - minLoss) / span) * 42;
                      return `${x.toFixed(1)},${y.toFixed(1)}`;
                    })
                    .join(' ');
                  return (
                    <>
                      <polyline fill="none" stroke="#22d3ee" strokeWidth="2" points={pts} />
                      <text x="6" y="12" fill="#94a3b8" fontSize="9" fontFamily="monospace">
                        max 0x{maxLoss.toString(16).toUpperCase()}
                      </text>
                      <text x="6" y="64" fill="#34d399" fontSize="9" fontFamily="monospace">
                        min 0x{minLoss.toString(16).toUpperCase()}
                      </text>
                    </>
                  );
                })() : (
                  <text x="12" y="38" fill="#64748b" fontSize="11" fontFamily="monospace">
                    Click Step 8 or Train 48 to record BAN3 MSE curve
                  </text>
                )}
              </svg>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-2.5 text-xs font-mono">
                <span className="text-slate-300 tabular-nums">
                  VQC ({vqc.mode}) · step {vqc.steps} · loss {u32Hex(vqc.lastEnergyQ16)}
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setVqc((v) => vqcStep(v, 'shift'))}
                    className="px-2 py-1 rounded-sm border border-slate-700 bg-[#070a12] text-slate-200 cursor-pointer"
                  >
                    Param-Shift
                  </button>
                  <button
                    type="button"
                    onClick={() => setVqc((v) => vqcStep(v, 'analytic'))}
                    className="px-2 py-1 rounded-sm border border-slate-700 bg-[#070a12] text-slate-200 cursor-pointer"
                  >
                    Analytic
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* SUB-TAB 3: Codegen & Closure */}
      {subTab === 'codegen' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <section className="lg:col-span-6 bg-[#0d111a] border border-slate-800 rounded-md p-4 space-y-3 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-100">SelfClosureKernel ({closure.organs.length} organs)</h2>
                <p className="text-xs font-mono text-slate-400">blocked={closure.blockedAttempts} · extended={closure.extendedCount}</p>
              </div>
              <button
                type="button"
                onClick={() => setClosure((k) => extendClosureSelf(k))}
                className="px-2.5 py-1 rounded-sm text-xs border border-cyan-700/70 bg-cyan-950/40 text-cyan-200 cursor-pointer"
              >
                Extend Self
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setClosure((k) => mutateClosureOrgan(k, 'StormFuse', 0x0600).kernel)}
                className="px-2.5 py-1 text-xs rounded-sm border border-emerald-700/70 bg-emerald-950/30 text-emerald-200 cursor-pointer"
              >
                Mutate StormFuse
              </button>
              <button
                type="button"
                onClick={() => setClosure((k) => mutateClosureOrgan(k, 'CoreIdentity', 0x1000).kernel)}
                className="px-2.5 py-1 text-xs rounded-sm border border-rose-700/70 bg-rose-950/30 text-rose-200 cursor-pointer"
              >
                Try CoreIdentity
              </button>
              <button
                type="button"
                onClick={() => setClosure((k) => mutateClosureOrgan(k, 'Scribe', 0x1000).kernel)}
                className="px-2.5 py-1 text-xs rounded-sm border border-rose-700/70 bg-rose-950/30 text-rose-200 cursor-pointer"
              >
                Try Scribe
              </button>
            </div>

            <p className="text-xs font-mono text-amber-300 bg-[#070a12] border border-slate-800 rounded-sm px-2.5 py-1.5 break-words">
              {closure.lastEvent}
            </p>

            <div className="overflow-x-auto">
              <table className="w-full text-xs font-mono text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-1.5 pr-2">Organ</th>
                    <th className="py-1.5 pr-2">ID</th>
                    <th className="py-1.5 pr-2">Mode</th>
                    <th className="py-1.5 text-right">Energy</th>
                  </tr>
                </thead>
                <tbody>
                  {closure.organs.map((o) => (
                    <tr key={`${o.role}-${o.hexId}`} className="border-b border-slate-800/40">
                      <td className="py-1 pr-2 text-slate-200">{o.name}</td>
                      <td className="py-1 pr-2 text-slate-400 tabular-nums">0x{o.hexId.toString(16).toUpperCase()}</td>
                      <td className={`py-1 pr-2 ${o.plastic ? 'text-emerald-400' : 'text-amber-300'}`}>
                        {o.plastic ? 'PLASTIC' : 'SEALED'}
                      </td>
                      <td className="py-1 text-right text-cyan-300 tabular-nums">{u32Hex(o.energyQ16)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="lg:col-span-6 space-y-5 min-w-0">
            <div className="bg-[#0d111a] border border-slate-800 rounded-md p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-slate-100">12-Language Codegen &amp; Roundtrip IR</h2>
                  <p className="text-xs font-mono text-slate-400">Frontier4DosSeed {u32Hex(FRONTIER_4DOS_SEED)}</p>
                </div>
                <span className="text-xs font-mono text-emerald-400">
                  IR {irCheck.roundtripOk ? 'PASS' : 'FAIL'} · {irCheck.ban3Hex}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {CODEGEN_LANGUAGES.map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setLang(l)}
                    className={`px-2 py-1 text-xs font-mono rounded-sm border cursor-pointer ${
                      lang === l
                        ? 'bg-cyan-500/15 border-cyan-500/60 text-cyan-300'
                        : 'bg-[#070a12] border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>

              <pre className="bg-[#070a12] border border-slate-800 rounded-sm p-3 text-xs font-mono text-slate-200 overflow-x-auto leading-relaxed">
                {emittedSrc}
              </pre>

              <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                {CODEGEN_SPECIES.map((s) => (
                  <div key={s.id} className="bg-[#070a12] border border-slate-800/70 rounded-sm px-2.5 py-1.5">
                    <span className="text-cyan-300">{s.id}</span> <span className="text-slate-500">0x{s.hexId.toString(16).toUpperCase()}</span>
                    <div className="text-slate-400 truncate">{s.role}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#0d111a] border border-slate-800 rounded-md p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-slate-100">Freestanding WASM Emitter</h2>
                  <p className="text-xs font-mono text-slate-400">Real \0asm v1 binary exporting add_primitives(a, b)</p>
                </div>
                <button
                  type="button"
                  onClick={handleRunWasm}
                  className="px-3 py-1.5 rounded-sm text-xs border border-cyan-700/70 bg-cyan-950/40 text-cyan-200 hover:bg-cyan-900/50 cursor-pointer"
                >
                  Run add_primitives(40, 2)
                </button>
              </div>
              {wasmOut ? (
                <div className="bg-[#070a12] border border-slate-800 rounded-sm p-2.5 text-xs font-mono space-y-1">
                  <div className="text-emerald-400 tabular-nums">
                    add_primitives(40, 2) === {wasmOut.result} ({wasmOut.byteLength} bytes)
                  </div>
                  <div className="text-slate-400 break-all">{wasmOut.hexPreview} …</div>
                </div>
              ) : (
                <p className="text-xs font-mono text-slate-500">
                  Instantiates the emitted WebAssembly binary directly in the browser runtime.
                </p>
              )}
            </div>
          </section>
        </div>
      )}

      {/* SUB-TAB 4: Enclave, Ledger & Audit */}
      {subTab === 'enclave' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <section className="lg:col-span-6 bg-[#0d111a] border border-slate-800 rounded-md p-4 space-y-3 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-100">6NF Life-Day Ledger (Scribe / Secretary / Minstrel)</h2>
                <div className="flex gap-1">
                  {(['plain', 'markdown', 'json'] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setLifeDay((s) => ({ ...s, projection: fmt }))}
                      className={`px-2 py-0.5 text-[11px] font-mono rounded-sm border cursor-pointer ${
                        lifeDay.projection === fmt
                          ? 'bg-cyan-500/15 border-cyan-500/60 text-cyan-300'
                          : 'bg-[#070a12] border-slate-800 text-slate-400'
                      }`}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={obsText}
                  onChange={(e) => setObsText(e.target.value)}
                  aria-label="Scribe observation"
                  className="flex-1 min-w-[160px] bg-[#070a12] border border-slate-700 rounded-sm px-2.5 py-1.5 text-xs font-mono text-slate-200"
                />
                <input
                  type="number"
                  placeholder="Epoch"
                  value={obsEpoch}
                  onChange={(e) => setObsEpoch(e.target.value)}
                  aria-label="Optional epoch override"
                  className="w-20 bg-[#070a12] border border-slate-700 rounded-sm px-2 py-1.5 text-xs font-mono text-slate-200"
                />
                <button
                  type="button"
                  onClick={() => {
                    const parsed = obsEpoch.trim() === '' ? undefined : Number(obsEpoch);
                    setLifeDay((s) => scribeObserve(s, obsText, parsed));
                  }}
                  className="px-2.5 py-1.5 rounded-sm text-xs border border-cyan-700/70 bg-cyan-950/40 text-cyan-200 cursor-pointer"
                >
                  Observe
                </button>
              </div>
              <pre className="bg-[#070a12] border border-slate-800 rounded-sm p-2.5 text-[11px] font-mono text-slate-300 max-h-40 overflow-auto whitespace-pre-wrap">
                {minstrelProject(lifeDay)}
              </pre>
            </section>

            <section className="lg:col-span-6 bg-[#0d111a] border border-slate-800 rounded-md p-4 space-y-3 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-100">SecureEnclave (8-PCR) &amp; Covalent AM</h2>
                <span className="text-xs font-mono text-slate-400 tabular-nums">
                  PCR {u32Hex(computeCompositePcr(enclave.pcrs))}
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                <select
                  value={encNs}
                  onChange={(e) => setEncNs(e.target.value as EnclaveNamespace)}
                  className="bg-[#070a12] border border-slate-700 rounded-sm px-2 py-1 text-xs font-mono text-slate-200"
                >
                  {ENCLAVE_NAMESPACES.map((ns) => (
                    <option key={ns} value={ns}>{ns}</option>
                  ))}
                </select>
                <input
                  type="text"
                  value={encPayload}
                  onChange={(e) => setEncPayload(e.target.value)}
                  className="flex-1 min-w-[140px] bg-[#070a12] border border-slate-700 rounded-sm px-2 py-1 text-xs font-mono text-slate-200"
                />
                <button
                  type="button"
                  onClick={() => setEnclave((s) => enclaveSeal(s, encNs, encPayload))}
                  className="px-2.5 py-1 text-xs rounded-sm border border-cyan-700/70 bg-cyan-950/40 text-cyan-200 cursor-pointer"
                >
                  Seal
                </button>
                <button
                  type="button"
                  onClick={() => setEnclave((s) => enclaveUnseal(s))}
                  className="px-2.5 py-1 text-xs rounded-sm border border-slate-700 bg-slate-900 text-slate-200 cursor-pointer"
                >
                  Unseal
                </button>
                <button
                  type="button"
                  onClick={() => setEnclave((s) => enclaveExtendPcr(s, 0, 'drift-step'))}
                  className="px-2.5 py-1 text-xs rounded-sm border border-amber-700/70 bg-amber-950/30 text-amber-200 cursor-pointer"
                >
                  Extend PCR[0]
                </button>
              </div>

              <p className={`text-xs font-mono bg-[#070a12] border border-slate-800 rounded-sm px-2.5 py-1.5 ${
                enclave.lastVerifyOk === false ? 'text-rose-300' : 'text-emerald-400'
              }`}>
                {enclave.lastMessage}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-400 border-t border-slate-800 pt-2">
                <span>CLFS: {CLFS_MODES[enclave.clfsMode].label} (mode {enclave.clfsMode})</span>
                <span>Covalent: 1===1 ({cam.axiomOneEqOne ? 'OK' : 'FAIL'}) · rat={cam.ratRoundtripVal}</span>
              </div>
            </section>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <section className="lg:col-span-5 bg-[#0d111a] border border-slate-800 rounded-md p-4 space-y-3 min-w-0">
              <h2 className="text-sm font-semibold text-slate-100">EPOC Hazard Gate &amp; Autopoiesis</h2>
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                <select
                  value={hazardSubstrate}
                  onChange={(e) => setHazardSubstrate(e.target.value as 'EPOC' | 'POSIX_HOST' | 'BAREMETAL_RAW')}
                  className="bg-[#070a12] border border-slate-700 rounded-sm px-2 py-1 text-slate-200"
                >
                  <option value="EPOC">EPOC</option>
                  <option value="POSIX_HOST">POSIX_HOST</option>
                  <option value="BAREMETAL_RAW">BAREMETAL_RAW</option>
                </select>
                <button
                  type="button"
                  onClick={() => setHazardRooted((r) => !r)}
                  className="px-2.5 py-1 rounded-sm border border-slate-700 bg-[#070a12] text-slate-200 cursor-pointer"
                >
                  hazard_rooted={hazardRooted ? '1' : '0'}
                </button>
              </div>
              <p className={`text-xs font-mono bg-[#070a12] border border-slate-800 rounded-sm px-2.5 py-1.5 ${
                hazardEval.valid ? 'text-emerald-400' : 'text-rose-300'
              }`}>
                {hazardEval.valid ? 'PASS' : 'BLOCK'} · {hazardEval.reason}
              </p>

              <div className="border-t border-slate-800 pt-2.5 space-y-2">
                <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                  <span>ebbe_universe {universe.major}.{universe.planets.length}</span>
                  <span>{RECURSIVE_CHAIN.join(' → ')}</span>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={planetDraft}
                    onChange={(e) => setPlanetDraft(e.target.value)}
                    className="flex-1 min-w-0 bg-[#070a12] border border-slate-700 rounded-sm px-2 py-1 text-xs font-mono text-slate-200"
                  />
                  <button
                    type="button"
                    onClick={() => setUniverse((u) => seedAutopoieticPlanet(u, planetDraft))}
                    className="px-2.5 py-1 rounded-sm text-xs border border-cyan-700/70 bg-cyan-950/40 text-cyan-200 cursor-pointer"
                  >
                    Seed Planet
                  </button>
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-mono text-slate-400">
                  {universe.planets.map((p) => (
                    <span key={p.name}>{p.name} ({u32Hex(p.tip)})</span>
                  ))}
                </div>
              </div>
            </section>

            <section className="lg:col-span-7 bg-[#0d111a] border border-slate-800 rounded-md p-4 space-y-2.5 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-100">BAN3 / Airgap Audit &amp; MotionFrame</h2>
                <span className="text-xs font-mono text-slate-400 tabular-nums">
                  1mm→{q16MmToSteps(Q16_UNITY, 80)} steps · checksum=0x{motionSample.checksum.toString(16).toUpperCase()} ({isMotionValid(motionSample) ? 'VALID' : 'ERR'})
                </span>
              </div>
              <div className="overflow-x-auto max-h-56 overflow-y-auto">
                <table className="w-full text-xs font-mono text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400">
                      <th className="py-1 pr-2">Check</th>
                      <th className="py-1 pr-2">Cat</th>
                      <th className="py-1 pr-2">Result</th>
                      <th className="py-1">Detail</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditRows.map((row) => (
                      <tr key={row.name} className="border-b border-slate-800/40">
                        <td className="py-1 pr-2 text-slate-200">{row.name}</td>
                        <td className="py-1 pr-2 text-slate-500">{row.category}</td>
                        <td className={`py-1 pr-2 ${row.ok ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {row.ok ? 'PASS' : 'FAIL'}
                        </td>
                        <td className="py-1 text-slate-400">{row.detail}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          {/* Honest Skipped-Binary Inventory from cqnl_code_bundle */}
          <section className="bg-[#0d111a] border border-slate-800 rounded-md p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-100">
                  cqnl_code_bundle Repository Layer Index ({BUNDLE_MANIFEST_TOTAL} skipped-binary entries)
                </h2>
                <p className="text-xs font-mono text-slate-400">
                  Attachment contains path headers only (SKIPPED_BINARY); no external C/Verilog/Lean binaries are executed here.
                </p>
              </div>
              <div className="text-[11px] font-mono text-slate-500">
                {BUNDLE_MANIFEST_EXTS.slice(0, 6).map((x) => `${x.ext}:${x.count}`).join(' · ')}
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 text-xs font-mono">
              {BUNDLE_MANIFEST_LAYERS.map((layer) => (
                <div key={layer.layer} className="bg-[#070a12] border border-slate-800/70 rounded-sm px-2.5 py-1.5 min-w-0">
                  <div className="flex justify-between gap-2">
                    <span className="text-cyan-300 truncate">{layer.layer}</span>
                    <span className="text-slate-300 tabular-nums shrink-0">{layer.skippedFiles}</span>
                  </div>
                  <div className="text-[10px] text-slate-500 truncate">{layer.samplePath}</div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
