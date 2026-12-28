import React, { useMemo, useState } from 'react';
import {
  Copy,
  Check,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  GitMerge,
  LayoutGrid,
  Minus,
  Minimize2,
  Plus,
  Send,
  Square,
  Trash2,
  X,
  ShieldCheck,
} from 'lucide-react';
import {
  Fb0CompositorMode,
  Fb0HwaForgeState,
  HWA_PRESETS,
  HwaCodeLang,
  HwaIoEventInput,
  O_EBBE_BUNDLE_STATS,
  emitHwaBundleCode,
  formatHex64,
  formatSealHex,
  hwaCodeExt,
  queryHwaAnswerSet,
  resolveHwaStackRecursive,
  runFb0HwaSelfTest,
  validateHwaDepth3,
} from '../engine/fb0HwaForge';
import {
  AmalgamPipelineSession,
  FormalHwaSpec,
  advanceAmalgamPipelineStepAsync,
  createAmalgamPipelineSession,
  runHwaAmalgamPipelineAsync,
} from '../engine/hwaAmalgamPipeline';

interface Fb0HwaForgePanelProps {
  forge: Fb0HwaForgeState;
  onGenerate: (intent: string, presetId?: string) => void;
  onFocus: (id: string) => void;
  onToggleVisible: (id: string) => void;
  onToggleMinimize: (id: string) => void;
  onToggleMaximize?: (id: string) => void;
  onRemove: (id: string) => void;
  onTile: () => void;
  onRecombineTop: () => void;
  onClearAll: () => void;
  onSetMode: (mode: Fb0CompositorMode) => void;
  onHwaIoEvent?: (targetId: string, event: HwaIoEventInput) => void;
  onCommitForge?: (nextForge: Fb0HwaForgeState) => void;
}

const COMPOSITOR_MODES: ReadonlyArray<{ id: Fb0CompositorMode; label: string }> = [
  { id: 'wave_and_hwa', label: 'Wave + HWAs' },
  { id: 'hwa_only', label: 'HWAs Only' },
  { id: 'wave_only', label: 'Wave Only' },
];

