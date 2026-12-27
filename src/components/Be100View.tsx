import React, { useMemo, useRef, useState } from 'react';
import {
  BE100_AXIS_VOXEL_3D,
  BE100_Q16_BAN3,
  BE100_Q16_INF,
  BE100_Q16_ONE,
  Crc32PolyId,
  CrashRecoveryReport,
  HoloSlot64,
  be100FormatQ16,
  be100Hex32,
  commit6nfFact,
  createExoscaleGovernor,
  createHoloDbState,
  createSienkiewiczJet,
  liftSensorsTo4DPose,
  readForwardSpine,
  readInvertedHead,
  runCrashRecoverySimulation,
  seedDefaultHoloDb,
  stepExoscaleGovernor,
  stepSienkiewiczJet,
} from '../engine/be100HoloDb';
import {
  createBe200FrontierState,
  createInterposerProvingGround,
  interposerHitlPromote,
  interposerInfer,
  interposerRowEnergy,
  runInterposerProvingDemo,
  stepBe200Frontier,
} from '../engine/be100Interposer';
import {
  CIRA_HEAVY_SEED_MAGIC,
  CIRA_STEWARD_TAG,
  COO_DRUM_BIAS_LOCK,
  L5FsmState,
  MESDAG_FEC_HEAL,
  MESDAG_IDE_DMA_STROBE,
  MESDAG_SYNC_LOCK,
  POLYGLOT_ROM,
  PolyglotLocale,
  VERNON_BRAND_ROM,
  cadTechGlobalHolds,
  computeArchCompatMatrix,
  computeCadGlobalSeal,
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
  mcmartinQuireStep,
  mesdagCarouselStep,
  mesdagFecHeal44,
  packPanspermiaFrame,
  runThermoGradSweep,
  stepL5BarterFsm,
  wieczorekCooDispatch,
  wieczorekSieve5of6,
} from '../engine/be100Subsystems';

type Be100SubTab = 'interposer' | 'holodb' | 'cadtech' | 'proving';

const SUB_TABS: ReadonlyArray<{ id: Be100SubTab; label: string }> = [
  { id: 'interposer', label: 'Interposer & 4D' },
  { id: 'holodb', label: 'HoloDB & Recovery' },
  { id: 'cadtech', label: 'CAD.tech & Mesh' },
  { id: 'proving', label: 'Proving Grounds' },
];

