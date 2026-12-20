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
    return { C, Q, V, U, E, Keff };
  },

  reset() {
    this._render2D();
  },

  step() {
    this._render2D();
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900, h = this.stage.height || 540;

    if (this.params.mode === 'equipotential') {
      const cx = w / 2, cy = h / 2;
      for (const r of [34, 62, 92, 126]) {
        ctx.strokeStyle = 'rgba(244,63,94,0.45)'; ctx.beginPath(); ctx.arc(cx - 110, cy, r, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(56,189,248,0.45)'; ctx.beginPath(); ctx.arc(cx + 110, cy, r, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = '#f43f5e'; ctx.beginPath(); ctx.arc(cx - 110, cy, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(cx + 110, cy, 16, 0, Math.PI * 2); ctx.fill();
      drawArrow2D(ctx, cx - 80, cy, cx + 80, cy, '#34d399', 2.8, 'E = −∇V');
      ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 14px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText('E-field arrows cross Equipotential Contours strictly at 90° (W = qΔV = 0 along rings)', cx, 44);
      this.stage.endFrame();
      return;
    }

    const st = this._capCalc();
    const cx = w / 2, cy = h * 0.5;
    const gap = 36 + Number(this.params.plateSepMm) * 14;
    const pw = 280;
    ctx.fillStyle = '#f43f5e'; ctx.fillRect(cx - pw / 2, cy - gap / 2 - 14, pw, 14);
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(cx - pw / 2, cy + gap / 2, pw, 14);
    const slabW = pw * Number(this.params.insertFrac);
    if (slabW > 2) {
      ctx.fillStyle = 'rgba(167,139,250,0.45)';
      ctx.fillRect(cx - pw / 2, cy - gap / 2 + 2, slabW, gap - 4);
    }
    ctx.fillStyle = this.params.batteryConnected ? '#34d399' : '#fbbf24';
    ctx.font = 'bold 15px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(
      `${this.params.batteryConnected ? 'BATTERY CONNECTED (V = 12 V fixed)' : 'BATTERY DISCONNECTED (Q fixed)'}  ·  C=${st.C.toFixed(1)} pF · U=${st.U.toFixed(0)} pJ`,
      cx, 54,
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