export const Fb0HwaForgePanel: React.FC<Fb0HwaForgePanelProps> = ({
  forge,
  onGenerate,
  onFocus,
  onToggleVisible,
  onToggleMinimize,
  onToggleMaximize,
  onRemove,
  onTile,
  onRecombineTop,
  onClearAll,
  onSetMode,
  onHwaIoEvent,
  onCommitForge,
}) => {
  const [intent, setIntent] = useState<string>('');
  const [ioInputText, setIoInputText] = useState<string>('');
  const [hwaQuery, setHwaQuery] = useState<string>('HWA <>');
  const [appliedQuery, setAppliedQuery] = useState<string>('HWA <>');
  const [codeLang, setCodeLang] = useState<HwaCodeLang>('cpp');
  const [copied, setCopied] = useState<boolean>(false);
  const [pipelineSpec, setPipelineSpec] = useState<string>('amalgam paint + graphing calculator + 6NF grid');
  const [pipelineSession, setPipelineSession] = useState<AmalgamPipelineSession | null>(null);
  const [expandedForgeStep, setExpandedForgeStep] = useState<string | null>(null);
  const [isResearching, setIsResearching] = useState<boolean>(false);

  const activeHwa =
    forge.hwas.find((h) => h.id === forge.activeHwaId) ??
    forge.hwas[forge.hwas.length - 1] ??
    null;

  const selfTest = useMemo(() => runFb0HwaSelfTest(forge), [forge]);
  const answerSet = useMemo(
    () => queryHwaAnswerSet(forge, appliedQuery),
    [forge, appliedQuery]
  );
  const stackResolution = useMemo(() => resolveHwaStackRecursive(forge), [forge]);
  const activeDepth3Check = useMemo(
    () => (activeHwa ? validateHwaDepth3(activeHwa.depth3) : null),
    [activeHwa]
  );

  const activeFormalSpec = useMemo<FormalHwaSpec | null>(() => {
    if (pipelineSession?.researcher?.formalSpec) {
      return pipelineSession.researcher.formalSpec;
    }
    const step2 = activeHwa?.amalgamTrace?.steps.find((s) => s.role === 'researcher');
    if (step2?.artifactCode) {
      try {
        const parsed = JSON.parse(step2.artifactCode) as { formalSpec?: FormalHwaSpec };
        if (parsed && parsed.formalSpec && Array.isArray(parsed.formalSpec.baseNilDefinitions)) {
          return parsed.formalSpec;
        }
      } catch {
        return null;
      }
    }
    return null;
  }, [pipelineSession, activeHwa]);

  const handlePipelineStep = async () => {
    const spec = pipelineSpec.trim() || 'qtgrid amalgam widget';
    const baseSession =
      !pipelineSession || pipelineSession.stage === 'complete' || pipelineSession.spec !== spec
        ? createAmalgamPipelineSession(spec)
        : pipelineSession;
    const willResearch = baseSession.stage === 'diplomat';
    if (willResearch) setIsResearching(true);
    try {
      const res = await advanceAmalgamPipelineStepAsync(baseSession, forge);
      setPipelineSession(res.session);
      if (res.nextForge !== forge && onCommitForge) {
        onCommitForge(res.nextForge);
      }
    } finally {
      if (willResearch) setIsResearching(false);
    }
  };

  const handlePipelineRunAll = async () => {
    const spec = pipelineSpec.trim() || 'qtgrid amalgam widget';
    if (onCommitForge) {
      setIsResearching(true);
      try {
        const res = await runHwaAmalgamPipelineAsync(forge, spec);
        setPipelineSession(res.session);
        onCommitForge(res.nextForge);
      } finally {
        setIsResearching(false);
      }
    } else {
      onGenerate(spec);
    }
  };

  const codePreview = activeHwa ? emitHwaBundleCode(activeHwa, codeLang) : '';
  const codeExt = hwaCodeExt(codeLang);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!intent.trim()) return;
    onGenerate(intent.trim());
    setIntent('');
  };

  const handleCopy = async () => {
    if (!codePreview) return;
    try {
      await navigator.clipboard.writeText(codePreview);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      // Clipboard may be blocked in sandboxed iframe
    }
  };

  const handleDownload = () => {
    if (!activeHwa || !codePreview) return;
    const blob = new Blob([codePreview], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeHwa.symbolName.toLowerCase()}${codeExt}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const sortedHwas = [...forge.hwas].sort((a, b) => a.slot - b.slot);

  return (
    <section
      aria-label="HWA on /dev/fb0 generator"
      className="bg-[#0d111a] border border-slate-800 rounded-md p-4 space-y-4 min-w-0 max-w-full"
    >
      {/* Header + compositor mode toggle */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-slate-100">
            HWA Generator · /dev/fb0 Forge
          </h2>
          <p className="text-xs font-mono text-slate-400">
            Spawn Q16.16/BAN3 HOLON_HWA__* surfaces onto 384×384 /dev/fb0 (drag title bars inside canvas)
          </p>
        </div>

        <div
          className="flex flex-wrap items-center gap-1"
          role="group"
          aria-label="Framebuffer compositor mode"
        >
          {COMPOSITOR_MODES.map((m) => {
            const active = forge.compositorMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                aria-pressed={active}
                onClick={() => onSetMode(m.id)}
                className={`px-2.5 py-1 text-[11px] font-mono rounded-sm border transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-cyan-500/15 border-cyan-500/60 text-cyan-300'
                    : 'bg-[#070a12] border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Free-text generator form */}
      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2 min-w-0">
        <label htmlFor="hwa-intent-input" className="sr-only">
          Describe an HWA to generate on /dev/fb0
        </label>
        <input
          id="hwa-intent-input"
          type="text"
          value={intent}
          onChange={(e) => setIntent(e.target.value)}
          placeholder="Describe HWA (e.g. sprite platformer, sine plot calculator, 6NF grid)…"
          className="flex-1 min-w-0 bg-[#070a12] border border-slate-700 rounded-sm px-3 py-2 text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-sm text-xs font-medium bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Generate HWA</span>
        </button>
      </form>

      {/* Preset family buttons from o_ebbe manifest */}
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
          <span>HOLON_HWA__* presets</span>
          <span className="text-slate-500">{forge.hwas.length}/8 active · BAN3 ±0x7000</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {HWA_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onGenerate(preset.defaultPrompt, preset.id)}
              className="px-2 py-1 text-[11px] font-mono rounded-sm border border-slate-800 bg-[#070a12] text-slate-300 hover:border-cyan-500/60 hover:text-cyan-200 transition-colors whitespace-nowrap cursor-pointer"
            >
              {preset.shortLabel}
            </button>
          ))}
        </div>
      </div>

      {/* Layout & autopoietic recombination controls */}
      <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-800/70">
        <button
          type="button"
          onClick={onTile}
          disabled={forge.hwas.length === 0}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm text-xs border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap cursor-pointer"
        >
          <LayoutGrid className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
          <span>Tile on /dev/fb0</span>
        </button>

        <button
          type="button"
          onClick={onRecombineTop}
          disabled={forge.hwas.length < 2}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm text-xs border border-amber-700/70 bg-amber-950/35 text-amber-200 hover:bg-amber-900/40 disabled:opacity-40 whitespace-nowrap cursor-pointer"
        >
          <GitMerge className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
          <span>Recombine Top 2</span>
        </button>

        <button
          type="button"
          onClick={onClearAll}
          disabled={forge.hwas.length === 0}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm text-xs border border-slate-700 bg-[#070a12] text-slate-400 hover:text-rose-300 hover:border-rose-700/70 disabled:opacity-40 whitespace-nowrap cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Clear HWAs</span>
        </button>

        <div className="ml-auto flex items-center gap-1.5 text-[11px] font-mono">
          <ShieldCheck
            className={`w-3.5 h-3.5 ${selfTest.allPassed ? 'text-emerald-400' : 'text-rose-400'}`}
            aria-hidden="true"
          />
          <span className={selfTest.allPassed ? 'text-emerald-400' : 'text-rose-400'}>
            {selfTest.checks.filter((c) => c.passed).length}/{selfTest.checks.length} checks
          </span>
        </div>
      </div>

      <p className="text-[11px] font-mono text-slate-400 truncate" title={forge.lastEvent}>
        {forge.lastEvent}
      </p>

      {/* Active HWA list */}
      <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
        {sortedHwas.length === 0 ? (
          <div className="text-xs font-mono text-slate-500 border border-dashed border-slate-800 rounded-sm p-3 text-center">
            No HWAs spawned. Click a preset or describe one above to mount on /dev/fb0.
          </div>
        ) : (
          sortedHwas.map((hwa) => {
            const isActive = activeHwa?.id === hwa.id;
            return (
              <div
                key={hwa.id}
                onClick={() => (onHwaIoEvent ? onHwaIoEvent(hwa.id, { type: 'focus' }) : onFocus(hwa.id))}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (onHwaIoEvent) {
                      onHwaIoEvent(hwa.id, { type: 'focus' });
                    } else {
                      onFocus(hwa.id);
                    }
                  }
                }}
                className={`flex flex-wrap items-center justify-between gap-2 px-2.5 py-2 rounded-sm border text-xs font-mono tabular-nums transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-slate-900/90 border-cyan-500/60 text-slate-100'
                    : 'bg-[#070a12] border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="min-w-0 flex-1 flex items-center gap-2">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: hwa.accentHex }}
                    aria-hidden="true"
                  />
                  <span className="text-cyan-300 shrink-0">
                    {hwa.slot === 0 ? 'HOLON_1' : `SLOT_${hwa.slot}`}
                  </span>
                  <span className="truncate font-semibold">{hwa.symbolName}</span>
                </div>

                <div className="flex items-center gap-2 shrink-0 text-[11px] text-slate-400">
                  <span className="hidden sm:inline">
                    {formatSealHex(hwa.seal)}
                  </span>
                  <span className="hidden md:inline">
                    {hwa.w}×{hwa.h}
                  </span>
                  <button
                    type="button"
                    aria-label={hwa.minimized ? `Restore ${hwa.title}` : `Minimize ${hwa.title}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (onHwaIoEvent) {
                        onHwaIoEvent(hwa.id, { type: 'minimize' });
                      } else {
                        onToggleMinimize(hwa.id);
                      }
                    }}
                    className="p-1 text-slate-400 hover:text-slate-100 cursor-pointer"
                  >
                    <Minus className="w-3 h-3" aria-hidden="true" />
                  </button>
                  {onToggleMaximize && (
                    <button
                      type="button"
                      aria-label={hwa.io.maximized ? `Unmaximize ${hwa.title}` : `Maximize ${hwa.title}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (onHwaIoEvent) {
                          onHwaIoEvent(hwa.id, { type: hwa.io.maximized ? 'restore' : 'maximize' });
                        } else {
                          onToggleMaximize(hwa.id);
                        }
                      }}
                      className="p-1 text-slate-400 hover:text-cyan-300 cursor-pointer"
                    >
                      {hwa.io.maximized ? (
                        <Minimize2 className="w-3 h-3" aria-hidden="true" />
                      ) : (
                        <Square className="w-2.5 h-2.5" aria-hidden="true" />
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label={hwa.visible ? `Hide ${hwa.title}` : `Show ${hwa.title}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleVisible(hwa.id);
                    }}
                    className="p-1 text-slate-400 hover:text-slate-100 cursor-pointer"
                  >
                    {hwa.visible ? (
                      <Eye className="w-3 h-3" aria-hidden="true" />
                    ) : (
                      <EyeOff className="w-3 h-3" aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${hwa.title}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemove(hwa.id);
                    }}
                    className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                  >
                    <X className="w-3 h-3" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Bi-directional Windowing Toolkit I/O Bridge */}
      {activeHwa && onHwaIoEvent && (
        <div className="space-y-2.5 pt-3 border-t border-slate-800/80 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-semibold text-slate-200 font-mono">
                Bi-Directional Windowing I/O Bridge · {activeHwa.symbolName}
              </h3>
              <p className="text-[11px] font-mono text-slate-500">
                Clicks, keys, input, wheel, move, resize, minimize, maximize, restore &amp; close flow HOST ↔ HWA
              </p>
            </div>
            <span className="text-[11px] font-mono text-cyan-300 tabular-nums">
              IN {activeHwa.io.inbox.length} · OUT {activeHwa.io.outbox.length} · clicks {activeHwa.io.clickCount}
            </span>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!ioInputText) return;
              onHwaIoEvent(activeHwa.id, { type: 'input', text: ioInputText });
              onHwaIoEvent(activeHwa.id, { type: 'key_down', key: 'Enter', code: 'Enter' });
              setIoInputText('');
            }}
            className="flex flex-col sm:flex-row gap-2 min-w-0"
          >
            <label htmlFor="hwa-io-input" className="sr-only">
              Send input text to active HWA
            </label>
            <input
              id="hwa-io-input"
              type="text"
              value={ioInputText}
              onChange={(e) => setIoInputText(e.target.value)}
              placeholder={`Send input/key to ${activeHwa.title}…`}
              className="flex-1 min-w-0 bg-[#070a12] border border-slate-700 rounded-sm px-3 py-1.5 text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
            />
            <button
              type="submit"
              disabled={!ioInputText}
              className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-sm text-xs font-mono border border-cyan-500/60 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-40 whitespace-nowrap cursor-pointer"
            >
              <Send className="w-3 h-3" aria-hidden="true" />
              <span>Send I/O</span>
            </button>
          </form>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() =>
                onHwaIoEvent(activeHwa.id, {
                  type: 'click',
                  localX: Math.round(activeHwa.w / 2),
                  localY: Math.round(activeHwa.h / 2) - 16,
                  button: 0,
                })
              }
              className="px-2 py-0.5 text-[10px] font-mono rounded-sm border border-slate-800 bg-[#070a12] text-slate-300 hover:border-cyan-500/60 cursor-pointer"
            >
              Click Body
            </button>
            <button
              type="button"
              onClick={() => onHwaIoEvent(activeHwa.id, { type: 'key_down', key: ' ', code: 'Space' })}
              className="px-2 py-0.5 text-[10px] font-mono rounded-sm border border-slate-800 bg-[#070a12] text-slate-300 hover:border-cyan-500/60 cursor-pointer"
            >
              Key Space
            </button>
            <button
              type="button"
              onClick={() => onHwaIoEvent(activeHwa.id, { type: 'wheel', deltaY: -120, localX: 40, localY: 40 })}
              className="px-2 py-0.5 text-[10px] font-mono rounded-sm border border-slate-800 bg-[#070a12] text-slate-300 hover:border-cyan-500/60 cursor-pointer"
            >
              Wheel +
            </button>
            <button
              type="button"
              onClick={() => onHwaIoEvent(activeHwa.id, { type: 'focus' })}
              className="px-2 py-0.5 text-[10px] font-mono rounded-sm border border-slate-800 bg-[#070a12] text-slate-300 hover:border-cyan-500/60 cursor-pointer"
            >
              Focus
            </button>
            <button
              type="button"
              onClick={() => onHwaIoEvent(activeHwa.id, { type: 'minimize' })}
              className="px-2 py-0.5 text-[10px] font-mono rounded-sm border border-slate-800 bg-[#070a12] text-slate-300 hover:border-cyan-500/60 cursor-pointer"
            >
              {activeHwa.minimized ? 'Restore' : 'Minimize'}
            </button>
            <button
              type="button"
              onClick={() =>
                onHwaIoEvent(activeHwa.id, {
                  type: activeHwa.io.maximized ? 'restore' : 'maximize',
                })
              }
              className="px-2 py-0.5 text-[10px] font-mono rounded-sm border border-slate-800 bg-[#070a12] text-slate-300 hover:border-cyan-500/60 cursor-pointer"
            >
              {activeHwa.io.maximized ? 'Unmax' : 'Maximize'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[10.5px] font-mono">
            <div className="bg-[#05080f] border border-slate-800 rounded-sm p-2 max-h-28 overflow-y-auto space-y-0.5">
              <div className="text-slate-500">HOST → HWA (Inbox)</div>
              {activeHwa.io.inbox.length === 0 ? (
                <div className="text-slate-600">No events captured yet</div>
              ) : (
                [...activeHwa.io.inbox].reverse().slice(0, 6).map((ev) => (
                  <div key={ev.seq} className="flex items-center justify-between gap-2 text-cyan-200 tabular-nums">
                    <span className="shrink-0">#{ev.seq} {ev.type}</span>
                    <span className="text-slate-400 truncate">
                      {ev.text ?? ev.key ?? (ev.localX !== undefined ? `${ev.localX},${ev.localY}` : ev.deltaY !== undefined ? `dy=${Math.round(ev.deltaY)}` : '')}
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="bg-[#05080f] border border-slate-800 rounded-sm p-2 max-h-28 overflow-y-auto space-y-0.5">
              <div className="text-slate-500">HWA → HOST (Outbox)</div>
              {activeHwa.io.outbox.length === 0 ? (
                <div className="text-slate-600">Awaiting HWA replies</div>
              ) : (
                [...activeHwa.io.outbox].reverse().slice(0, 6).map((rp) => (
                  <div key={rp.seq} className="flex items-center justify-between gap-2 text-emerald-300 tabular-nums">
                    <span className="shrink-0">#{rp.eventSeq} {rp.action}</span>
                    <span className="text-slate-400 truncate">{rp.detail}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Multi-Step Amalgam Synthesis Pipeline (Diplomat → Researcher → Professor → Engineer → Amalgam) */}
      <div className="space-y-2.5 pt-3 border-t border-slate-800/80 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-semibold text-slate-200 font-mono">
              Multi-Step Amalgam Pipeline · Diplomat → Researcher → Professor → Engineer
            </h3>
            <p className="text-[11px] font-mono text-slate-500">
              Feed a spec to Diplomat, step through Researcher dossier &amp; Professor min_depth=3 rubric, and emit via Engineer
            </p>
          </div>
          <span className="text-[11px] font-mono text-emerald-400">
            stage: {pipelineSession?.stage ?? 'idle'}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 min-w-0">
          <label htmlFor="hwa-amalgam-spec" className="sr-only">
            Specification for multi-step amalgam pipeline
          </label>
          <input
            id="hwa-amalgam-spec"
            type="text"
            value={pipelineSpec}
            onChange={(e) => setPipelineSpec(e.target.value)}
            placeholder="Describe amalgam spec (e.g. paint + calculator + 6NF grid)…"
            className="flex-1 min-w-0 bg-[#070a12] border border-slate-700 rounded-sm px-3 py-1.5 text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
          />
          <button
            type="button"
            disabled={isResearching}
            onClick={() => void handlePipelineStep()}
            className="px-3 py-1.5 rounded-sm text-xs font-mono border border-violet-500/60 bg-violet-500/15 text-violet-200 hover:bg-violet-500/25 disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            {isResearching && pipelineSession?.stage === 'diplomat'
              ? 'Researching ()…'
              : !pipelineSession || pipelineSession.stage === 'complete' || pipelineSession.spec !== pipelineSpec.trim()
                ? 'Step 1: Diplomat'
                : pipelineSession.stage === 'diplomat'
                  ? 'Step 2: Researcher'
                  : pipelineSession.stage === 'researcher'
                    ? 'Step 3: Professor'
                    : 'Step 4–5: Engineer & Mount'}
          </button>
          <button
            type="button"
            disabled={isResearching}
            onClick={() => void handlePipelineRunAll()}
            className="px-3 py-1.5 rounded-sm text-xs font-mono bg-emerald-500 text-slate-950 hover:bg-emerald-400 disabled:opacity-50 font-medium whitespace-nowrap cursor-pointer"
          >
            {isResearching ? 'Researching ()…' : 'Run All Steps'}
          </button>
        </div>

        {(pipelineSession?.steps ?? activeHwa?.amalgamTrace?.steps ?? []).length > 0 && (
          <div className="space-y-1.5 bg-[#05080f] border border-slate-800 rounded-sm p-2.5 text-[11px] font-mono">
            {(pipelineSession?.steps ?? activeHwa?.amalgamTrace?.steps ?? []).map((st) => {
              const roleColor =
                st.role === 'diplomat'
                  ? 'text-emerald-400'
                  : st.role === 'researcher'
                    ? 'text-sky-400'
                    : st.role === 'professor'
                      ? 'text-violet-400'
                      : st.role === 'engineer'
                        ? 'text-amber-300'
                        : 'text-cyan-300';
              const stepKey = `${st.step}-${st.role}`;
              const isOpen = expandedForgeStep === stepKey;
              return (
                <div key={stepKey} className="space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2 tabular-nums">
                    <div className="min-w-0 flex-1">
                      <span className={`font-semibold uppercase mr-2 ${roleColor}`}>
                        {st.step}. {st.role}
                      </span>
                      <span className="text-slate-300">{st.summary}</span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {typeof st.chainVerified === 'boolean' && (
                        <span
                          className={`px-1 py-0.5 rounded-xs text-[9px] font-semibold ${
                            st.chainVerified
                              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                              : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                          }`}
                        >
                          {st.chainVerified ? 'CHAIN OK' : 'MISMATCH'}
                        </span>
                      )}
                      <span className="text-slate-500">
                        {st.inHandoffHex64 ? `${st.inHandoffHex64.slice(0, 8)}→` : ''}
                        {st.handoffHex64.slice(0, 10)}
                      </span>
                      {st.artifactCode && (
                        <button
                          type="button"
                          onClick={() => setExpandedForgeStep(isOpen ? null : stepKey)}
                          className="px-1.5 py-0.5 text-[9.5px] rounded-sm border border-slate-700 bg-[#0a0f1a] text-cyan-300 hover:text-cyan-100 cursor-pointer"
                        >
                          {isOpen ? 'Hide' : 'View'}
                        </button>
                      )}
                    </div>
                  </div>
                  {isOpen && st.artifactCode && (
                    <div className="border border-slate-800 rounded-sm bg-[#03060b] overflow-hidden">
                      <div className="flex items-center justify-between px-2 py-1 border-b border-slate-800 text-[9.5px] text-slate-400">
                        <span>{st.artifactFilename ?? `${st.role}_step_${st.step}.json`}</span>
                        <span className="tabular-nums">
                          {st.inHandoffHex64 ? `in ${st.inHandoffHex64} → ` : ''}out {st.handoffHex64}
                        </span>
                      </div>
                      <pre className="p-2 text-[10px] text-slate-300 overflow-x-auto max-h-48 leading-relaxed">
                        {st.artifactCode}
                      </pre>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Formal HWA Spec & External Base () Definitions */}
        {activeFormalSpec && (
          <div className="bg-[#05080f] border border-sky-900/60 rounded-sm p-3 space-y-2.5 text-[11px] font-mono">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-sky-300 font-semibold">
                  Formal HWA Spec ({activeFormalSpec.specId}) · Base () Definitions
                </div>
                <div className="text-[10px] text-slate-400 truncate">
                  {activeFormalSpec.equation} · {activeFormalSpec.externalSourceCount} external · {activeFormalSpec.fallbackCount} canonical fallback
                </div>
              </div>
              <span
                className={`px-1.5 py-0.5 rounded-xs text-[10px] border tabular-nums ${
                  activeFormalSpec.congruentWholeVerified
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                }`}
              >
                congruence {Math.round(activeFormalSpec.congruenceScore01 * 100)}% ·{' '}
                {activeFormalSpec.congruentWholeVerified ? 'WHOLE OK' : 'PARTIAL'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {activeFormalSpec.baseNilDefinitions.map((def) => {
                const isExternal = def.source !== 'canonical_fallback';
                return (
                  <div
                    key={`${def.role}-${def.normalizedTerm}`}
                    className="bg-[#070b14] border border-slate-800 rounded-sm p-2 space-y-1 min-w-0"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-100 font-semibold truncate">{def.term}</span>
                      <span
                        className={`px-1 py-0.5 rounded-xs text-[9px] shrink-0 border ${
                          isExternal
                            ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-200'
                            : 'border-slate-700 bg-slate-900 text-slate-400'
                        }`}
                      >
                        {isExternal ? 'wikipedia' : 'fallback'}
                      </span>
                    </div>
                    <div className="text-[9.5px] text-violet-300 truncate">{def.nilAtom}</div>
                    <p className="text-[10px] text-slate-400 leading-snug break-words">
                      {def.definition}
                    </p>
                    {def.sourceUrl && (
                      <a
                        href={def.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[9.5px] text-sky-400 hover:text-sky-200 underline underline-offset-2"
                      >
                        <ExternalLink className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">Source article</span>
                      </a>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="text-[10px] text-slate-300 bg-[#03060b] border border-slate-800/80 rounded-sm p-2 break-words">
              {activeFormalSpec.resolvedWholeSummary}
            </div>

            <pre className="bg-[#03060b] border border-slate-800/80 rounded-sm p-2 text-[9.5px] text-slate-400 overflow-x-auto max-h-36 leading-relaxed">
              {activeFormalSpec.formalDefinitionSexp}
            </pre>
          </div>
        )}
      </div>

      {/* Strict min_depth = 3 Inspector (L1 Structure · L2 FSM · L3 Q<T> Elements) */}
      {activeHwa && activeDepth3Check && (
        <div className="space-y-2.5 pt-3 border-t border-slate-800/80 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-semibold text-slate-200 font-mono">
                Strict min_depth = 3 Hierarchy · {activeHwa.symbolName}
              </h3>
              <p className="text-[11px] font-mono text-slate-500">
                1: Structure ({activeHwa.depth3.structure.kind}) · 2: State Machine ({activeHwa.depth3.fsm.states.length} states) · 3: Q&lt;T&gt; elements ({activeHwa.depth3.elements.length})
              </p>
            </div>
            <span
              className={`text-[11px] font-mono tabular-nums ${
                activeDepth3Check.valid ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {activeDepth3Check.valid
                ? `DEPTH ${activeDepth3Check.actualDepth} VALID · L1 ${Math.round(activeDepth3Check.structureSlotCoverage * 100)}% · L2 ${Math.round(activeDepth3Check.fsmStateCoverage * 100)}%`
                : `INVALID (${activeDepth3Check.errors.length})`}
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-2 text-[10.5px] font-mono">
            {/* Layer 1: Structure */}
            <div className="bg-[#05080f] border border-slate-800 rounded-sm p-2 space-y-1">
              <div className="text-sky-400 font-semibold">
                L1 · {activeHwa.depth3.structure.kind} ({activeHwa.depth3.structure.rows}×{activeHwa.depth3.structure.cols})
              </div>
              {activeHwa.depth3.structure.slots.map((sl) => (
                <div key={sl.slotId} className="flex items-center justify-between gap-2 text-slate-300">
                  <span className="truncate">
                    ({sl.row},{sl.col}) {sl.region}
                  </span>
                  <span className="text-slate-500 shrink-0">{sl.boundElementIds.length} Q&lt;T&gt;</span>
                </div>
              ))}
            </div>

            {/* Layer 2: State Machine */}
            <div className="bg-[#05080f] border border-slate-800 rounded-sm p-2 space-y-1">
              <div className="text-violet-400 font-semibold">
                L2 · FSM ({activeHwa.depth3.fsm.transitionCount} tx)
              </div>
              <div className="flex flex-wrap gap-1">
                {activeHwa.depth3.fsm.states.map((st) => {
                  const isCurr = st.id === activeHwa.depth3.fsm.currentState;
                  return (
                    <span
                      key={st.id}
                      className={`px-1.5 py-0.5 rounded-sm border text-[10px] tabular-nums ${
                        isCurr
                          ? 'border-violet-400 bg-violet-500/20 text-violet-200'
                          : 'border-slate-800 bg-[#070a12] text-slate-400'
                      }`}
                    >
                      {st.id} ({st.enteredCount})
                    </span>
                  );
                })}
              </div>
              <div className="text-[10px] text-slate-500 truncate">
                last: {activeHwa.depth3.fsm.lastTransition}
              </div>
            </div>

            {/* Layer 3: Q<T> Elements */}
            <div className="bg-[#05080f] border border-slate-800 rounded-sm p-2 space-y-1 max-h-36 overflow-y-auto">
              <div className="text-emerald-400 font-semibold">
                L3 · Q&lt;T&gt; Elements ({activeHwa.depth3.elements.length})
              </div>
              {activeHwa.depth3.elements.map((el) => (
                <div key={el.id} className="flex flex-col border-b border-slate-900 pb-0.5 last:border-b-0">
                  <div className="flex items-center justify-between gap-2 text-slate-200">
                    <span className="text-cyan-300 truncate">{el.qtType} {el.label}</span>
                    <span className="text-amber-300 truncate max-w-[90px]">{el.value || '—'}</span>
                  </div>
                  <div className="text-[9.5px] text-slate-500 truncate">
                    L1:{el.structureSlotId} ↔ L2:[{el.fsmStateIds.join(', ')}]
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Human Language Spec: HWA := human_language := (logical && qualia) | qualia := definable */}
      {activeHwa?.humanLanguage && (
        <div className="space-y-2.5 pt-3 border-t border-slate-800/80 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <h3 className="text-xs font-semibold text-slate-200 font-mono">
                Human Language Spec · logical &amp;&amp; qualia := definable
              </h3>
              <p className="text-[11px] font-mono text-slate-500">
                {activeHwa.humanLanguage.summary}
              </p>
            </div>
            <span className="text-[10.5px] font-mono text-pink-300 tabular-nums">
              {activeHwa.humanLanguage.humanLangHex64}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[10.5px] font-mono">
            <div className="bg-[#070a12] border border-slate-800 rounded-sm p-2.5 space-y-1.5 min-w-0">
              <div className="text-[10px] uppercase tracking-wider text-cyan-300">
                Logical · {activeHwa.humanLanguage.logicalSubject}
              </div>
              <div className="text-slate-300">
                <span className="text-slate-500">predicates: </span>
                {activeHwa.humanLanguage.logicalPredicates.join(', ')}
              </div>
              <div className="text-slate-300">
                <span className="text-slate-500">actions: </span>
                {activeHwa.humanLanguage.logicalActions.join(', ')}
              </div>
              <ul className="space-y-0.5 text-slate-400">
                {activeHwa.humanLanguage.logicalRules.slice(0, 3).map((rule, idx) => (
                  <li key={idx}>• {rule}</li>
                ))}
              </ul>
            </div>

            <div className="bg-[#070a12] border border-slate-800 rounded-sm p-2.5 space-y-1.5 min-w-0">
              <div className="text-[10px] uppercase tracking-wider text-pink-300">
                Definable Qualia ({activeHwa.humanLanguage.qualia.length})
              </div>
              <div className="space-y-1.5">
                {activeHwa.humanLanguage.qualia.map((q) => (
                  <div
                    key={q.id}
                    className="border border-slate-800/80 rounded-sm px-2 py-1.5 bg-[#0a0f1a] space-y-0.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-slate-100 font-semibold">
                        <span
                          className="inline-block w-2.5 h-2.5 rounded-xs border border-white/20 shrink-0"
                          style={{ backgroundColor: q.accentHex }}
                          aria-hidden="true"
                        />
                        {q.label}
                      </span>
                      <span className="text-[9.5px] text-slate-400 tabular-nums">
                        {q.motionRate.toFixed(2)}× · {q.tactileFeedback}
                      </span>
                    </div>
                    <div className="text-[9.5px] text-slate-400 break-words">
                      {q.definition}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Co-defining HWA equations & query HWA <> recursive addition answer set */}
      <div className="space-y-2.5 pt-3 border-t border-slate-800/80 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-xs font-semibold text-slate-200 font-mono">
              HWA := (. HWA HWA[]) · each HWA resolves (. ASM (. LISP ())) as ()
            </h3>
            <p className="text-[11px] font-mono text-slate-500">
              Stack: {stackResolution.expr} · Recursive addition is the answer set to query HWA &lt;&gt;
            </p>
          </div>
          <span
            className={`text-[11px] font-mono ${
              answerSet.equationChecks.allVerified ? 'text-emerald-400' : 'text-amber-400'
            }`}
          >
            {answerSet.equationChecks.allVerified ? 'ALL VERIFIED · 0x1F · as ()' : 'CHECK EQUATIONS'}
          </span>
        </div>

        {activeHwa && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 text-[11px] font-mono tabular-nums">
            <div className="bg-[#070a12] border border-slate-800 rounded-sm px-2.5 py-1.5 min-w-0">
              <div className="text-slate-500">factum (ASM)</div>
              <div className="text-amber-300 truncate">{formatHex64(activeHwa.algebra.asmPole64)}</div>
            </div>
            <div className="bg-[#070a12] border border-slate-800 rounded-sm px-2.5 py-1.5 min-w-0">
              <div className="text-slate-500">datum (. LISP ())</div>
              <div className="text-cyan-300 truncate">{formatHex64(activeHwa.algebra.lispTail64)}</div>
            </div>
            <div className="bg-[#070a12] border border-slate-800 rounded-sm px-2.5 py-1.5 min-w-0">
              <div className="text-slate-500">(. HWA HWA[]) · d={activeHwa.additiveStack.depth}</div>
              <div className="text-emerald-300 truncate">{formatHex64(activeHwa.algebra.ringPair64)}</div>
            </div>
            <div className="bg-[#070a12] border border-slate-800 rounded-sm px-2.5 py-1.5 min-w-0">
              <div className="text-slate-500">I/O wire digest</div>
              <div className="text-violet-300 truncate">{formatHex64(activeHwa.algebra.ioWireDigest64)}</div>
            </div>
            <div className="bg-[#070a12] border border-slate-800 rounded-sm px-2.5 py-1.5 min-w-0">
              <div className="text-slate-500">as () · stage</div>
              <div className="text-slate-200 truncate">
                {activeHwa.algebra.resolvesToNil ? '()' : 'OPEN'} · 0x
                {activeHwa.algebra.stageMask.toString(16).toUpperCase().padStart(2, '0')}
              </div>
            </div>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setAppliedQuery(hwaQuery.trim() || 'HWA <>');
          }}
          className="flex flex-col sm:flex-row gap-2 min-w-0"
        >
          <label htmlFor="hwa-query-input" className="sr-only">
            Query HWA answer set
          </label>
          <input
            id="hwa-query-input"
            type="text"
            value={hwaQuery}
            onChange={(e) => setHwaQuery(e.target.value)}
            placeholder="HWA <> or HWA <paint> or HWA <slot:0>"
            className="flex-1 min-w-0 bg-[#070a12] border border-slate-700 rounded-sm px-3 py-1.5 text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
          />
          <button
            type="submit"
            className="px-3 py-1.5 rounded-sm text-xs font-mono border border-cyan-500/60 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25 whitespace-nowrap cursor-pointer"
          >
            Run Query
          </button>
        </form>

        <div className="flex flex-wrap gap-1.5">
          {['HWA <>', 'HWA <slot:0>', 'HWA <factum>', 'HWA <datum>', 'HWA <paint>'].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setHwaQuery(preset);
                setAppliedQuery(preset);
              }}
              className={`px-2 py-0.5 text-[10px] font-mono rounded-sm border cursor-pointer ${
                appliedQuery === preset
                  ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-200'
                  : 'border-slate-800 bg-[#070a12] text-slate-400 hover:text-slate-200'
              }`}
            >
              {preset}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-[11px] font-mono tabular-nums">
          <div className="bg-[#05080f] border border-slate-800/80 rounded-sm px-2.5 py-1.5">
            <div className="text-slate-500">Terms (n)</div>
            <div className="text-slate-100">
              {answerSet.reduction.count} · base=()
            </div>
          </div>
          <div className="bg-[#05080f] border border-slate-800/80 rounded-sm px-2.5 py-1.5">
            <div className="text-slate-500">Energy Σ Q16</div>
            <div className="text-amber-300">
              {answerSet.reduction.energySumQ16}
              <span className="text-slate-500"> (clamp {answerSet.reduction.clampedEnergyQ16})</span>
            </div>
          </div>
          <div className="bg-[#05080f] border border-slate-800/80 rounded-sm px-2.5 py-1.5">
            <div className="text-slate-500">Weight Σ Q8 / Tick Σ</div>
            <div className="text-cyan-300">
              {answerSet.reduction.weightSumQ8} / {answerSet.reduction.tickSum}
            </div>
          </div>
          <div className="bg-[#05080f] border border-slate-800/80 rounded-sm px-2.5 py-1.5 min-w-0">
            <div className="text-slate-500">Answer Digest64</div>
            <div className="text-emerald-300 truncate">{answerSet.reduction.answerDigestHex64}</div>
          </div>
        </div>

        <div className="bg-[#05080f] border border-slate-800 rounded-sm p-2.5 text-[11px] font-mono space-y-1 max-h-36 overflow-y-auto">
          <div className="text-slate-500">
            Recursive addition trace ({answerSet.query}) — {answerSet.equationChecks.recursiveAddIdentity ? 'identity verified' : 'mismatch'}:
          </div>
          {answerSet.trace.length === 0 ? (
            <div className="text-slate-400">base () =&gt; 0 (empty answer set)</div>
          ) : (
            answerSet.trace.map((step) => (
              <div
                key={`${step.id}-${step.depth}`}
                className="flex flex-wrap items-center justify-between gap-2 text-slate-300 tabular-nums"
              >
                <span className="text-cyan-300">
                  d={step.depth} {step.expr}
                </span>
                <span className="text-slate-400 truncate">
                  {step.symbolName} · +{step.termEnergyQ16} → {step.partialEnergySumQ16} Q16
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Emitted organ source inspector */}
      {activeHwa && (
        <div className="space-y-2 pt-2 border-t border-slate-800/80 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Emitted HWA language">
              {(['cpp', 'hpp', 'ts', 'asm', 'lisp'] as HwaCodeLang[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  role="tab"
                  aria-selected={codeLang === lang}
                  onClick={() => setCodeLang(lang)}
                  className={`px-2 py-1 text-[11px] font-mono rounded-sm border cursor-pointer ${
                    codeLang === lang
                      ? 'bg-slate-800 border-slate-600 text-cyan-300'
                      : 'bg-[#070a12] border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {hwaCodeExt(lang)}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono rounded-sm border border-slate-700 bg-[#070a12] text-slate-300 hover:text-slate-100 cursor-pointer"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-400" aria-hidden="true" /> : <Copy className="w-3 h-3" aria-hidden="true" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono rounded-sm border border-slate-700 bg-[#070a12] text-slate-300 hover:text-slate-100 cursor-pointer"
              >
                <Download className="w-3 h-3" aria-hidden="true" />
                <span>Download</span>
              </button>
            </div>
          </div>

          <pre className="bg-[#05080f] border border-slate-800 rounded-sm p-3 text-[11px] font-mono text-slate-300 overflow-x-auto max-h-56 leading-relaxed">
            {codePreview}
          </pre>
        </div>
      )}

      {/* Honest provenance strip for o_ebbe_code_bundle_ecfb6de4.txt */}
      <p className="text-[11px] font-mono text-slate-500 pt-1 border-t border-slate-800/60">
        {O_EBBE_BUNDLE_STATS.fileName}: manifest-only ({O_EBBE_BUNDLE_STATS.skippedBinary.toLocaleString()} SKIPPED_BINARY · {O_EBBE_BUNDLE_STATS.hwaPathCount} HWA paths · {O_EBBE_BUNDLE_STATS.fb0PathCount} /dev/fb0 paths · 0 source bodies). Synthesizing deterministic Q16/BAN3 HWAs in browser.
      </p>
    </section>
  );
};
