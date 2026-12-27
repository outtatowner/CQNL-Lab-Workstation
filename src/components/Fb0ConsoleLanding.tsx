import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Database,
  Download,
  Eraser,
  GitMerge,
  LayoutGrid,
  Send,
  Trash2,
} from 'lucide-react';
import { StandingWaveState } from '../engine/standingWave';
import { formatHex8 } from '../engine/cqnlMath';
import {
  Fb0CompositorMode,
  Fb0HwaForgeState,
} from '../engine/fb0HwaForge';
import {
  ConsoleMessage,
  ConsoleRoleMode,
  MIN_GGUF_SET,
  MIN_GGUF_TOTAL_MB,
  MIN_GGUF_TOTAL_TENSORS,
  MinGgufMountStatus,
} from '../engine/minGgufSet';
import { Fb0Canvas } from './Fb0Canvas';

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
  onInputChange: (value: string) => void;
  onSendMessage: (text: string) => void;
  onSetRoleMode: (mode: ConsoleRoleMode) => void;
  onRepopulateGguf: () => void;
  onSelectHwa: (id: string) => void;
  onMoveHwa: (id: string, x: number, y: number) => void;
  onSetMode: (mode: Fb0CompositorMode) => void;
  onTile: () => void;
  onRecombineTop: () => void;
  onClearWave: () => void;
  onClearHwas: () => void;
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
  'Hi, how are you?',
  'Explain gravity simply',
  'Make a paint app',
  'Build a mario game',
  '/emit cpp',
  '/gguf',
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
  onInputChange,
  onSendMessage,
  onSetRoleMode,
  onRepopulateGguf,
  onSelectHwa,
  onMoveHwa,
  onSetMode,
  onTile,
  onRecombineTop,
  onClearWave,
  onClearHwas,
}) => {
  const [showGgufDrawer, setShowGgufDrawer] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const transcriptRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = transcriptRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) return;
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

  const speakerLabelClass = (speaker: ConsoleMessage['speaker']): string => {
    if (speaker === 'diplomat') return 'text-emerald-400';
    if (speaker === 'engineer') return 'text-amber-300';
    if (speaker === 'user') return 'text-cyan-300';
    return 'text-slate-400';
  };

  const speakerLabelText = (speaker: ConsoleMessage['speaker']): string => {
    if (speaker === 'diplomat') return 'DIPLOMAT · HS-EN';
    if (speaker === 'engineer') return 'ENGINEER · HWA';
    if (speaker === 'user') return 'YOU';
    return 'SYS · /dev/fb0';
  };

  return (
    <section
      aria-label="/dev/fb0 full-screen console with text I/O"
      className="flex-1 w-full lg:h-[calc(100vh-3.5rem)] lg:min-h-[600px] lg:overflow-hidden grid grid-cols-1 lg:grid-cols-12 bg-[#07090e] min-w-0"
    >
      {/* Left pane: Full-height live /dev/fb0 framebuffer */}
      <div className="lg:col-span-6 xl:col-span-5 flex flex-col border-b lg:border-b-0 lg:border-r border-slate-800 bg-[#060810] min-w-0 lg:min-h-0 lg:h-full lg:overflow-hidden">
        {/* Stage Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-800/80 bg-[#0a0e17] shrink-0">
          <div className="min-w-0">
            <h1 className="text-xs font-mono font-semibold text-slate-100 tracking-wide">
              /dev/fb0 · Live Framebuffer
            </h1>
            <p className="text-[11px] font-mono text-slate-400 tabular-nums">
              384×384 · ebbe_fb 0x9E3C · {forge.hwas.length}/8 HWAs
            </p>
          </div>
          <div className="flex items-center gap-1" role="group" aria-label="Compositor mode">
            {COMPOSITOR_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={forge.compositorMode === m.id}
                onClick={() => onSetMode(m.id)}
                className={`px-2 py-1 text-[10px] font-mono rounded-sm border whitespace-nowrap cursor-pointer ${
                  forge.compositorMode === m.id
                    ? 'bg-cyan-500/15 border-cyan-500/60 text-cyan-300'
                    : 'bg-[#070a12] border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* Centered Full-Stage Canvas */}
        <div className="flex-1 flex items-center justify-center p-3 sm:p-4 min-h-[300px] lg:min-h-0 overflow-hidden">
          <Fb0Canvas
            waveRef={waveRef}
            weightsQ8Ref={weightsQ8Ref}
            clearToken={clearToken}
            running={running}
            fullSize
            hwas={forge.hwas}
            activeHwaId={forge.activeHwaId}
            compositorMode={forge.compositorMode}
            onSelectHwa={onSelectHwa}
            onMoveHwa={onMoveHwa}
          />
        </div>

        {/* Framebuffer Footer Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-t border-slate-800/80 bg-[#0a0e17] shrink-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onTile}
              disabled={forge.hwas.length === 0}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-sm text-[11px] font-mono border border-slate-700 bg-[#070a12] text-slate-200 hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap cursor-pointer"
            >
              <LayoutGrid className="w-3 h-3 text-cyan-400" aria-hidden="true" />
              <span>Tile</span>
            </button>
            <button
              type="button"
              onClick={onRecombineTop}
              disabled={forge.hwas.length < 2}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-sm text-[11px] font-mono border border-amber-700/70 bg-amber-950/35 text-amber-200 hover:bg-amber-900/40 disabled:opacity-40 whitespace-nowrap cursor-pointer"
            >
              <GitMerge className="w-3 h-3 text-amber-400" aria-hidden="true" />
              <span>Recombine</span>
            </button>
            <button
              type="button"
              onClick={onClearWave}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-sm text-[11px] font-mono border border-slate-700 bg-[#070a12] text-slate-300 hover:text-slate-100 whitespace-nowrap cursor-pointer"
            >
              <Eraser className="w-3 h-3" aria-hidden="true" />
              <span>Clear Wave</span>
            </button>
            <button
              type="button"
              onClick={onClearHwas}
              disabled={forge.hwas.length === 0}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-sm text-[11px] font-mono border border-slate-700 bg-[#070a12] text-slate-400 hover:text-rose-300 disabled:opacity-40 whitespace-nowrap cursor-pointer"
            >
              <Trash2 className="w-3 h-3" aria-hidden="true" />
              <span>Clear HWAs</span>
            </button>
          </div>
          <span className="text-[10px] font-mono text-slate-500 hidden sm:inline">
            Drag title bars to move HWAs
          </span>
        </div>
      </div>

      {/* Right pane: Full-height Text I/O console wired to Diplomat + Engineer */}
      <div className="lg:col-span-6 xl:col-span-7 flex flex-col bg-[#0b0f18] min-w-0 min-h-[520px] lg:min-h-0 lg:h-full lg:overflow-hidden">
        {/* Console Header + GGUF Set Trigger */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-800 bg-[#0d121d] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs font-mono font-semibold text-slate-100 whitespace-nowrap">
              Text I/O Console
            </span>
            <div className="flex items-center gap-1" role="group" aria-label="Active persona router">
              {ROLE_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={roleMode === m.id}
                  onClick={() => onSetRoleMode(m.id)}
                  className={`px-2 py-1 text-[11px] font-mono rounded-sm border whitespace-nowrap cursor-pointer ${
                    roleMode === m.id
                      ? 'bg-cyan-500/15 border-cyan-500/60 text-cyan-300'
                      : 'bg-[#070a12] border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowGgufDrawer((v) => !v)}
            aria-expanded={showGgufDrawer}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-[11px] font-mono border border-slate-700 bg-[#070a12] text-emerald-300 hover:border-emerald-500/60 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Database className="w-3 h-3" aria-hidden="true" />
            <span>
              GGUF {ggufStatus.mountedShardIds.length}/{MIN_GGUF_SET.length} · {MIN_GGUF_TOTAL_MB} MB
            </span>
            {showGgufDrawer ? (
              <ChevronUp className="w-3 h-3" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3 h-3" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Collapsible Minimum GGUF Set Manifest Drawer */}
        {showGgufDrawer && (
          <div className="px-4 py-3 border-b border-slate-800 bg-[#080c14] space-y-2.5 shrink-0">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
              <span className="text-slate-300">
                Frontal RW: <span className="text-cyan-300">{frontalSizeMB} MB</span> /{' '}
                {frontalMaxRamMB === 0 ? '∞ NVMe' : `${frontalMaxRamMB} MB`} · {MIN_GGUF_TOTAL_TENSORS} canonical tensors
              </span>
              <button
                type="button"
                onClick={onRepopulateGguf}
                className="px-2 py-0.5 rounded-sm border border-emerald-600/60 bg-emerald-950/40 text-emerald-300 hover:bg-emerald-900/40 whitespace-nowrap cursor-pointer"
              >
                Re-populate Set
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              {MIN_GGUF_SET.map((shard) => {
                const mounted = ggufStatus.mountedShardIds.includes(shard.id);
                return (
                  <div
                    key={shard.id}
                    className="border border-slate-800 rounded-sm bg-[#0b101b] p-2.5 text-[11px] font-mono space-y-1 min-w-0"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className={shard.roleOwner === 'diplomat' ? 'text-emerald-400' : shard.roleOwner === 'engineer' ? 'text-amber-300' : 'text-cyan-300'}>
                        {shard.roleOwner.toUpperCase()}
                      </span>
                      <span className={mounted ? 'text-emerald-400' : 'text-rose-400'}>
                        {shard.sizeMB} MB · {shard.quant}
                      </span>
                    </div>
                    <div className="text-slate-200 truncate" title={shard.filename}>
                      {shard.filename}
                    </div>
                    <div className="text-slate-400 text-[10px]">
                      {shard.capability}
                    </div>
                    <div className="text-slate-500 text-[10px]">
                      {shard.level} · {shard.tensorNames.length} tensors
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="text-[10px] font-mono text-slate-500">
              Client-side GGUF manifest + deterministic Q16/BAN3 handlers (zero external LLM calls; local NVMe .gguf binaries are not mounted in browser).
            </p>
          </div>
        )}

        {/* Scrollable Text I/O Transcript */}
        <div
          ref={transcriptRef}
          role="log"
          aria-live="polite"
          aria-label="Conversation and HWA output stream"
          className="flex-1 overflow-y-auto px-4 py-3 space-y-3.5 min-h-0"
        >
          {messages.map((msg) => (
            <article
              key={msg.id}
              className={`space-y-1.5 ${
                msg.speaker === 'user' ? 'bg-slate-900/60 border border-slate-800 rounded-sm px-3 py-2.5' : 'px-1'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-[10px] font-mono tabular-nums">
                <span className={`font-semibold tracking-wide ${speakerLabelClass(msg.speaker)}`}>
                  {speakerLabelText(msg.speaker)}
                </span>
                <span className="text-slate-500">{msg.timestamp}</span>
              </div>
              <p className="text-sm leading-relaxed text-slate-200 whitespace-pre-line break-words max-w-prose">
                {msg.text}
              </p>

              {msg.emittedCode && msg.emittedFilename && (
                <div className="mt-2 border border-slate-800 rounded-sm bg-[#05080f] overflow-hidden min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 border-b border-slate-800 bg-[#0a0f1a] text-[11px] font-mono">
                    <span className="text-cyan-300 truncate">{msg.emittedFilename}</span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopyCode(msg.id, msg.emittedCode!)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border border-slate-700 bg-[#070a12] text-slate-300 hover:text-slate-100 cursor-pointer"
                      >
                        {copiedId === msg.id ? (
                          <Check className="w-3 h-3 text-emerald-400" aria-hidden="true" />
                        ) : (
                          <Copy className="w-3 h-3" aria-hidden="true" />
                        )}
                        <span>{copiedId === msg.id ? 'Copied' : 'Copy'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadCode(msg.emittedFilename!, msg.emittedCode!)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border border-slate-700 bg-[#070a12] text-slate-300 hover:text-slate-100 cursor-pointer"
                      >
                        <Download className="w-3 h-3" aria-hidden="true" />
                        <span>Save</span>
                      </button>
                    </div>
                  </div>
                  <pre className="p-3 text-[11px] font-mono text-slate-300 overflow-x-auto max-h-48 leading-relaxed">
                    {msg.emittedCode}
                  </pre>
                </div>
              )}
            </article>
          ))}
        </div>

        {/* Quick prompts strip + Anchored Text I/O input bar */}
        <div className="border-t border-slate-800 bg-[#0d121d] px-4 py-2.5 space-y-2 shrink-0">
          <div className="flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => onSendMessage(q)}
                className="px-2 py-0.5 text-[11px] font-mono rounded-sm border border-slate-800 bg-[#070a12] text-slate-400 hover:text-cyan-200 hover:border-cyan-500/50 transition-colors whitespace-nowrap cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex items-center gap-2 min-w-0">
            <label htmlFor="fb0-console-input" className="sr-only">
              Type a message for Diplomat or an HWA command for Engineer
            </label>
            <input
              id="fb0-console-input"
              type="text"
              value={inputValue}
              onChange={(e) => onInputChange(e.target.value)}
              placeholder="Talk to Diplomat or ask Engineer to build/emit an HWA (/help)…"
              className="flex-1 min-w-0 bg-[#070a12] border border-slate-700 rounded-sm px-3 py-2 text-sm font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
            />
            <button
              type="submit"
              disabled={!inputValue.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm text-xs font-medium bg-cyan-500 text-slate-950 hover:bg-cyan-400 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Send</span>
            </button>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-slate-500 tabular-nums">
            <span>
              hash 0x{formatHex8(atomHash)} · C {(coherenceQ16 / 0x10000).toFixed(3)} · BAN3 ±0x7000
            </span>
            <span>
              Typing injects ψ⁺ into /dev/fb0 · self_certified = 0 · H = 0
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
