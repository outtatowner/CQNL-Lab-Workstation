import React, { useEffect, useRef } from 'react';
import { CqnlModeId, PLANET_SPECS, EbbePlanetId, formatHex32 } from '../engine/cqnlMath';

interface VizCanvasProps {
  mode: CqnlModeId;
  planetId: EbbePlanetId;
  tesseract: boolean;
  running: boolean;
  congruenceQ16: number;
  archetypeCode: string;
  weightsQ8Ref: React.MutableRefObject<Int16Array>;
  className?: string;
}

export const VizCanvas: React.FC<VizCanvasProps> = ({
  mode,
  planetId,
  tesseract,
  running,
  congruenceQ16,
  archetypeCode,
  weightsQ8Ref,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({ mode, planetId, tesseract, running, congruenceQ16, archetypeCode });
  propsRef.current = { mode, planetId, tesseract, running, congruenceQ16, archetypeCode };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 640;
    const h = 232;
    canvas.width = w;
    canvas.height = h;

    let tick = 0;

    const draw = () => {
      const p = propsRef.current;
      const weights = weightsQ8Ref.current;
      if (p.running) tick += 1;
      const t = tick * 0.04;

      // Deep space background
      ctx.fillStyle = '#070a12';
      ctx.fillRect(0, 0, w, h);

      // Subtle weight-field intensity cells from Frontal Q8 holon
      const cols = 32;
      const rows = 14;
      const cw = w / cols;
      const ch = h / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const val = weights[(r * cols + c) % weights.length] || 0;
          const norm = Math.min(1, Math.abs(val) / 112);
          if (norm > 0.15) {
            ctx.fillStyle = val >= 0
              ? `rgba(6, 182, 212, ${(norm * 0.09).toFixed(3)})`
              : `rgba(16, 185, 129, ${(norm * 0.08).toFixed(3)})`;
            ctx.fillRect(c * cw + 1, r * ch + 1, cw - 2, ch - 2);
          }
        }
      }

      // Precision crosshair grid
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.55)';
      ctx.lineWidth = 1;
      const cx = w / 2;
      const cy = h / 2;
      ctx.beginPath();
      ctx.moveTo(0, cy);
      ctx.lineTo(w, cy);
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, h);
      ctx.stroke();

      // BAN3 horizon rings
      ctx.strokeStyle = 'rgba(51, 65, 85, 0.45)';
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.arc(cx, cy, 102, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Active 9-mode geometry ported from VizWidget.cpp
      ctx.strokeStyle = '#10b981';
      ctx.fillStyle = 'rgba(16, 185, 129, 0.25)';
      ctx.lineWidth = 1.4;

      switch (p.mode) {
        case 'mode_a': {
          // 21-Sphere nested lattice
          for (let i = 0; i < 21; i++) {
            const a = t * 0.45 + i * ((2 * Math.PI) / 21);
            const r = 28 + (i % 7) * 11;
            const px = cx + Math.cos(a) * r;
            const py = cy + Math.sin(a) * r;
            ctx.beginPath();
            ctx.arc(px, py, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            if (i > 0) {
              const pa = t * 0.45 + (i - 1) * ((2 * Math.PI) / 21);
              const pr = 28 + ((i - 1) % 7) * 11;
              ctx.strokeStyle = 'rgba(6, 182, 212, 0.28)';
              ctx.beginPath();
              ctx.moveTo(cx + Math.cos(pa) * pr, cy + Math.sin(pa) * pr);
              ctx.lineTo(px, py);
              ctx.stroke();
              ctx.strokeStyle = '#10b981';
            }
          }
          break;
        }
        case 'mode_b': {
          // Air-Jet + Laser
          ctx.beginPath();
          ctx.moveTo(cx - 110, cy);
          ctx.lineTo(cx + 30, cy);
          ctx.stroke();
          [
            { ox: -95, r: 24 },
            { ox: -48, r: 17 },
            { ox: -8, r: 10 },
          ].forEach((n) => {
            ctx.beginPath();
            ctx.arc(cx + n.ox, cy, n.r, 0, Math.PI * 2);
            ctx.stroke();
          });
          ctx.strokeStyle = '#22d3ee';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(cx + 12, cy);
          ctx.lineTo(cx + 165, cy + Math.sin(t * 3) * 4);
          ctx.stroke();
          break;
        }
        case 'mode_c': {
          // Hydro Governor
          ctx.beginPath();
          ctx.arc(cx, cy, 44, 0, Math.PI * 2);
          ctx.stroke();
          for (let i = 0; i < 4; i++) {
            const a = t * 1.1 + (i * Math.PI) / 2;
            const px = cx + Math.cos(a) * 76;
            const py = cy + Math.sin(a) * 76;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(px, py);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(px, py, 10, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
          break;
        }
        case 'mode_d': {
          // Mobius Toroid
          ctx.beginPath();
          for (let i = 0; i <= 96; i++) {
            const u = (i / 96) * 4 * Math.PI + t * 0.3;
            const R = 74;
            const wBand = 24;
            const x = (R + wBand * Math.cos(u / 2)) * Math.cos(u);
            const y = (R + wBand * Math.cos(u / 2)) * Math.sin(u) * 0.72;
            if (i === 0) ctx.moveTo(cx + x, cy + y);
            else ctx.lineTo(cx + x, cy + y);
          }
          ctx.stroke();
          break;
        }
        case 'mode_e': {
          // Spine / Bellows
          for (let i = 0; i < 21; i++) {
            const breathe = Math.sin(t * 1.6 + i * 0.3) * 4;
            ctx.beginPath();
            ctx.ellipse(cx + breathe, cy - 95 + i * 9.5, 18 + Math.sin(i * 0.3) * 8, 4.5, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          break;
        }
        case 'mode_f': {
          // SCARA Robot 3-link arm
          const a1 = Math.sin(t * 0.9) * 0.7;
          const a2 = Math.cos(t * 1.3) * 0.85;
          const x1 = cx;
          const y1 = cy + 68;
          const x2 = x1 + Math.sin(a1) * 76;
          const y2 = y1 - Math.cos(a1) * 76;
          const x3 = x2 + Math.sin(a1 + a2) * 66;
          const y3 = y2 - Math.cos(a1 + a2) * 66;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.lineTo(x3, y3);
          ctx.stroke();
          [
            [x1, y1, 8],
            [x2, y2, 7],
            [x3, y3, 10],
          ].forEach(([jx, jy, jr]) => {
            ctx.beginPath();
            ctx.arc(jx, jy, jr, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          });
          break;
        }
        case 'mode_g': {
          // Fusion Pinch
          for (let i = 0; i < 32; i++) {
            const a = (i * (2 * Math.PI)) / 32 + t * 0.15;
            const r = 52 + (i % 2) * 24 + Math.sin(t * 2 + i) * 6;
            ctx.strokeStyle = i % 2 === 0 ? '#22d3ee' : '#f59e0b';
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
            ctx.stroke();
          }
          ctx.strokeStyle = '#10b981';
          ctx.beginPath();
          ctx.arc(cx, cy, 24, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          break;
        }
        case 'mode_h': {
          // C <-> Si Love double helix
          for (let hIdx = 0; hIdx < 2; hIdx++) {
            ctx.strokeStyle = hIdx === 0 ? '#22d3ee' : '#10b981';
            for (let i = 0; i < 21; i++) {
              const a = t * 0.6 + i * 0.34 + hIdx * Math.PI;
              const px = cx + Math.cos(a) * 58 + (hIdx === 0 ? -4 : 4);
              const py = cy - 86 + i * 8.6;
              ctx.beginPath();
              ctx.arc(px, py, 4.5, 0, Math.PI * 2);
              ctx.stroke();
            }
          }
          ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
          ctx.beginPath();
          ctx.ellipse(cx, cy, 72, 34, 0, 0, Math.PI * 2);
          ctx.stroke();
          break;
        }
        case 'mode_i':
        default: {
          // Sol Orrery
          ctx.fillStyle = 'rgba(245, 158, 11, 0.45)';
          ctx.strokeStyle = '#f59e0b';
          ctx.beginPath();
          ctx.arc(cx, cy, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          for (let i = 1; i <= 8; i++) {
            const r = 18 + i * 13;
            ctx.strokeStyle = 'rgba(51, 65, 85, 0.7)';
            ctx.beginPath();
            ctx.ellipse(cx, cy, r, r * 0.68, 0, 0, Math.PI * 2);
            ctx.stroke();
            const a = t * (0.28 + (9 - i) * 0.08) + i * 1.1;
            const px = cx + Math.cos(a) * r;
            const py = cy + Math.sin(a) * r * 0.68;
            ctx.fillStyle = i === 3 ? '#22d3ee' : '#10b981';
            ctx.beginPath();
            ctx.arc(px, py, i === 5 ? 4.5 : 3, 0, Math.PI * 2);
            ctx.fill();
          }
          break;
        }
      }

      // 4D Tesseract hypercube projection overlay
      if (p.tesseract) {
        const verts: Array<[number, number]> = [];
        const ca = Math.cos(t * 0.85);
        const sa = Math.sin(t * 0.85);
        const cb = Math.cos(t * 0.45);
        const sb = Math.sin(t * 0.45);
        for (let k = 0; k < 16; k++) {
          const a = (k & 1) ? 0.5 : -0.5;
          const b = (k & 2) ? 0.5 : -0.5;
          const c = (k & 4) ? 0.5 : -0.5;
          const d = (k & 8) ? 0.5 : -0.5;
          const x1 = a * ca - d * sa;
          const w1 = a * sa + d * ca;
          const y1 = b * cb - c * sb;
          const persp = 2.4 / (2.6 + w1);
          verts.push([cx + x1 * persp * 112, cy + y1 * persp * 94]);
        }
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.72)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        for (let i = 0; i < 16; i++) {
          for (let j = i + 1; j < 16; j++) {
            const x = i ^ j;
            if (x && (x & (x - 1)) === 0) {
              ctx.moveTo(verts[i][0], verts[i][1]);
              ctx.lineTo(verts[j][0], verts[j][1]);
            }
          }
        }
        ctx.stroke();
      }

      // Crisp corner telemetry inside viewport
      const planet = PLANET_SPECS.find((pl) => pl.id === p.planetId) ?? PLANET_SPECS[0];
      ctx.font = '11px "JetBrains Mono", monospace';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(`${p.archetypeCode} · ${planet.code}`, 12, 18);
      ctx.fillStyle = '#22d3ee';
      ctx.fillText(`g=${formatHex32(planet.gQ16)} · C(t)=${formatHex32(p.congruenceQ16)} · BAN3=OK`, 12, h - 11);
    };

    draw();
    const intervalId = window.setInterval(draw, 50);
    return () => window.clearInterval(intervalId);
  }, [weightsQ8Ref]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="viz-canvas"
      aria-label="4D workstation geometric visualizer canvas"
      className={`w-full h-auto block rounded-sm border border-slate-800 bg-[#070a12] ${className}`}
    />
  );
};
