import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Database,
  Download,
  Eraser,
  GitMerge,
  LayoutGrid,
  Minus,
  Maximize2,
  Minimize2,
  Send,
  ShieldCheck,
  Square,
  Terminal,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { BeSpeechOverlayState } from '../engine/ebbeSpeechEngine';
import { StandingWaveState } from '../engine/standingWave';
import { formatHex8 } from '../engine/cqnlMath';
import {
  Fb0Bounds,
  Fb0CompositorMode,
  Fb0HwaForgeState,
  HwaInstance,
  HwaIoEventInput,
  formatSealHex,
} from '../engine/fb0HwaForge';
import {
  AI_STUDIO_ENVELOPE,
  ConsoleMessage,
  ConsoleRoleMode,
  GGUF_CATALOG,
  GGUF_PROFILES,
  GgufProfileId,
  MinGgufMountStatus,
} from '../engine/minGgufSet';
import { Fb0Canvas } from './Fb0Canvas';
import { EncyclopediaHwaInspector } from './EncyclopediaHwaInspector';

interface Fb0ConsoleLandingProps {
  waveRef: React.MutableRefObject<StandingWaveState>;
  weightsQ8Ref: React.MutableRefObject<Int16Array>;
  clearToken: number;
  running: boolean;
  forge: Fb0HwaForgeState;
  ggufStatus: MinGgufMountStatus;
  frontalSizeMB: number;
  frontalMaxRamMB: number;
  atomHash: number;
  coherenceQ16: number;
  messages: ConsoleMessage[];
  roleMode: ConsoleRoleMode;
  inputValue: string;
  onBoundsChange: (bounds: Fb0Bounds) => void;
  onInputChange: (value: string) => void;
  onSendMessage: (text: string) => void;
  onSetRoleMode: (mode: ConsoleRoleMode) => void;
  onSelectProfile: (profileId: GgufProfileId) => void;
  onSelectHwa: (id: string) => void;
  onMoveHwa: (id: string, x: number, y: number, bounds: Fb0Bounds) => void;
  onResizeHwa: (id: string, w: number, h: number, bounds: Fb0Bounds) => void;
  onToggleMinimizeHwa: (id: string) => void;
  onToggleMaximizeHwa?: (id: string, bounds: Fb0Bounds) => void;
  onCloseHwa?: (id: string) => void;
  onHwaIoEvent?: (targetId: string, event: HwaIoEventInput, boundsOverride?: Fb0Bounds) => void;
  onCycleFocus?: (reverse: boolean) => void;
  onEnsureConsoleHwa: (bounds: Fb0Bounds) => void;
  onSetMode: (mode: Fb0CompositorMode) => void;
  onTile: (bounds: Fb0Bounds) => void;
  onRecombineTop: () => void;
  onClearWave: () => void;
  onClearHwas: () => void;
  pendingSpecSummary?: string;
  pendingSpecTurns?: number;
  onClearPendingSpec?: () => void;
  onOpenDocs?: () => void;
  onOpenEncyclopediaHwa?: (bounds: Fb0Bounds) => void;
  onEnsureBeEntityHwa?: (bounds: Fb0Bounds) => void;
  nonCriticalGraphics?: boolean;
  onToggleNonCriticalGraphics?: () => void;
  speechRef?: React.MutableRefObject<BeSpeechOverlayState | null>;
  speechMuted?: boolean;
  onToggleSpeechMuted?: () => void;
  onSpeakSample?: () => void;
  liveCaption?: string;
}

const ROLE_MODES: ReadonlyArray<{ id: ConsoleRoleMode; label: string }> = [
  { id: 'auto', label: 'Auto' },
  { id: 'diplomat', label: 'Diplomat' },
  { id: 'engineer', label: 'Engineer' },
];

const COMPOSITOR_MODES: ReadonlyArray<{ id: Fb0CompositorMode; label: string }> = [
  { id: 'wave_and_hwa', label: 'Wave+HWA' },
  { id: 'hwa_only', label: 'HWA Only' },
  { id: 'wave_only', label: 'Wave Only' },
];

const QUICK_PROMPTS: ReadonlyArray<string> = [
  'encyclopedia := HWA',
  "let's play tic-tac-toe",
  'fun interface',
  'ask the engineer',
  'amalgam paint + 6NF grid',
  '/depth3',
  'HWA <>',
];

