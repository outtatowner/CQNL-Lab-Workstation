import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Code2,
  Copy,
  Database,
  Download,
  GitBranch,
  Grid,
  Layers,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  HwaCodeLang,
  HwaInstance,
  HwaIoEventInput,
  HwaQtElementType,
  emitHwaBundleCode,
  formatHex64,
  hwaCodeExt,
  validateHwaDepth3,
} from '../engine/fb0HwaForge';
import {
  AUDIENCE_LEVELS,
  ENCYCLOPEDIA_COMPONENTS,
} from '../engine/encyclopediaDocs';
import {
  buildDeepEncyclopediaDepth3Spec,
  computeEncyclopediaHwaStats,
  emitEncyclopediaHwaFullMarkdown,
  getEncyclopediaHwaPayload,
  queryEncyclopediaHwa,
} from '../engine/encyclopediaHwaDeep';
import { CAPABILITY_DOMAINS, CapabilityDomain } from '../engine/capabilities';

type NavTabTarget = 'fb0' | 'workstation' | 'wave' | 'network' | 'be100' | 'fourdos' | 'capabilities' | 'architecture';
type InspectorSubTab = 'l1_grid' | 'l2_fsm' | 'l3_elements' | 'data_port' | 'code_emit';

interface EncyclopediaHwaInspectorProps {
  hwa?: HwaInstance | null;
  onHwaIoEvent?: (targetId: string, event: HwaIoEventInput) => void;
  onNavigateTab?: (tab: NavTabTarget) => void;
  onCloseModal?: () => void;
  compactHeader?: boolean;
}

const CODE_LANGS: ReadonlyArray<{ id: HwaCodeLang; label: string }> = [
  { id: 'cpp', label: 'C++20' },
  { id: 'hpp', label: 'Organ HPP' },
  { id: 'ts', label: 'TypeScript' },
  { id: 'asm', label: 'ASM' },
  { id: 'lisp', label: 'LISP' },
];

