import React, { useMemo, useState } from 'react';
import { BookOpen, Check, Copy, Download, Search } from 'lucide-react';
import { CAPABILITY_DOMAINS } from '../engine/capabilities';
import {
  ARCHITECTURE_FUNCTION_DOCS,
  DOC_CATEGORY_LABELS,
  DOMAIN_DOCS,
  DocCategory,
  GLOSSARY_TERMS,
  renderCompanionMarkdown,
} from '../engine/workstationDocs';

interface DocumentCompanionPanelProps {
  context: 'capabilities' | 'architecture';
  initialCategory?: DocCategory | 'all' | 'glossary';
}

export const DocumentCompanionPanel: React.FC<DocumentCompanionPanelProps> = ({
  context,
  initialCategory = 'all',
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<DocCategory | 'all' | 'glossary'>(initialCategory);
  const [copied, setCopied] = useState(false);

  const q = query.trim().toLowerCase();

  const filteredFunctions = useMemo(() => {
    if (category === 'glossary') return [];
    return ARCHITECTURE_FUNCTION_DOCS.filter((fn) => {
      if (category !== 'all' && fn.category !== category) return false;
      if (!q) return true;
      return (
        fn.name.toLowerCase().includes(q) ||
        fn.module.toLowerCase().includes(q) ||
        fn.plainEnglish.toLowerCase().includes(q) ||
        fn.whyItMatters.toLowerCase().includes(q) ||
        fn.constraints.toLowerCase().includes(q)
      );
    });
  }, [category, q]);

  const filteredGlossary = useMemo(() => {
    if (category !== 'all' && category !== 'glossary') return [];
    return GLOSSARY_TERMS.filter((g) => {
      if (!q) return true;
      return (
        g.term.toLowerCase().includes(q) ||
        g.short.toLowerCase().includes(q) ||
        g.explanation.toLowerCase().includes(q)
      );
    });
  }, [category, q]);

  const filteredDomains = useMemo(() => {
    if (context !== 'capabilities' && category !== 'capabilities' && category !== 'all') {
      return [];
    }
    return CAPABILITY_DOMAINS.map((d) => DOMAIN_DOCS[d]).filter((doc) => {
      if (!q) return true;
      return (
        doc.domain.toLowerCase().includes(q) ||
        doc.title.toLowerCase().includes(q) ||
        doc.summary.toLowerCase().includes(q) ||
        doc.mentalModel.toLowerCase().includes(q)
      );
    });
  }, [category, context, q]);

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(renderCompanionMarkdown());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard may be blocked in sandboxed iframe
    }
  };

  const handleDownloadMarkdown = () => {
    const blob = new Blob([renderCompanionMarkdown()], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'CQNL_COMPANION_DOCS.md';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const categories = Object.keys(DOC_CATEGORY_LABELS) as DocCategory[];

  return (
    <section
      aria-label="Document Companion human reference"
      className="bg-[#0d111a] border border-slate-800 rounded-md p-5 space-y-5 min-w-0"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-cyan-400 shrink-0" aria-hidden="true" />
            <h3 className="text-base font-semibold text-slate-100">
              Document Companion · Plain-English Reference
            </h3>
          </div>
          <p className="text-xs text-slate-400 mt-1 max-w-3xl leading-relaxed">
            Human descriptions behind the functions, equations, capability domains, and terminology powering {context === 'capabilities' ? 'the 128 ebbe_* organ registry' : 'CQNL / EBBE architecture invariants'}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="relative">
            <Search
              className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor={`doc-search-${context}`} className="sr-only">
              Search document companion
            </label>
            <input
              id={`doc-search-${context}`}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search functions, terms, domains…"
              className="bg-[#070a12] border border-slate-700 rounded-sm pl-8 pr-3 py-1.5 text-xs font-mono text-slate-100 placeholder:text-slate-500 w-56"
            />
          </div>
          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm text-xs font-medium border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 whitespace-nowrap cursor-pointer"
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
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm text-xs font-medium border border-cyan-500/50 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Save .md</span>
          </button>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Documentation categories">
        <button
          type="button"
          role="tab"
          aria-selected={category === 'all'}
          onClick={() => setCategory('all')}
          className={`px-2.5 py-1 text-[11px] font-mono rounded-sm border transition-colors whitespace-nowrap cursor-pointer ${
            category === 'all'
              ? 'bg-cyan-500/15 border-cyan-500/60 text-cyan-300'
              : 'bg-[#070a12] border-slate-800 text-slate-400 hover:text-slate-200'
          }`}
        >
          All ({ARCHITECTURE_FUNCTION_DOCS.length + GLOSSARY_TERMS.length})
        </button>
        {categories.map((cat) => {
          const count = ARCHITECTURE_FUNCTION_DOCS.filter((f) => f.category === cat).length;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={category === cat}
              onClick={() => setCategory(cat)}
              className={`px-2.5 py-1 text-[11px] font-mono rounded-sm border transition-colors whitespace-nowrap cursor-pointer ${
                category === cat
                  ? 'bg-cyan-500/15 border-cyan-500/60 text-cyan-300'
                  : 'bg-[#070a12] border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {DOC_CATEGORY_LABELS[cat]} ({count})
            </button>
          );
        })}
        <button
          type="button"
          role="tab"
          aria-selected={category === 'glossary'}
          onClick={() => setCategory('glossary')}
          className={`px-2.5 py-1 text-[11px] font-mono rounded-sm border transition-colors whitespace-nowrap cursor-pointer ${
            category === 'glossary'
              ? 'bg-pink-500/15 border-pink-500/60 text-pink-300'
              : 'bg-[#070a12] border-slate-800 text-slate-400 hover:text-slate-200'
          }`}
        >
          Glossary ({GLOSSARY_TERMS.length})
        </button>
      </div>

      {/* Capability Domain Guide */}
      {filteredDomains.length > 0 && (context === 'capabilities' || category === 'capabilities') && (
        <div className="space-y-2.5">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 font-mono">
            Capability Domain Guide ({filteredDomains.length})
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {filteredDomains.map((doc) => (
              <div
                key={doc.domain}
                className="bg-[#070a12] border border-slate-800 rounded-sm p-3 space-y-1 min-w-0"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-100">{doc.title}</span>
                  <span className="text-[10px] font-mono text-cyan-300">{doc.domain}</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{doc.summary}</p>
                <p className="text-[11px] text-slate-500 italic">{doc.mentalModel}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Function Reference Cards */}
      {filteredFunctions.length > 0 && (
        <div className="space-y-2.5">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 font-mono">
            Functions &amp; Contracts ({filteredFunctions.length})
          </h4>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
            {filteredFunctions.map((fn) => (
              <article
                key={`${fn.module}-${fn.name}`}
                className="bg-[#070a12] border border-slate-800 rounded-sm p-3.5 space-y-2 min-w-0"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <code className="text-xs font-semibold font-mono text-cyan-300 break-all">
                    {fn.name}
                    <span className="text-slate-500 font-normal">{fn.signature}</span>
                  </code>
                  <span className="text-[10px] font-mono text-slate-500 shrink-0">
                    {DOC_CATEGORY_LABELS[fn.category]}
                  </span>
                </div>
                <div className="text-[10px] font-mono text-slate-500">{fn.module}</div>
                <p className="text-xs text-slate-200 leading-relaxed">{fn.plainEnglish}</p>
                <div className="pt-1.5 border-t border-slate-800/70 space-y-1 text-[11px]">
                  <div>
                    <span className="text-emerald-400 font-medium">Why it matters: </span>
                    <span className="text-slate-400">{fn.whyItMatters}</span>
                  </div>
                  <div>
                    <span className="text-amber-300 font-medium">Constraints: </span>
                    <span className="text-slate-400">{fn.constraints}</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* Core Glossary */}
      {filteredGlossary.length > 0 && (
        <div className="space-y-2.5">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 font-mono">
            Core Glossary ({filteredGlossary.length})
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {filteredGlossary.map((g) => (
              <div
                key={g.term}
                className="bg-[#070a12] border border-slate-800 rounded-sm p-3 space-y-1 min-w-0"
              >
                <div className="font-mono text-xs font-semibold text-pink-300 break-words">
                  {g.term}
                </div>
                <div className="text-[10.5px] font-medium text-slate-300">{g.short}</div>
                <p className="text-[11px] text-slate-400 leading-relaxed">{g.explanation}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {filteredFunctions.length === 0 && filteredGlossary.length === 0 && filteredDomains.length === 0 && (
        <div className="py-6 text-center text-xs font-mono text-slate-500">
          No companion entries match &ldquo;{query}&rdquo;.
        </div>
      )}
    </section>
  );
};
