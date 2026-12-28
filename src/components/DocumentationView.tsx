import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Check,
  Copy,
  Download,
  Grid,
  Layers,
  Monitor,
  ShieldCheck,
} from 'lucide-react';
import {
  AUDIENCE_LEVELS,
  AudienceLevelId,
  ENCYCLOPEDIA_COMPONENTS,
  EncyclopediaComponentId,
  getAudienceLevel,
  getEncyclopediaComponent,
  renderEncyclopediaMarkdown,
} from '../engine/encyclopediaDocs';
import { DocumentCompanionPanel } from './DocumentCompanionPanel';
import { EncyclopediaHwaInspector } from './EncyclopediaHwaInspector';
import { HwaInstance, HwaIoEventInput } from '../engine/fb0HwaForge';

type NavTabTarget = 'fb0' | 'workstation' | 'wave' | 'network' | 'be100' | 'fourdos' | 'capabilities' | 'architecture';

interface DocumentationViewProps {
  onNavigateTab: (tab: NavTabTarget) => void;
  onOpenEncyclopediaOnFb0?: () => void;
  encyclopediaHwa?: HwaInstance | null;
  onHwaIoEvent?: (targetId: string, event: HwaIoEventInput) => void;
}

const TAB_LABELS: Record<NavTabTarget, string> = {
  fb0: '/dev/fb0',
  workstation: 'Workstation',
  wave: 'Standing Wave',
  network: 'Holon Net',
  be100: 'BE-1.0.0',
  fourdos: '4dOS',
  capabilities: 'Capabilities',
  architecture: 'Architecture',
};

