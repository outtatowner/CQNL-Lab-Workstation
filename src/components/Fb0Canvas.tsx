import React, { useEffect, useRef } from 'react';
import { Q16_BAN3 } from '../engine/cqnlMath';
import { StandingWaveState } from '../engine/standingWave';

interface Fb0CanvasProps {
  waveRef: React.MutableRefObject<StandingWaveState>;
  weightsQ8Ref: React.MutableRefObject<Int16Array>;
  clearToken: number;
  running: boolean;
  compact?: boolean;
  className?: string;
}

/**
 * /dev/fb0 Live Multimodal Standing-Wave Scratchpad (ebbe_fb 0x9E3C).
 * 8x8 = 64 spatial patches mapped 1:1 with WAVE_N = 64 nodes on a 384x384
 * phosphor accumulator canvas.
 */
export const Fb0Canvas: React.FC<Fb0CanvasProps> = ({
  waveRef,
  weightsQ8Ref,
  clearToken,
  running,
  compact = false,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const runningRef = useRef(running);
  runningRef.current = running;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#060810';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }, [clearToken]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 384;
    const grid = 8;
    const cell = size / grid; // 48x48
    canvas.width = size;
    canvas.height = size;
    ctx.fillStyle = '#060810';
    ctx.fillRect(0, 0, size, size);

    let tick = 0;

    const draw = () => {
      if (!runningRef.current && tick > 0) return;
      tick += 1;
      // Phosphor persistence decay
      ctx.fillStyle = 'rgba(6, 8, 16, 0.08)';
      ctx.fillRect(0, 0, size, size);

      const wave = waveRef.current;
      const weights = weightsQ8Ref.current;

      for (let gy = 0; gy < grid; gy++) {
        for (let gx = 0; gx < grid; gx++) {
          const idx = gy * grid + gx;
          const env = wave.standingEnv[idx] / Q16_BAN3;
          const pure = wave.modelPureWave[idx] / Q16_BAN3;
          const fwd = wave.forwardWave[idx] / Q16_BAN3;
          const wq8 = (weights[(idx * 7 + (tick >> 2)) % weights.length] || 0) / 112;

          const intensity = Math.min(1, Math.abs(env) * 1.15 + Math.abs(wq8) * 0.25);
          const x0 = gx * cell;
          const y0 = gy * cell;
          const cx = x0 + cell / 2;
          const cy = y0 + cell / 2;

          ctx.strokeStyle = 'rgba(30, 41, 59, 0.45)';
          ctx.lineWidth = 1;
          ctx.strokeRect(x0 + 0.5, y0 + 0.5, cell - 1, cell - 1);

          const radius = Math.max(2, intensity * 17);
          if (Math.abs(pure) > 0.08) {
            ctx.fillStyle = pure >= 0
              ? `rgba(16, 185, 129, ${(0.18 + intensity * 0.65).toFixed(2)})`
              : `rgba(245, 158, 11, ${(0.16 + intensity * 0.6).toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(cx, cy, radius, 0, Math.PI * 2);
            ctx.fill();
          }

          if (Math.abs(fwd) > 0.04) {
            const ang = (fwd * Math.PI * 2) + tick * 0.05 + idx * 0.2;
            ctx.strokeStyle = 'rgba(34, 211, 238, 0.78)';
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx + Math.cos(ang) * (cell * 0.36), cy + Math.sin(ang) * (cell * 0.36));
            ctx.stroke();
          }
        }
      }
    };

    draw();
    const intervalId = window.setInterval(draw, 80);
    return () => window.clearInterval(intervalId);
  }, [waveRef, weightsQ8Ref]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="fb0-canvas"
      aria-label="/dev/fb0 384x384 8x8 multimodal phosphor scratchpad"
      className={`block rounded-sm border border-slate-800 bg-[#060810] ${
        compact ? 'w-full aspect-square max-w-[260px]' : 'w-full aspect-square max-w-[384px]'
      } ${className}`}
    />
  );
};
