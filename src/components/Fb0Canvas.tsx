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
  fillViewport?: boolean;
  canvasWidth?: number;
  canvasHeight?: number;
  hideHwaIds?: string[];
  fitToCanvas?: boolean;
  className?: string;
  hwas?: HwaInstance[];
  activeHwaId?: string | null;
  compositorMode?: Fb0CompositorMode;
  onSelectHwa?: (id: string) => void;
  onMoveHwa?: (id: string, x: number, y: number) => void;
}

/**
 * /dev/fb0 Live Multimodal Standing-Wave Scratchpad & HWA Compositor (ebbe_fb 0x9E3C).
 * Supports both canonical 384x384 scratchpads and full screen-sized desktop dimensions.
 * 8x8 = 64 spatial patches map 1:1 with WAVE_N = 64 standing-wave nodes.
 */
export const Fb0Canvas: React.FC<Fb0CanvasProps> = ({
  waveRef,
  weightsQ8Ref,
  clearToken,
  running,
  compact = false,
  fullSize = false,
  fillViewport = false,
  canvasWidth = FB0_W,
  canvasHeight = FB0_H,
  hideHwaIds = [],
  fitToCanvas = false,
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
  const hideIdsRef = useRef(hideHwaIds);
  const fitToCanvasRef = useRef(fitToCanvas);
  const activeIdRef = useRef(activeHwaId);
  const modeRef = useRef<Fb0CompositorMode>(compositorMode);

  const w = Math.max(fillViewport ? 200 : FB0_W, Math.round(canvasWidth));
  const h = Math.max(fillViewport ? 200 : FB0_H, Math.round(canvasHeight));

  const dragRef = useRef<{
    id: string;
    offsetX: number;
    offsetY: number;
  } | null>(null);

  runningRef.current = running;
  hwasRef.current = hwas;
  hideIdsRef.current = hideHwaIds;
  fitToCanvasRef.current = fitToCanvas;
  activeIdRef.current = activeHwaId;
  modeRef.current = compositorMode;

  // Initialize or clear the persistent phosphor wave layer whenever size/clearToken changes
  useEffect(() => {
    let buf = waveBufferRef.current;
    if (!buf) {
      buf = document.createElement('canvas');
      waveBufferRef.current = buf;
    }
    if (buf.width !== w || buf.height !== h) {
      buf.width = w;
      buf.height = h;
    }
    const bctx = buf.getContext('2d');
    if (bctx) {
      bctx.fillStyle = '#060810';
      bctx.fillRect(0, 0, w, h);
    }
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#060810';
        ctx.fillRect(0, 0, w, h);
      }
    }
  }, [clearToken, w, h]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!waveBufferRef.current) {
      const buf = document.createElement('canvas');
      buf.width = w;
      buf.height = h;
      const bctx = buf.getContext('2d');
      if (bctx) {
        bctx.fillStyle = '#060810';
        bctx.fillRect(0, 0, w, h);
      }
      waveBufferRef.current = buf;
    }

    const grid = 8;
    const cellW = w / grid;
    const cellH = h / grid;
    const maxR = Math.min(cellW, cellH) * 0.36;
    canvas.width = w;
    canvas.height = h;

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
        bctx.fillRect(0, 0, w, h);

        for (let gy = 0; gy < grid; gy++) {
          for (let gx = 0; gx < grid; gx++) {
            const idx = gy * grid + gx;
            const env = wave.standingEnv[idx] / Q16_BAN3;
            const pure = wave.modelPureWave[idx] / Q16_BAN3;
            const fwd = wave.forwardWave[idx] / Q16_BAN3;
            const wq8 = (weights[(idx * 7 + (tick >> 2)) % weights.length] || 0) / 112;

            const intensity = Math.min(1, Math.abs(env) * 1.15 + Math.abs(wq8) * 0.25);
            const x0 = gx * cellW;
            const y0 = gy * cellH;
            const cx = x0 + cellW / 2;
            const cy = y0 + cellH / 2;

            bctx.strokeStyle = 'rgba(30, 41, 59, 0.36)';
            bctx.lineWidth = 1;
            bctx.strokeRect(x0 + 0.5, y0 + 0.5, cellW - 1, cellH - 1);

            const radius = Math.max(2, intensity * maxR);
            if (Math.abs(pure) > 0.08) {
              bctx.fillStyle = pure >= 0
                ? `rgba(16, 185, 129, ${(0.14 + intensity * 0.48).toFixed(2)})`
                : `rgba(245, 158, 11, ${(0.12 + intensity * 0.44).toFixed(2)})`;
              bctx.beginPath();
              bctx.arc(cx, cy, radius, 0, Math.PI * 2);
              bctx.fill();
            }

            if (Math.abs(fwd) > 0.04) {
              const ang = (fwd * Math.PI * 2) + tick * 0.05 + idx * 0.2;
              bctx.strokeStyle = 'rgba(34, 211, 238, 0.62)';
              bctx.lineWidth = 1.25;
              bctx.beginPath();
              bctx.moveTo(cx, cy);
              bctx.lineTo(
                cx + Math.cos(ang) * (Math.min(cellW, cellH) * 0.34),
                cy + Math.sin(ang) * (Math.min(cellW, cellH) * 0.34)
              );
              bctx.stroke();
            }
          }
        }
      }

      // Step 2: composite wave layer + generated HWAs onto /dev/fb0 output canvas
      ctx.fillStyle = '#060810';
      ctx.fillRect(0, 0, w, h);

      if (mode !== 'hwa_only') {
        ctx.drawImage(wbuf, 0, 0, w, h);
      } else {
        ctx.strokeStyle = 'rgba(30, 41, 59, 0.28)';
        ctx.lineWidth = 1;
        for (let gx = 0; gx <= grid; gx++) {
          const px = Math.round(gx * cellW) + 0.5;
          ctx.beginPath();
          ctx.moveTo(px, 0);
          ctx.lineTo(px, h);
          ctx.stroke();
        }
        for (let gy = 0; gy <= grid; gy++) {
          const py = Math.round(gy * cellH) + 0.5;
          ctx.beginPath();
          ctx.moveTo(0, py);
          ctx.lineTo(w, py);
          ctx.stroke();
        }
      }

      if (mode !== 'wave_only') {
        const hidden = new Set(hideIdsRef.current);
        const list = [...hwasRef.current]
          .filter((item) => item.visible && !hidden.has(item.id))
          .sort((a, b) => a.z - b.z);
        const waveEnv01 = wave.peakEnvQ16 / Q16_BAN3;

        let scale = 1;
        let offsetX = 0;
        let offsetY = 0;
        if (fitToCanvasRef.current && list.length > 0) {
          let maxX = 0;
          let maxY = 0;
          for (const hwa of list) {
            const boxH = hwa.minimized ? 24 : hwa.h;
            maxX = Math.max(maxX, hwa.x + hwa.w);
            maxY = Math.max(maxY, hwa.y + boxH);
          }
          if (maxX > w - 8 || maxY > h - 8) {
            const pad = 10;
            scale = Math.min((w - pad * 2) / Math.max(1, maxX), (h - pad * 2) / Math.max(1, maxY), 1);
            offsetX = (w - maxX * scale) / 2;
            offsetY = (h - maxY * scale) / 2;
          }
        }

        ctx.save();
        if (scale < 1) {
          ctx.translate(offsetX, offsetY);
          ctx.scale(scale, scale);
        }
        for (const hwa of list) {
          renderHwaToFb0Canvas(
            ctx,
            hwa,
            tick,
            hwa.id === activeIdRef.current,
            waveEnv01
          );
        }
        ctx.restore();
      }
    };

    draw();
    const intervalMs = w * h > 300_000 ? 120 : 80;
    const intervalId = window.setInterval(draw, intervalMs);
    return () => window.clearInterval(intervalId);
  }, [waveRef, weightsQ8Ref, w, h]);

  const toCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>): { x: number; y: number } => {
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = w / Math.max(1, rect.width);
    const scaleY = h / Math.max(1, rect.height);
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (modeRef.current === 'wave_only' || (!onSelectHwa && !onMoveHwa)) return;
    const { x, y } = toCanvasCoords(e);
    const hidden = new Set(hideIdsRef.current);
    const sortedTopDown = [...hwasRef.current]
      .filter((item) => item.visible && !hidden.has(item.id))
      .sort((a, b) => b.z - a.z);

    for (const hwa of sortedTopDown) {
      const boxH = hwa.minimized ? 24 : hwa.h;
      if (x >= hwa.x && x <= hwa.x + hwa.w && y >= hwa.y && y <= hwa.y + boxH) {
        onSelectHwa?.(hwa.id);
        if (onMoveHwa && y <= hwa.y + 24) {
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
  const sizeClass = fillViewport
    ? 'w-full h-full block'
    : fullSize
      ? 'w-full h-full max-w-[min(100%,calc(100vh-11rem))] max-h-[min(100%,calc(100vh-11rem))] aspect-square rounded-sm border border-slate-800'
      : compact
        ? 'w-full aspect-square max-w-[260px] rounded-sm border border-slate-800'
        : 'w-full aspect-square max-w-[384px] rounded-sm border border-slate-800';

  return (
    <canvas
      ref={canvasRef}
      data-testid="fb0-canvas"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      aria-label={`/dev/fb0 ${w}x${h} 8x8 multimodal phosphor scratchpad and HWA compositor`}
      className={`block bg-[#060810] select-none touch-none ${
        interactive ? 'cursor-grab active:cursor-grabbing' : ''
      } ${sizeClass} ${className}`}
    />
  );
};