export function Be100View() {
  const [subTab, setSubTab] = useState<Be100SubTab>('interposer');
  const [, setTick] = useState(0);
  const bump = () => setTick((v) => v + 1);

  // Interposer + Be-2.0.0 + 4D + Exoscale + Sienkiewicz
  const interposerRef = useRef(createInterposerProvingGround());
  const [lastInfer, setLastInfer] = useState(() => interposerInfer(interposerRef.current));
  const be200Ref = useRef(createBe200FrontierState());
  const [sensors, setSensors] = useState<number[]>([
    0x2000, 0x3000, 0x4000, 0x1000, 0x0800, 0x0400, 0x0200, 0x0100,
  ]);
  const [lambdaInput, setLambdaInput] = useState(0x4000);
  const exoRef = useRef(createExoscaleGovernor(42));
  const jetRef = useRef(createSienkiewiczJet());

  // HoloDB + Crash Recovery
  const holoRef = useRef((() => {
    const db = createHoloDbState();
    seedDefaultHoloDb(db);
    return db;
  })());
  const [recoverySlots, setRecoverySlots] = useState<HoloSlot64[] | null>(null);
  const [recoveryReport, setRecoveryReport] = useState<CrashRecoveryReport | null>(null);
  const [selectedSlotIdx, setSelectedSlotIdx] = useState<number>(2);
  const [factHolonHex, setFactHolonHex] = useState('0109');
  const [factAxis, setFactAxis] = useState(BE100_AXIS_VOXEL_3D);
  const [factValHex, setFactValHex] = useState('1234');
  const [crcPoly, setCrcPoly] = useState<Crc32PolyId>('ieee');
  const [lastCommitMsg, setLastCommitMsg] = useState('8 default 6NF facts seeded (holons 0x0101–0x0108)');

  // CAD.tech + McMartin + Mesdag + Wieczorek + CIRA + Covalent
  const cadRef = useRef(createCadTechGlobal());
  const [mcNibble, setMcNibble] = useState(0xa);
  const [mcFrameHex, setMcFrameHex] = useState('00FF');
  const [mcQuire, setMcQuire] = useState<bigint>(0x000100ff0n);
  const [mesdagQuire, setMesdagQuire] = useState<bigint>(0x123400n);
  const [mesdagFlags, setMesdagFlags] = useState({ sync: true, dma: true, fec: true });
  const [mesdagMeta, setMesdagMeta] = useState({ lba16: 0x2340, wrapped: false, flippedBit: 0 });
  const [wieSeed, setWieSeed] = useState<bigint>((0xfffffffffffn << 20n) | (3n << 4n));
  const [wiePreset, setWiePreset] = useState<'valid' | 'overlap' | 'weight5'>('valid');
  const [ciraWeight, setCiraWeight] = useState(BE100_Q16_BAN3);
  const [ciraHasSteward, setCiraHasSteward] = useState(true);
  const [ciraWantsMesh, setCiraWantsMesh] = useState(true);
  const [psmrSeq, setPsmrSeq] = useState(1);
  const thermoRef = useRef(createCovalentThermo());

  // Proving Grounds
  const vernonRef = useRef(createVernonMatrix());
  const [selectedBayIdx, setSelectedBayIdx] = useState(3 * 12 + 8);
  const [polyLocale, setPolyLocale] = useState<PolyglotLocale>('CQNL');
  const [fsmState, setFsmState] = useState<L5FsmState>('IDLE');
  const [fsmResult, setFsmResult] = useState<{
    conceptKey: keyof typeof POLYGLOT_ROM;
    residualQ16: number;
  }>({ conceptKey: 'BALANCED', residualQ16: 0 });

  const thermoSweep = useMemo(() => runThermoGradSweep(), []);
  const archMatrix = useMemo(() => computeArchCompatMatrix(), []);

  const pose4d = useMemo(
    () => liftSensorsTo4DPose(sensors, lambdaInput),
    [sensors, lambdaInput]
  );

  const ip = interposerRef.current;
  const rt = be200Ref.current;
  const exo = exoRef.current;
  const jet = jetRef.current;
  const db = holoRef.current;
  const displaySlots = recoverySlots ?? db.slots;
  const activeSlot = displaySlots[selectedSlotIdx] ?? displaySlots[0];
  const cad = cadRef.current;
  const th = thermoRef.current;
  const vm = vernonRef.current;
  const activeBay = vm.bays[selectedBayIdx] ?? vm.bays[0];
  const activeSku = VERNON_BRAND_ROM[activeBay.brandIdx];

  const validDraw = (1n << 0n) | (1n << 1n) | (1n << 2n) | (1n << 3n) | (1n << 4n) | (1n << 5n);
  const wieCandidate = wiePreset === 'weight5' ? 0x1fn : validDraw;
  const wiePrev = wiePreset === 'overlap' ? validDraw : 0n;
  const wieResult = wieczorekSieve5of6(wieSeed, wieCandidate, wiePrev);

  const mcFrameVal = Number.parseInt(mcFrameHex || '0', 16) & 0xffff;
  const mcOut = mcmartinFlashSwitch(mcNibble, mcFrameVal);

  const ciraVerdict = evaluateCiraMeshClaim({
    heavySeed: CIRA_HEAVY_SEED_MAGIC,
    stewardTag: ciraHasSteward ? CIRA_STEWARD_TAG : 0,
    peerWeightQ16: ciraWeight,
    requestsMesh: ciraWantsMesh,
  });
  const psmrFrame = packPanspermiaFrame(psmrSeq);

  const handleCommitFact = (e: React.FormEvent) => {
    e.preventDefault();
    const kHolon = Number.parseInt(factHolonHex, 16) & 0x1ff;
    const valQ16 = Number.parseInt(factValHex, 16) | 0;
    const res = commit6nfFact(
      db,
      {
        kHolon,
        axisId: factAxis,
        opcode: 3,
        valQ16,
        lambdaStart: 0x00d50000 + db.writeSeq * 0x100,
        lambdaEnd: BE100_Q16_INF,
        sourceId: 0xca170000 + db.writeSeq + 1,
      },
      crcPoly
    );
    setRecoverySlots(null);
    setRecoveryReport(null);
    if (res.committed) {
      setSelectedSlotIdx(res.slotIndex);
      setLastCommitMsg(
        `Committed holon 0x${kHolon.toString(16).toUpperCase().padStart(4, '0')} -> slot #${res.slotIndex} · CRC ${be100Hex32(res.crc32)} · ΔV ${be100FormatQ16(res.dVQ16)}`
      );
    } else {
      setLastCommitMsg(`Rejected holon 0x${kHolon.toString(16).toUpperCase()}`);
    }
    bump();
  };

  const handleRunCrashRecovery = () => {
    const out = runCrashRecoverySimulation();
    setRecoverySlots(out.slots);
    setRecoveryReport(out.report);
    setSelectedSlotIdx(7);
    bump();
  };

  const handleStepMesdag = (steps: number, injectFlip = false) => {
    let q = mesdagQuire;
    let last = { lba16: mesdagMeta.lba16, wrapped: false, flippedBit: 0 };
    const strobe =
      (mesdagFlags.sync ? MESDAG_SYNC_LOCK : 0) |
      (mesdagFlags.dma ? MESDAG_IDE_DMA_STROBE : 0) |
      (mesdagFlags.fec ? MESDAG_FEC_HEAL : 0);
    if (injectFlip) {
      const state44 = (q >> 20n) & 0xfffffffffffn;
      let fold = state44 ^ (state44 >> 22n);
      fold ^= fold >> 11n;
      const syn = Number((fold ^ (fold >> 6n)) & 0x3fn);
      const healed = mesdagFecHeal44(state44, syn ^ 8);
      q = (healed.healed << 20n) | (q & 0xfffffn);
      last = { ...last, flippedBit: healed.flippedBit };
    } else {
      for (let i = 0; i < steps; i++) {
        const res = mesdagCarouselStep(q, 0x0abc123n, 0, strobe);
        q = res.quire;
        last = {
          lba16: res.lba16,
          wrapped: last.wrapped || res.wrapped,
          flippedBit: res.flippedBit,
        };
      }
    }
    setMesdagQuire(q);
    setMesdagMeta(last);
  };

  const handleBarterTest = (kind: 'balanced' | 'deficit' | 'kotek') => {
    const input =
      kind === 'kotek'
        ? {
            state: fsmState,
            nuOutQ16: BE100_Q16_ONE,
            valenceOutQ16: BE100_Q16_ONE,
            nuInQ16: BE100_Q16_ONE,
            valenceInQ16: BE100_Q16_ONE,
            yieldQ16: 2 << 16,
            impulseQ16: 500 << 16,
          }
        : kind === 'deficit'
          ? {
              state: fsmState,
              nuOutQ16: 2 << 16,
              valenceOutQ16: BE100_Q16_ONE,
              nuInQ16: BE100_Q16_ONE,
              valenceInQ16: BE100_Q16_ONE,
              yieldQ16: 0,
              impulseQ16: 0,
            }
          : {
              state: fsmState === 'ABORT' || fsmState === 'COMMIT' ? ('IDLE' as L5FsmState) : fsmState,
              nuOutQ16: 2 << 16,
              valenceOutQ16: 0x00018000,
              nuInQ16: 3 << 16,
              valenceInQ16: BE100_Q16_ONE,
              yieldQ16: 10 << 16,
              impulseQ16: BE100_Q16_ONE,
            };
    const out = stepL5BarterFsm(input);
    setFsmState(out.nextState);
    setFsmResult({ conceptKey: out.conceptKey, residualQ16: out.residualQ16 });
  };

  const totalThermo = covalentTotalInfo(th);

  return (
    <div className="space-y-5 min-w-0 max-w-full">
      {/* Sub-navigation bar */}
      <section className="bg-[#0d111a] border border-slate-800 rounded-md px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-base font-semibold tracking-tight text-slate-100">
            BE-1.0.0 Sovereign Kernel &amp; Be-2.0.0 Frontier
          </h1>
          <p className="text-xs text-slate-400 font-mono">
            Integer Q16.16 · BAN3 ±0x7000 · Zero floating-point in kernel paths · COBOL=0 · Fortran=0
          </p>
        </div>
        <div
          role="tablist"
          aria-label="BE-1.0.0 subsystem views"
          className="flex items-center gap-4 overflow-x-auto pb-0.5 sm:pb-0"
        >
          {SUB_TABS.map((t) => {
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSubTab(t.id)}
                className={`text-xs font-medium whitespace-nowrap shrink-0 pb-1 transition-colors cursor-pointer ${
                  active
                    ? 'text-cyan-300 border-b border-cyan-400'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* SUB-TAB 1: INTERPOSER & 4D */}
      {subTab === 'interposer' && (
        <div className="space-y-5 min-w-0">
          <section className="grid grid-cols-2 sm:grid-cols-5 gap-3 bg-[#0d111a] border border-slate-800 rounded-md p-3.5 text-xs font-mono tabular-nums">
            <div>
              <div className="text-slate-400">Sieve Masked</div>
              <div className="text-rose-400 text-sm font-semibold">{ip.sieveMaskedCount}</div>
            </div>
            <div>
              <div className="text-slate-400">HITL Promotions</div>
              <div className="text-emerald-400 text-sm font-semibold">{ip.promotionsCount}</div>
            </div>
            <div>
              <div className="text-slate-400">Demo Ticks</div>
              <div className="text-cyan-300 text-sm font-semibold">{ip.tickCount}</div>
            </div>
            <div>
              <div className="text-slate-400">Be-2.0.0 Coherence</div>
              <div className="text-amber-300 text-sm font-semibold">
                {be100FormatQ16(rt.meshCoherenceQ16)}
              </div>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <div className="text-slate-400">Legacy Oracles</div>
              <div className="text-slate-200 text-sm font-semibold">
                {rt.cobol}/{rt.fortran}/{rt.fpuOracle}
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <section className="lg:col-span-7 bg-[#0d111a] border border-slate-800 rounded-md p-4 space-y-3 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-slate-100">
                    FunnyFarm Intelligence Interposer
                  </h2>
                  <p className="text-xs text-slate-400 font-mono">
                    OP_TOOL_MISMATCH_GUARD (0x8) blocks brute impulse &gt; kotek yield (2)
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setLastInfer(interposerInfer(ip));
                      bump();
                    }}
                    className="px-2.5 py-1 text-xs rounded-sm border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 cursor-pointer"
                  >
                    Run Infer
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      interposerHitlPromote(ip, 2, lastInfer.selectedActionIdx);
                      setLastInfer(interposerInfer(ip));
                      bump();
                    }}
                    className="px-2.5 py-1 text-xs rounded-sm border border-emerald-700/70 bg-emerald-950/50 text-emerald-200 hover:bg-emerald-900/50 cursor-pointer"
                  >
                    HITL Promote ACT_2
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLastInfer(runInterposerProvingDemo(ip, 40));
                      bump();
                    }}
                    className="px-2.5 py-1 text-xs rounded-sm bg-cyan-500 text-slate-950 font-medium hover:bg-cyan-400 cursor-pointer"
                  >
                    Run 6-Tick + 40 Oja Demo
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      interposerRef.current = createInterposerProvingGround();
                      setLastInfer(interposerInfer(interposerRef.current));
                      bump();
                    }}
                    className="px-2.5 py-1 text-xs rounded-sm border border-slate-700 bg-[#070a12] text-slate-400 hover:text-slate-200 cursor-pointer"
                  >
                    Reset
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs font-mono tabular-nums border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 text-left">
                      <th className="py-1.5 pr-2">Action</th>
                      <th className="py-1.5 px-2 text-right">Raw Q16</th>
                      <th className="py-1.5 px-2 text-right">Sieved</th>
                      <th className="py-1.5 px-2">Verdict</th>
                      <th className="py-1.5 pl-2 text-right">||W_j||²</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ip.actions.map((act, j) => {
                      const admitted = lastInfer.admittedBySieve[j];
                      const winner = lastInfer.selectedActionIdx === j;
                      const energy = interposerRowEnergy(ip, j);
                      const pct = Math.min(100, Math.round((energy / (8 << 16)) * 100));
                      return (
                        <tr
                          key={act.actionId}
                          className={`border-b border-slate-800/60 ${
                            winner ? 'bg-cyan-950/30' : ''
                          }`}
                        >
                          <td className="py-2 pr-2 text-slate-200 whitespace-nowrap">
                            {act.mnemonic}
                          </td>
                          <td className="py-2 px-2 text-right text-slate-300">
                            {be100FormatQ16(lastInfer.rawActivationsQ16[j])}
                          </td>
                          <td className="py-2 px-2 text-right">
                            {admitted ? (
                              <span className={winner ? 'text-cyan-300 font-semibold' : 'text-slate-300'}>
                                {be100FormatQ16(lastInfer.sievedActivationsQ16[j])}
                              </span>
                            ) : (
                              <span className="text-rose-400">-INF</span>
                            )}
                          </td>
                          <td className="py-2 px-2 whitespace-nowrap">
                            {admitted ? (
                              <span className={winner ? 'text-cyan-300' : 'text-emerald-400'}>
                                {winner ? 'WINNER' : 'ADMIT'}
                              </span>
                            ) : (
                              <span className="text-rose-400">MASKED</span>
                            )}
                          </td>
                          <td className="py-2 pl-2">
                            <div className="flex items-center justify-end gap-2">
                              <div className="w-16 h-1.5 bg-slate-800 overflow-hidden">
                                <div
                                  className={`h-full ${winner ? 'bg-cyan-400' : 'bg-slate-500'}`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                              <span className="text-slate-400 w-14 text-right">
                                {be100FormatQ16(energy)}
                              </span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {ip.history.length > 0 && (
                <div className="border-t border-slate-800/80 pt-3">
                  <div className="text-[11px] font-mono text-slate-400 mb-1.5">
                    Recent Proving Ground Ticks
                  </div>
                  <div className="max-h-36 overflow-y-auto text-[11px] font-mono tabular-nums space-y-1">
                    {ip.history.slice(0, 8).map((h) => (
                      <div
                        key={h.tick}
                        className="flex items-center justify-between gap-2 text-slate-400 border-b border-slate-800/40 pb-0.5"
                      >
                        <span>t={h.tick}</span>
                        <span>raw={h.rawTop}</span>
                        <span className="text-cyan-300">win={h.sievedWinner}</span>
                        <span className={h.act5Masked ? 'text-rose-400' : 'text-slate-500'}>
                          ACT_5 {h.act5Masked ? 'MASKED' : 'OPEN'}
                        </span>
                        <span className="text-emerald-400">W₂={be100FormatQ16(h.w2Energy)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>

            <div className="lg:col-span-5 space-y-5 min-w-0">
              <section className="bg-[#0d111a] border border-slate-800 rounded-md p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-slate-100">
                    BE-1.0.0_4d_only Sensor Lift &amp; Exoscale
                  </h2>
                  <span className="text-xs font-mono text-amber-300">{exo.pstate}</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono tabular-nums">
                  {sensors.map((val, i) => (
                    <label key={i} className="space-y-1">
                      <span className="text-slate-400 block">S{i} {be100FormatQ16(val)}</span>
                      <input
                        type="range"
                        min={-0x7000}
                        max={0x7000}
                        step={0x0400}
                        value={val}
                        onChange={(e) => {
                          const next = [...sensors];
                          next[i] = Number(e.target.value);
                          setSensors(next);
                        }}
                        className="w-full accent-cyan-400"
                      />
                    </label>
                  ))}
                </div>

                <label className="block text-[11px] font-mono text-slate-400 space-y-1">
                  <span>λ phase bias: {be100FormatQ16(lambdaInput)}</span>
                  <input
                    type="range"
                    min={-0x7000}
                    max={0x7000}
                    step={0x0400}
                    value={lambdaInput}
                    onChange={(e) => setLambdaInput(Number(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                </label>

                <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs font-mono tabular-nums border-t border-slate-800/70 pt-2.5">
                  <dt className="text-slate-400">Pose (X, Y)</dt>
                  <dd className="text-right text-cyan-300">
                    {be100FormatQ16(pose4d.xQ16)}, {be100FormatQ16(pose4d.yQ16)}
                  </dd>
                  <dt className="text-slate-400">Pose (Z, W)</dt>
                  <dd className="text-right text-cyan-300">
                    {be100FormatQ16(pose4d.zQ16)}, {be100FormatQ16(pose4d.wQ16)}
                  </dd>
                  <dt className="text-slate-400">Morton 3D Voxel</dt>
                  <dd className="text-right text-emerald-400">{be100Hex32(pose4d.mortonVoxel)}</dd>
                  <dt className="text-slate-400">Exoscale Draw</dt>
                  <dd className="text-right text-slate-200">
                    {exo.batteryMwDrawQ16 >> 16} mW · γ={be100FormatQ16(exo.effectiveGammaQ16)}
                  </dd>
                  <dt className="text-slate-400">Activity Energy</dt>
                  <dd className="text-right text-slate-200">
                    {be100FormatQ16(exo.activityEnergyQ16)}
                  </dd>
                </dl>

                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      stepExoscaleGovernor(exo, 16, 48);
                      bump();
                    }}
                    className="px-2 py-1 text-[11px] rounded-sm border border-cyan-700/70 bg-cyan-950/40 text-cyan-200 hover:bg-cyan-900/40 cursor-pointer"
                  >
                    Inject 16-Fact Burst
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      stepExoscaleGovernor(exo, 0, 78);
                      bump();
                    }}
                    className="px-2 py-1 text-[11px] rounded-sm border border-amber-700/70 bg-amber-950/40 text-amber-200 hover:bg-amber-900/40 cursor-pointer"
                  >
                    78°C Thermal
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      stepExoscaleGovernor(exo, 0, 92);
                      bump();
                    }}
                    className="px-2 py-1 text-[11px] rounded-sm border border-rose-700/70 bg-rose-950/40 text-rose-200 hover:bg-rose-900/40 cursor-pointer"
                  >
                    92°C Clamp
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      for (let i = 0; i < 30; i++) stepExoscaleGovernor(exo, 0, 78);
                      bump();
                    }}
                    className="px-2 py-1 text-[11px] rounded-sm border border-slate-700 bg-[#070a12] text-slate-300 hover:text-slate-100 cursor-pointer"
                  >
                    Decay to Halt
                  </button>
                </div>

                <div className="border-t border-slate-800/70 pt-2.5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-200 font-medium">Sienkiewicz 5-Order Jet</span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          stepSienkiewiczJet(jet, BE100_Q16_BAN3);
                          bump();
                        }}
                        className="px-2 py-0.5 text-[11px] font-mono rounded-sm border border-slate-700 bg-slate-900 text-slate-200 cursor-pointer"
                      >
                        +BAN3
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          stepSienkiewiczJet(jet, -BE100_Q16_BAN3);
                          bump();
                        }}
                        className="px-2 py-0.5 text-[11px] font-mono rounded-sm border border-slate-700 bg-slate-900 text-slate-200 cursor-pointer"
                      >
                        -BAN3
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5 text-[10px] font-mono tabular-nums text-center">
                    {[
                      ['anchor', jet.anchor],
                      ['vel', jet.velocity],
                      ['accel', jet.accel],
                      ['jerk', jet.jerk],
                      ['snap', jet.snap],
                    ].map(([label, v]) => (
                      <div key={label as string} className="bg-[#070a12] border border-slate-800 p-1.5">
                        <div className="text-slate-500">{label}</div>
                        <div className="text-slate-200">{be100FormatQ16(v as number)}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            </div>
          </div>

          <section className="bg-[#0d111a] border border-slate-800 rounded-md p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-100">
                  Be-2.0.0_frontier 8-Specialist Runtime
                </h2>
                <p className="text-xs font-mono text-slate-400">
                  magic {rt.magicHex} · ver {rt.versionHex} · ticks {rt.ticks} · exact hex weights
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  stepBe200Frontier(rt);
                  bump();
                }}
                className="px-3 py-1.5 text-xs font-medium rounded-sm bg-cyan-500 text-slate-950 hover:bg-cyan-400 cursor-pointer"
              >
                Step Tick
              </button>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {rt.specialists.map((s) => {
                const pct = Math.min(100, Math.round((Math.abs(s.activationQ16) / BE100_Q16_BAN3) * 100));
                return (
                  <div
                    key={s.code}
                    className="bg-[#070a12] border border-slate-800 rounded-sm p-2.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between font-mono text-xs">
                      <span className="text-cyan-300 font-semibold">{s.code}</span>
                      <span className="text-slate-400 tabular-nums">
                        {be100FormatQ16(s.activationQ16)}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">{s.role}</div>
                    <div className="h-1 bg-slate-800 overflow-hidden">
                      <div className="h-full bg-emerald-400" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* SUB-TAB 2: HOLODB & RECOVERY */}
      {subTab === 'holodb' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start min-w-0">
          <section className="lg:col-span-7 bg-[#0d111a] border border-slate-800 rounded-md p-4 space-y-3 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-100">
                  64-Slot 6NF Ring Page (8×8)
                </h2>
                <p className="text-xs text-slate-400 font-mono">
                  commits {db.commitCount} · rejects {db.rejectCount} · Lyapunov V{' '}
                  {be100FormatQ16(db.systemLyapunovV)}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleRunCrashRecovery}
                  className="px-3 py-1.5 text-xs font-medium rounded-sm bg-amber-500 text-slate-950 hover:bg-amber-400 cursor-pointer"
                >
                  Run Crash Recovery Fault Test
                </button>
                {recoverySlots && (
                  <button
                    type="button"
                    onClick={() => {
                      setRecoverySlots(null);
                      setRecoveryReport(null);
                      bump();
                    }}
                    className="px-2.5 py-1.5 text-xs rounded-sm border border-slate-700 bg-[#070a12] text-slate-300 cursor-pointer"
                  >
                    Clear Fault View
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-8 gap-1.5">
              {displaySlots.map((slot) => {
                const selected = slot.slotIndex === selectedSlotIdx;
                let cls = 'bg-[#070a12] border-slate-800/80 text-slate-600';
                if (slot.corrupted) cls = 'bg-rose-950/70 border-rose-500/80 text-rose-300';
                else if (slot.dmaOffset) cls = 'bg-amber-950/60 border-amber-500/80 text-amber-300';
                else if (slot.slotIndex === 0 && slot.valid) cls = 'bg-cyan-950/60 border-cyan-500/80 text-cyan-200';
                else if (slot.valid) cls = 'bg-emerald-950/50 border-emerald-700/80 text-emerald-300';

                return (
                  <button
                    key={slot.slotIndex}
                    type="button"
                    onClick={() => setSelectedSlotIdx(slot.slotIndex)}
                    className={`h-10 rounded-sm border text-[11px] font-mono tabular-nums flex flex-col items-center justify-center leading-tight cursor-pointer ${cls} ${
                      selected ? 'ring-1 ring-cyan-300' : ''
                    }`}
                  >
                    <span>#{slot.slotIndex}</span>
                    {slot.corrupted && <span className="text-[9px]">ERR</span>}
                    {!slot.corrupted && slot.dmaOffset ? (
                      <span className="text-[9px]">+{slot.dmaOffset}B</span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-mono text-slate-400">
              <span>Cyan: Header Slot 0</span>
              <span className="text-emerald-400">Emerald: Valid 6NF Fact</span>
              <span className="text-amber-300">Amber: DMA-shifted +13B</span>
              <span className="text-rose-400">Rose: Bit-rot / Wiped</span>
            </div>

            {recoveryReport && (
              <div className="border-t border-slate-800 pt-3 space-y-2">
                <div className="text-xs font-mono text-amber-300">
                  {recoveryReport.faultSummary}
                </div>
                <dl className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs font-mono tabular-nums">
                  <div className="bg-[#070a12] border border-slate-800 p-2">
                    <dt className="text-slate-400">Palindrome Hits</dt>
                    <dd className="text-slate-100">{recoveryReport.palindromeHits}</dd>
                  </div>
                  <div className="bg-[#070a12] border border-slate-800 p-2">
                    <dt className="text-slate-400">CRC32 Verified</dt>
                    <dd className="text-emerald-400">{recoveryReport.crc32VerifiedFrames}</dd>
                  </div>
                  <div className="bg-[#070a12] border border-slate-800 p-2">
                    <dt className="text-slate-400">+13B Rescued</dt>
                    <dd className="text-amber-300">{recoveryReport.unalignedFramesRescued}</dd>
                  </div>
                  <div className="bg-[#070a12] border border-slate-800 p-2">
                    <dt className="text-slate-400">Dropped Corrupt</dt>
                    <dd className="text-rose-400">{recoveryReport.corruptedFramesDropped}</dd>
                  </div>
                  <div className="bg-[#070a12] border border-slate-800 p-2">
                    <dt className="text-slate-400">Causal Chain</dt>
                    <dd className="text-cyan-300">
                      {recoveryReport.causalChainLength} ({recoveryReport.bitExactMatch ? 'BIT-EXACT' : 'DIFF'})
                    </dd>
                  </div>
                  <div className="bg-[#070a12] border border-slate-800 p-2">
                    <dt className="text-slate-400">Recovered Root</dt>
                    <dd className="text-emerald-400">
                      {be100Hex32(recoveryReport.recoveredRootCrc32)}
                    </dd>
                  </div>
                </dl>
              </div>
            )}
          </section>

          <div className="lg:col-span-5 space-y-5 min-w-0">
            <section className="bg-[#0d111a] border border-slate-800 rounded-md p-4 space-y-3">
              <h2 className="text-sm font-semibold text-slate-100">
                Slot #{activeSlot.slotIndex} Frame Inspector
              </h2>
              <dl className="grid grid-cols-2 gap-y-1.5 gap-x-2 text-xs font-mono tabular-nums">
                <dt className="text-slate-400">Magic64</dt>
                <dd className="text-right text-slate-200 truncate">{activeSlot.frameMagicHex}</dd>
                <dt className="text-slate-400">Holon ID</dt>
                <dd className="text-right text-cyan-300">
                  0x{activeSlot.fact.kHolon.toString(16).toUpperCase().padStart(4, '0')}
                </dd>
                <dt className="text-slate-400">Axis / Opcode</dt>
                <dd className="text-right text-slate-200">
                  {activeSlot.fact.axisId} / 0x{activeSlot.fact.opcode.toString(16).toUpperCase()}
                </dd>
                <dt className="text-slate-400">Value Q16</dt>
                <dd className="text-right text-emerald-400">
                  {be100FormatQ16(activeSlot.fact.valQ16)}
                </dd>
                <dt className="text-slate-400">Prev CRC32</dt>
                <dd className="text-right text-slate-300">{be100Hex32(activeSlot.prevSlotCrc32)}</dd>
                <dt className="text-slate-400">Curr CRC32</dt>
                <dd className="text-right text-amber-300">{be100Hex32(activeSlot.currSlotCrc32)}</dd>
                <dt className="text-slate-400">Lyapunov ΔV</dt>
                <dd className="text-right text-slate-200">{be100FormatQ16(activeSlot.lyapunovDvQ16)}</dd>
                <dt className="text-slate-400">Tail Guard</dt>
                <dd className="text-right text-slate-300">{be100Hex32(activeSlot.tailGuard)}</dd>
              </dl>
            </section>

            <section className="bg-[#0d111a] border border-slate-800 rounded-md p-4 space-y-3">
              <h2 className="text-sm font-semibold text-slate-100">
                Commit 6NF Fact &amp; Bi-Dir Spine
              </h2>
              <form onSubmit={handleCommitFact} className="space-y-2.5 text-xs font-mono">
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="text-slate-400 block">Holon (hex)</span>
                    <input
                      value={factHolonHex}
                      onChange={(e) => setFactHolonHex(e.target.value)}
                      className="w-full bg-[#070a12] border border-slate-700 rounded-sm px-2 py-1 text-slate-200"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-slate-400 block">Axis (0..15)</span>
                    <input
                      type="number"
                      min={0}
                      max={15}
                      value={factAxis}
                      onChange={(e) => setFactAxis(Number(e.target.value))}
                      className="w-full bg-[#070a12] border border-slate-700 rounded-sm px-2 py-1 text-slate-200"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="text-slate-400 block">Q16 Val (hex)</span>
                    <input
                      value={factValHex}
                      onChange={(e) => setFactValHex(e.target.value)}
                      className="w-full bg-[#070a12] border border-slate-700 rounded-sm px-2 py-1 text-slate-200"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-slate-400 block">CRC32 Poly</span>
                    <select
                      value={crcPoly}
                      onChange={(e) => setCrcPoly(e.target.value as Crc32PolyId)}
                      className="w-full bg-[#070a12] border border-slate-700 rounded-sm px-2 py-1 text-slate-200"
                    >
                      <option value="ieee">IEEE</option>
                      <option value="castagnoli">Castagnoli</option>
                      <option value="koopman">Koopman</option>
                      <option value="sata">SATA</option>
                    </select>
                  </label>
                </div>
                <button
                  type="submit"
                  className="w-full py-1.5 rounded-sm bg-cyan-500 text-slate-950 font-sans font-medium hover:bg-cyan-400 cursor-pointer"
                >
                  Commit 6NF Fact
                </button>
              </form>
              <div className="text-[11px] font-mono text-slate-400 break-words">
                {lastCommitMsg}
              </div>
              <dl className="grid grid-cols-2 gap-1 text-[11px] font-mono border-t border-slate-800/70 pt-2">
                <dt className="text-slate-400">Forward read</dt>
                <dd className="text-right text-cyan-300">
                  {be100FormatQ16(
                    readForwardSpine(db, Number.parseInt(factHolonHex || '0', 16) & 0x1ff, factAxis)
                  )}
                </dd>
                <dt className="text-slate-400">Inverted head</dt>
                <dd className="text-right text-emerald-400">
                  0x{Math.max(0, readInvertedHead(db, factAxis, Number.parseInt(factValHex || '0', 16) | 0))
                    .toString(16)
                    .toUpperCase()
                    .padStart(4, '0')}
                </dd>
              </dl>
            </section>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: CAD.TECH & MESH */}
      {subTab === 'cadtech' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 min-w-0">
          <section className="bg-[#0d111a] border border-slate-800 rounded-md p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-100">CAD.tech Global Invariant</h2>
              <span
                className={`text-xs font-mono font-semibold ${
                  cadTechGlobalHolds(cad) ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {cadTechGlobalHolds(cad) ? 'SEALED' : 'VIOLATED'}
              </span>
            </div>
            <div className="flex flex-wrap gap-3 text-xs font-mono">
              <label className="inline-flex items-center gap-1.5 text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cad.ieee754Forbidden}
                  onChange={(e) => {
                    cad.ieee754Forbidden = e.target.checked;
                    bump();
                  }}
                />
                IEEE-754 forbidden
              </label>
              <label className="inline-flex items-center gap-1.5 text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cad.cqnlPlusRequired}
                  onChange={(e) => {
                    cad.cqnlPlusRequired = e.target.checked;
                    bump();
                  }}
                />
                CQNL+ required
              </label>
              <button
                type="button"
                onClick={() => {
                  cad.seal = computeCadGlobalSeal(cad);
                  bump();
                }}
                className="px-2 py-0.5 rounded-sm border border-slate-700 bg-slate-900 text-slate-200 cursor-pointer"
              >
                Reseal
              </button>
            </div>
            <div className="text-xs font-mono text-slate-400">
              Seal: <span className="text-cyan-300">{be100Hex32(cad.seal)}</span> · Expected:{' '}
              {be100Hex32(computeCadGlobalSeal(cad))}
            </div>

            <div className="border-t border-slate-800/80 pt-3 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-slate-200">
                  McMartin 16-Way O(1) Switch LUT
                </h3>
                <span className="text-xs font-mono text-amber-300">
                  out 0x{mcOut.toString(16).toUpperCase().padStart(4, '0')}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                <select
                  value={mcNibble}
                  onChange={(e) => setMcNibble(Number(e.target.value))}
                  className="bg-[#070a12] border border-slate-700 rounded-sm px-2 py-1 text-slate-200"
                >
                  {Array.from({ length: 16 }, (_, i) => (
                    <option key={i} value={i}>
                      0x{i.toString(16).toUpperCase()}
                    </option>
                  ))}
                </select>
                <input
                  value={mcFrameHex}
                  onChange={(e) => setMcFrameHex(e.target.value)}
                  className="w-20 bg-[#070a12] border border-slate-700 rounded-sm px-2 py-1 text-slate-200"
                />
                <button
                  type="button"
                  onClick={() => setMcQuire(mcmartinQuireStep(mcQuire, mcNibble))}
                  className="px-2.5 py-1 rounded-sm bg-cyan-500 text-slate-950 font-sans font-medium cursor-pointer"
                >
                  Step Quire
                </button>
              </div>
              <div className="text-[11px] font-mono text-slate-400 break-all">
                quire: 0x{mcQuire.toString(16).toUpperCase().padStart(16, '0')}
              </div>
            </div>
          </section>

          <section className="bg-[#0d111a] border border-slate-800 rounded-md p-4 space-y-3">
            <h2 className="text-sm font-semibold text-slate-100">
              Mesdag Carousel &amp; Wieczorek 5/6 Steiner Sieve
            </h2>
            <div className="space-y-2">
              <div className="flex flex-wrap gap-3 text-xs font-mono">
                <label className="inline-flex items-center gap-1 text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={mesdagFlags.sync}
                    onChange={(e) => setMesdagFlags((f) => ({ ...f, sync: e.target.checked }))}
                  />
                  SYNC
                </label>
                <label className="inline-flex items-center gap-1 text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={mesdagFlags.dma}
                    onChange={(e) => setMesdagFlags((f) => ({ ...f, dma: e.target.checked }))}
                  />
                  DMA
                </label>
                <label className="inline-flex items-center gap-1 text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={mesdagFlags.fec}
                    onChange={(e) => setMesdagFlags((f) => ({ ...f, fec: e.target.checked }))}
                  />
                  FEC
                </label>
              </div>
              <div className="flex flex-wrap gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => handleStepMesdag(1)}
                  className="px-2.5 py-1 rounded-sm border border-slate-700 bg-slate-900 text-slate-200 cursor-pointer"
                >
                  Step 1
                </button>
                <button
                  type="button"
                  onClick={() => handleStepMesdag(256)}
                  className="px-2.5 py-1 rounded-sm border border-slate-700 bg-slate-900 text-slate-200 cursor-pointer"
                >
                  Step 256
                </button>
                <button
                  type="button"
                  onClick={() => handleStepMesdag(1, true)}
                  className="px-2.5 py-1 rounded-sm border border-amber-700/70 bg-amber-950/40 text-amber-200 cursor-pointer"
                >
                  Inject Flip (syn^8)
                </button>
              </div>
              <div className="text-[11px] font-mono text-slate-400 tabular-nums">
                LBA16: <span className="text-cyan-300">{mesdagMeta.lba16}</span> · wrap:{' '}
                <span className={mesdagMeta.wrapped ? 'text-amber-300' : 'text-slate-300'}>
                  {mesdagMeta.wrapped ? 'YES' : 'NO'}
                </span>{' '}
                · flipped bit: {mesdagMeta.flippedBit}
              </div>
            </div>

            <div className="border-t border-slate-800/80 pt-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-slate-200">Wieczorek 5/6 Sieve</h3>
                <span
                  className={`text-xs font-mono font-semibold ${
                    wieResult.ok ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {wieResult.ok ? 'SOLID' : 'REJECT'}
                </span>
              </div>
              <div className="flex flex-wrap gap-2 text-xs font-mono">
                <select
                  value={wiePreset}
                  onChange={(e) => setWiePreset(e.target.value as 'valid' | 'overlap' | 'weight5')}
                  className="bg-[#070a12] border border-slate-700 rounded-sm px-2 py-1 text-slate-200"
                >
                  <option value="valid">Valid 6-ball draw</option>
                  <option value="overlap">Self-overlap (&gt;3)</option>
                  <option value="weight5">Weight-5 (0x1F)</option>
                </select>
                <button
                  type="button"
                  onClick={() => setWieSeed(wieczorekCooDispatch(wieSeed, COO_DRUM_BIAS_LOCK, 0))}
                  className="px-2.5 py-1 rounded-sm border border-slate-700 bg-slate-900 text-slate-200 cursor-pointer"
                >
                  Apply DRUM_BIAS_LOCK
                </button>
              </div>
              <div className="text-[11px] font-mono text-slate-400 tabular-nums">
                wt={wieResult.weight} · odd={wieResult.oddCount} · overlap={wieResult.overlap} ·{' '}
                {wieResult.reason}
              </div>
            </div>
          </section>

          <section className="bg-[#0d111a] border border-slate-800 rounded-md p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-100">
                CIRA+GNU Mesh Gate &amp; Panspermia 44B
              </h2>
              <span
                className={`text-xs font-mono font-semibold ${
                  ciraVerdict === 'ADMIT_MESH'
                    ? 'text-emerald-400'
                    : ciraVerdict === 'SPINOFF_INDEPENDENCE'
                      ? 'text-amber-300'
                      : 'text-rose-400'
                }`}
              >
                {ciraVerdict}
              </span>
            </div>
            <div className="flex flex-wrap gap-3 text-xs font-mono">
              <label className="inline-flex items-center gap-1 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={ciraHasSteward}
                  onChange={(e) => setCiraHasSteward(e.target.checked)}
                />
                Steward CIRA
              </label>
              <label className="inline-flex items-center gap-1 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={ciraWantsMesh}
                  onChange={(e) => setCiraWantsMesh(e.target.checked)}
                />
                Requests mesh
              </label>
              <button
                type="button"
                onClick={() =>
                  setCiraWeight((w) => (w > BE100_Q16_BAN3 ? BE100_Q16_BAN3 : BE100_Q16_BAN3 + 1))
                }
                className="px-2 py-0.5 rounded-sm border border-slate-700 bg-slate-900 text-slate-200 cursor-pointer"
              >
                {ciraWeight > BE100_Q16_BAN3 ? 'Clamp ≤ BAN3' : 'Exceed BAN3'}
              </button>
              <button
                type="button"
                onClick={() => setPsmrSeq((s) => s + 1)}
                className="px-2 py-0.5 rounded-sm border border-cyan-700/70 bg-cyan-950/40 text-cyan-200 cursor-pointer"
              >
                Pack Next PSMR Frame
              </button>
            </div>
            <dl className="grid grid-cols-2 gap-1 text-xs font-mono tabular-nums text-slate-400">
              <dt>PSMR Magic / Seq</dt>
              <dd className="text-right text-cyan-300">
                {be100Hex32(psmrFrame.magic)} #{psmrFrame.seq}
              </dd>
              <dt>Seal / Phase</dt>
              <dd className="text-right text-emerald-400">
                {be100Hex32(psmrFrame.seal)} · {psmrFrame.phase}
              </dd>
            </dl>
          </section>

          <section className="bg-[#0d111a] border border-slate-800 rounded-md p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-100">
                Covalent Physics Axioms I–IV
              </h2>
              <span className="text-xs font-mono text-emerald-400 tabular-nums">
                ΣI = {be100FormatQ16(totalThermo)} ({totalThermo === th.initialTotal ? 'CONSERVED' : 'DRIFT'})
              </span>
            </div>
            <div className="h-3 w-full bg-slate-900 flex overflow-hidden border border-slate-800">
              <div
                className="bg-cyan-500"
                style={{ width: `${(th.iFluid / th.initialTotal) * 100}%` }}
                title="Fluid"
              />
              <div
                className="bg-emerald-500"
                style={{ width: `${(th.iSolid / th.initialTotal) * 100}%` }}
                title="Solid"
              />
              <div
                className="bg-slate-700"
                style={{ width: `${(th.iVoid / th.initialTotal) * 100}%` }}
                title="Void"
              />
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs font-mono tabular-nums">
              <div>
                <span className="text-cyan-300">Fluid:</span> {be100FormatQ16(th.iFluid)}
              </div>
              <div>
                <span className="text-emerald-400">Solid:</span> {be100FormatQ16(th.iSolid)}
              </div>
              <div>
                <span className="text-slate-400">Void:</span> {be100FormatQ16(th.iVoid)}
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => {
                  covalentNucleate(th, 0x00008000);
                  bump();
                }}
                className="px-2.5 py-1 rounded-sm border border-cyan-700/70 bg-cyan-950/40 text-cyan-200 cursor-pointer"
              >
                Nucleate
              </button>
              <button
                type="button"
                onClick={() => {
                  covalentCrystallize(th, 0x00004000);
                  bump();
                }}
                className="px-2.5 py-1 rounded-sm border border-emerald-700/70 bg-emerald-950/40 text-emerald-200 cursor-pointer"
              >
                Crystallize
              </button>
              <button
                type="button"
                onClick={() => {
                  covalentMelt(th, 0x00002000);
                  bump();
                }}
                className="px-2.5 py-1 rounded-sm border border-amber-700/70 bg-amber-950/40 text-amber-200 cursor-pointer"
              >
                Melt
              </button>
              <button
                type="button"
                onClick={() => {
                  covalentReleaseVoid(th, 0x00002000);
                  bump();
                }}
                className="px-2.5 py-1 rounded-sm border border-slate-700 bg-slate-900 text-slate-300 cursor-pointer"
              >
                Release Void
              </button>
              <button
                type="button"
                onClick={() => {
                  covalentThermoTick(th, 0x00020000, 0x00010000, 0x00004000, BE100_Q16_ONE);
                  bump();
                }}
                className="px-2.5 py-1 rounded-sm bg-cyan-500 text-slate-950 font-medium cursor-pointer"
              >
                Thermo Tick
              </button>
            </div>
          </section>
        </div>
      )}

      {/* SUB-TAB 4: PROVING GROUNDS */}
      {subTab === 'proving' && (
        <div className="space-y-5 min-w-0">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <section className="lg:col-span-7 bg-[#0d111a] border border-slate-800 rounded-md p-4 space-y-3 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-slate-100">
                    Vernon 120-Bay Optical Matrix (10×12)
                  </h2>
                  <p className="text-xs font-mono text-slate-400 tabular-nums">
                    packs {vm.totalPacks} · low {vm.lowStockBays} · commits{' '}
                    <span className="text-cyan-300">{vm.lastCommittedFacts}</span> · idempotent skips{' '}
                    <span className="text-emerald-400">{vm.lastIdempotentSkips}</span>
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      vm.locale = vm.locale === 'EN' ? 'NP' : 'EN';
                      bump();
                    }}
                    className="px-2.5 py-1 text-xs font-mono rounded-sm border border-amber-700/70 bg-amber-950/40 text-amber-200 cursor-pointer"
                  >
                    F5 {vm.locale === 'EN' ? 'EN → NP' : 'NP → EN'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      vernonRef.current = createVernonMatrix();
                      bump();
                    }}
                    className="px-2.5 py-1 text-xs rounded-sm border border-slate-700 bg-[#070a12] text-slate-300 cursor-pointer"
                  >
                    Reset Wall
                  </button>
                </div>
              </div>

              <div>
                <div className="grid grid-cols-12 gap-0.5 sm:gap-1">
                  {vm.bays.map((bay) => {
                    const low = bay.packCount <= 3;
                    const displaced = bay.packCount < bay.maxCap;
                    const selected = bay.idx === selectedBayIdx;
                    return (
                      <button
                        key={bay.idx}
                        type="button"
                        onClick={() => {
                          setSelectedBayIdx(bay.idx);
                          if (bay.packCount > 0) {
                            bay.packCount--;
                            bay.restockDelta = bay.packCount - bay.maxCap;
                            vm.totalPacks--;
                            vm.lowStockBays = vm.bays.filter((b) => b.packCount <= 3).length;
                            vm.lastCommittedFacts++;
                          }
                          bump();
                        }}
                        title={`R${bay.row}:C${bay.col} · ${VERNON_BRAND_ROM[bay.brandIdx].nameEn}`}
                        className={`h-7 text-[9px] sm:text-[10px] px-0 font-mono tabular-nums rounded-sm border cursor-pointer ${
                          low
                            ? 'bg-rose-950/70 border-rose-500/80 text-rose-300'
                            : displaced
                              ? 'bg-amber-950/50 border-amber-500/70 text-amber-200'
                              : 'bg-[#070a12] border-slate-800 text-slate-400 hover:border-slate-600'
                        } ${selected ? 'ring-1 ring-cyan-300' : ''}`}
                      >
                        {bay.packCount}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-slate-800/80 pt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                <span className="text-slate-200">
                  R{activeBay.row}:C{activeBay.col} ·{' '}
                  {vm.locale === 'EN' ? activeSku.nameEn : activeSku.nameNp}
                </span>
                <span className="text-slate-400 tabular-nums">
                  {activeBay.packCount}/{activeBay.maxCap} · Δ{activeBay.restockDelta} · CRC{' '}
                  {be100Hex32(vm.rootCrc32)}
                </span>
              </div>
            </section>

            <section className="lg:col-span-5 bg-[#0d111a] border border-slate-800 rounded-md p-4 space-y-3 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-100">
                  L5 Polyglot Barter FSM
                </h2>
                <span className="text-xs font-mono text-cyan-300">{fsmState}</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(['CQNL', 'EN', 'PL', 'NP'] as PolyglotLocale[]).map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => setPolyLocale(loc)}
                    className={`px-2 py-0.5 text-[11px] font-mono rounded-sm border cursor-pointer ${
                      polyLocale === loc
                        ? 'bg-cyan-500/20 border-cyan-500 text-cyan-300'
                        : 'bg-[#070a12] border-slate-800 text-slate-400'
                    }`}
                  >
                    {loc}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => handleBarterTest('balanced')}
                  className="px-2.5 py-1 rounded-sm border border-emerald-700/70 bg-emerald-950/40 text-emerald-200 cursor-pointer"
                >
                  Balanced
                </button>
                <button
                  type="button"
                  onClick={() => handleBarterTest('deficit')}
                  className="px-2.5 py-1 rounded-sm border border-amber-700/70 bg-amber-950/40 text-amber-200 cursor-pointer"
                >
                  Deficit
                </button>
                <button
                  type="button"
                  onClick={() => handleBarterTest('kotek')}
                  className="px-2.5 py-1 rounded-sm border border-rose-700/70 bg-rose-950/40 text-rose-200 cursor-pointer"
                >
                  Hammer on Kotek
                </button>
              </div>
              <div className="bg-[#070a12] border border-slate-800 rounded-sm p-3 text-xs font-mono space-y-1">
                <div className="text-slate-100">{POLYGLOT_ROM[fsmResult.conceptKey][polyLocale]}</div>
                <div className="text-[11px] text-slate-400 tabular-nums">
                  residual: {be100FormatQ16(fsmResult.residualQ16)} · concept: {fsmResult.conceptKey}
                </div>
              </div>

              <div className="border-t border-slate-800/80 pt-3">
                <h3 className="text-xs font-semibold text-slate-200 mb-2">
                  L4 Solar-Phase OP_THERMO_GRAD (195°→265°)
                </h3>
                <div className="max-h-48 overflow-y-auto overflow-x-auto">
                  <table className="w-full text-[11px] font-mono tabular-nums border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400 text-left">
                        <th className="py-1 pr-2">Ls°</th>
                        <th className="py-1 px-2 text-right">°C</th>
                        <th className="py-1 px-2 text-right">Frost m</th>
                        <th className="py-1 px-2 text-right">SoC%</th>
                        <th className="py-1 pl-2 text-right">Kit</th>
                      </tr>
                    </thead>
                    <tbody>
                      {thermoSweep.map((r) => (
                        <tr key={r.solarLonDeg} className="border-b border-slate-800/40">
                          <td className="py-1 pr-2 text-slate-300">{r.solarLonDeg}°</td>
                          <td className="py-1 px-2 text-right text-slate-300">{r.surfaceTempC}</td>
                          <td className="py-1 px-2 text-right text-slate-300">{r.frostDepthM}</td>
                          <td className="py-1 px-2 text-right text-slate-300">{r.battSocPct}</td>
                          <td
                            className={`py-1 pl-2 text-right font-semibold ${
                              r.kitStatus === 'DEPLOY_FB0'
                                ? 'text-rose-400'
                                : r.kitStatus === 'ARMED'
                                  ? 'text-amber-300'
                                  : 'text-slate-500'
                            }`}
                          >
                            {r.kitStatus}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          </div>

          <section className="bg-[#0d111a] border border-slate-800 rounded-md p-4 space-y-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-100">
                EPOC / EBBE × Architecture Compatibility Matrix
              </h2>
              <p className="text-xs font-mono text-slate-400">
                8-bit PIC/AVR/6502 → 32-bit M0/RV32 → 64-bit x86_64/CUDA-H100 · CCI score
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-[11px] font-mono tabular-nums border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 text-left">
                    <th className="py-1.5 pr-3">Arch</th>
                    {archMatrix[0].levels.map((lv) => (
                      <th key={lv.name} className="py-1.5 px-2 whitespace-nowrap">
                        {lv.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {archMatrix.map((row) => (
                    <tr key={row.arch} className="border-b border-slate-800/50">
                      <td className="py-1.5 pr-3 text-slate-200 whitespace-nowrap">
                        {row.arch} <span className="text-slate-500">({row.wordBits}b)</span>
                      </td>
                      {row.levels.map((lv) => (
                        <td
                          key={lv.name}
                          className={`py-1.5 px-2 whitespace-nowrap ${
                            lv.kind === 'FULL'
                              ? 'text-emerald-400'
                              : lv.kind === 'PARTIAL'
                                ? 'text-amber-300'
                                : 'text-slate-600'
                          }`}
                        >
                          {lv.kind === 'SKIP' ? '—' : `${lv.kind} ${lv.cci}`}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
