import * as THREE from 'three';
import { ViewportCanvas2D, drawArrow2D } from '../core/threeHelpers.js';
import { rk4Step } from '../utils/rk4Solver.js';
import { drawLivePlot } from '../utils/livePlotter.js';

export const class11FluidsExtendedModule = {
  id: 'class11-fluids-extended',
  title: "Stokes' Viscosity, Bubbles & Capillarity",
  category: 'Fluid Mechanics',
  tags: ['Class 11', 'Ch 9', 'Stokes Law', 'Terminal Velocity', 'Soap Bubble', 'Capillarity', 'Jurin'],
  integratorLabel: 'RK4 Stokes Drag + Capillarity',
  description:
    'Three missing Class 11 fluid labs complementing our CFD suite: (A) Stokes’ Law terminal velocity column in Glycerin/Castor Oil/Water, (B) unequal Soap Bubble excess-pressure paradox (ΔP = 4T/r), and (C) Jurin’s Law capillary rise vs. mercury depression.',
  physicalIntuition:
    'Viscous drag 6πηrv grows with speed until it balances net submerged weight, flattening v(t) at terminal velocity v_T. Counterintuitively, opening a valve between two soap bubbles deflates the SMALLER bubble because excess pressure 4T/r rises as radius shrinks!',
  derivationSummary:
    'Integrates m dv/dt = (ρ − σ)Vg − 6πηrv via rk4Step(), computes Jurin rise h = 2T cos θ / (ρgr), and solves bubble inflation driven by ΔP₁ − ΔP₂ = 4T(1/r₁ − 1/r₂).',
  equations: [
    {
      name: "Stokes' Terminal Velocity, Bubbles & Capillarity",
      latex: String.raw`v_T = \frac{2r^2(\rho-\sigma)g}{9\eta}, \qquad \Delta P = \frac{4T}{r}, \qquad h = \frac{2T\cos\theta}{\rho g r}`,
      legend: [
        { symbol: String.raw`\eta, T`, meaning: 'Fluid dynamic viscosity & surface tension', units: 'Pa·s, N/m' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Sub-Lab Mode',
      type: 'select',
      default: 'stokes',
      onChangeReset: true,
      options: [
        { value: 'stokes', label: "A — Stokes' Law Terminal Velocity" },
        { value: 'bubbles', label: 'B — Soap Bubble Excess Pressure Paradox' },
        { value: 'capillary', label: 'C — Capillary Rise & Contact Angle' },
      ],
    },
    { key: 'sphereRadMm', label: 'Sphere Radius r', type: 'range', default: 4.0, min: 1.5, max: 8.0, step: 0.5, unit: 'mm', group: 'stokes', onChangeReset: true },
    { key: 'viscosity', label: 'Viscosity η', type: 'range', default: 0.9, min: 0.1, max: 2.0, step: 0.1, unit: 'Pa·s', group: 'stokes', onChangeReset: true },
    { key: 'valveOpen', label: 'Open Stopcock Valve!', type: 'toggle', default: false, group: 'bubbles' },
    { key: 'contactDeg', label: 'Contact Angle θ (0°=H₂O,135°=Hg)', type: 'range', default: 0, min: 0, max: 140, step: 5, unit: '°', group: 'capillary' },
    { key: 'tubeRadMm', label: 'Capillary Radius r', type: 'range', default: 0.8, min: 0.3, max: 2.5, step: 0.1, unit: 'mm', group: 'capillary' },
  ],
  presets: [
    { name: 'Steel in Thick Glycerin', values: { mode: 'stokes', sphereRadMm: 4.0, viscosity: 1.2 } },
    { name: 'Smaller Bubble Inflates Big!', values: { mode: 'bubbles', valveOpen: true } },
    { name: 'Water Capillary Rise (0°)', values: { mode: 'capillary', contactDeg: 0, tubeRadMm: 0.6 } },
    { name: 'Mercury Depression (135°)', values: { mode: 'capillary', contactDeg: 135, tubeRadMm: 0.8 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.reset();
  },

  _vTerm() {
    const r = (Number(this.params.sphereRadMm) || 4) * 1e-3;
    const eta = Math.max(0.05, Number(this.params.viscosity) || 0.9);
    return (2 * r * r * (7870 - 1260) * 9.81) / (9 * eta);
  },

  reset() {
    this.simTime = 0;
    this.v = 0; this.y = 0;
    this.vHist = [];
    this.b1 = 38; this.b2 = 72;
    this._render2D();
  },

  step(dt) {
    const cDt = Math.min(dt, 0.05);
    this.simTime += cDt;
    if (this.params.mode === 'stokes') {
      const r = (Number(this.params.sphereRadMm) || 4) * 1e-3;
      const eta = Math.max(0.05, Number(this.params.viscosity) || 0.9);
      const V = (4 / 3) * Math.PI * r * r * r;
      const m = 7870 * V;
      const next = rk4Step([this.v], this.simTime, cDt, (s) => [((7870 - 1260) * V * 9.81 - 6 * Math.PI * eta * r * s[0]) / m]);
      this.v = next[0];
      this.y = (this.y + this.v * cDt * 600) % 280;
      this.vHist.push({ x: this.simTime, y: this.v });
      if (this.vHist.length > 200) this.vHist.shift();
    } else if (this.params.mode === 'bubbles' && this.params.valveOpen && this.b1 > 10) {
      this.b1 = Math.max(8, this.b1 - cDt * 18);
      this.b2 = Math.min(108, this.b2 + cDt * 11);
    }
    this._render2D();
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900, h = this.stage.height || 540;

    if (this.params.mode === 'bubbles') {
      const cy = h * 0.54, x1 = w * 0.34, x2 = w * 0.66;
      ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x1, cy); ctx.lineTo(x2, cy); ctx.stroke();
      ctx.fillStyle = 'rgba(56,189,248,0.28)'; ctx.strokeStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(x1, cy, this.b1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(x2, cy, this.b2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 14px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(this.params.valveOpen ? 'VALVE OPEN: Higher ΔP = 4T/r inside smaller bubble drives air RIGHT!' : 'VALVE CLOSED — Predict which bubble shrinks when opened!', w / 2, 54);
      this.stage.endFrame();
      return;
    }

    if (this.params.mode === 'capillary') {
      const thRad = ((Number(this.params.contactDeg) || 0) * Math.PI) / 180;
      const r = (Number(this.params.tubeRadMm) || 0.8) * 1e-3;
      const isHg = thRad > Math.PI / 2;
      const hMm = ((2 * (isHg ? 0.48 : 0.073) * Math.cos(thRad)) / ((isHg ? 13600 : 1000) * 9.81 * r)) * 1000;
      const baseY = h * 0.62;
      ctx.fillStyle = isHg ? 'rgba(203,213,225,0.4)' : 'rgba(56,189,248,0.32)';
      ctx.fillRect(w * 0.25, baseY, w * 0.5, h * 0.24);
      const colH = Math.max(-65, Math.min(180, hMm * 4.5));
      ctx.fillRect(w / 2 - 18, baseY - colH, 36, Math.max(0, colH));
      ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 3;
      ctx.strokeRect(w / 2 - 20, baseY - 200, 40, 260);
      ctx.fillStyle = '#34d399'; ctx.font = 'bold 15px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`Jurin Height h = ${hMm.toFixed(1)} mm (${isHg ? 'Convex Depression' : 'Concave Rise'})`, w / 2, 54);
      this.stage.endFrame();
      return;
    }

    const vT = this._vTerm();
    ctx.fillStyle = 'rgba(250,204,21,0.2)'; ctx.fillRect(100, 68, 120, 320);
    ctx.strokeStyle = '#cbd5e1'; ctx.strokeRect(100, 68, 120, 320);
    ctx.fillStyle = '#94a3b8'; ctx.beginPath(); ctx.arc(160, 88 + this.y, 14, 0, Math.PI * 2); ctx.fill();
    drawLivePlot(ctx, { x: 270, y: 68, w: w - 310, h: 320 }, {
      title: `Velocity v(t) → v_T = ${vT.toFixed(3)} m/s`,
      xLabel: 't (s)', yLabel: 'm/s',
      data: this.vHist, xMin: Math.max(0, this.simTime - 4), xMax: Math.max(4, this.simTime), yMin: 0, yMax: Math.max(0.1, vT * 1.2),
      color: '#34d399',
    });
    this.stage.endFrame();
  },

  getTelemetry() {
    return {
      metrics: [
        { label: 'Terminal v_T', value: `${this._vTerm().toFixed(3)} m/s`, color: 'text-emerald-400' },
        { label: 'Current v', value: `${this.v.toFixed(3)} m/s`, color: 'text-sky-400' },
        { label: 'Bubble r₁/r₂', value: `${this.b1.toFixed(0)} / ${this.b2.toFixed(0)}`, color: 'text-amber-400' },
        { label: 'Mode', value: String(this.params.mode).toUpperCase(), color: 'text-cyan-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