export const DocumentationView: React.FC<DocumentationViewProps> = ({
  onNavigateTab,
  onOpenEncyclopediaOnFb0,
  encyclopediaHwa,
  onHwaIoEvent,
}) => {
  const [viewMode, setViewMode] = useState<'matrix' | 'level' | 'hwa_deep'>('hwa_deep');
  const [selectedLevel, setSelectedLevel] = useState<AudienceLevelId>('layman');
  const [selectedComponent, setSelectedComponent] = useState<EncyclopediaComponentId>('standing_wave');
  const [componentFilter, setComponentFilter] = useState<EncyclopediaComponentId | 'all'>('all');
  const [copied, setCopied] = useState(false);

  const visibleComponents = useMemo(() => {
    if (componentFilter === 'all') return ENCYCLOPEDIA_COMPONENTS;
    return ENCYCLOPEDIA_COMPONENTS.filter((c) => c.id === componentFilter);
  }, [componentFilter]);

  const activeComp = getEncyclopediaComponent(selectedComponent);
  const activeLvl = getAudienceLevel(selectedLevel);
  const activeCell = activeComp.levels[selectedLevel];

  const handleCopyMarkdown = () => {
    const md = renderEncyclopediaMarkdown();
    navigator.clipboard?.writeText(md).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const handleDownloadMarkdown = () => {
    const md = renderEncyclopediaMarkdown();
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cqnl_encyclopedia_matrix.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <section className="bg-[#0d111a] border border-slate-800 rounded-md p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-violet-400 shrink-0" aria-hidden="true" />
            <h1 className="text-lg font-semibold tracking-tight text-slate-100">
              Documentation · Encyclopedia Matrix
            </h1>
            <code className="px-2 py-0.5 rounded-sm bg-violet-500/15 border border-violet-500/35 text-violet-200 text-xs font-mono">
              encyclopedia := HWA
            </code>
          </div>
          <p className="text-sm text-slate-400 max-w-3xl leading-relaxed">
            Every core component — Standing Wave, BE-1.0.0, 4dOS, HWA, Dual-Holon &amp; STORM, and the Amalgam Pipeline — explained across six audience levels: JK, Grade School, High School, College, Layman, and Academic.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onOpenEncyclopediaOnFb0 && (
            <button
              type="button"
              onClick={onOpenEncyclopediaOnFb0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-violet-500/20 border border-violet-500/50 text-violet-200 hover:bg-violet-500/30 text-xs font-mono transition-colors cursor-pointer whitespace-nowrap"
            >
              <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Open encyclopedia := HWA</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm bg-[#070a12] border border-slate-700 text-slate-200 hover:bg-slate-800 text-xs font-mono cursor-pointer whitespace-nowrap"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
            ) : (
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{copied ? 'Copied .md' : 'Copy .md'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm bg-[#070a12] border border-slate-700 text-slate-200 hover:bg-slate-800 text-xs font-mono cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Save .md</span>
          </button>
        </div>
      </section>

      {/* Controls Bar */}
      <section
        aria-label="Teaching matrix controls"
        className="bg-[#0d111a] border border-slate-800 rounded-md p-3.5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* View Toggle */}
          <div className="inline-flex rounded-sm border border-slate-800 bg-[#070a12] p-0.5">
            <button
              type="button"
              aria-pressed={viewMode === 'matrix'}
              onClick={() => setViewMode('matrix')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xs text-xs font-mono cursor-pointer transition-colors ${
                viewMode === 'matrix'
                  ? 'bg-violet-500/20 text-violet-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Grid className="w-3.5 h-3.5" aria-hidden="true" />
              <span>6×6 Matrix</span>
            </button>
            <button
              type="button"
              aria-pressed={viewMode === 'level'}
              onClick={() => setViewMode('level')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xs text-xs font-mono cursor-pointer transition-colors ${
                viewMode === 'level'
                  ? 'bg-violet-500/20 text-violet-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Focused Level</span>
            </button>
            <button
              type="button"
              aria-pressed={viewMode === 'hwa_deep'}
              onClick={() => setViewMode('hwa_deep')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xs text-xs font-mono cursor-pointer transition-colors ${
                viewMode === 'hwa_deep'
                  ? 'bg-emerald-500/20 text-emerald-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Deep Q&lt;T&gt; HWA</span>
            </button>
          </div>

          {/* Level Selector */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-mono text-slate-500 mr-1">Level:</span>
            {AUDIENCE_LEVELS.map((lvl) => {
              const active = selectedLevel === lvl.id;
              return (
                <button
                  key={lvl.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedLevel(lvl.id)}
                  className={`px-2 py-1 rounded-sm border text-[11px] font-mono transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? lvl.badgeClass
                      : 'bg-[#070a12] border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {lvl.shortLabel}
                  <span className="hidden sm:inline opacity-75 ml-1">· {lvl.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Component Filter */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-800/80">
          <span className="text-[11px] font-mono text-slate-500 mr-1">Component:</span>
          <button
            type="button"
            aria-pressed={componentFilter === 'all'}
            onClick={() => setComponentFilter('all')}
            className={`px-2 py-0.5 rounded-sm border text-[11px] font-mono cursor-pointer ${
              componentFilter === 'all'
                ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-200'
                : 'bg-[#070a12] border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            All (6)
          </button>
          {ENCYCLOPEDIA_COMPONENTS.map((comp) => (
            <button
              key={comp.id}
              type="button"
              aria-pressed={componentFilter === comp.id}
              onClick={() => {
                setComponentFilter(comp.id);
                setSelectedComponent(comp.id);
              }}
              className={`px-2 py-0.5 rounded-sm border text-[11px] font-mono cursor-pointer ${
                componentFilter === comp.id
                  ? 'bg-slate-800 border-slate-600 text-slate-100'
                  : 'bg-[#070a12] border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {comp.title}
            </button>
          ))}
        </div>
      </section>

      {/* Deep Q<T> . HWA Mode vs Matrix Mode vs Focused Level Mode */}
      {viewMode === 'hwa_deep' ? (
        <EncyclopediaHwaInspector
          hwa={encyclopediaHwa}
          onHwaIoEvent={onHwaIoEvent}
          onNavigateTab={onNavigateTab}
        />
      ) : viewMode === 'matrix' ? (
        <div className="space-y-4">
          <section className="bg-[#0d111a] border border-slate-800 rounded-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-800 bg-[#080c15]">
                    <th className="sticky left-0 z-10 bg-[#080c15] px-3.5 py-2.5 text-[11px] font-mono font-semibold text-slate-300 border-r border-slate-800 w-[210px]">
                      Component
                    </th>
                    {AUDIENCE_LEVELS.map((lvl) => (
                      <th
                        key={lvl.id}
                        className={`px-3 py-2.5 text-[11px] font-mono border-r border-slate-800/70 last:border-r-0 ${
                          selectedLevel === lvl.id ? 'bg-slate-800/40' : ''
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedLevel(lvl.id)}
                          className="text-left w-full cursor-pointer group"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-semibold text-slate-100 group-hover:text-violet-300">
                              {lvl.label}
                            </span>
                            <span className="text-[10px] text-slate-500 uppercase">
                              {lvl.shortLabel}
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-500 font-normal mt-0.5">
                            {lvl.ageHint}
                          </div>
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {visibleComponents.map((comp) => (
                    <tr key={comp.id} className="align-top hover:bg-slate-900/35">
                      <td className="sticky left-0 z-10 bg-[#0d111a] px-3.5 py-3 border-r border-slate-800">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: comp.accentHex }}
                            aria-hidden="true"
                          />
                          <span className="text-xs font-semibold text-slate-100">
                            {comp.title}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                          {comp.subtitle}
                        </p>
                        <button
                          type="button"
                          onClick={() => onNavigateTab(comp.targetTab)}
                          className="mt-2 inline-flex items-center gap-1 text-[10px] font-mono text-cyan-300 hover:text-cyan-200 cursor-pointer"
                        >
                          <span>Open {TAB_LABELS[comp.targetTab]}</span>
                          <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </td>
                      {AUDIENCE_LEVELS.map((lvl) => {
                        const cell = comp.levels[lvl.id];
                        const isSelected =
                          selectedComponent === comp.id && selectedLevel === lvl.id;
                        return (
                          <td
                            key={lvl.id}
                            className="p-1.5 border-r border-slate-800/60 last:border-r-0"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedComponent(comp.id);
                                setSelectedLevel(lvl.id);
                              }}
                              className={`w-full h-full min-h-[88px] text-left rounded-sm p-2.5 border transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-violet-500/15 border-violet-400/70'
                                  : 'bg-[#070a12]/80 border-slate-800/80 hover:border-slate-600 hover:bg-slate-900/60'
                              }`}
                            >
                              <div className="text-[11.5px] font-medium text-slate-100 leading-snug">
                                {cell.headline}
                              </div>
                              <div className="text-[10.5px] text-slate-400 mt-1.5 line-clamp-3 leading-relaxed">
                                {cell.explanation}
                              </div>
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Active Cell Study Card */}
          <section
            aria-label="Selected teaching cell"
            className="bg-[#0d111a] border border-violet-500/40 rounded-md p-4 space-y-3"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: activeComp.accentHex }}
                    aria-hidden="true"
                  />
                  <h2 className="text-base font-semibold text-slate-100">
                    {activeComp.title}
                  </h2>
                  <span
                    className={`px-2 py-0.5 rounded-sm border text-[10.5px] font-mono ${activeLvl.badgeClass}`}
                  >
                    {activeLvl.label} ({activeLvl.ageHint})
                  </span>
                </div>
                <p className="text-xs text-slate-400">{activeLvl.summary}</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab(activeComp.targetTab)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-cyan-500/15 border border-cyan-500/40 text-cyan-200 hover:bg-cyan-500/25 text-xs font-mono cursor-pointer shrink-0"
              >
                <span>Try it in {TAB_LABELS[activeComp.targetTab]}</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 pt-1">
              <div className="lg:col-span-2 bg-[#070a12] border border-slate-800 rounded-sm p-3.5 space-y-1.5">
                <div className="text-sm font-semibold text-slate-100">
                  {activeCell.headline}
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {activeCell.explanation}
                </p>
              </div>

              <div className="space-y-3">
                <div className="bg-[#070a12] border border-slate-800 rounded-sm p-3 space-y-1">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-violet-300">
                    Analogy / Formula
                  </div>
                  <p className="text-xs font-mono text-slate-200 leading-relaxed break-words">
                    {activeCell.analogyOrFormula}
                  </p>
                </div>
                <div className="bg-[#070a12] border border-slate-800 rounded-sm p-3 space-y-1">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-300">
                    Hands-on Exercise
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {activeCell.tryIt}
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>
      ) : (
        /* Focused Level Mode: Read Every Component at One Level */
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2">
              <span className={`px-2 py-0.5 rounded-sm border text-xs font-mono ${activeLvl.badgeClass}`}>
                {activeLvl.label}
              </span>
              <span className="text-xs text-slate-400">{activeLvl.ageHint} — {activeLvl.summary}</span>
            </div>
            <span className="text-[11px] font-mono text-slate-500">
              {visibleComponents.length} component{visibleComponents.length === 1 ? '' : 's'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visibleComponents.map((comp) => {
              const cell = comp.levels[selectedLevel];
              return (
                <article
                  key={comp.id}
                  className="bg-[#0d111a] border border-slate-800 rounded-md p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: comp.accentHex }}
                            aria-hidden="true"
                          />
                          <h2 className="text-base font-semibold text-slate-100">
                            {comp.title}
                          </h2>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5">{comp.subtitle}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigateTab(comp.targetTab)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-sm bg-[#070a12] border border-slate-700 text-[10.5px] font-mono text-cyan-300 hover:border-cyan-500/50 cursor-pointer shrink-0"
                      >
                        <span>{TAB_LABELS[comp.targetTab]}</span>
                        <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="text-sm font-medium text-slate-100">{cell.headline}</div>
                    <p className="text-xs text-slate-300 leading-relaxed">{cell.explanation}</p>

                    <div className="bg-[#070a12] border border-slate-800 rounded-sm p-2.5 space-y-1">
                      <div className="text-[9.5px] font-mono uppercase tracking-wider text-violet-300">
                        Analogy / Formula
                      </div>
                      <div className="text-[11.5px] font-mono text-slate-200 leading-relaxed break-words">
                        {cell.analogyOrFormula}
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-800/80 text-[11.5px] text-emerald-200/90">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-emerald-400 mr-1.5">
                      Try it:
                    </span>
                    {cell.tryIt}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Companion Reference (Functions, 128 Organs & Glossary) */}
      <DocumentCompanionPanel context="architecture" initialCategory="all" />
    </div>
  );
};