export const EncyclopediaHwaInspector: React.FC<EncyclopediaHwaInspectorProps> = ({
  hwa,
  onHwaIoEvent,
  onNavigateTab,
  onCloseModal,
  compactHeader = false,
}) => {
  const [subTab, setSubTab] = useState<InspectorSubTab>('l1_grid');
  const [selectedSlotId, setSelectedSlotId] = useState<string>('slot_cell_standing_wave_layman');
  const [qtTypeFilter, setQtTypeFilter] = useState<HwaQtElementType | 'all'>('all');
  const [dataSection, setDataSection] = useState<'organs' | 'functions' | 'glossary'>('organs');
  const [domainFilter, setDomainFilter] = useState<CapabilityDomain | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [codeLang, setCodeLang] = useState<HwaCodeLang>('cpp');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const payload = useMemo(() => getEncyclopediaHwaPayload(), []);
  const fallbackSpec = useMemo(() => buildDeepEncyclopediaDepth3Spec(), []);
  const depth3 = hwa?.archetype === 'encyclopedia' ? hwa.depth3 : fallbackSpec;
  const stats = useMemo(() => computeEncyclopediaHwaStats(depth3), [depth3]);
  const validation = useMemo(() => validateHwaDepth3(depth3), [depth3]);

  const queryRes = useMemo(
    () =>
      queryEncyclopediaHwa({
        search: searchQuery,
        domain: domainFilter,
      }),
    [searchQuery, domainFilter]
  );

  const selectedSlot =
    depth3.structure.slots.find((s) => s.slotId === selectedSlotId) ?? depth3.structure.slots[0];
  const selectedCell = payload.matrixCells.find((c) => c.slotId === selectedSlot.slotId) ?? null;
  const selectedSlotElements = depth3.elements.filter(
    (e) => e.structureSlotId === selectedSlot.slotId
  );

  const qtTypeCounts = useMemo(() => {
    const map = new Map<HwaQtElementType, number>();
    for (const el of depth3.elements) {
      map.set(el.qtType, (map.get(el.qtType) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [depth3.elements]);

  const filteredElements = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return depth3.elements.filter((el) => {
      if (qtTypeFilter !== 'all' && el.qtType !== qtTypeFilter) return false;
      if (!q) return true;
      return (
        el.id.toLowerCase().includes(q) ||
        el.label.toLowerCase().includes(q) ||
        el.qtType.toLowerCase().includes(q) ||
        el.structureSlotId.toLowerCase().includes(q) ||
        el.value.toLowerCase().includes(q)
      );
    });
  }, [depth3.elements, qtTypeFilter, searchQuery]);

  const emittedCode = useMemo(() => {
    if (hwa && hwa.archetype === 'encyclopedia') {
      return emitHwaBundleCode(hwa, codeLang);
    }
    // Synthesize preview hint when viewing standalone in Docs before spawning
    return `// Spawn or focus HOLON_HWA__ENCYCLOPEDIA on /dev/fb0 for live ${codeLang.toUpperCase()} emission.\n// Currently inspecting verified deep Q<T> schema: ${stats.totalSlots} slots · ${stats.totalFsmStates} FSM states · ${stats.totalElements} Q<T> elements.\n// docDigest64 = ${stats.docDigest64}`;
  }, [hwa, codeLang, stats]);

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1600);
  };

  const downloadFile = (filename: string, content: string, mime = 'text/plain;charset=utf-8') => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const fireIo = (event: HwaIoEventInput) => {
    if (hwa && onHwaIoEvent) {
      onHwaIoEvent(hwa.id, event);
    }
  };

  const companionSlots = depth3.structure.slots.filter((s) => s.row >= 6);

  return (
    <div className="space-y-4">
      {/* Architecture Header & Live Telemetry */}
      <section className="bg-[#0d111a] border border-violet-500/40 rounded-md p-4 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
              <h2 className={`${compactHeader ? 'text-base' : 'text-lg'} font-semibold text-slate-100`}>
                encyclopedia := HWA · Deep Q&lt;T&gt; Architecture
              </h2>
              <span className="px-2 py-0.5 rounded-sm bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-[10.5px] font-mono">
                {validation.valid ? 'min_depth=3 VERIFIED' : 'INVALID'}
              </span>
              <span className="px-2 py-0.5 rounded-sm bg-violet-500/15 border border-violet-500/35 text-violet-200 text-[10.5px] font-mono">
                FSM: {depth3.fsm.currentState}
              </span>
            </div>
            <p className="text-xs font-mono text-slate-400 break-all">
              {payload.equation} · depth3Seal64={formatHex64(depth3.depth3Seal64)} · docDigest64={stats.docDigest64}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => copyText('full_md', emitEncyclopediaHwaFullMarkdown(depth3))}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-[#070a12] border border-slate-700 text-slate-200 hover:bg-slate-800 text-[11px] font-mono cursor-pointer"
            >
              {copiedKey === 'full_md' ? (
                <Check className="w-3 h-3 text-emerald-400" aria-hidden="true" />
              ) : (
                <Copy className="w-3 h-3" aria-hidden="true" />
              )}
              <span>{copiedKey === 'full_md' ? 'Copied' : 'Copy Full .md'}</span>
            </button>
            <button
              type="button"
              onClick={() =>
                downloadFile(
                  'encyclopedia_hwa_full_port.md',
                  emitEncyclopediaHwaFullMarkdown(depth3),
                  'text/markdown;charset=utf-8'
                )
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-[#070a12] border border-slate-700 text-slate-200 hover:bg-slate-800 text-[11px] font-mono cursor-pointer"
            >
              <Download className="w-3 h-3" aria-hidden="true" />
              <span>Save .md</span>
            </button>
            {onCloseModal && (
              <button
                type="button"
                onClick={onCloseModal}
                aria-label="Close deep encyclopedia inspector"
                className="p-1.5 rounded-sm bg-[#070a12] border border-slate-700 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Concise Telemetry Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-[11px] font-mono tabular-nums">
          <div className="bg-[#070a12] border border-slate-800 rounded-sm px-2.5 py-2">
            <div className="text-[9.5px] text-slate-500 uppercase">L1 Structure</div>
            <div className="text-slate-100 font-semibold mt-0.5">{stats.totalSlots} slots</div>
            <div className="text-[9.5px] text-slate-400">QtGrid(6×6)+9</div>
          </div>
          <div className="bg-[#070a12] border border-slate-800 rounded-sm px-2.5 py-2">
            <div className="text-[9.5px] text-slate-500 uppercase">L2 FSM</div>
            <div className="text-slate-100 font-semibold mt-0.5">{stats.totalFsmStates} states</div>
            <div className="text-[9.5px] text-slate-400">{stats.totalTransitions} transitions</div>
          </div>
          <div className="bg-[#070a12] border border-slate-800 rounded-sm px-2.5 py-2">
            <div className="text-[9.5px] text-slate-500 uppercase">L3 Q&lt;T&gt;</div>
            <div className="text-violet-300 font-semibold mt-0.5">{stats.totalElements} elements</div>
            <div className="text-[9.5px] text-slate-400">{stats.uniqueQtTypes.length}/13 types</div>
          </div>
          <div className="bg-[#070a12] border border-slate-800 rounded-sm px-2.5 py-2">
            <div className="text-[9.5px] text-slate-500 uppercase">Coverage</div>
            <div className="text-emerald-300 font-semibold mt-0.5">
              {Math.round(validation.structureSlotCoverage * 100)}% / {Math.round(validation.fsmStateCoverage * 100)}%
            </div>
            <div className="text-[9.5px] text-slate-400">{stats.crossLinkCount} links</div>
          </div>
          <div className="bg-[#070a12] border border-slate-800 rounded-sm px-2.5 py-2">
            <div className="text-[9.5px] text-slate-500 uppercase">Matrix Data</div>
            <div className="text-cyan-300 font-semibold mt-0.5">{stats.matrixCellCount} cells</div>
            <div className="text-[9.5px] text-slate-400">6 comp × 6 lvl</div>
          </div>
          <div className="bg-[#070a12] border border-slate-800 rounded-sm px-2.5 py-2">
            <div className="text-[9.5px] text-slate-500 uppercase">Companion</div>
            <div className="text-amber-300 font-semibold mt-0.5">{stats.organCount} organs</div>
            <div className="text-[9.5px] text-slate-400">
              {stats.functionCount} fn · {stats.glossaryCount} gl · {Math.round(stats.payloadBytes / 1024)} KB
            </div>
          </div>
        </div>
      </section>

      {/* Sub-navigation + Live Q<LineEdit> Search */}
      <section className="bg-[#0d111a] border border-slate-800 rounded-md p-2.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1">
          {[
            { id: 'l1_grid', label: 'L1 · QtGrid(6×6)+9', icon: Grid },
            { id: 'l2_fsm', label: 'L2 · 9-State FSM', icon: GitBranch },
            { id: 'l3_elements', label: `L3 · ${stats.totalElements} Q<T>`, icon: Layers },
            { id: 'data_port', label: 'Ported Data (128+)', icon: Database },
            { id: 'code_emit', label: '5-Target Code', icon: Code2 },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSubTab(tab.id as InspectorSubTab)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm border text-[11px] font-mono cursor-pointer transition-colors ${
                  active
                    ? 'bg-violet-500/20 border-violet-500/50 text-violet-100'
                    : 'bg-[#070a12] border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <label className="relative flex items-center min-w-[210px] flex-1 sm:flex-initial">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 pointer-events-none" aria-hidden="true" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              if (hwa && onHwaIoEvent) {
                fireIo({ type: 'input', text: e.target.value });
              }
            }}
            placeholder="Query Q<LineEdit> across all layers…"
            className="w-full bg-[#070a12] border border-slate-700 rounded-sm pl-8 pr-2.5 py-1 text-xs font-mono text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-violet-500/70"
          />
        </label>
      </section>

      {/* L1: QtGrid(6×6) + 9 Companion Slots */}
      {subTab === 'l1_grid' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          <div className="xl:col-span-2 space-y-3">
            <section className="bg-[#0d111a] border border-slate-800 rounded-md p-3.5 overflow-x-auto">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <h3 className="text-xs font-mono font-semibold text-slate-200">
                  Layer 1 · Primary 6×6 Matrix Slots (36 Q&lt;Label&gt; Elements)
                </h3>
                <span className="text-[10px] font-mono text-slate-500">Click any cell slot to inspect its Q&lt;T&gt; binding</span>
              </div>

              <div className="min-w-[660px]">
                <div className="grid grid-cols-[120px_repeat(6,minmax(0,1fr))] gap-1.5 mb-1.5">
                  <div className="text-[10px] font-mono text-slate-500 px-1 flex items-end">comp \ lvl</div>
                  {AUDIENCE_LEVELS.map((lvl) => (
                    <div
                      key={lvl.id}
                      className="text-[10px] font-mono text-center text-slate-300 font-semibold py-1 rounded-xs bg-[#080c15] border border-slate-800"
                    >
                      {lvl.shortLabel}
                    </div>
                  ))}
                </div>

                <div className="space-y-1.5">
                  {ENCYCLOPEDIA_COMPONENTS.map((comp) => (
                    <div key={comp.id} className="grid grid-cols-[120px_repeat(6,minmax(0,1fr))] gap-1.5">
                      <div className="flex items-center gap-1.5 px-2 py-1.5 bg-[#080c15] border border-slate-800 rounded-xs min-w-0">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: comp.accentHex }}
                          aria-hidden="true"
                        />
                        <span className="text-[10.5px] font-mono text-slate-200 truncate">{comp.title}</span>
                      </div>
                      {AUDIENCE_LEVELS.map((lvl) => {
                        const cell = payload.matrixCells.find(
                          (c) => c.componentId === comp.id && c.levelId === lvl.id
                        )!;
                        const active = selectedSlotId === cell.slotId;
                        const matchesQuery =
                          !searchQuery.trim() || queryRes.cells.some((q) => q.key === cell.key);
                        return (
                          <button
                            key={cell.slotId}
                            type="button"
                            onClick={() => {
                              setSelectedSlotId(cell.slotId);
                              fireIo({ type: 'click', localX: 40 + cell.col * 20, localY: 50 + cell.row * 16 });
                            }}
                            className={`text-left p-1.5 rounded-xs border transition-colors cursor-pointer min-h-[54px] flex flex-col justify-between ${
                              active
                                ? 'bg-violet-500/20 border-violet-400 text-slate-100'
                                : matchesQuery
                                  ? 'bg-[#070a12] border-slate-800 hover:border-slate-600 text-slate-300'
                                  : 'bg-[#070a12]/40 border-slate-900 text-slate-600 opacity-50'
                            }`}
                          >
                            <div className="text-[9.5px] font-medium line-clamp-2 leading-tight">
                              {cell.headline}
                            </div>
                            <div className="text-[8.5px] font-mono text-slate-500 mt-1 truncate">
                              r{cell.row}c{cell.col} · {cell.cellSeal64.slice(0, 8)}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* 9 Companion / Control / Binding Slots */}
            <section className="bg-[#0d111a] border border-slate-800 rounded-md p-3.5">
              <h3 className="text-xs font-mono font-semibold text-slate-200 mb-2.5">
                Layer 1 · 9 Companion, Control &amp; Binding Slots (rows 6–8)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {companionSlots.map((slot) => {
                  const active = selectedSlotId === slot.slotId;
                  return (
                    <button
                      key={slot.slotId}
                      type="button"
                      onClick={() => setSelectedSlotId(slot.slotId)}
                      className={`text-left p-2.5 rounded-sm border transition-colors cursor-pointer ${
                        active
                          ? 'bg-violet-500/20 border-violet-400'
                          : 'bg-[#070a12] border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <div className="text-[10.5px] font-mono font-semibold text-cyan-300 truncate">
                        {slot.slotId}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5 truncate">{slot.region}</div>
                      <div className="text-[9.5px] font-mono text-slate-500 mt-1">
                        r{slot.row}c{slot.col} · {slot.boundElementIds.length} Q&lt;T&gt;
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Right Slot & Q<T> Inspector Card */}
          <aside className="bg-[#0d111a] border border-violet-500/40 rounded-md p-4 space-y-3 h-fit">
            <div className="space-y-1">
              <div className="text-[10px] font-mono uppercase tracking-wider text-violet-300">
                Selected Layer-1 Slot
              </div>
              <div className="text-sm font-mono font-semibold text-slate-100 break-all">
                {selectedSlot.slotId}
              </div>
              <div className="text-[11px] font-mono text-slate-400">
                row={selectedSlot.row}, col={selectedSlot.col}, span={selectedSlot.rowSpan}×{selectedSlot.colSpan} · region={selectedSlot.region}
              </div>
            </div>

            {selectedCell && (
              <div className="bg-[#070a12] border border-slate-800 rounded-sm p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold" style={{ color: selectedCell.componentAccentHex }}>
                    {selectedCell.componentTitle} · {selectedCell.levelLabel}
                  </span>
                  {onNavigateTab && (
                    <button
                      type="button"
                      onClick={() => onNavigateTab(selectedCell.targetTab)}
                      className="inline-flex items-center gap-0.5 text-[10px] font-mono text-cyan-300 hover:text-cyan-200 cursor-pointer"
                    >
                      <span>Open</span>
                      <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                    </button>
                  )}
                </div>
                <div className="text-xs font-semibold text-slate-100">{selectedCell.headline}</div>
                <p className="text-xs text-slate-300 leading-relaxed">{selectedCell.explanation}</p>
                <div className="pt-1.5 border-t border-slate-800 text-[10.5px] font-mono text-violet-200 break-words">
                  {selectedCell.analogyOrFormula}
                </div>
                <div className="text-[10.5px] text-emerald-300">
                  <span className="font-mono uppercase text-[9.5px] mr-1">Try:</span>
                  {selectedCell.tryIt}
                </div>
                <div className="text-[9.5px] font-mono text-slate-500">
                  cellSeal64: {selectedCell.cellSeal64}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Bound Layer-3 Q&lt;T&gt; Elements ({selectedSlotElements.length})
              </div>
              {selectedSlotElements.map((el) => (
                <div
                  key={el.id}
                  className="bg-[#070a12] border border-slate-800 rounded-sm p-2.5 space-y-1 text-[10.5px] font-mono"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-violet-300 font-semibold">{el.qtType}</span>
                    <span className="text-slate-500 text-[9.5px]">{formatHex64(el.seal64).slice(0, 10)}</span>
                  </div>
                  <div className="text-slate-200 break-all">{el.id}</div>
                  <div className="text-slate-400 text-[10px] break-words">val: {el.value}</div>
                  <div className="text-[9.5px] text-emerald-300/90">
                    FSM: [{el.fsmStateIds.join(', ')}]
                  </div>
                  <div className="text-[9.5px] text-slate-500">
                    events: [{el.triggerEvents.join(', ')}]
                  </div>
                </div>
              ))}
            </div>
          </aside>
        </div>
      )}

      {/* L2: 9-State FSM */}
      {subTab === 'l2_fsm' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <section className="bg-[#0d111a] border border-slate-800 rounded-md p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-mono font-semibold text-slate-200">
                Layer 2 · {depth3.fsm.states.length} States
              </h3>
              <span className="text-[10px] font-mono text-slate-400">
                transitions={depth3.fsm.transitionCount} · {depth3.fsm.lastTransition}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {depth3.fsm.states.map((st) => {
                const isCurrent = st.id === depth3.fsm.currentState;
                return (
                  <div
                    key={st.id}
                    className={`p-2.5 rounded-sm border text-[11px] font-mono space-y-1 ${
                      isCurrent
                        ? 'bg-violet-500/20 border-violet-400 text-slate-100'
                        : 'bg-[#070a12] border-slate-800 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[10.5px] truncate">{st.id}</span>
                      <span className="text-[9.5px] text-slate-500 shrink-0">×{st.enteredCount}</span>
                    </div>
                    <div className="text-[10px] text-slate-400 font-sans">{st.label}</div>
                    <div className="text-[9.5px] text-cyan-300 truncate">{st.invariant}</div>
                    <div className="text-[9.5px] text-emerald-300/90">
                      {st.linkedElementIds.length} linked Q&lt;T&gt; elements
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="bg-[#0d111a] border border-slate-800 rounded-md p-3.5 space-y-2.5">
            <h3 className="text-xs font-mono font-semibold text-slate-200">
              Guarded Transitions ({depth3.fsm.transitions.length})
            </h3>
            <div className="space-y-1.5 max-h-[420px] overflow-y-auto pr-1">
              {depth3.fsm.transitions.map((tr, idx) => (
                <div
                  key={`${tr.from}-${tr.to}-${idx}`}
                  className="bg-[#070a12] border border-slate-800 rounded-sm px-2.5 py-2 flex items-center justify-between gap-2 text-[10.5px] font-mono"
                >
                  <div className="min-w-0">
                    <div className="text-slate-200 truncate">
                      <span className="text-cyan-300">{tr.from}</span>
                      <span className="text-slate-500 mx-1">──{tr.onEvent}──▶</span>
                      <span className="text-violet-300">{tr.to}</span>
                    </div>
                    <div className="text-[9.5px] text-slate-500 truncate">
                      guard: {tr.guard} · updates {tr.updatesElementIds.length} Q&lt;T&gt;
                    </div>
                  </div>
                  {hwa && onHwaIoEvent && (tr.onEvent === 'click' || tr.onEvent === 'wheel' || tr.onEvent === 'key_down' || tr.onEvent === 'focus' || tr.onEvent === 'input') && (
                    <button
                      type="button"
                      onClick={() =>
                        fireIo(
                          tr.onEvent === 'wheel'
                            ? { type: 'wheel', deltaY: 120 }
                            : tr.onEvent === 'key_down'
                              ? { type: 'key_down', key: 'l' }
                              : tr.onEvent === 'input'
                                ? { type: 'input', text: 'ban3' }
                                : tr.onEvent === 'focus'
                                  ? { type: 'focus' }
                                  : { type: 'click', localX: 40, localY: 60 }
                        )
                      }
                      className="px-2 py-0.5 rounded-xs border border-slate-700 text-slate-300 hover:border-violet-400 hover:text-white text-[9.5px] shrink-0 cursor-pointer"
                    >
                      fire
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* L3: All 51 Q<T> Elements across all 13 canonical types */}
      {subTab === 'l3_elements' && (
        <section className="bg-[#0d111a] border border-slate-800 rounded-md p-3.5 space-y-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setQtTypeFilter('all')}
              className={`px-2 py-0.5 rounded-sm border text-[10.5px] font-mono cursor-pointer ${
                qtTypeFilter === 'all'
                  ? 'bg-violet-500/20 border-violet-400 text-violet-100'
                  : 'bg-[#070a12] border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              All ({depth3.elements.length})
            </button>
            {qtTypeCounts.map(([type, count]) => (
              <button
                key={type}
                type="button"
                onClick={() => setQtTypeFilter(type)}
                className={`px-2 py-0.5 rounded-sm border text-[10.5px] font-mono cursor-pointer ${
                  qtTypeFilter === type
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-100'
                    : 'bg-[#070a12] border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {type} ({count})
              </button>
            ))}
          </div>

          <div className="overflow-x-auto max-h-[460px] overflow-y-auto border border-slate-800 rounded-sm">
            <table className="w-full min-w-[780px] text-left border-collapse text-[11px] font-mono">
              <thead className="sticky top-0 bg-[#080c15] border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="px-2.5 py-2">Type</th>
                  <th className="px-2.5 py-2">Element ID</th>
                  <th className="px-2.5 py-2">L1 Slot</th>
                  <th className="px-2.5 py-2">L2 FSM States</th>
                  <th className="px-2.5 py-2">Value / Data</th>
                  <th className="px-2.5 py-2">seal64</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filteredElements.map((el) => (
                  <tr
                    key={el.id}
                    onClick={() => {
                      setSelectedSlotId(el.structureSlotId);
                      setSubTab('l1_grid');
                    }}
                    className="hover:bg-slate-900/50 cursor-pointer"
                  >
                    <td className="px-2.5 py-2 text-violet-300 font-semibold whitespace-nowrap">{el.qtType}</td>
                    <td className="px-2.5 py-2 text-slate-200 whitespace-nowrap">{el.id}</td>
                    <td className="px-2.5 py-2 text-cyan-300 whitespace-nowrap">
                      {el.structureSlotId} ({el.row},{el.col})
                    </td>
                    <td className="px-2.5 py-2 text-emerald-300/90 text-[10px]">
                      {el.fsmStateIds.slice(0, 3).join(', ')}
                      {el.fsmStateIds.length > 3 ? ` +${el.fsmStateIds.length - 3}` : ''}
                    </td>
                    <td className="px-2.5 py-2 text-slate-300 max-w-[260px] truncate font-sans text-xs">
                      {el.value}
                    </td>
                    <td className="px-2.5 py-2 text-slate-500 whitespace-nowrap">
                      {formatHex64(el.seal64).slice(0, 10)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Ported Companion Data: 128 Organs, Functions & Glossary */}
      {subTab === 'data_port' && (
        <section className="bg-[#0d111a] border border-slate-800 rounded-md p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setDataSection('organs')}
                className={`px-2.5 py-1 rounded-sm border text-[11px] font-mono cursor-pointer ${
                  dataSection === 'organs'
                    ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                    : 'bg-[#070a12] border-slate-800 text-slate-400'
                }`}
              >
                OrganCatalog128 ({queryRes.organs.length}/{payload.organs.length})
              </button>
              <button
                type="button"
                onClick={() => setDataSection('functions')}
                className={`px-2.5 py-1 rounded-sm border text-[11px] font-mono cursor-pointer ${
                  dataSection === 'functions'
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-100'
                    : 'bg-[#070a12] border-slate-800 text-slate-400'
                }`}
              >
                FunctionIndex ({queryRes.functions.length}/{payload.functions.length})
              </button>
              <button
                type="button"
                onClick={() => setDataSection('glossary')}
                className={`px-2.5 py-1 rounded-sm border text-[11px] font-mono cursor-pointer ${
                  dataSection === 'glossary'
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                    : 'bg-[#070a12] border-slate-800 text-slate-400'
                }`}
              >
                GlossaryBank ({queryRes.glossary.length}/{payload.glossary.length})
              </button>
            </div>
            <span className="text-[10.5px] font-mono text-slate-500">
              {queryRes.totalMatches} matches across all layers
            </span>
          </div>

          {dataSection === 'organs' && (
            <>
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => setDomainFilter('all')}
                  className={`px-2 py-0.5 rounded-xs border text-[10px] font-mono cursor-pointer ${
                    domainFilter === 'all'
                      ? 'bg-slate-700 border-slate-500 text-white'
                      : 'bg-[#070a12] border-slate-800 text-slate-400'
                  }`}
                >
                  All 10 domains
                </button>
                {CAPABILITY_DOMAINS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDomainFilter(d)}
                    className={`px-2 py-0.5 rounded-xs border text-[10px] font-mono cursor-pointer ${
                      domainFilter === d
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : 'bg-[#070a12] border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
              <div className="overflow-x-auto max-h-[420px] overflow-y-auto border border-slate-800 rounded-sm">
                <table className="w-full min-w-[700px] text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-[#080c15] border-b border-slate-800 text-[10.5px] font-mono text-slate-400">
                    <tr>
                      <th className="px-2.5 py-2">Organ ID</th>
                      <th className="px-2.5 py-2">Domain</th>
                      <th className="px-2.5 py-2">Plain-English Summary</th>
                      <th className="px-2.5 py-2">Why It Matters</th>
                      <th className="px-2.5 py-2">seal64</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {queryRes.organs.map((o) => (
                      <tr key={o.id} className="hover:bg-slate-900/40">
                        <td className="px-2.5 py-2 font-mono text-[11px] text-cyan-300 whitespace-nowrap">{o.id}</td>
                        <td className="px-2.5 py-2 font-mono text-[10.5px] text-amber-200 whitespace-nowrap">{o.domain}</td>
                        <td className="px-2.5 py-2 text-slate-200">{o.summary}</td>
                        <td className="px-2.5 py-2 text-slate-400">{o.whyItMatters}</td>
                        <td className="px-2.5 py-2 font-mono text-[10px] text-slate-500 whitespace-nowrap">
                          {o.organSeal64.slice(0, 10)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {dataSection === 'functions' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[440px] overflow-y-auto pr-1">
              {queryRes.functions.map((fn) => (
                <article
                  key={`${fn.module}:${fn.name}`}
                  className="bg-[#070a12] border border-slate-800 rounded-sm p-3 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                    <span className="text-cyan-300 font-semibold truncate">{fn.name}</span>
                    <span className="text-slate-500 text-[10px] shrink-0">{fn.module}</span>
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">{fn.plainEnglish}</p>
                  <p className="text-[11px] text-slate-400">{fn.whyItMatters}</p>
                  <div className="text-[10px] font-mono text-amber-200/90 pt-1 border-t border-slate-800/80">
                    {fn.constraints}
                  </div>
                </article>
              ))}
            </div>
          )}

          {dataSection === 'glossary' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[440px] overflow-y-auto pr-1">
              {queryRes.glossary.map((g) => (
                <article key={g.term} className="bg-[#070a12] border border-slate-800 rounded-sm p-3 space-y-1">
                  <div className="text-xs font-mono font-semibold text-emerald-300">{g.term}</div>
                  <div className="text-[11px] font-medium text-slate-200">{g.short}</div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">{g.explanation}</p>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Emitted Code Preview (5 targets) */}
      {subTab === 'code_emit' && (
        <section className="bg-[#0d111a] border border-slate-800 rounded-md p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1">
              {CODE_LANGS.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setCodeLang(l.id)}
                  className={`px-2.5 py-1 rounded-sm border text-[11px] font-mono cursor-pointer ${
                    codeLang === l.id
                      ? 'bg-cyan-500/20 border-cyan-400 text-cyan-100'
                      : 'bg-[#070a12] border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => copyText('code', emittedCode)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-[#070a12] border border-slate-700 text-slate-200 text-[11px] font-mono cursor-pointer"
              >
                {copiedKey === 'code' ? (
                  <Check className="w-3 h-3 text-emerald-400" aria-hidden="true" />
                ) : (
                  <Copy className="w-3 h-3" aria-hidden="true" />
                )}
                <span>{copiedKey === 'code' ? 'Copied' : 'Copy'}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadFile(`holon_hwa__encyclopedia${hwaCodeExt(codeLang)}`, emittedCode)
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-[#070a12] border border-slate-700 text-slate-200 text-[11px] font-mono cursor-pointer"
              >
                <Download className="w-3 h-3" aria-hidden="true" />
                <span>Save</span>
              </button>
            </div>
          </div>
          <pre className="bg-[#05080f] border border-slate-800 rounded-sm p-3 text-[11px] font-mono text-slate-300 overflow-x-auto max-h-[440px] leading-relaxed">
            {emittedCode}
          </pre>
        </section>
      )}
    </div>
  );
};