export const Fb0ConsoleLanding: React.FC<Fb0ConsoleLandingProps> = ({
  waveRef,
  weightsQ8Ref,
  clearToken,
  running,
  forge,
  ggufStatus,
  frontalSizeMB,
  frontalMaxRamMB,
  atomHash,
  coherenceQ16,
  messages,
  roleMode,
  inputValue,
  onBoundsChange,
  onInputChange,
  onSendMessage,
  onSetRoleMode,
  onSelectProfile,
  onSelectHwa,
  onMoveHwa,
  onResizeHwa,
  onToggleMinimizeHwa,
  onToggleMaximizeHwa,
  onCloseHwa,
  onHwaIoEvent,
  onCycleFocus,
  onEnsureConsoleHwa,
  onSetMode,
  onTile,
  onRecombineTop,
  onClearWave,
  onClearHwas,
  pendingSpecSummary,
  pendingSpecTurns,
  onClearPendingSpec,
  onOpenDocs,
  onOpenEncyclopediaHwa,
  onEnsureBeEntityHwa,
  nonCriticalGraphics = true,
  onToggleNonCriticalGraphics,
  speechRef,
  speechMuted = false,
  onToggleSpeechMuted,
  onSpeakSample,
  liveCaption,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const transcriptRef = useRef<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = useState<Fb0Bounds>({ w: 1280, h: 780 });
  const [showGgufDrawer, setShowGgufDrawer] = useState<boolean>(false);
  const [showEncInspector, setShowEncInspector] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedStepIds, setExpandedStepIds] = useState<Record<string, boolean>>({});
  const toggleStepArtifact = (msgId: string, currentlyOpen: boolean) => {
    setExpandedStepIds((prev) => ({ ...prev, [msgId]: !currentlyOpen }));
  };
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );

  const dragWinRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const resizeWinRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    origW: number;
    origH: number;
  } | null>(null);

  // Measure screen-sized /dev/fb0 stage accurately
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      const desktop = window.innerWidth >= 768;
      setIsDesktop(desktop);
      const next: Fb0Bounds = {
        w: Math.max(360, Math.round(rect.width)),
        h: Math.max(360, Math.round(rect.height)),
      };
      setStageSize((prev) => (prev.w === next.w && prev.h === next.h ? prev : next));
      onBoundsChange(next);
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener('resize', update);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [onBoundsChange]);

  // Keep transcript pinned to latest line without scrolling the outer page
  useEffect(() => {
    const el = transcriptRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages.length]);

  const consoleHwa: HwaInstance | undefined = forge.hwas.find(
    (h) => h.archetype === 'console_io'
  );
  const hideHwaIds = consoleHwa ? [consoleHwa.id] : [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) return;
    if (consoleHwa && onHwaIoEvent) {
      onHwaIoEvent(consoleHwa.id, { type: 'input', text: inputValue.trim() }, stageSize);
      onHwaIoEvent(consoleHwa.id, { type: 'key_down', key: 'Enter', code: 'Enter' }, stageSize);
    }
    onSendMessage(inputValue.trim());
  };

  const handleCopyCode = async (msgId: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(msgId);
      window.setTimeout(() => setCopiedId(null), 1400);
    } catch {
      // Clipboard may be restricted in sandboxed iframe
    }
  };

  const handleDownloadCode = (filename: string, code: string) => {
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleWinHeaderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!consoleHwa || !isDesktop) return;
    if ((e.target as HTMLElement).closest('button')) return;
    onSelectHwa(consoleHwa.id);
    dragWinRef.current = {
      id: consoleHwa.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: consoleHwa.x,
      origY: consoleHwa.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleWinHeaderPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragWinRef.current) return;
    const dx = e.clientX - dragWinRef.current.startX;
    const dy = e.clientY - dragWinRef.current.startY;
    onMoveHwa(
      dragWinRef.current.id,
      dragWinRef.current.origX + dx,
      dragWinRef.current.origY + dy,
      stageSize
    );
  };

  const handleWinHeaderPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragWinRef.current;
    dragWinRef.current = null;
    if (!drag || !consoleHwa) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
      onHwaIoEvent?.(
        drag.id,
        {
          type: 'move',
          rect: { x: drag.origX + dx, y: drag.origY + dy, w: consoleHwa.w, h: consoleHwa.h },
        },
        stageSize
      );
    }
  };

  const handleResizePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!consoleHwa || !isDesktop) return;
    e.stopPropagation();
    onSelectHwa(consoleHwa.id);
    resizeWinRef.current = {
      id: consoleHwa.id,
      startX: e.clientX,
      startY: e.clientY,
      origW: consoleHwa.w,
      origH: consoleHwa.h,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleResizePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!resizeWinRef.current) return;
    const dx = e.clientX - resizeWinRef.current.startX;
    const dy = e.clientY - resizeWinRef.current.startY;
    onResizeHwa(
      resizeWinRef.current.id,
      resizeWinRef.current.origW + dx,
      resizeWinRef.current.origH + dy,
      stageSize
    );
  };

  const handleResizePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const resize = resizeWinRef.current;
    resizeWinRef.current = null;
    if (!resize || !consoleHwa) return;
    const dx = e.clientX - resize.startX;
    const dy = e.clientY - resize.startY;
    if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
      onHwaIoEvent?.(
        resize.id,
        {
          type: 'resize',
          rect: { x: consoleHwa.x, y: consoleHwa.y, w: resize.origW + dx, h: resize.origH + dy },
        },
        stageSize
      );
    }
  };

  const speakerLabelClass = (speaker: ConsoleMessage['speaker']): string => {
    if (speaker === 'diplomat') return 'text-emerald-400';
    if (speaker === 'researcher') return 'text-sky-400';
    if (speaker === 'professor') return 'text-violet-400';
    if (speaker === 'engineer') return 'text-amber-300';
    if (speaker === 'user') return 'text-cyan-300';
    return 'text-slate-400';
  };

  const speakerLabelText = (speaker: ConsoleMessage['speaker']): string => {
    if (speaker === 'diplomat') return 'DIPLOMAT · INTAKE';
    if (speaker === 'researcher') return 'RESEARCHER · DOSSIER';
    if (speaker === 'professor') return 'PROFESSOR · D3 RUBRIC';
    if (speaker === 'engineer') return 'ENGINEER · AMALGAM';
    if (speaker === 'user') return 'YOU';
    return 'SYS · /dev/fb0';
  };

  const isConsoleActive = consoleHwa && forge.activeHwaId === consoleHwa.id;
  const budgetBarPct = Math.min(100, Math.round((ggufStatus.totalMB / AI_STUDIO_ENVELOPE.containerRamMB) * 100));
  const safeMarkerPct = Math.round((AI_STUDIO_ENVELOPE.safeGgufBudgetMB / AI_STUDIO_ENVELOPE.containerRamMB) * 100);
  const showConsoleOverlay =
    Boolean(consoleHwa && consoleHwa.visible) && forge.compositorMode !== 'wave_only';

  const consoleBodyContent = (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
      {/* Persona + GGUF Profile Toolbar inside the Console HWA */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 border-b border-slate-800 bg-[#0b101b] shrink-0">
        <div className="flex items-center gap-1" role="group" aria-label="Active persona router">
          {ROLE_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={roleMode === m.id}
              onClick={() => {
                if (consoleHwa && onHwaIoEvent) {
                  onHwaIoEvent(consoleHwa.id, { type: 'role_change', text: m.id }, stageSize);
                }
                onSetRoleMode(m.id);
              }}
              className={`px-2 py-0.5 text-[11px] font-mono rounded-sm border whitespace-nowrap cursor-pointer ${
                roleMode === m.id
                  ? 'bg-cyan-500/15 border-cyan-500/60 text-cyan-300'
                  : 'bg-[#070a12] border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowGgufDrawer((v) => !v)}
          aria-expanded={showGgufDrawer}
          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm text-[11px] font-mono border border-slate-700 bg-[#070a12] text-emerald-300 hover:border-emerald-500/60 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Database className="w-3 h-3" aria-hidden="true" />
          <span>
            {ggufStatus.profileLabel} · {ggufStatus.totalMB} MB
          </span>
          {showGgufDrawer ? (
            <ChevronUp className="w-3 h-3" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-3 h-3" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Collapsible 4dOS GGUF Profile & AI Studio Sweet-Spot Drawer */}
      {showGgufDrawer && (
        <div className="px-3 py-2.5 border-b border-slate-800 bg-[#070b14] space-y-2.5 shrink-0 max-h-60 overflow-y-auto">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
            <span className="text-slate-300">
              AI Studio target: <span className="text-cyan-300">{AI_STUDIO_ENVELOPE.vcpuRange}</span> ·{' '}
              <span className="text-emerald-300">{AI_STUDIO_ENVELOPE.containerRamMB} MB RAM</span> · Frontal{' '}
              <span className="text-amber-300">{frontalSizeMB} MB</span> /{' '}
              {frontalMaxRamMB === 0 ? '∞' : `${frontalMaxRamMB} MB`}
            </span>
            <span className="text-slate-500">
              {ggufStatus.mountedShardIds.length}/{GGUF_CATALOG.length} shards · {ggufStatus.tensorCount}t
            </span>
          </div>

          {/* Budget meter with 1,536 MB safe sweet-spot marker */}
          <div className="space-y-1">
            <div className="relative h-2 w-full rounded-xs bg-slate-900 border border-slate-800 overflow-hidden">
              <div
                className={`h-full transition-all ${
                  ggufStatus.totalMB > AI_STUDIO_ENVELOPE.safeGgufBudgetMB
                    ? 'bg-amber-400'
                    : ggufStatus.profileId === 'sweet_spot'
                      ? 'bg-emerald-400'
                      : 'bg-cyan-400'
                }`}
                style={{ width: `${budgetBarPct}%` }}
              />
              <div
                title={`Safe GGUF budget: ${AI_STUDIO_ENVELOPE.safeGgufBudgetMB} MB`}
                className="absolute top-0 bottom-0 w-0.5 bg-amber-300"
                style={{ left: `${safeMarkerPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
              <span>0 MB</span>
              <span className="text-amber-300/90">1,536 MB safe line</span>
              <span>2,048 MB max</span>
            </div>
          </div>

          {/* Profile selector buttons */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {GGUF_PROFILES.map((p) => {
              const active = ggufStatus.profileId === p.id;
              const sumMb = GGUF_CATALOG.filter((s) => p.shardIds.includes(s.id)).reduce((a, b) => a + b.sizeMB, 0);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectProfile(p.id)}
                  aria-pressed={active}
                  className={`text-left px-2 py-1.5 rounded-sm border text-[10px] font-mono transition-colors cursor-pointer ${
                    active
                      ? 'bg-emerald-500/15 border-emerald-500/60 text-emerald-200'
                      : 'bg-[#0b101b] border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                  }`}
                >
                  <div className="font-semibold truncate">{p.shortLabel}</div>
                  <div className="text-slate-500">
                    {p.shardIds.length}s · {sumMb} MB
                  </div>
                </button>
              );
            })}
          </div>

          {/* Compact specialist shard roster */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {GGUF_CATALOG.map((shard) => {
              const mounted = ggufStatus.mountedShardIds.includes(shard.id);
              return (
                <div
                  key={shard.id}
                  className={`px-2 py-1.5 rounded-sm border text-[10px] font-mono ${
                    mounted
                      ? 'bg-[#0c1322] border-slate-700 text-slate-200'
                      : 'bg-[#070a12] border-slate-800/60 text-slate-500'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={
                        !mounted
                          ? 'text-slate-600'
                          : shard.roleOwner === 'diplomat'
                            ? 'text-emerald-400'
                            : shard.roleOwner === 'engineer'
                              ? 'text-amber-300'
                              : shard.roleOwner === '4dos'
                                ? 'text-purple-300'
                                : 'text-cyan-300'
                      }
                    >
                      {shard.roleOwner.toUpperCase()} {mounted ? '· ON' : '· OFF'}
                    </span>
                    <span>
                      {shard.sizeMB} MB · {shard.quant}
                    </span>
                  </div>
                  <div className="truncate mt-0.5">{shard.capability}</div>
                </div>
              );
            })}
          </div>

          <p className="text-[10px] font-mono text-slate-500">
            Nominal deployment sizing vs. Cloud Run envelope. Client-side simulation runs compact Q8 pools with zero external LLM calls or NVMe mmap.
          </p>
        </div>
      )}

      {/* Scrollable Text I/O Transcript */}
      <div
        ref={transcriptRef}
        role="log"
        aria-live="polite"
        aria-label="Conversation and HWA output stream"
        className="flex-1 overflow-y-auto px-3 py-2.5 space-y-3 min-h-0"
      >
        {messages.map((msg) => (
          <article
            key={msg.id}
            className={`space-y-1 ${
              msg.speaker === 'user'
                ? 'bg-slate-900/75 border border-slate-800 rounded-sm px-2.5 py-2'
                : 'px-0.5'
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-[10px] font-mono tabular-nums">
              <span className={`font-semibold tracking-wide ${speakerLabelClass(msg.speaker)}`}>
                {speakerLabelText(msg.speaker)}
              </span>
              <span className="text-slate-500">{msg.timestamp}</span>
            </div>
            <p className="text-[13px] leading-relaxed text-slate-200 whitespace-pre-line break-words">
              {msg.text}
            </p>

            {msg.emittedCode && msg.emittedFilename && (() => {
              const isOpen =
                expandedStepIds[msg.id] ?? (msg.codeLang !== 'json');
              const shortHex = (h?: string) => (h ? `${h.slice(0, 10)}…` : '');
              return (
                <div className="mt-1.5 border border-slate-800 rounded-sm bg-[#05080f] overflow-hidden min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1 border-b border-slate-800 bg-[#0a0f1a] text-[10px] font-mono">
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                      <span className="text-cyan-300 truncate">{msg.emittedFilename}</span>
                      {typeof msg.chainVerified === 'boolean' && (
                        <span
                          className={`px-1 py-0.5 rounded-xs text-[9px] font-semibold ${
                            msg.chainVerified
                              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                              : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                          }`}
                        >
                          {msg.chainVerified ? 'CHAIN OK' : 'MISMATCH'}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleStepArtifact(msg.id, isOpen)}
                        aria-expanded={isOpen}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm border border-slate-700 bg-[#070a12] text-slate-300 hover:text-slate-100 cursor-pointer"
                      >
                        {isOpen ? (
                          <ChevronUp className="w-2.5 h-2.5" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="w-2.5 h-2.5" aria-hidden="true" />
                        )}
                        <span>{isOpen ? 'Hide' : 'View'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopyCode(msg.id, msg.emittedCode!)}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm border border-slate-700 bg-[#070a12] text-slate-300 hover:text-slate-100 cursor-pointer"
                      >
                        {copiedId === msg.id ? (
                          <Check className="w-2.5 h-2.5 text-emerald-400" aria-hidden="true" />
                        ) : (
                          <Copy className="w-2.5 h-2.5" aria-hidden="true" />
                        )}
                        <span>{copiedId === msg.id ? 'Copied' : 'Copy'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadCode(msg.emittedFilename!, msg.emittedCode!)}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm border border-slate-700 bg-[#070a12] text-slate-300 hover:text-slate-100 cursor-pointer"
                      >
                        <Download className="w-2.5 h-2.5" aria-hidden="true" />
                        <span>Save</span>
                      </button>
                    </div>
                  </div>
                  {(msg.stepHandoffIn || msg.stepHandoffOut) && (
                    <div className="px-2.5 py-1 border-b border-slate-800/70 bg-[#070b14] text-[9.5px] font-mono text-slate-400 tabular-nums flex flex-wrap items-center gap-x-2">
                      {msg.stepHandoffIn && <span>in {shortHex(msg.stepHandoffIn)}</span>}
                      {msg.stepHandoffIn && msg.stepHandoffOut && <span className="text-slate-600">→</span>}
                      {msg.stepHandoffOut && <span>out {shortHex(msg.stepHandoffOut)}</span>}
                    </div>
                  )}
                  {isOpen && (
                    <pre className="p-2.5 text-[10.5px] font-mono text-slate-300 overflow-x-auto max-h-48 leading-relaxed">
                      {msg.emittedCode}
                    </pre>
                  )}
                </div>
              );
            })()}
          </article>
        ))}
      </div>

      {/* Quick Prompts + Anchored Text I/O Input Bar */}
      <div className="border-t border-slate-800 bg-[#0b101b] px-3 py-2 space-y-1.5 shrink-0">
        {pendingSpecSummary && (
          <div className="flex items-center justify-between gap-2 px-2 py-1 rounded-sm border border-pink-500/40 bg-pink-500/10 text-[10.5px] font-mono text-pink-200 min-w-0">
            <span className="truncate">
              Spec ({pendingSpecTurns ?? 1}t): {pendingSpecSummary}
            </span>
            {onClearPendingSpec && (
              <button
                type="button"
                onClick={onClearPendingSpec}
                title="Clear pending human-language spec"
                aria-label="Clear pending spec"
                className="shrink-0 p-0.5 rounded-sm text-pink-300 hover:text-white hover:bg-pink-500/25 cursor-pointer"
              >
                <X className="w-3 h-3" aria-hidden="true" />
              </button>
            )}
          </div>
        )}

        <div className="flex flex-wrap gap-1">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => {
                if (consoleHwa && onHwaIoEvent) {
                  onHwaIoEvent(consoleHwa.id, { type: 'input', text: q }, stageSize);
                  onHwaIoEvent(consoleHwa.id, { type: 'key_down', key: 'Enter', code: 'Enter' }, stageSize);
                }
                onSendMessage(q);
              }}
              className="px-1.5 py-0.5 text-[10px] font-mono rounded-sm border border-slate-800 bg-[#070a12] text-slate-400 hover:text-cyan-200 hover:border-cyan-500/50 transition-colors whitespace-nowrap cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex items-center gap-1.5 min-w-0">
          <label htmlFor="fb0-console-input" className="sr-only">
            Type a message for Diplomat or an HWA command for Engineer
          </label>
          <input
            id="fb0-console-input"
            type="text"
            value={inputValue}
            onChange={(e) => {
              const nextVal = e.target.value;
              onInputChange(nextVal);
              if (consoleHwa && onHwaIoEvent && nextVal.length > 0) {
                onHwaIoEvent(consoleHwa.id, { type: 'input', text: nextVal.slice(-1) }, stageSize);
              }
            }}
            placeholder="Chat with Diplomat or build/emit HWA (/help)…"
            className="flex-1 min-w-0 bg-[#060912] border border-slate-700 rounded-sm px-2.5 py-1.5 text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
          />
          <button
            type="submit"
            disabled={!inputValue.trim()}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-sm text-xs font-medium bg-cyan-500 text-slate-950 hover:bg-cyan-400 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Send className="w-3 h-3" aria-hidden="true" />
            <span>Send</span>
          </button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[9.5px] font-mono text-slate-500 tabular-nums">
          <span>
            hash 0x{formatHex8(atomHash)} · C {(coherenceQ16 / 0x10000).toFixed(3)} · BAN3 ±0x7000
          </span>
          <span>self_certified = 0 · H = 0</span>
        </div>
      </div>
    </div>
  );

  return (
    <section
      aria-label="/dev/fb0 full-screen desktop with folded Text I/O Console HWA"
      className="relative flex-1 w-full md:h-[calc(100vh-3.5rem)] md:min-h-[540px] flex flex-col bg-[#060810] min-w-0 md:overflow-hidden"
    >
      {/* Desktop: true screen-sized /dev/fb0 canvas + floating interactive Text I/O Console HWA */}
      {isDesktop ? (
        <div ref={stageRef} className="relative flex-1 w-full h-full min-h-0 overflow-hidden bg-[#060810]">
          <Fb0Canvas
            waveRef={waveRef}
            weightsQ8Ref={weightsQ8Ref}
            clearToken={clearToken}
            running={running}
            fillViewport
            canvasWidth={stageSize.w}
            canvasHeight={stageSize.h}
            hideHwaIds={hideHwaIds}
            hwas={forge.hwas}
            activeHwaId={forge.activeHwaId}
            compositorMode={forge.compositorMode}
            nonCriticalGraphics={nonCriticalGraphics}
            speechRef={speechRef}
            speechMuted={speechMuted}
            onSelectHwa={onSelectHwa}
            onMoveHwa={(id, x, y) => onMoveHwa(id, x, y, stageSize)}
            onHwaIoEvent={(id, ev) => onHwaIoEvent?.(id, ev, stageSize)}
            onCycleFocus={onCycleFocus}
          />

          {/* Folded Interactive Text I/O Console HWA Window */}
          {showConsoleOverlay && consoleHwa && (
            <div
              data-testid="console-io-hwa-window"
              onPointerDown={() => onSelectHwa(consoleHwa.id)}
              style={{
                left: `${Math.min(consoleHwa.x, Math.max(0, stageSize.w - Math.min(consoleHwa.w, stageSize.w - 8)))}px`,
                top: `${Math.min(consoleHwa.y, Math.max(0, stageSize.h - (consoleHwa.minimized ? 32 : Math.min(consoleHwa.h, stageSize.h - 56))))}px`,
                width: `${Math.min(consoleHwa.w, Math.max(320, stageSize.w - 16))}px`,
                height: consoleHwa.minimized
                  ? '32px'
                  : `${Math.min(consoleHwa.h, Math.max(260, stageSize.h - 60))}px`,
                zIndex: 10 + consoleHwa.z,
              }}
              className={`absolute flex flex-col rounded-sm overflow-hidden border bg-[#0a0f1a]/95 shadow-2xl ${
                isConsoleActive ? 'border-cyan-400/90' : 'border-slate-700'
              }`}
            >
              {/* Draggable HWA Title Bar */}
              <div
                onPointerDown={handleWinHeaderPointerDown}
                onPointerMove={handleWinHeaderPointerMove}
                onPointerUp={handleWinHeaderPointerUp}
                onPointerCancel={handleWinHeaderPointerUp}
                className={`flex items-center justify-between gap-2 px-2.5 h-8 shrink-0 border-b select-none cursor-grab active:cursor-grabbing ${
                  isConsoleActive
                    ? 'bg-[#122036] border-cyan-500/40'
                    : 'bg-[#0e1624] border-slate-800'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[10px] font-mono font-bold text-cyan-300 shrink-0">
                    {consoleHwa.slot === 0 ? 'H1' : `S${consoleHwa.slot}`}
                  </span>
                  <span className="text-[11px] font-mono font-semibold text-slate-100 truncate">
                    HOLON_HWA__TEXT_IO_CONSOLE
                  </span>
                  <span className="hidden xl:inline text-[10px] font-mono text-slate-400 shrink-0">
                    {formatSealHex(consoleHwa.seal)}
                  </span>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    aria-label={consoleHwa.minimized ? 'Restore Text I/O Console HWA' : 'Minimize Text I/O Console HWA'}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (onHwaIoEvent) {
                        onHwaIoEvent(consoleHwa.id, { type: 'minimize' }, stageSize);
                      } else {
                        onToggleMinimizeHwa(consoleHwa.id);
                      }
                    }}
                    className="p-1 text-slate-300 hover:text-cyan-300 cursor-pointer"
                  >
                    {consoleHwa.minimized ? (
                      <Maximize2 className="w-3 h-3" aria-hidden="true" />
                    ) : (
                      <Minus className="w-3 h-3" aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    aria-label={consoleHwa.io.maximized ? 'Unmaximize Text I/O Console HWA' : 'Maximize Text I/O Console HWA'}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (onHwaIoEvent) {
                        onHwaIoEvent(
                          consoleHwa.id,
                          { type: consoleHwa.io.maximized ? 'restore' : 'maximize' },
                          stageSize
                        );
                      } else {
                        onToggleMaximizeHwa?.(consoleHwa.id, stageSize);
                      }
                    }}
                    className="p-1 text-slate-300 hover:text-cyan-300 cursor-pointer"
                  >
                    {consoleHwa.io.maximized ? (
                      <Minimize2 className="w-3 h-3" aria-hidden="true" />
                    ) : (
                      <Square className="w-2.5 h-2.5" aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    aria-label="Close Text I/O Console HWA"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (onCloseHwa) {
                        onCloseHwa(consoleHwa.id);
                      } else {
                        onHwaIoEvent?.(consoleHwa.id, { type: 'close' }, stageSize);
                      }
                    }}
                    className="p-1 text-slate-400 hover:text-rose-400 cursor-pointer"
                  >
                    <X className="w-3 h-3" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {!consoleHwa.minimized && consoleBodyContent}

              {/* Corner Resize Handle */}
              {!consoleHwa.minimized && (
                <div
                  role="separator"
                  aria-label="Resize Text I/O Console HWA"
                  onPointerDown={handleResizePointerDown}
                  onPointerMove={handleResizePointerMove}
                  onPointerUp={handleResizePointerUp}
                  onPointerCancel={handleResizePointerUp}
                  className="absolute right-0 bottom-0 w-4 h-4 cursor-nwse-resize z-20 flex items-end justify-end p-0.5 text-slate-500 hover:text-cyan-300"
                >
                  <span className="block w-2 h-2 border-r-2 border-b-2 border-current" />
                </div>
              )}
            </div>
          )}

          {/* Slim Bottom /dev/fb0 Taskbar */}
          <div className="absolute bottom-2 left-3 right-3 z-50 flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-sm border border-slate-800 bg-[#080d17]/95 text-[11px] font-mono">
            <div className="flex flex-wrap items-center gap-1.5">
              {COMPOSITOR_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={forge.compositorMode === m.id}
                  onClick={() => onSetMode(m.id)}
                  className={`px-2 py-0.5 rounded-sm border whitespace-nowrap cursor-pointer ${
                    forge.compositorMode === m.id
                      ? 'bg-cyan-500/15 border-cyan-500/60 text-cyan-300'
                      : 'bg-[#070a12] border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {m.label}
                </button>
              ))}

              <span className="text-slate-700 mx-0.5">|</span>

              <button
                type="button"
                onClick={() => onTile(stageSize)}
                disabled={forge.hwas.length === 0}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border border-slate-700 bg-[#0a101d] text-slate-200 hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap cursor-pointer"
              >
                <LayoutGrid className="w-3 h-3 text-cyan-400" aria-hidden="true" />
                <span>Tile</span>
              </button>

              <button
                type="button"
                onClick={onRecombineTop}
                disabled={forge.hwas.filter((h) => h.archetype !== 'console_io').length < 2}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border border-amber-700/70 bg-amber-950/35 text-amber-200 hover:bg-amber-900/40 disabled:opacity-40 whitespace-nowrap cursor-pointer"
              >
                <GitMerge className="w-3 h-3 text-amber-400" aria-hidden="true" />
                <span>Recombine</span>
              </button>

              <button
                type="button"
                onClick={() => onEnsureConsoleHwa(stageSize)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border border-emerald-700/60 bg-emerald-950/35 text-emerald-300 hover:bg-emerald-900/40 whitespace-nowrap cursor-pointer"
              >
                <Terminal className="w-3 h-3" aria-hidden="true" />
                <span>Console</span>
              </button>

              {onEnsureBeEntityHwa && (
                <button
                  type="button"
                  onClick={() => onEnsureBeEntityHwa(stageSize)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border border-cyan-500/60 bg-cyan-950/45 text-cyan-200 hover:bg-cyan-900/45 whitespace-nowrap cursor-pointer"
                >
                  <span>Be &lt;&gt;</span>
                </button>
              )}

              {onToggleSpeechMuted && (
                <button
                  type="button"
                  onClick={onToggleSpeechMuted}
                  title="Mute/unmute native ebbe_voice speakers (captions & face morphism stay synced)"
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border whitespace-nowrap cursor-pointer ${
                    speechMuted
                      ? 'border-amber-500/70 bg-amber-950/45 text-amber-200'
                      : 'border-cyan-500/60 bg-cyan-950/40 text-cyan-200'
                  }`}
                >
                  {speechMuted ? (
                    <VolumeX className="w-3 h-3 text-amber-300" aria-hidden="true" />
                  ) : (
                    <Volume2 className="w-3 h-3 text-cyan-300" aria-hidden="true" />
                  )}
                  <span>{speechMuted ? 'Muted · CC' : 'Voice ON'}</span>
                </button>
              )}

              {onSpeakSample && (
                <button
                  type="button"
                  onClick={onSpeakSample}
                  title="Trigger native ebbe_voice speech pulse & Triad Face morphism on Be <>"
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border border-slate-700 bg-[#0a101d] text-cyan-200 hover:border-cyan-500/60 whitespace-nowrap cursor-pointer"
                >
                  <span>Speak</span>
                </button>
              )}

              {onToggleNonCriticalGraphics && (
                <button
                  type="button"
                  onClick={onToggleNonCriticalGraphics}
                  title="Toggle non-critical-path 2.5D+t volumetric projection & Triad Face raymarch"
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border whitespace-nowrap cursor-pointer ${
                    nonCriticalGraphics
                      ? 'border-emerald-500/60 bg-emerald-950/40 text-emerald-200'
                      : 'border-slate-700 bg-[#0a101d] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span>2.5D+t NCP {nonCriticalGraphics ? 'ON' : 'OFF'}</span>
                </button>
              )}

              {onOpenEncyclopediaHwa && (
                <button
                  type="button"
                  onClick={() => onOpenEncyclopediaHwa(stageSize)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border border-violet-500/60 bg-violet-950/45 text-violet-200 hover:bg-violet-900/45 whitespace-nowrap cursor-pointer"
                >
                  <BookOpen className="w-3 h-3 text-violet-300" aria-hidden="true" />
                  <span>encyclopedia := HWA</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowEncInspector(true)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border border-emerald-600/60 bg-emerald-950/35 text-emerald-200 hover:bg-emerald-900/40 whitespace-nowrap cursor-pointer"
              >
                <ShieldCheck className="w-3 h-3 text-emerald-300" aria-hidden="true" />
                <span>Inspect Q&lt;T&gt; Tree</span>
              </button>

              {onOpenDocs && (
                <button
                  type="button"
                  onClick={onOpenDocs}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border border-slate-700 bg-[#0a101d] text-slate-200 hover:border-violet-500/50 hover:text-violet-200 whitespace-nowrap cursor-pointer"
                >
                  <span>Docs Matrix</span>
                </button>
              )}

              <button
                type="button"
                onClick={onClearWave}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border border-slate-700 bg-[#0a101d] text-slate-300 hover:text-slate-100 whitespace-nowrap cursor-pointer"
              >
                <Eraser className="w-3 h-3" aria-hidden="true" />
                <span>Clear Wave</span>
              </button>

              <button
                type="button"
                onClick={onClearHwas}
                disabled={forge.hwas.filter((h) => h.archetype !== 'console_io').length === 0}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border border-slate-700 bg-[#0a101d] text-slate-400 hover:text-rose-300 disabled:opacity-40 whitespace-nowrap cursor-pointer"
              >
                <Trash2 className="w-3 h-3" aria-hidden="true" />
                <span>Clear HWAs</span>
              </button>
            </div>

            <div className="flex items-center gap-3 text-[10px] text-slate-400 tabular-nums whitespace-nowrap">
              <span>
                /dev/fb0 <span className="text-cyan-300">{stageSize.w}×{stageSize.h}</span>
              </span>
              <span>
                {forge.hwas.length}/8 HWAs
              </span>
              <span className="hidden lg:inline text-emerald-300">
                {ggufStatus.profileLabel} ({ggufStatus.totalMB} MB)
              </span>
            </div>
          </div>
        </div>
      ) : (
        /* Mobile: stacked live /dev/fb0 graphic strip + full-width docked Text I/O Console HWA */
        <div className="flex flex-col flex-1 w-full min-w-0">
          <div className="h-[250px] w-full relative border-b border-slate-800 bg-[#060810] shrink-0 overflow-hidden">
            <Fb0Canvas
              waveRef={waveRef}
              weightsQ8Ref={weightsQ8Ref}
              clearToken={clearToken}
              running={running}
              fillViewport
              fitToCanvas
              canvasWidth={390}
              canvasHeight={250}
              hideHwaIds={hideHwaIds}
              hwas={forge.hwas}
              activeHwaId={forge.activeHwaId}
              compositorMode={forge.compositorMode}
              nonCriticalGraphics={nonCriticalGraphics}
              speechRef={speechRef}
              speechMuted={speechMuted}
              onSelectHwa={onSelectHwa}
              onMoveHwa={(id, x, y) => onMoveHwa(id, x, y, stageSize)}
              onHwaIoEvent={(id, ev) => onHwaIoEvent?.(id, ev, stageSize)}
              onCycleFocus={onCycleFocus}
            />
            <div className="absolute top-2 right-2 px-2 py-0.5 rounded-sm bg-[#070a12]/90 border border-slate-800 text-[10px] font-mono text-cyan-300">
              /dev/fb0 · {forge.hwas.length} HWAs
            </div>
            {liveCaption && (
              <div
                aria-live="polite"
                className={`absolute bottom-2 left-2 right-2 px-2.5 py-1.5 rounded-md border text-[11px] font-mono leading-snug backdrop-blur-sm ${
                  speechMuted
                    ? 'bg-[#1a1628]/92 border-amber-500/60 text-amber-100'
                    : 'bg-[#07101f]/92 border-cyan-500/50 text-slate-100'
                }`}
              >
                <span className={`font-semibold mr-1.5 ${speechMuted ? 'text-amber-300' : 'text-cyan-300'}`}>
                  {speechMuted ? 'Be <> [MUTED · CC]:' : 'Be <> [LIVE]:'}
                </span>
                <span>{liveCaption}</span>
              </div>
            )}
          </div>

          <div className="flex-1 flex flex-col min-h-[460px] bg-[#0a0f1a] border-t border-cyan-500/40">
            <div className="flex items-center justify-between px-3 py-1.5 bg-[#122036] border-b border-slate-800 text-[11px] font-mono">
              <span className="text-cyan-300 font-semibold truncate">
                H1 · HOLON_HWA__TEXT_IO_CONSOLE
              </span>
              <span className="text-slate-400 text-[10px] whitespace-nowrap">
                {ggufStatus.totalMB} MB
              </span>
            </div>
            {consoleBodyContent}
          </div>
        </div>
      )}

      {/* Fullscreen Deep Q<T> . HWA Encyclopedia Inspector Modal */}
      {showEncInspector && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="encyclopedia := HWA Deep Q<T> Architecture Inspector"
          className="fixed inset-0 z-[100] bg-[#04060c]/90 backdrop-blur-xs overflow-y-auto p-4 sm:p-6"
        >
          <div className="max-w-[1380px] mx-auto">
            <EncyclopediaHwaInspector
              hwa={forge.hwas.find((h) => h.archetype === 'encyclopedia') ?? null}
              onHwaIoEvent={
                onHwaIoEvent
                  ? (targetId, event) => onHwaIoEvent(targetId, event, stageSize)
                  : undefined
              }
              onCloseModal={() => setShowEncInspector(false)}
              compactHeader
            />
          </div>
        </div>
      )}
    </section>
  );
};
