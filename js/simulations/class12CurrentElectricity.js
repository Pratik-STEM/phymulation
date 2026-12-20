import * as THREE from 'three';
import { ViewportCanvas2D, drawArrow2D } from '../core/threeHelpers.js';
import { drawLivePlot } from '../utils/livePlotter.js';
import { rcChargeFraction } from '../utils/acPhasor.js';

export const class12CurrentElectricityModule = {
  id: 'class12-current-electricity',
  title: 'Current Electricity, Drude & Meter Bridge',
  category: 'Electrodynamics',
  tags: ['Class 12', 'Ch 3', 'Drude Drift', 'Internal Resistance', 'Wheatstone', 'Meter Bridge', 'RC'],
  integratorLabel: 'Drude Lattice + Bridge Solver',
  description:
    'Microscopic Drude drift-velocity chamber (~120 electrons + vibrating ions), non-ideal cell terminal voltage V = ε − Ir & maximum power transfer plot (peaks at R_L = r), and the 100 cm CBSE Meter Bridge jockey practical + RC transient.',
  physicalIntuition:
    'Heating a metal shakes lattice ions harder, shrinking electron relaxation time τ and cutting drift speed v_d = eEτ/m—raising metallic resistance. On a 100 cm Meter Bridge, sliding the jockey until l/(100−l) = R/S zeros the galvanometer needle.',
  derivationSummary:
    'Computes drift velocity v_d = eEτ/m, terminal voltage V = ε − Ir, power transfer P(R_L) = ε²R_L/(R_L + r)², Wheatstone balance S = R(100−l)/l, and RC charging q(t) = Cε(1 − e^(−t/RC)).',
  equations: [
    {
      name: 'Drift Velocity, Cell V = ε − Ir & Meter Bridge',
      latex: String.raw`v_d = \frac{eE\tau}{m}, \qquad V = \varepsilon - Ir, \qquad \frac{l}{100-l} = \frac{R}{S}`,
      legend: [
        { symbol: String.raw`\tau`, meaning: 'Mean relaxation time between lattice collisions', units: 'fs' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Lab Mode',
      type: 'select',
      default: 'bridge',
      options: [
        { value: 'bridge', label: 'Mode C — 100 cm Meter Bridge Practical' },
        { value: 'drude', label: 'Mode A — Drude Drift-Velocity Chamber' },
        { value: 'cell', label: 'Mode B — V = ε − Ir & Max Power' },
        { value: 'rc', label: 'JEE/IB — RC Transient q(t)' },
      ],
    },
    { key: 'jockeyCm', label: 'Jockey Position l', type: 'range', default: 40, min: 5, max: 95, step: 1, unit: 'cm', group: 'bridge' },
    { key: 'resR', label: 'Known Resistor R', type: 'range', default: 10, min: 2, max: 40, step: 1, unit: 'Ω', group: 'bridge' },
    { key: 'resS', label: 'Unknown Resistor S', type: 'range', default: 15, min: 2, max: 40, step: 1, unit: 'Ω', group: 'bridge' },
    { key: 'tempK', label: 'Lattice Temp T', type: 'range', default: 300, min: 150, max: 800, step: 25, unit: 'K', group: 'drude' },
    { key: 'internalR', label: 'Internal Resist r', type: 'range', default: 2.0, min: 0.5, max: 6.0, step: 0.5, unit: 'Ω', group: 'cell' },
    { key: 'rcTau', label: 'Time Const RC', type: 'range', default: 2.0, min: 0.5, max: 5.0, step: 0.2, unit: 's', group: 'rc' },
  ],
  presets: [
    { name: 'Balanced Bridge (l=40cm)', values: { mode: 'bridge', jockeyCm: 40, resR: 10, resS: 15 } },
    { name: 'Hot Metal High Resistance', values: { mode: 'drude', tempK: 750 } },
    { name: 'Max Power Transfer (R=r)', values: { mode: 'cell', internalR: 2.0 } },
    { name: 'RC Charging Curve', values: { mode: 'rc', rcTau: 1.8 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.electrons = Array.from({ length: 80 }, () => ({ x: Math.random(), y: Math.random(), vy: (Math.random() - 0.5) * 0.4 }));
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.reset();
  },

  reset() {
    this.simTime = 0;
    this._render2D();
  },

  step(dt) {
    const cDt = Math.min(dt, 0.05);
    this.simTime += cDt;
    const T = Number(this.params.tempK) || 300;
    const drift = 0.22 * (300 / T);
    for (const e of this.electrons) {
      e.x = (e.x + drift * cDt) % 1;
      e.y = (e.y + e.vy * cDt * (T / 300) + 1) % 1;
    }
    this._render2D();
  },

  _bridgeNullCm() {
    const R = Number(this.params.resR) || 10;
    const S = Number(this.params.resS) || 15;
    return (100 * R) / (R + S);
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900, h = this.stage.height || 540;

    if (this.params.mode === 'rc') {
      const tau = Number(this.params.rcTau) || 2;
      const pts = [];
      for (let t = 0; t <= 12; t += 0.25) pts.push({ x: t, y: rcChargeFraction(t, tau, 1) * 100 });
      drawLivePlot(ctx, { x: 36, y: 66, w: w - 72, h: h - 110 }, {
        title: `RC Charging q(t)/Cε  (τ = RC = ${tau.toFixed(1)} s · 63.2% at t=τ)`,
        xLabel: 't (s)', yLabel: '%',
        data: pts, xMin: 0, xMax: 12, yMin: 0, yMax: 108, color: '#34d399',
      });
      this.stage.endFrame();
      return;
    }

    if (this.params.mode === 'cell') {
      const r = Number(this.params.internalR) || 2;
      const pts = [];
      for (let RL = 0.2; RL <= 12; RL += 0.25) pts.push({ x: RL, y: (144 * RL) / Math.pow(RL + r, 2) });
      const pMax = 144 / (4 * r);
      drawLivePlot(ctx, { x: 36, y: 66, w: w - 72, h: h - 110 }, {
        title: `Load Power P(R_L) · Peak ${pMax.toFixed(1)} W at R_L = r = ${r.toFixed(1)} Ω`,
        xLabel: 'R_L (Ω)', yLabel: 'W',
        data: pts, xMin: 0, xMax: 12, yMin: 0, yMax: pMax * 1.2, color: '#fbbf24',
      });
      this.stage.endFrame();
      return;
    }

    if (this.params.mode === 'drude') {
      const T = Number(this.params.tempK) || 300;
      ctx.strokeStyle = 'rgba(203,213,225,0.35)'; ctx.strokeRect(48, 88, w - 96, h - 160);
      for (const e of this.electrons) {
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.arc(54 + e.x * (w - 108), 96 + e.y * (h - 176), 4, 0, Math.PI * 2); ctx.fill();
      }
      drawArrow2D(ctx, w * 0.72, 62, w * 0.3, 62, '#f43f5e', 3, 'E-field');
      ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 14px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`Temp T = ${T} K · Higher lattice vibration shortens τ and lowers drift speed v_d!`, w / 2, h - 38);
      this.stage.endFrame();
      return;
    }

    const l = Number(this.params.jockeyCm) || 40;
    const nullL = this._bridgeNullCm();
    const diff = l - nullL;
    const wx0 = 60, wx1 = w - 60, wy = h * 0.62;
    ctx.strokeStyle = '#d97706'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(wx0, wy); ctx.lineTo(wx1, wy); ctx.stroke();
    const jx = wx0 + (l / 100) * (wx1 - wx0);
    ctx.fillStyle = Math.abs(diff) < 1.5 ? '#34d399' : '#fbbf24';
    ctx.beginPath(); ctx.moveTo(jx, wy - 8); ctx.lineTo(jx - 12, wy - 36); ctx.lineTo(jx + 12, wy - 36); ctx.closePath(); ctx.fill();
    ctx.fillStyle = Math.abs(diff) < 1.5 ? '#34d399' : '#e2e8f0';
    ctx.font = 'bold 16px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(
      Math.abs(diff) < 1.5
        ? `NULL BALANCED! l = ${l} cm · R/S = l/(100−l)`
        : `Galvanometer Deflection = ${(diff * 0.8).toFixed(1)}° (Null at ${nullL.toFixed(1)} cm)`,
      w / 2, 72,
    );
    this.stage.endFrame();
  },

  getTelemetry() {
    const nullL = this._bridgeNullCm();
    const balanced = Math.abs((Number(this.params.jockeyCm) || 40) - nullL) < 1.5;
    return {
      metrics: [
        { label: 'Bridge Null l₀', value: `${nullL.toFixed(1)} cm`, color: 'text-sky-400' },
        { label: 'Galvanometer', value: balanced ? 'ZERO (Null)' : 'Deflected', color: balanced ? 'text-emerald-400' : 'text-amber-400' },
        { label: 'Lattice Temp', value: `${this.params.tempK} K`, color: 'text-rose-400' },
        { label: 'Max Power R_L', value: `${Number(this.params.internalR).toFixed(1)} Ω`, color: 'text-cyan-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
