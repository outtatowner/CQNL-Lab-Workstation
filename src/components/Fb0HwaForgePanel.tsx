import React, { useMemo, useState } from 'react';
import {
  Copy,
  Check,
  Download,
  Eye,
  EyeOff,
  GitMerge,
  LayoutGrid,
  Minus,
  Plus,
  Trash2,
  X,
  ShieldCheck,
} from 'lucide-react';
import {
  Fb0CompositorMode,
  Fb0HwaForgeState,
  HWA_PRESETS,
  HwaCodeLang,
  O_EBBE_BUNDLE_STATS,
  emitHwaBundleCode,
  formatSealHex,
  runFb0HwaSelfTest,
} from '../engine/fb0HwaForge';

interface Fb0HwaForgePanelProps {
  forge: Fb0HwaForgeState;
  onGenerate: (intent: string, presetId?: string) => void;
  onFocus: (id: string) => void;
  onToggleVisible: (id: string) => void;
  onToggleMinimize: (id: string) => void;
  onRemove: (id: string) => void;
  onTile: () => void;
  onRecombineTop: () => void;
  onClearAll: () => void;
  onSetMode: (mode: Fb0CompositorMode) => void;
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
  onRemove,
  onTile,
  onRecombineTop,
  onClearAll,
  onSetMode,
}) => {
  const [intent, setIntent] = useState<string>('');
  const [codeLang, setCodeLang] = useState<HwaCodeLang>('cpp');
  const [copied, setCopied] = useState<boolean>(false);

  const activeHwa =
    forge.hwas.find((h) => h.id === forge.activeHwaId) ??
    forge.hwas[forge.hwas.length - 1] ??
    null;

  const selfTest = useMemo(() => runFb0HwaSelfTest(forge), [forge]);

  const codePreview = activeHwa ? emitHwaBundleCode(activeHwa, codeLang) : '';
  const codeExt = codeLang === 'hpp' ? '_organ.hpp' : codeLang === 'ts' ? '.ts' : '.cpp';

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
                onClick={() => onFocus(hwa.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onFocus(hwa.id);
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
                      onToggleMinimize(hwa.id);
                    }}
                    className="p-1 text-slate-400 hover:text-slate-100 cursor-pointer"
                  >
                    <Minus className="w-3 h-3" aria-hidden="true" />
                  </button>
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

      {/* Emitted organ source inspector */}
      {activeHwa && (
        <div className="space-y-2 pt-2 border-t border-slate-800/80 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1" role="tablist" aria-label="Emitted HWA language">
              {(['cpp', 'hpp', 'ts'] as HwaCodeLang[]).map((lang) => (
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
                  {lang === 'cpp' ? '.cpp' : lang === 'hpp' ? '_organ.hpp' : '.ts'}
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
