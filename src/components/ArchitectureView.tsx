import React, { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { classifyTensorOrgan } from '../engine/stormRedux';
import { DocumentCompanionPanel } from './DocumentCompanionPanel';

const SAMPLE_TENSORS = [
  'blk.3.ffn_gate.weight',
  'v.blk.3.ffn_gate.weight',
  'blk.1.attn_q.bias',
  'blk.4.ffn_up_exps.weight',
  'blk.7.ssm_dt.weight',
  'token_embd.weight',
  'double_blocks.12.img_attn.proj.weight',
];

export const ArchitectureView: React.FC = () => {
  const [tensorName, setTensorName] = useState('blk.3.ffn_gate.weight');
  const [showDocs, setShowDocs] = useState(true);
  const classified = classifyTensorOrgan(tensorName, 1);

  return (
    <div className="space-y-6">
      <section className="bg-[#0d111a] border border-slate-800 rounded-md p-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-100">
              CQNL / EBBE Architecture Invariants (v11.11 Dual-Holon)
            </h2>
            <p className="text-sm text-slate-400 mt-1.5 max-w-3xl leading-relaxed">
              Reference specification extracted from <code className="font-mono text-cyan-300">ARCHITECTURE_INVARIANTS.md</code> inside your uploaded <code className="font-mono text-slate-300">workstation.txt</code> archive. All algebra operates in bounded fixed-point Q8.8 and Q16.16 registers.
            </p>
          </div>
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

        <div className="overflow-x-auto mt-5">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-2.5 pr-4">Invariant / Limit</th>
                <th className="py-2.5 pr-4 font-mono">Value / Definition</th>
                <th className="py-2.5">Enforcement</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-slate-300">
              <tr>
                <td className="py-2.5 pr-4 font-medium text-slate-100">BAN3 amplitude clamp</td>
                <td className="py-2.5 pr-4 font-mono text-cyan-300">|x| ≤ 0x7000 (Q16.16) · |x| ≤ 0x70 (Q8.8)</td>
                <td className="py-2.5">All pathway &amp; wave registers clamp via q16_clamp_ban3 / q8_clamp_ban3</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-medium text-slate-100">BAN3 witness constant</td>
                <td className="py-2.5 pr-4 font-mono text-cyan-300">0xBA4351E2</td>
                <td className="py-2.5">Stamped in holon headers and telemetry</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-medium text-slate-100">FrontalMaxRamMB</td>
                <td className="py-2.5 pr-4 font-mono text-amber-300">0 = unlimited NVMe</td>
                <td className="py-2.5">Checked before GGUF append or transpile onto Frontal RW</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-medium text-slate-100">Standing-wave residual</td>
                <td className="py-2.5 pr-4 font-mono text-emerald-300">ban3(ψ⁻ − (ψ⁺ &gt;&gt; 1))</td>
                <td className="py-2.5">64-node lattice; human keystrokes subtracted from reflection</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-medium text-slate-100">FreezeInfinityWeights</td>
                <td className="py-2.5 pr-4 font-mono text-cyan-300">1 (RO mapped)</td>
                <td className="py-2.5">Thawed only via anneal_calcify_frontal_to_infinity (T ∈ [32..128]/256)</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-medium text-slate-100">0x4D4F Superframe</td>
                <td className="py-2.5 pr-4 font-mono text-cyan-300">7 × 188 B = 1,316 B (1,330 B w/ 802.3 shim)</td>
                <td className="py-2.5">Sync 0x47, PID 0x0D4F, MPEG-2 CRC-32, idempotent seq guard</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-6 bg-[#0d111a] border border-slate-800 rounded-md p-5 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-100">STORM Canonical Tensor Organ Classifier</h3>
            <p className="text-xs text-slate-400 mt-1">
              Test how <code className="font-mono text-slate-300">classify_tensor_organ</code> isolates vision blocks (+1000 layer offset), bias tensors (bit 7), and MoE roles (bits 5–6).
            </p>
          </div>

          <div className="space-y-2">
            <label htmlFor="tensor-input" className="sr-only">
              GGUF tensor name
            </label>
            <input
              id="tensor-input"
              type="text"
              value={tensorName}
              onChange={(e) => setTensorName(e.target.value)}
              className="w-full bg-[#070a12] border border-slate-700 rounded-sm px-3 py-2 text-xs font-mono text-slate-100"
            />
            <div className="flex flex-wrap gap-1.5">
              {SAMPLE_TENSORS.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => setTensorName(sample)}
                  className="px-2 py-1 text-[11px] font-mono rounded-sm border border-slate-800 bg-[#070a12] text-slate-400 hover:text-cyan-300 hover:border-slate-600 transition-colors cursor-pointer"
                >
                  {sample}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-[#070a12] border border-slate-800 rounded-sm p-4 font-mono text-xs grid grid-cols-2 gap-y-2 gap-x-4 tabular-nums">
            <span className="text-slate-500">Organ Role</span>
            <span className="text-cyan-300">{classified.role}</span>
            <span className="text-slate-500">Canonical Layer</span>
            <span className="text-slate-200">{classified.layer}</span>
            <span className="text-slate-500">Sub-Role Byte</span>
            <span className="text-slate-200">0x{classified.subRole.toString(16).toUpperCase().padStart(2, '0')}</span>
            <span className="text-slate-500">Bias Isolated (0x80)</span>
            <span className={classified.isBias ? 'text-amber-300' : 'text-slate-400'}>{classified.isBias ? 'Yes' : 'No'}</span>
            <span className="text-slate-500">MoE Group</span>
            <span className="text-slate-200">{classified.moeKind}</span>
            <span className="text-slate-500">Vision / Spatial</span>
            <span className={classified.isVision ? 'text-emerald-400' : 'text-slate-400'}>{classified.isVision ? 'Yes (+1000)' : 'No'}</span>
          </div>
        </section>

        <section className="lg:col-span-6 bg-[#0d111a] border border-slate-800 rounded-md p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-100">Host Parity Matrix &amp; Simulation Boundary</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 pr-3">Subsystem</th>
                  <th className="py-2 px-3 text-center">Win32</th>
                  <th className="py-2 px-3 text-center">Qt6</th>
                  <th className="py-2 pl-3 text-center">Web Studio</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-slate-300 font-mono">
                {[
                  ['Dual-Holon RW/RO', '✓', '✓', 'Sim'],
                  ['Standing-Wave + /dev/fb0', '✓', '✓', '✓'],
                  ['Triad Replicant Face', '✓', '✓', '✓'],
                  ['STORM Redux Classifier', '✓', '✓', '✓'],
                  ['0x4D4F 7×188B Carousel', '✓', '✓', '✓'],
                  ['128 ebbe_* Organ Table', '✓', '✓', '✓'],
                  ['Voice Synthesis', 'PlaySoundW', 'QAudioSink', 'WebAudio'],
                ].map(([name, w, q, web]) => (
                  <tr key={name}>
                    <td className="py-2 pr-3 font-sans text-slate-200">{name}</td>
                    <td className="py-2 px-3 text-center text-emerald-400">{w}</td>
                    <td className="py-2 px-3 text-center text-emerald-400">{q}</td>
                    <td className="py-2 pl-3 text-center text-cyan-300">{web}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-400 pt-2 border-t border-slate-800/80 leading-relaxed">
            Honest boundary: this browser workstation executes pure Q16.16/Q8.8 math, standing-wave reflection, MPEG-2 CRC-32 framing, and SDF raymarching directly client-side. It does not mount local NVMe GGUF files, bind kernel drivers, or open HTTP port 11435 (<code className="font-mono text-amber-300">self_certified = 0 · H = 0</code>).
          </p>
        </section>
      </div>

      {showDocs && (
        <DocumentCompanionPanel context="architecture" initialCategory="all" />
      )}
    </div>
  );
};
