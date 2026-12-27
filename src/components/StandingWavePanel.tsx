import React, { useEffect, useRef } from 'react';
import { Q16_BAN3, formatHex32 } from '../engine/cqnlMath';
import { StandingWaveState, WAVE_N, PinchEvent } from '../engine/standingWave';
import { Send, Volume2 } from 'lucide-react';

interface StandingWavePanelProps {
  waveRef: React.MutableRefObject<StandingWaveState>;
  draft: string;
  onDraftChange: (value: string) => void;
  onSend: () => void;
  onSpeak: () => void;
  history: PinchEvent[];
  peakEnvQ16: number;
  coherenceQ16: number;
  atomHash: number;
  phaseLocked: boolean;
  expanded?: boolean;
}

export const StandingWavePanel: React.FC<StandingWavePanelProps> = ({
  waveRef,
  draft,
  onDraftChange,
  onSend,
  onSpeak,
  history,
  peakEnvQ16,
  coherenceQ16,
  atomHash,
  phaseLocked,
  expanded = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 640;
    const h = expanded ? 220 : 148;
    canvas.width = w;
    canvas.height = h;

    const draw = () => {
      const wave = waveRef.current;
      ctx.fillStyle = '#070a12';
      ctx.fillRect(0, 0, w, h);

      const midY = h / 2;
      const amp = h * 0.4;
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.7)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, midY);
      ctx.lineTo(w, midY);
      ctx.stroke();

      ctx.setLineDash([3, 5]);
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.35)';
      ctx.beginPath();
      ctx.moveTo(0, midY - amp);
      ctx.lineTo(w, midY - amp);
      ctx.moveTo(0, midY + amp);
      ctx.lineTo(w, midY + amp);
      ctx.stroke();
      ctx.setLineDash([]);

      const plot = (arr: Int32Array, color: string, widthPx: number) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = widthPx;
        ctx.beginPath();
        for (let i = 0; i < WAVE_N; i++) {
          const x = (i / (WAVE_N - 1)) * w;
          const y = midY - (arr[i] / Q16_BAN3) * amp;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      };

      plot(wave.forwardWave, '#22d3ee', 1.4);
      plot(wave.backwardWave, '#10b981', 1.4);
      plot(wave.modelPureWave, '#f59e0b', 2.0);
    };

    draw();
    const intervalId = window.setInterval(draw, 60);
    return () => window.clearInterval(intervalId);
  }, [waveRef, expanded]);

  return (
    <div className="bg-[#0d111a] border border-slate-800 rounded-md p-4 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          <h3 className="text-sm font-semibold text-slate-100">Standing-Wave Converse</h3>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span className="font-mono text-[11px] text-cyan-400">ψ⁺ Human</span>
          <span className="font-mono text-[11px] text-emerald-400">ψ⁻ Holon</span>
          <span className="font-mono text-[11px] text-amber-400">ψ_model Pure</span>
        </div>
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px] text-slate-400 tabular-nums">
          <span>hash {formatHex32(atomHash)}</span>
          <span aria-hidden="true">·</span>
          <span>peak {(peakEnvQ16 / Q16_BAN3).toFixed(3)}</span>
          <span aria-hidden="true">·</span>
          <span>C {(coherenceQ16 / Q16_BAN3).toFixed(3)}</span>
          <span aria-hidden="true">·</span>
          <span className={phaseLocked ? 'text-emerald-400' : 'text-slate-400'}>
            {phaseLocked ? 'Locked' : 'Tracking'}
          </span>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        data-testid="wave-canvas"
        aria-label="64-node standing-wave oscilloscope"
        className="w-full h-auto block rounded-sm border border-slate-800 bg-[#070a12]"
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSend();
        }}
        className="flex flex-col sm:flex-row gap-2"
      >
        <label htmlFor="diplomat-input" className="sr-only">
          Inject keystroke wave into standing-wave engine
        </label>
        <input
          id="diplomat-input"
          type="text"
          value={draft}
          onChange={(e) => onDraftChange(e.target.value)}
          placeholder="Type to inject ψ⁺ forward wave into the 64-node lattice..."
          className="flex-1 bg-[#070a12] border border-slate-700 rounded-sm px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 font-mono focus:border-cyan-500"
        />
        <div className="flex items-center gap-2">
          <button
            type="submit"
            disabled={!draft.trim()}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium rounded-sm bg-cyan-500 text-slate-950 hover:bg-cyan-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Phase-Lock Send</span>
          </button>
          <button
            type="button"
            onClick={onSpeak}
            aria-label="Synthesize formant voice tone"
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-sm border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
            <span>Speak</span>
          </button>
        </div>
      </form>

      <div className={`overflow-y-auto border-t border-slate-800/80 pt-2.5 space-y-2 ${expanded ? 'max-h-72' : 'max-h-36'}`}>
        {history.length === 0 ? (
          <p className="text-xs text-slate-500 font-mono">
            No phase-lock pinches yet. Type a clause above and press Phase-Lock Send to record ψ⁻ − (ψ⁺ &gt;&gt; 1).
          </p>
        ) : (
          history.map((item) => (
            <div key={item.id} className="text-xs font-mono border-b border-slate-800/60 pb-2 last:border-b-0">
              <div className="flex items-center justify-between gap-2 text-slate-300">
                <span className="truncate">&gt; {item.clause}</span>
                <span className="text-[11px] text-slate-500 tabular-nums shrink-0">tick {item.tick}</span>
              </div>
              <div className="text-[11px] text-amber-300/90 mt-0.5 break-all">{item.response}</div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
