import React, { useEffect, useRef, useState } from 'react';
import { Q16_BAN3 } from '../engine/cqnlMath';
import { BeSpeechOverlayState } from '../engine/ebbeSpeechEngine';
import { StandingWaveState } from '../engine/standingWave';
import {
  FB0_H,
  FB0_W,
  Fb0CompositorMode,
  HwaInstance,
  HwaIoEventInput,
  hitTestHwaWindowAction,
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
  nonCriticalGraphics?: boolean;
  speechRef?: React.MutableRefObject<BeSpeechOverlayState | null>;
  speechMuted?: boolean;
  onSelectHwa?: (id: string) => void;
  onMoveHwa?: (id: string, x: number, y: number) => void;
  onHwaIoEvent?: (targetId: string, event: HwaIoEventInput) => void;
  onCycleFocus?: (reverse: boolean) => void;
}

/**
 * /dev/fb0 Live Multimodal Standing-Wave Scratchpad & HWA Compositor (ebbe_fb 0x9E3C).
 * Captures standard windowing toolkit actions (focus, blur, move, resize, minimize,
 * maximize/restore, close, double-click, wheel, click, pointer, key, text input)
 * and dispatches them bi-directionally to the target HWA mailbox.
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
  nonCriticalGraphics = true,
  speechRef,
  speechMuted = false,
  onSelectHwa,
  onMoveHwa,
  onHwaIoEvent,
  onCycleFocus,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const waveBufferRef = useRef<HTMLCanvasElement | null>(null);
  const runningRef = useRef(running);
  const hwasRef = useRef(hwas);
  const hideIdsRef = useRef(hideHwaIds);
  const fitToCanvasRef = useRef(fitToCanvas);
  const activeIdRef = useRef(activeHwaId);
  const modeRef = useRef<Fb0CompositorMode>(compositorMode);
  const nonCriticalRef = useRef(nonCriticalGraphics);
  const speechMutedRef = useRef(speechMuted);
  const fitTransformRef = useRef<{ scale: number; offsetX: number; offsetY: number }>({
    scale: 1,
    offsetX: 0,
    offsetY: 0,
  });
  const [hoverCursor, setHoverCursor] = useState<string>('default');

  const w = Math.max(fillViewport ? 200 : FB0_W, Math.round(canvasWidth));
  const h = Math.max(fillViewport ? 200 : FB0_H, Math.round(canvasHeight));

  const dragRef = useRef<{
    id: string;
    kind: 'move' | 'resize' | 'body';
    offsetX: number;
    offsetY: number;
    startX: number;
    startY: number;
    origW: number;
    origH: number;
    origX: number;
    origY: number;
  } | null>(null);

  runningRef.current = running;
  hwasRef.current = hwas;
  hideIdsRef.current = hideHwaIds;
  fitToCanvasRef.current = fitToCanvas;
  activeIdRef.current = activeHwaId;
  modeRef.current = compositorMode;
  nonCriticalRef.current = nonCriticalGraphics;
  speechMutedRef.current = speechMuted;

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
        fitTransformRef.current = { scale, offsetX, offsetY };

        if (nonCriticalRef.current) {
          // Subtle 2.5D+t horizon/w-axis guide (non-critical path)
          ctx.save();
          ctx.font = '9px "JetBrains Mono", monospace';
          ctx.fillStyle = 'rgba(148, 163, 184, 0.42)';
          ctx.fillText('2.5D+t NCP · 4D Volumetric Projection (Be <> & HWAs)', 10, h - 10);
          ctx.restore();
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
            waveEnv01,
            {
              wave,
              nonCriticalGraphics: nonCriticalRef.current,
              totalHwas: list.length,
              speech: speechRef?.current ?? undefined,
              muted: speechMutedRef.current,
            }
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

  const toCanvasCoords = (clientX: number, clientY: number, el: HTMLCanvasElement): { x: number; y: number } => {
    const rect = el.getBoundingClientRect();
    const scaleX = w / Math.max(1, rect.width);
    const scaleY = h / Math.max(1, rect.height);
    const rawX = (clientX - rect.left) * scaleX;
    const rawY = (clientY - rect.top) * scaleY;
    const { scale, offsetX, offsetY } = fitTransformRef.current;
    if (scale < 1 && scale > 0) {
      return {
        x: (rawX - offsetX) / scale,
        y: (rawY - offsetY) / scale,
      };
    }
    return { x: rawX, y: rawY };
  };

  const findTopHit = (x: number, y: number) => {
    const hidden = new Set(hideIdsRef.current);
    const sortedTopDown = [...hwasRef.current]
      .filter((item) => item.visible && !hidden.has(item.id))
      .sort((a, b) => b.z - a.z);
    for (const hwa of sortedTopDown) {
      const hit = hitTestHwaWindowAction(hwa, x, y);
      if (hit.zone !== 'none') {
        return { hwa, ...hit };
      }
    }
    return null;
  };

  const emitOrFallbackFocus = (hwa: HwaInstance) => {
    if (onHwaIoEvent) {
      onHwaIoEvent(hwa.id, { type: 'focus' });
    } else {
      onSelectHwa?.(hwa.id);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (modeRef.current === 'wave_only' || (!onSelectHwa && !onMoveHwa && !onHwaIoEvent)) return;
    e.currentTarget.focus({ preventScroll: true });
    const { x, y } = toCanvasCoords(e.clientX, e.clientY, e.currentTarget);
    const hit = findTopHit(x, y);
    if (!hit) return;

    const { hwa, zone, localX, localY } = hit;

    if (zone === 'close') {
      onHwaIoEvent?.(hwa.id, { type: 'close', fbX: Math.round(x), fbY: Math.round(y), button: e.button });
      return;
    }
    if (zone === 'maximize') {
      onHwaIoEvent?.(hwa.id, {
        type: hwa.io.maximized ? 'restore' : 'maximize',
        fbX: Math.round(x),
        fbY: Math.round(y),
        button: e.button,
      });
      return;
    }
    if (zone === 'minimize') {
      onHwaIoEvent?.(hwa.id, { type: 'minimize', fbX: Math.round(x), fbY: Math.round(y), button: e.button });
      return;
    }

    emitOrFallbackFocus(hwa);

    if (zone === 'resize_br' && onHwaIoEvent) {
      dragRef.current = {
        id: hwa.id,
        kind: 'resize',
        offsetX: 0,
        offsetY: 0,
        startX: x,
        startY: y,
        origW: hwa.w,
        origH: hwa.h,
        origX: hwa.x,
        origY: hwa.y,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    if (zone === 'title_bar') {
      if (hwa.io.maximized) return;
      dragRef.current = {
        id: hwa.id,
        kind: 'move',
        offsetX: x - hwa.x,
        offsetY: y - hwa.y,
        startX: x,
        startY: y,
        origW: hwa.w,
        origH: hwa.h,
        origX: hwa.x,
        origY: hwa.y,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    // Body pointer_down + click dispatched directly to target HWA
    dragRef.current = {
      id: hwa.id,
      kind: 'body',
      offsetX: 0,
      offsetY: 0,
      startX: x,
      startY: y,
      origW: hwa.w,
      origH: hwa.h,
      origX: hwa.x,
      origY: hwa.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    onHwaIoEvent?.(hwa.id, {
      type: 'pointer_down',
      fbX: Math.round(x),
      fbY: Math.round(y),
      localX,
      localY,
      button: e.button,
      ctrlKey: e.ctrlKey,
      shiftKey: e.shiftKey,
      altKey: e.altKey,
    });
    onHwaIoEvent?.(hwa.id, {
      type: 'click',
      fbX: Math.round(x),
      fbY: Math.round(y),
      localX,
      localY,
      button: e.button,
      ctrlKey: e.ctrlKey,
      shiftKey: e.shiftKey,
      altKey: e.altKey,
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = toCanvasCoords(e.clientX, e.clientY, e.currentTarget);
    const drag = dragRef.current;

    if (drag) {
      if (drag.kind === 'move') {
        const nx = x - drag.offsetX;
        const ny = y - drag.offsetY;
        if (onMoveHwa) {
          onMoveHwa(drag.id, nx, ny);
        } else {
          onHwaIoEvent?.(drag.id, {
            type: 'move',
            rect: { x: Math.round(nx), y: Math.round(ny), w: drag.origW, h: drag.origH },
          });
        }
        return;
      }
      if (drag.kind === 'resize') {
        const nw = drag.origW + (x - drag.startX);
        const nh = drag.origH + (y - drag.startY);
        onHwaIoEvent?.(drag.id, {
          type: 'resize',
          rect: { x: drag.origX, y: drag.origY, w: Math.round(nw), h: Math.round(nh) },
        });
        return;
      }
      if (drag.kind === 'body') {
        const target = hwasRef.current.find((item) => item.id === drag.id);
        if (target && onHwaIoEvent) {
          const hit = hitTestHwaWindowAction(target, x, y);
          onHwaIoEvent(drag.id, {
            type: 'pointer_move',
            fbX: Math.round(x),
            fbY: Math.round(y),
            localX: hit.localX,
            localY: hit.localY,
            button: e.buttons,
          });
        }
        return;
      }
    }

    if (modeRef.current === 'wave_only') {
      setHoverCursor('default');
      return;
    }
    const hit = findTopHit(x, y);
    if (!hit) {
      setHoverCursor('default');
      return;
    }
    if (hit.zone === 'close' || hit.zone === 'maximize' || hit.zone === 'minimize') {
      setHoverCursor('pointer');
    } else if (hit.zone === 'title_bar') {
      setHoverCursor(hit.hwa.io.maximized ? 'default' : 'grab');
    } else if (hit.zone === 'resize_br') {
      setHoverCursor('nwse-resize');
    } else if (hit.hwa.archetype === 'paint') {
      setHoverCursor('crosshair');
    } else if (hit.hwa.archetype === 'text_editor' || hit.hwa.archetype === 'html_markup') {
      setHoverCursor('text');
    } else {
      setHoverCursor('pointer');
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag || !onHwaIoEvent) return;

    const { x, y } = toCanvasCoords(e.clientX, e.clientY, e.currentTarget);
    const target = hwasRef.current.find((item) => item.id === drag.id);
    if (!target) return;

    if (drag.kind === 'move') {
      onHwaIoEvent(drag.id, {
        type: 'move',
        rect: { x: target.x, y: target.y, w: target.w, h: target.h },
      });
    } else if (drag.kind === 'resize') {
      onHwaIoEvent(drag.id, {
        type: 'resize',
        rect: { x: target.x, y: target.y, w: target.w, h: target.h },
      });
    } else {
      const hit = hitTestHwaWindowAction(target, x, y);
      onHwaIoEvent(drag.id, {
        type: 'pointer_up',
        fbX: Math.round(x),
        fbY: Math.round(y),
        localX: hit.localX,
        localY: hit.localY,
        button: e.button,
      });
    }
  };

  const handleDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (modeRef.current === 'wave_only' || !onHwaIoEvent) return;
    const { x, y } = toCanvasCoords(e.clientX, e.clientY, e.currentTarget);
    const hit = findTopHit(x, y);
    if (!hit) return;
    if (hit.zone === 'title_bar') {
      onHwaIoEvent(hit.hwa.id, {
        type: hit.hwa.io.maximized ? 'restore' : 'maximize',
        fbX: Math.round(x),
        fbY: Math.round(y),
      });
    } else if (hit.zone === 'body') {
      onHwaIoEvent(hit.hwa.id, {
        type: 'dblclick',
        fbX: Math.round(x),
        fbY: Math.round(y),
        localX: hit.localX,
        localY: hit.localY,
        button: e.button,
      });
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (modeRef.current === 'wave_only' || !onHwaIoEvent) return;
    const { x, y } = toCanvasCoords(e.clientX, e.clientY, e.currentTarget);
    const hit = findTopHit(x, y);
    if (!hit) return;
    e.preventDefault();
    onHwaIoEvent(hit.hwa.id, {
      type: 'wheel',
      fbX: Math.round(x),
      fbY: Math.round(y),
      localX: hit.localX,
      localY: hit.localY,
      deltaY: e.deltaY,
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
    if (modeRef.current === 'wave_only') return;
    if (e.key === 'Tab') {
      e.preventDefault();
      onCycleFocus?.(e.shiftKey);
      return;
    }
    const targetId = activeIdRef.current;
    if (!targetId || !onHwaIoEvent) return;

    if (e.key === 'Escape') {
      onHwaIoEvent(targetId, { type: 'blur', key: e.key, code: e.code });
      e.currentTarget.blur();
      return;
    }
    if (
      e.key === ' ' ||
      e.key === 'ArrowUp' ||
      e.key === 'ArrowDown' ||
      e.key === 'ArrowLeft' ||
      e.key === 'ArrowRight'
    ) {
      e.preventDefault();
    }
    onHwaIoEvent(targetId, {
      type: 'key_down',
      key: e.key,
      code: e.code,
      ctrlKey: e.ctrlKey,
      shiftKey: e.shiftKey,
      altKey: e.altKey,
    });
  };

  const handleKeyUp = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
    if (modeRef.current === 'wave_only' || !onHwaIoEvent) return;
    const targetId = activeIdRef.current;
    if (!targetId) return;
    onHwaIoEvent(targetId, {
      type: 'key_up',
      key: e.key,
      code: e.code,
      ctrlKey: e.ctrlKey,
      shiftKey: e.shiftKey,
      altKey: e.altKey,
    });
  };

  const handleFocus = () => {
    if (activeIdRef.current && onHwaIoEvent) {
      onHwaIoEvent(activeIdRef.current, { type: 'focus' });
    }
  };

  const handleBlur = () => {
    if (activeIdRef.current && onHwaIoEvent) {
      onHwaIoEvent(activeIdRef.current, { type: 'blur' });
    }
  };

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
      tabIndex={0}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onDoubleClick={handleDoubleClick}
      onWheel={handleWheel}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      onFocus={handleFocus}
      onBlur={handleBlur}
      style={{ cursor: hoverCursor }}
      aria-label={`/dev/fb0 ${w}x${h} 8x8 multimodal phosphor scratchpad and interactive HWA window compositor`}
      className={`block bg-[#060810] select-none touch-none focus:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400 ${sizeClass} ${className}`}
    />
  );
};
