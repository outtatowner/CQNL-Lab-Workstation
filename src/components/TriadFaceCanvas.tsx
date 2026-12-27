import React, { useEffect, useRef, useState } from 'react';

interface TriadFaceCanvasProps {
  lipOpen01: number;
  dualityPhase01: number;
  running: boolean;
  wireframe: boolean;
  className?: string;
}

/**
 * Ray-shaded Koubo / Triad Replicant face canvas ported from
 * qt/src/FaceWidget.cpp & cqnl_triad_replicant_raytracer.hpp.
 * Supports pointer drag to orbit yaw.
 */
export const TriadFaceCanvas: React.FC<TriadFaceCanvasProps> = ({
  lipOpen01,
  dualityPhase01,
  running,
  wireframe,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const yawRef = useRef(-0.22);
  const dragRef = useRef<{ active: boolean; startX: number; startYaw: number }>({
    active: false,
    startX: 0,
    startYaw: -0.22,
  });
  const [yawLabel, setYawLabel] = useState('-0.22');
  const propsRef = useRef({ lipOpen01, dualityPhase01, running, wireframe });
  propsRef.current = { lipOpen01, dualityPhase01, running, wireframe };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rw = 120;
    const rh = 90;
    canvas.width = rw;
    canvas.height = rh;
    const img = ctx.createImageData(rw, rh);
    const data = img.data;

    let phase = 0;

    const sdRoundBox = (px: number, py: number, pz: number, bx: number, by: number, bz: number, r: number) => {
      const qx = Math.abs(px) - bx;
      const qy = Math.abs(py) - by;
      const qz = Math.abs(pz) - bz;
      const mx = Math.max(qx, 0);
      const my = Math.max(qy, 0);
      const mz = Math.max(qz, 0);
      return Math.sqrt(mx * mx + my * my + mz * mz) + Math.min(Math.max(qx, qy, qz), 0) - r;
    };

    const evalSdf = (x: number, y: number, z: number, tPhase: number, lip: number): [number, number] => {
      const py = y - Math.sin(tPhase) * 0.03;
      const dHelmet = sdRoundBox(x, py - 0.14, z, 0.50, 0.34, 0.32, 0.22);
      // Visor sits flush across the front (-z) face of the helmet
      const dVisor = sdRoundBox(x, py - 0.14, z + 0.34, 0.41, 0.23, 0.12, 0.10);
      // Eyes and mouth clearly protrude slightly past visor front plane (z ≈ -0.46)
      const ex = Math.abs(x) - 0.19;
      const ey = (py - 0.20) * 0.85;
      const ez = z + 0.47;
      const dEyes = Math.sqrt(ex * ex + ey * ey + ez * ez) - 0.085;
      const mouthH = 0.022 + lip * 0.072;
      const smile = lip < 0.15 ? x * x * 0.65 : 0;
      const dMouth = sdRoundBox(x, py - (0.04 + smile), z + 0.48, 0.14, mouthH, 0.03, 0.018);
      // Side ear pods + glowing audio discs
      const dEar = sdRoundBox(Math.abs(x) - 0.72, py - 0.14, z, 0.07, 0.15, 0.14, 0.05);
      const dEarGlow = Math.sqrt(
        (Math.abs(x) - 0.79) ** 2 + (py - 0.14) ** 2 + z ** 2
      ) - 0.095;
      // Neck + shoulders/chest
      const dNeck = sdRoundBox(x, py + 0.32, z, 0.13, 0.10, 0.13, 0.04);
      const dChest = sdRoundBox(x, py + 0.58, z, 0.40, 0.22, 0.24, 0.11);

      let dBest = dHelmet;
      let mat = 1;
      if (dEar < dBest) { dBest = dEar; mat = 1; }
      if (dEarGlow < dBest) { dBest = dEarGlow; mat = 4; }
      if (dNeck < dBest) { dBest = dNeck; mat = 2; }
      if (dChest < dBest) { dBest = dChest; mat = 1; }
      if (dVisor < dBest + 0.015) { dBest = dVisor; mat = 2; }
      if (dEyes < dBest + 0.012) { dBest = dEyes; mat = 3; }
      if (dMouth < dBest + 0.012) { dBest = dMouth; mat = 3; }
      return [dBest, mat];
    };

    const renderFrame = () => {
      const p = propsRef.current;
      if (p.running) phase += 0.14;

      const yaw = yawRef.current;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const camDist = 2.15;
      const ox = sinY * camDist;
      const oy = 0.04;
      const oz = -cosY * camDist;

      for (let py = 0; py < rh; py++) {
        const sy = (1 - (2 * (py + 0.5)) / rh) * 0.68;
        for (let px = 0; px < rw; px++) {
          const sx = ((2 * (px + 0.5)) / rw - 1) * (rw / rh) * 0.68;
          let rx = -sinY + sx * cosY;
          let ry = sy;
          let rz = cosY + sx * sinY;
          const rlen = Math.sqrt(rx * rx + ry * ry + rz * rz) || 1;
          rx /= rlen;
          ry /= rlen;
          rz /= rlen;

          let t = 0.45;
          let hit = false;
          let mat = 0;
          let d0 = 0;
          for (let step = 0; step < 20; step++) {
            const [d, m] = evalSdf(ox + rx * t, oy + ry * t, oz + rz * t, phase, p.lipOpen01);
            if (d < 0.022) {
              hit = true;
              mat = m;
              d0 = d;
              break;
            }
            t += d * 0.95;
            if (t > 4.0) break;
          }

          const idx = (py * rw + px) * 4;
          if (!hit) {
            const g = Math.floor(10 + (1 - py / rh) * 8);
            data[idx] = 7;
            data[idx + 1] = g;
            data[idx + 2] = 18;
            data[idx + 3] = 255;
            continue;
          }

          const hx = ox + rx * t;
          const hy = oy + ry * t;
          const hz = oz + rz * t;
          const eps = 0.02;
          const nx = evalSdf(hx + eps, hy, hz, phase, p.lipOpen01)[0] - d0;
          const ny = evalSdf(hx, hy + eps, hz, phase, p.lipOpen01)[0] - d0;
          const nz = evalSdf(hx, hy, hz + eps, phase, p.lipOpen01)[0] - d0;
          const nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
          const nxx = nx / nl;
          const nyy = ny / nl;
          const nzz = nz / nl;

          const diff = Math.max(0.18, nxx * -0.4 + nyy * 0.5 + nzz * -0.75);
          const rim = Math.pow(Math.max(0, 1 - Math.abs(nxx * -rx + nyy * -ry + nzz * -rz)), 2.2);

          if (mat === 3) {
            data[idx] = Math.min(255, Math.floor(34 + p.dualityPhase01 * 50));
            data[idx + 1] = Math.min(255, Math.floor(215 + p.lipOpen01 * 38));
            data[idx + 2] = 238;
          } else if (mat === 2) {
            data[idx] = Math.min(255, Math.floor(14 + rim * 42));
            data[idx + 1] = Math.min(255, Math.floor(24 + rim * 88));
            data[idx + 2] = Math.min(255, Math.floor(42 + rim * 112));
          } else if (mat === 4) {
            data[idx] = Math.min(255, Math.floor(30 + diff * 180));
            data[idx + 1] = Math.min(255, Math.floor(120 + diff * 90));
            data[idx + 2] = Math.min(255, Math.floor(110 + diff * 80));
          } else {
            data[idx] = Math.min(255, Math.floor(36 + diff * 124 + rim * 38));
            data[idx + 1] = Math.min(255, Math.floor(48 + diff * 138 + rim * 76));
            data[idx + 2] = Math.min(255, Math.floor(64 + diff * 150 + rim * 92));
          }
          data[idx + 3] = 255;
        }
      }

      ctx.putImageData(img, 0, 0);

      if (p.wireframe) {
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.25)';
        ctx.lineWidth = 0.7;
        for (let x = 15; x < rw; x += 15) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, rh);
          ctx.stroke();
        }
        for (let y = 15; y < rh; y += 15) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(rw, y);
          ctx.stroke();
        }
      }
    };

    renderFrame();
    const intervalId = window.setInterval(renderFrame, 120);
    return () => window.clearInterval(intervalId);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = { active: true, startX: e.clientX, startYaw: yawRef.current };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const next = Math.max(-1.1, Math.min(1.1, dragRef.current.startYaw + dx * 0.008));
    yawRef.current = next;
    setYawLabel(next.toFixed(2));
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  return (
    <div className={`relative ${className}`}>
      <canvas
        ref={canvasRef}
        data-testid="face-canvas"
        aria-label="Triad replicant raymarched face canvas; drag horizontally to orbit"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className="w-full aspect-[4/3] block rounded-sm border border-slate-800 bg-[#070a12] cursor-grab active:cursor-grabbing"
        style={{ imageRendering: 'auto' }}
      />
      <div className="flex items-center justify-between mt-1.5 text-[11px] font-mono text-slate-400 tabular-nums">
        <span>yaw {yawLabel} rad</span>
        <span>lip {(lipOpen01 * 100).toFixed(0)}%</span>
        <span>drag to orbit</span>
      </div>
    </div>
  );
};
