import * as THREE from 'three';
import { ViewportCanvas2D, drawArrow2D } from '../core/threeHelpers.js';

export const class12PotentialCapacitanceModule = {
  id: 'class12-potential-capacitance',
  title: 'Potential Terrain & Dielectric Capacitor',
  category: 'Electrodynamics',
  tags: ['Class 12', 'Ch 2', 'Equipotential', 'Capacitor', 'Dielectric Slab', 'Stored Energy'],
  integratorLabel: 'Analytical Capacitor + V(x,y) Map',
  description:
    'Explore equipotential contour maps around dipole/monopole charges (W = qΔV = 0 along contours), and slide a dielectric slab (K = 1–10) into a parallel-plate capacitor while toggling Battery Connected (V = const) vs. Disconnected (Q = const).',
  physicalIntuition:
    'Inserting a dielectric induces opposing internal dipoles that weaken E and boost capacitance C = Kε₀A/d. With the battery disconnected (Q locked), voltage and stored energy U = Q²/2C drop; with the battery connected (V locked), extra charge floods in and energy U = ½CV² jumps!',
  derivationSummary:
    'Computes exact capacitance C = Kε₀A/d, energy U = ½CV² (constant V) or Q²/2C (constant Q), electric field E = V/d, and equipotential contour rings perpendicular to E = −∇V.',
  equations: [
    {
      name: 'Dielectric Capacitor Energy Comparison',
      latex: String.raw`C = K\frac{\varepsilon_0 A}{d}, \qquad U = \frac{1}{2}CV^2 \;(\text{V const}) \;\;|\;\; U = \frac{Q^2}{2C} \;(\text{Q const})`,
      legend: [
        { symbol: 'K', meaning: 'Dielectric constant (1 air → 10 ceramic)', units: '—' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Lab Mode',
      type: 'select',
      default: 'capacitor',
      options: [
        { value: 'capacitor', label: 'Mode B — Parallel-Plate Capacitor & Dielectric' },
        { value: 'equipotential', label: 'Mode A — Equipotential Contours & E = −∇V' },
      ],
    },
    { key: 'dielectricK', label: 'Dielectric Constant K', type: 'range', default: 4.0, min: 1.0, max: 10.0, step: 0.5, unit: '', group: 'capacitor' },
    { key: 'insertFrac', label: 'Slab Insertion', type: 'range', default: 0.75, min: 0.0, max: 1.0, step: 0.05, unit: '', group: 'capacitor' },
    { key: 'plateSepMm', label: 'Plate Separation d', type: 'range', default: 4.0, min: 1.5, max: 10.0, step: 0.5, unit: 'mm', group: 'capacitor' },
    { key: 'batteryConnected', label: 'Battery Connected (V = const)', type: 'toggle', default: true, group: 'capacitor' },
  ],
  presets: [
    { name: 'Constant V + Dielectric In', values: { mode: 'capacitor', batteryConnected: true, dielectricK: 6, insertFrac: 1.0 } },
    { name: 'Isolated Q + Dielectric In', values: { mode: 'capacitor', batteryConnected: false, dielectricK: 6, insertFrac: 1.0 } },
    { name: 'Empty Air Capacitor', values: { mode: 'capacitor', batteryConnected: true, dielectricK: 1, insertFrac: 0.0 } },
    { name: 'Dipole Equipotential Map', values: { mode: 'equipotential' } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.simTime = 0;
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.reset();
  },

  _capCalc() {
    const K = Number(this.params.dielectricK) || 1;
    const f = Number(this.params.insertFrac) || 0;
    const dMm = Math.max(1, Number(this.params.plateSepMm) || 4);
    const C0 = 100 / dMm; // normalized pF
    const Keff = 1 + f * (K - 1);
    const C = C0 * Keff;
    const V0 = 12;
    const Q0 = C0 * V0;
    const V = this.params.batteryConnected ? V0 : Q0 / C;
    const Q = this.params.batteryConnected ? C * V0 : Q0;
    const U = 0.5 * C * V * V;
    const E = V / (dMm * 1e-3);
    return { C, Q, V, U, E, Keff, C0 };
  },

  reset() {
    this.simTime = 0;
    this._render2D();
  },

  step(dt) {
    this.simTime += Math.min(dt, 0.05);
    this._render2D();
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900;
    const h = this.stage.height || 540;

    if (this.params.mode === 'equipotential') {
      const cx = w / 2;
      const cy = h * 0.52;
      const sep = Math.min(130, w * 0.16);
      const lx = cx - sep;
      const rx = cx + sep;

      // Pulsing equipotential contours
      const pulse = Math.sin(this.simTime * 2.2) * 0.08;
      for (const r of [34, 62, 92, 126]) {
        ctx.strokeStyle = `rgba(244,63,94,${0.36 + pulse})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(lx, cy, r, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = `rgba(56,189,248,${0.36 + pulse})`;
        ctx.beginPath(); ctx.arc(rx, cy, r, 0, Math.PI * 2); ctx.stroke();
      }

      // Animated electric field curves + traveling probe dots
      ctx.strokeStyle = 'rgba(52,211,153,0.42)';
      ctx.lineWidth = 1.5;
      for (const arch of [-120, -65, 0, 65, 120]) {
        ctx.beginPath();
        ctx.moveTo(lx, cy);
        ctx.quadraticCurveTo(cx, cy + arch, rx, cy);
        ctx.stroke();
        const u = ((this.simTime * 0.42 + Math.abs(arch) * 0.004) % 1);
        const px = (1 - u) * (1 - u) * lx + 2 * (1 - u) * u * cx + u * u * rx;
        const py = (1 - u) * (1 - u) * cy + 2 * (1 - u) * u * (cy + arch) + u * u * cy;
        ctx.fillStyle = '#34d399';
        ctx.beginPath(); ctx.arc(px, py, 3.6, 0, Math.PI * 2); ctx.fill();
      }

      // Test charge orbiting strictly along an equipotential ring (W = 0!)
      const orbAng = this.simTime * 1.4;
      const ox = lx + Math.cos(orbAng) * 62;
      const oy = cy + Math.sin(orbAng) * 62;
      ctx.fillStyle = '#fde047';
      ctx.beginPath(); ctx.arc(ox, oy, 6, 0, Math.PI * 2); ctx.fill();
      drawArrow2D(ctx, ox, oy, ox + Math.cos(orbAng) * 26, oy + Math.sin(orbAng) * 26, '#34d399', 2);

      // Dipole charges
      ctx.fillStyle = '#f43f5e'; ctx.beginPath(); ctx.arc(lx, cy, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(rx, cy, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 14px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText('+q', lx, cy + 5);
      ctx.fillText('−q', rx, cy + 5);

      ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 13px ui-monospace, monospace';
      ctx.fillText('E-field crosses Equipotentials at 90° · Yellow q₀ orbits with W = qΔV = 0', cx, 42);
      this.stage.endFrame();
      return;
    }

    // Mode B: Parallel-Plate Capacitor + polarized dielectric dipoles + animated battery flow
    const st = this._capCalc();
    const cx = w * 0.44;
    const cy = h * 0.52;
    const gap = Math.min(180, 42 + Number(this.params.plateSepMm) * 14);
    const pw = Math.min(310, w * 0.36);
    const x0 = cx - pw / 2;
    const topY = cy - gap / 2;
    const botY = cy + gap / 2;

    // Electric field lines inside air gap vs weakened field inside dielectric
    const slabW = pw * (Number(this.params.insertFrac) || 0);
    const K = Number(this.params.dielectricK) || 1;
    const numLines = 10;
    for (let i = 0; i < numLines; i++) {
      const lx = x0 + ((i + 0.5) / numLines) * pw;
      const inSlab = lx < x0 + slabW;
      ctx.strokeStyle = inSlab ? 'rgba(167,139,250,0.45)' : 'rgba(52,211,153,0.6)';
      ctx.lineWidth = inSlab ? 1.4 : 1.9;
      ctx.beginPath(); ctx.moveTo(lx, topY); ctx.lineTo(lx, botY); ctx.stroke();
      const vy = topY + ((this.simTime * (inSlab ? 34 / Math.sqrt(K) : 52) + i * 19) % Math.max(8, gap));
      ctx.fillStyle = inSlab ? '#c4b5fd' : '#34d399';
      ctx.beginPath(); ctx.arc(lx, vy, 2.5, 0, Math.PI * 2); ctx.fill();
    }

    // Dielectric slab + induced microscopic dipole chains
    if (slabW > 4) {
      ctx.fillStyle = 'rgba(139,92,246,0.28)';
      ctx.strokeStyle = '#a78bfa';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(x0, topY + 2, slabW, gap - 4, 4); ctx.fill(); ctx.stroke();
      const dCols = Math.max(1, Math.floor(slabW / 34));
      const dRows = Math.max(1, Math.floor(gap / 28));
      for (let r = 0; r < dRows; r++) {
        for (let c = 0; c < dCols; c++) {
          const dx = x0 + ((c + 0.5) / dCols) * slabW;
          const dy = topY + 12 + ((r + 0.5) / dRows) * (gap - 24);
          const sway = Math.sin(this.simTime * 3 + r + c) * 0.12;
          ctx.save();
          ctx.translate(dx, dy);
          ctx.rotate(sway);
          ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(0, -5, 3.6, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#f43f5e'; ctx.beginPath(); ctx.arc(0, 5, 3.6, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }
      ctx.fillStyle = '#ddd6fe'; ctx.font = 'bold 11px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`Dielectric K = ${K.toFixed(1)}`, x0 + slabW / 2, botY + 34);
    }

    // Plates
    ctx.fillStyle = '#f43f5e'; ctx.fillRect(x0, topY - 14, pw, 14);
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(x0, botY, pw, 14);

    // Battery wire loop on right (connected vs open switch)
    const bx = x0 + pw + 82;
    ctx.strokeStyle = this.params.batteryConnected ? '#34d399' : '#64748b';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x0 + pw, topY - 7); ctx.lineTo(bx, topY - 7); ctx.lineTo(bx, cy - 16);
    ctx.moveTo(x0 + pw, botY + 7); ctx.lineTo(bx, botY + 7); ctx.lineTo(bx, cy + 16);
    ctx.stroke();

    if (this.params.batteryConnected) {
      // Animated charge dots flowing in/out proportional to K
      const spd = 22 + st.Keff * 6;
      for (let i = 0; i < 4; i++) {
        const u = ((this.simTime * spd * 0.015 + i * 0.25) % 1);
        const px = bx - u * 82;
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.arc(px, topY - 7, 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(x0 + pw + u * 82, botY + 7, 3.2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(bx - 16, cy - 10); ctx.lineTo(bx + 16, cy - 10); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(bx - 8, cy + 8); ctx.lineTo(bx + 8, cy + 8); ctx.stroke();
      ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 11px ui-monospace, monospace'; ctx.textAlign = 'left';
      ctx.fillText('12 V', bx + 20, cy + 4);
    } else {
      ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 11px ui-monospace, monospace'; ctx.textAlign = 'left';
      ctx.fillText('OPEN', bx + 10, cy + 4);
    }

    // Live comparison bars on far right
    const barX = w - 168;
    const drawBar = (y, lbl, frac, col, txt) => {
      ctx.fillStyle = '#94a3b8'; ctx.font = '10px ui-monospace, monospace'; ctx.textAlign = 'left';
      ctx.fillText(`${lbl}: ${txt}`, barX, y - 4);
      ctx.fillStyle = 'rgba(15,23,42,0.8)'; ctx.fillRect(barX, y, 130, 12);
      ctx.fillStyle = col; ctx.fillRect(barX, y, Math.min(130, Math.max(4, frac * 130)), 12);
    };
    drawBar(cy - 68, 'C', st.C / 600, '#38bdf8', `${st.C.toFixed(0)} pF`);
    drawBar(cy - 28, 'V', st.V / 15, '#fbbf24', `${st.V.toFixed(1)} V`);
    drawBar(cy + 12, 'Q', st.Q / 7000, '#22d3ee', `${st.Q.toFixed(0)} pC`);
    drawBar(cy + 52, 'U', st.U / 42000, '#34d399', `${st.U.toFixed(0)} pJ`);

    ctx.fillStyle = this.params.batteryConnected ? '#34d399' : '#fbbf24';
    ctx.font = 'bold 14px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      `${this.params.batteryConnected ? 'BATTERY CONNECTED (V = 12 V fixed)' : 'BATTERY DISCONNECTED (Q fixed)'} · K_eff = ${st.Keff.toFixed(2)}`,
      w / 2, 44,
    );
    this.stage.endFrame();
  },

  getTelemetry() {
    const st = this._capCalc();
    return {
      metrics: [
        { label: 'Capacitance C', value: `${st.C.toFixed(1)} pF`, color: 'text-sky-400' },
        { label: 'Voltage V', value: `${st.V.toFixed(2)} V`, color: 'text-amber-400' },
        { label: 'Charge Q', value: `${st.Q.toFixed(0)} pC`, color: 'text-cyan-400' },
        { label: 'Stored U', value: `${st.U.toFixed(0)} pJ`, color: 'text-emerald-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
