import React, { useEffect, useRef } from 'react';
import { Q16_BAN3 } from '../engine/cqnlMath';
import { StandingWaveState } from '../engine/standingWave';
import {
  FB0_H,
  FB0_W,
  Fb0CompositorMode,
  HwaInstance,
  renderHwaToFb0Canvas,
} from '../engine/fb0HwaForge';

interface Fb0CanvasProps {
  waveRef: React.MutableRefObject<StandingWaveState>;
  weightsQ8Ref: React.MutableRefObject<Int16Array>;
  clearToken: number;
  running: boolean;
  compact?: boolean;
  fullSize?: boolean;
  className?: string;
  hwas?: HwaInstance[];
  activeHwaId?: string | null;
  compositorMode?: Fb0CompositorMode;
  onSelectHwa?: (id: string) => void;
  onMoveHwa?: (id: string, x: number, y: number) => void;
}

/**
 * /dev/fb0 Live Multimodal Standing-Wave Scratchpad & HWA Compositor (ebbe_fb 0x9E3C).
 * 8x8 = 64 spatial patches mapped 1:1 with WAVE_N = 64 nodes on a 384x384 canvas,
 * compositing generated HOLON_HWA__* windows directly onto the framebuffer.
 */
export const Fb0Canvas: React.FC<Fb0CanvasProps> = ({
  waveRef,
  weightsQ8Ref,
  clearToken,
  running,
  compact = false,
  fullSize = false,
  className = '',
  hwas = [],
  activeHwaId = null,
  compositorMode = 'wave_only',
  onSelectHwa,
  onMoveHwa,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const waveBufferRef = useRef<HTMLCanvasElement | null>(null);
  const runningRef = useRef(running);
  const hwasRef = useRef(hwas);
  const activeIdRef = useRef(activeHwaId);
  const modeRef = useRef<Fb0CompositorMode>(compositorMode);

  const dragRef = useRef<{
    id: string;
    offsetX: number;
    offsetY: number;
  } | null>(null);

  runningRef.current = running;
  hwasRef.current = hwas;
  activeIdRef.current = activeHwaId;
  modeRef.current = compositorMode;

  // Initialize or clear the persistent phosphor wave layer
  useEffect(() => {
    let buf = waveBufferRef.current;
    if (!buf) {
      buf = document.createElement('canvas');
      buf.width = FB0_W;
      buf.height = FB0_H;
      waveBufferRef.current = buf;
    }
    const bctx = buf.getContext('2d');
    if (bctx) {
      bctx.fillStyle = '#060810';
      bctx.fillRect(0, 0, FB0_W, FB0_H);
    }
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#060810';
      ctx.fillRect(0, 0, FB0_W, FB0_H);
    }
  }, [clearToken]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!waveBufferRef.current) {
      const buf = document.createElement('canvas');
      buf.width = FB0_W;
      buf.height = FB0_H;
      const bctx = buf.getContext('2d');
      if (bctx) {
        bctx.fillStyle = '#060810';
        bctx.fillRect(0, 0, FB0_W, FB0_H);
      }
      waveBufferRef.current = buf;
    }

    const size = FB0_W;
    const grid = 8;
    const cell = size / grid; // 48x48
    canvas.width = size;
    canvas.height = size;

    let tick = 0;

    const draw = () => {
      if (!runningRef.current && tick > 0) return;
      tick += 1;

      const wave = waveRef.current;
      const weights = weightsQ8Ref.current;
      const mode = modeRef.current;
      const wbuf = waveBufferRef.current!;
      const bctx = wbuf.getContext('2d');

      // Step 1: update persistent 8x8 phosphor wave layer
      if (bctx && mode !== 'hwa_only') {
        bctx.fillStyle = 'rgba(6, 8, 16, 0.08)';
        bctx.fillRect(0, 0, size, size);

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

            bctx.strokeStyle = 'rgba(30, 41, 59, 0.45)';
            bctx.lineWidth = 1;
            bctx.strokeRect(x0 + 0.5, y0 + 0.5, cell - 1, cell - 1);

            const radius = Math.max(2, intensity * 17);
            if (Math.abs(pure) > 0.08) {
              bctx.fillStyle = pure >= 0
                ? `rgba(16, 185, 129, ${(0.18 + intensity * 0.65).toFixed(2)})`
                : `rgba(245, 158, 11, ${(0.16 + intensity * 0.6).toFixed(2)})`;
              bctx.beginPath();
              bctx.arc(cx, cy, radius, 0, Math.PI * 2);
              bctx.fill();
            }

            if (Math.abs(fwd) > 0.04) {
              const ang = (fwd * Math.PI * 2) + tick * 0.05 + idx * 0.2;
              bctx.strokeStyle = 'rgba(34, 211, 238, 0.78)';
              bctx.lineWidth = 1.25;
              bctx.beginPath();
              bctx.moveTo(cx, cy);
              bctx.lineTo(cx + Math.cos(ang) * (cell * 0.36), cy + Math.sin(ang) * (cell * 0.36));
              bctx.stroke();
            }
          }
        }
      }

      // Step 2: composite wave layer + generated HWAs onto /dev/fb0 output canvas
      ctx.fillStyle = '#060810';
      ctx.fillRect(0, 0, size, size);

      if (mode !== 'hwa_only') {
        ctx.drawImage(wbuf, 0, 0);
      } else {
        // Subtle 48x48 pixel grid reference in HWA-only mode
        ctx.strokeStyle = 'rgba(30, 41, 59, 0.32)';
        ctx.lineWidth = 1;
        for (let g = 0; g <= size; g += cell) {
          ctx.beginPath();
          ctx.moveTo(g + 0.5, 0);
          ctx.lineTo(g + 0.5, size);
          ctx.moveTo(0, g + 0.5);
          ctx.lineTo(size, g + 0.5);
          ctx.stroke();
        }
      }

      if (mode !== 'wave_only') {
        const list = [...hwasRef.current]
          .filter((h) => h.visible)
          .sort((a, b) => a.z - b.z);
        const waveEnv01 = wave.peakEnvQ16 / Q16_BAN3;
        for (const hwa of list) {
          renderHwaToFb0Canvas(
            ctx,
            hwa,
            tick,
            hwa.id === activeIdRef.current,
            waveEnv01
          );
        }
      }
    };

    draw();
    const intervalId = window.setInterval(draw, 80);
    return () => window.clearInterval(intervalId);
  }, [waveRef, weightsQ8Ref]);

  const toCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>): { x: number; y: number } => {
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = FB0_W / Math.max(1, rect.width);
    const scaleY = FB0_H / Math.max(1, rect.height);
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (modeRef.current === 'wave_only' || (!onSelectHwa && !onMoveHwa)) return;
    const { x, y } = toCanvasCoords(e);
    const sortedTopDown = [...hwasRef.current]
      .filter((h) => h.visible)
      .sort((a, b) => b.z - a.z);

    for (const hwa of sortedTopDown) {
      const h = hwa.minimized ? 18 : hwa.h;
      if (x >= hwa.x && x <= hwa.x + hwa.w && y >= hwa.y && y <= hwa.y + h) {
        onSelectHwa?.(hwa.id);
        if (onMoveHwa && y <= hwa.y + 22) {
          dragRef.current = {
            id: hwa.id,
            offsetX: x - hwa.x,
            offsetY: y - hwa.y,
          };
          e.currentTarget.setPointerCapture(e.pointerId);
        }
        break;
      }
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current || !onMoveHwa) return;
    const { x, y } = toCanvasCoords(e);
    onMoveHwa(dragRef.current.id, x - dragRef.current.offsetX, y - dragRef.current.offsetY);
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const interactive = compositorMode !== 'wave_only' && Boolean(onSelectHwa || onMoveHwa);
  const sizeClass = fullSize
    ? 'w-full h-full max-w-[min(100%,calc(100vh-11rem))] max-h-[min(100%,calc(100vh-11rem))] aspect-square'
    : compact
      ? 'w-full aspect-square max-w-[260px]'
      : 'w-full aspect-square max-w-[384px]';

  return (
    <canvas
      ref={canvasRef}
      data-testid="fb0-canvas"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      aria-label="/dev/fb0 384x384 8x8 multimodal phosphor scratchpad and HWA compositor"
      className={`block rounded-sm border border-slate-800 bg-[#060810] select-none touch-none ${
        interactive ? 'cursor-grab active:cursor-grabbing' : ''
      } ${sizeClass} ${className}`}
    />
  );
};
