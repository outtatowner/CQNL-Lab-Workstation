import React, { useState } from 'react';
import {
  HolonNetworkBus,
  SCALE_4D4F_Q16,
  quadbitTo16Qam,
} from '../engine/holonNetwork';
import { BANACH_BOUNDARY_HEX, formatHex32 } from '../engine/cqnlMath';
import { Send, Repeat, ShieldAlert, RotateCcw } from 'lucide-react';

interface HolonNetworkViewProps {
  bus: HolonNetworkBus;
  onUpdate: () => void;
}

export const HolonNetworkView: React.FC<HolonNetworkViewProps> = ({ bus, onUpdate }) => {
  const [selectedScale, setSelectedScale] = useState<number>(SCALE_4D4F_Q16);

  const qamPoints = Array.from({ length: 16 }, (_, nib) => quadbitTo16Qam(nib));

  const runProject = () => {
    bus.projectSporeOverDefaultNet(selectedScale);
    onUpdate();
  };

  const runRepeat = () => {
    bus.projectSporeOverDefaultNet(selectedScale, { repeatCarousel: true });
    onUpdate();
  };

  const runNoise = () => {
    bus.projectSporeOverDefaultNet(selectedScale, { injectBitNoise: true });
    onUpdate();
  };

  const runReset = () => {
    bus.reset();
    onUpdate();
  };

  const inLockstep = bus.bofhRegs[0] === bus.pfyRegs[0];

  return (
    <div className="space-y-6">
      <div className="bg-[#0d111a] border border-slate-800 rounded-md p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-slate-100">
            Default Holon Network Layer
          </h2>
          <p className="text-xs font-mono text-slate-400 mt-1">
            0x4D4F stateless transposer · 7 × 188 B carousel (1,316 B) · PID 0x0D4F · CRC-32
          </p>
        </div>

        <div className="flex flex-wrap xl:flex-nowrap items-center gap-2 xl:shrink-0 max-w-full">
          <label htmlFor="holon-scale-select" className="sr-only">
            Contraction scale Q16.16
          </label>
          <select
            id="holon-scale-select"
            value={selectedScale}
            onChange={(e) => setSelectedScale(Number(e.target.value))}
            className="w-full sm:w-auto max-w-full bg-[#070a12] border border-slate-700 rounded-sm px-2.5 py-2 text-xs font-mono text-slate-200"
          >
            <option value={SCALE_4D4F_Q16}>s = 0x00004D4F (0.302017)</option>
            <option value={0x00008000}>s = 0x00008000 (0.500000)</option>
            <option value={BANACH_BOUNDARY_HEX}>s = 0x0000D5DF (0.835434)</option>
          </select>

          <button
            type="button"
            onClick={runProject}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-sm text-xs font-medium bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Project Superframe</span>
          </button>

          <button
            type="button"
            onClick={runRepeat}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-sm text-xs font-medium border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Repeat className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
            <span>Repeat Carousel</span>
          </button>

          <button
            type="button"
            onClick={runNoise}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-sm text-xs font-medium border border-rose-800/80 bg-rose-950/50 text-rose-200 hover:bg-rose-900/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShieldAlert className="w-3.5 h-3.5 text-rose-400" aria-hidden="true" />
            <span>Inject RF Noise</span>
          </button>

          <button
            type="button"
            onClick={runReset}
            aria-label="Reset Holon Network Bus"
            className="inline-flex items-center justify-center p-2 rounded-sm border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0d111a] border border-slate-800 rounded-md p-4">
          <div className="text-xs text-slate-400">BOFH Headend r0</div>
          <div className="text-xl font-mono font-semibold text-slate-100 mt-1 tabular-nums">
            {formatHex32(bus.bofhRegs[0])}
          </div>
          <div className="text-xs font-mono text-emerald-400 mt-1 tabular-nums">
            {(bus.bofhRegs[0] / 65536).toFixed(6)}
          </div>
        </div>

        <div className="bg-[#0d111a] border border-slate-800 rounded-md p-4">
          <div className="text-xs text-slate-400">PFY Receiver r0</div>
          <div className="text-xl font-mono font-semibold text-slate-100 mt-1 tabular-nums">
            {formatHex32(bus.pfyRegs[0])}
          </div>
          <div className={`text-xs font-mono mt-1 ${inLockstep ? 'text-emerald-400' : 'text-amber-400'}`}>
            {inLockstep ? '● Lockstep verified' : '▲ Pending sync'}
          </div>
        </div>

        <div className="bg-[#0d111a] border border-slate-800 rounded-md p-4">
          <div className="text-xs text-slate-400">Stepped / Idempotent</div>
          <div className="text-xl font-mono font-semibold text-cyan-300 mt-1 tabular-nums">
            {bus.cellsStepped} / {bus.cellsIdempotent}
          </div>
          <div className="text-xs font-mono text-slate-400 mt-1 tabular-nums">
            Last seq #{bus.lastRxSeq}
          </div>
        </div>

        <div className="bg-[#0d111a] border border-slate-800 rounded-md p-4">
          <div className="text-xs text-slate-400">Noise Dropped</div>
          <div className="text-xl font-mono font-semibold text-rose-400 mt-1 tabular-nums">
            {bus.cellsNoiseDropped}
          </div>
          <div className="text-xs font-mono text-slate-400 mt-1">
            Zero mutation on CRC failure
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-5 bg-[#0d111a] border border-slate-800 rounded-md p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-slate-100">16-QAM Quadbit Constellation</h3>
            <span className="text-xs font-mono text-slate-400">I, Q ∈ {'{-3, -1, +1, +3}'}</span>
          </div>
          <div className="grid grid-cols-4 gap-2 font-mono text-xs">
            {qamPoints.map((pt) => (
              <div
                key={pt.nibble}
                className="bg-[#070a12] border border-slate-800 rounded-sm p-2.5 text-center"
              >
                <div className="font-semibold text-cyan-300">
                  0x{pt.nibble.toString(16).toUpperCase()}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                  {pt.iQ16 / 65536 > 0 ? `+${pt.iQ16 / 65536}` : pt.iQ16 / 65536},{' '}
                  {pt.qQ16 / 65536 > 0 ? `+${pt.qQ16 / 65536}` : pt.qQ16 / 65536}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-7 bg-[#0d111a] border border-slate-800 rounded-md p-5 flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3">
            <h3 className="text-sm font-semibold text-slate-100">Simplex Demux Trace</h3>
            <span className="text-xs font-mono text-slate-400 tabular-nums">
              {bus.superframesSent} superframes
            </span>
          </div>

          <div className="overflow-y-auto max-h-80 space-y-2.5">
            {bus.events.length === 0 ? (
              <p className="text-xs font-mono text-slate-500 py-10 text-center">
                Project a 1,316-byte superframe above to inspect MPEG-2 CRC-32 admission, idempotent carousel repeats, and RF noise drops.
              </p>
            ) : (
              bus.events.map((ev, idx) => (
                <div
                  key={`${ev.seqNo}-${idx}`}
                  className="bg-[#070a12] border border-slate-800 rounded-sm p-3 font-mono text-xs space-y-1"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={
                        ev.verdict === 'VALID_STEPPED'
                          ? 'text-emerald-400 font-semibold'
                          : ev.verdict === 'IDEMPOTENT_NOP'
                          ? 'text-cyan-400 font-semibold'
                          : 'text-rose-400 font-semibold'
                      }
                    >
                      {ev.verdict === 'VALID_STEPPED'
                        ? '● VALID_STEPPED'
                        : ev.verdict === 'IDEMPOTENT_NOP'
                        ? '◆ IDEMPOTENT_NOP'
                        : '✖ NOISE_DROPPED'}
                    </span>
                    <span className="text-[11px] text-slate-400 tabular-nums">
                      seq #{ev.seqNo} · CRC {ev.crc32Hex} · r0 {formatHex32(ev.pfyR0)}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 font-sans">{ev.detail}</p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
