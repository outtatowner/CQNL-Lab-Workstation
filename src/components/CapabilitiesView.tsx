import React, { useMemo, useState } from 'react';
import {
  Capability,
  CAPABILITY_DOMAINS,
  CapabilityDomain,
  getCapabilityEnergyRatio,
} from '../engine/capabilities';
import { formatHex32 } from '../engine/cqnlMath';
import { DOMAIN_DOCS, getCapabilityDoc } from '../engine/workstationDocs';
import { DocumentCompanionPanel } from './DocumentCompanionPanel';
import { BookOpen, Search } from 'lucide-react';

interface CapabilitiesViewProps {
  capabilities: Capability[];
  onToggleOne: (id: string) => void;
  onToggleDomain: (domain: CapabilityDomain, enabled: boolean) => void;
  onToggleAll: (enabled: boolean) => void;
}

export const CapabilitiesView: React.FC<CapabilitiesViewProps> = ({
  capabilities,
  onToggleOne,
  onToggleDomain,
  onToggleAll,
}) => {
  const [domain, setDomain] = useState<CapabilityDomain | 'all'>('all');
  const [query, setQuery] = useState('');
  const [showDocs, setShowDocs] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return capabilities.filter((c) => {
      if (domain !== 'all' && c.domain !== domain) return false;
      if (q) {
        const doc = getCapabilityDoc(c);
        const matches =
          c.id.toLowerCase().includes(q) ||
          c.domain.toLowerCase().includes(q) ||
          doc.summary.toLowerCase().includes(q) ||
          doc.whyItMatters.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [capabilities, domain, query]);

  const enabledCount = capabilities.filter((c) => c.enabled).length;

  return (
    <div className="space-y-5">
      <div className="bg-[#0d111a] border border-slate-800 rounded-md p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">Capability Organ Registry</h2>
          <p className="text-xs font-mono text-slate-400 mt-1 tabular-nums">
            {enabledCount} of {capabilities.length} ebbe_* organs enabled · Tags 0x9E00–0x9E7C · BAN3-clamped
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="cap-search" className="sr-only">
              Search capability organs
            </label>
            <input
              id="cap-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter ebbe_* organs..."
              className="bg-[#070a12] border border-slate-700 rounded-sm pl-8 pr-3 py-2 text-xs font-mono text-slate-100 placeholder:text-slate-500 w-52"
            />
          </div>

          <button
            type="button"
            onClick={() => onToggleAll(true)}
            className="px-3 py-2 rounded-sm text-xs font-medium border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Enable All
          </button>
          <button
            type="button"
            onClick={() => onToggleAll(false)}
            className="px-3 py-2 rounded-sm text-xs font-medium border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Disable All
          </button>
          <button
            type="button"
            aria-pressed={showDocs}
            onClick={() => setShowDocs((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-sm text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showDocs
                ? 'bg-cyan-500/15 border-cyan-500/60 text-cyan-200'
                : 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{showDocs ? 'Hide Docs' : 'Document Companion'}</span>
          </button>
        </div>
      </div>

      {showDocs && (
        <DocumentCompanionPanel context="capabilities" initialCategory="capabilities" />
      )}

      <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Capability domains">
        <button
          type="button"
          role="tab"
          aria-selected={domain === 'all'}
          onClick={() => setDomain('all')}
          className={`px-3 py-1.5 text-xs font-medium rounded-sm border transition-colors whitespace-nowrap cursor-pointer ${
            domain === 'all'
              ? 'bg-cyan-500/15 border-cyan-500/60 text-cyan-300'
              : 'bg-[#0d111a] border-slate-800 text-slate-400 hover:text-slate-200'
          }`}
        >
          All ({capabilities.length})
        </button>
        {CAPABILITY_DOMAINS.map((d) => {
          const count = capabilities.filter((c) => c.domain === d).length;
          return (
            <button
              key={d}
              type="button"
              role="tab"
              aria-selected={domain === d}
              onClick={() => setDomain(d)}
              className={`px-3 py-1.5 text-xs font-medium rounded-sm border transition-colors whitespace-nowrap cursor-pointer ${
                domain === d
                  ? 'bg-cyan-500/15 border-cyan-500/60 text-cyan-300'
                  : 'bg-[#0d111a] border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {d.replace('_', ' ')} ({count})
            </button>
          );
        })}
      </div>

      {domain !== 'all' && (
        <div className="bg-[#0d111a] border border-slate-800 rounded-md px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="space-y-0.5 min-w-0">
            <div className="font-semibold text-slate-100">
              {DOMAIN_DOCS[domain].title} <span className="font-mono font-normal text-cyan-300 ml-1">({domain})</span>
            </div>
            <p className="text-slate-400">
              {DOMAIN_DOCS[domain].summary} <span className="text-slate-500 italic">— {DOMAIN_DOCS[domain].mentalModel}</span>
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0 text-slate-400">
            <button
              type="button"
              onClick={() => onToggleDomain(domain, true)}
              className="text-cyan-400 hover:text-cyan-300 underline underline-offset-4 cursor-pointer whitespace-nowrap"
            >
              Enable domain
            </button>
            <button
              type="button"
              onClick={() => onToggleDomain(domain, false)}
              className="text-slate-400 hover:text-slate-200 underline underline-offset-4 cursor-pointer whitespace-nowrap"
            >
              Disable domain
            </button>
          </div>
        </div>
      )}

      <div className="bg-[#0d111a] border border-slate-800 rounded-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-[#0a0e16] text-slate-400 font-medium">
                <th className="py-2.5 px-4">Organ ID</th>
                <th className="py-2.5 px-4">Description</th>
                <th className="py-2.5 px-4">Domain</th>
                <th className="py-2.5 px-4 font-mono">Tag</th>
                <th className="py-2.5 px-4 font-mono">Energy Q16</th>
                <th className="py-2.5 px-4 font-mono text-right">Ticks</th>
                <th className="py-2.5 px-4 text-right">State</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 px-4 text-center font-mono text-slate-500">
                    No matching ebbe_* organs for &ldquo;{query}&rdquo;.
                  </td>
                </tr>
              ) : (
                filtered.map((cap) => {
                  const ratio = getCapabilityEnergyRatio(cap);
                  const doc = getCapabilityDoc(cap);
                  return (
                    <tr key={cap.id} className="hover:bg-slate-900/40 transition-colors align-top">
                      <td className="py-2.5 px-4 font-mono text-slate-200 whitespace-nowrap">{cap.id}</td>
                      <td className="py-2.5 px-4 min-w-[260px] max-w-md">
                        <div className="text-slate-200 leading-snug">{doc.summary}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">{doc.whyItMatters}</div>
                      </td>
                      <td className="py-2.5 px-4 text-slate-400 whitespace-nowrap">{cap.domain}</td>
                      <td className="py-2.5 px-4 font-mono text-slate-400 tabular-nums whitespace-nowrap">
                        0x{cap.tag.toString(16).toUpperCase().padStart(4, '0')}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-slate-300 tabular-nums w-52">
                        <div className="flex items-center gap-2">
                          <div className="w-24 h-1.5 bg-slate-800 rounded-xs overflow-hidden">
                            <div
                              className={`h-full transition-all ${cap.enabled ? 'bg-cyan-400' : 'bg-slate-700'}`}
                              style={{ width: `${Math.round(ratio * 100)}%` }}
                            />
                          </div>
                          <span className="text-[11px] text-slate-400">{formatHex32(cap.energyQ16)}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-4 font-mono text-slate-400 text-right tabular-nums">
                        {cap.ticks}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => onToggleOne(cap.id)}
                          aria-label={`${cap.enabled ? 'Disable' : 'Enable'} ${cap.id}`}
                          className={`px-2.5 py-1 rounded-sm text-[11px] font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                            cap.enabled
                              ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300 hover:bg-emerald-500/25'
                              : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {cap.enabled ? 'Enabled' : 'Disabled'}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
