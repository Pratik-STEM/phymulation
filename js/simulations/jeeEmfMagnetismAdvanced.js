import * as THREE from 'three';
import { ViewportCanvas2D, drawArrow2D } from '../core/threeHelpers.js';
import { borisPush } from '../utils/emSolvers.js';
import { drawLivePlot } from '../utils/livePlotter.js';

export const jeeEmfMagnetismAdvancedModule = {
  id: 'jee-emf-magnetism-advanced',
  title: 'Sliding-Rail Triad, B-Strip & Induced E [Main+Adv]',
  category: 'Electrodynamics',
  tags: ['JEE Main', 'JEE Advanced', 'Sliding Rail', 'B-Strip', 'Induced E', 'Boris Pusher'],
  integratorLabel: 'Boris Pusher + Rail R/C/L Triad',
  description:
    '[Main + Adv] Iconic JEE Advanced triad: pull a conducting rail inside uniform B across a Resistor (terminal velocity), Capacitor (effective mass B²l²C!), or Inductor (pure SHM!), plus finite B-strip deflection (sin θ = d/R) and cylindrical induced E_ind.',
  physicalIntuition:
    'Connecting the same sliding rail to R, C, or L produces completely different mechanics: R dissipates energy to terminal speed v_T = FR/B²l², C acts like extra inertia B²l²C giving constant acceleration, and L creates lossless SHM with ω = Bl/√(mL)!',
  derivationSummary:
    'Solves exact rail dynamics: a_R = (F − B²l²v/R)/m, a_C = F/(m + B²l²C), and ẍ_L = (F − (B²l²/L)x)/m. B-strip uses borisPush() checking d/R vs 1.',
  equations: [
    {
      name: 'Sliding-Rail R / C / L Triad & Induced E',
      latex: String.raw`v_T = \frac{FR}{B^2l^2}, \qquad a_C = \frac{F}{m + B^2l^2C}, \qquad \omega_L = \frac{Bl}{\sqrt{mL}}`,
      legend: [
        { symbol: 'd/R', meaning: 'Strip width to Larmor radius ratio (<1 transmit, ≥1 reflect)', units: '—' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Archetype',
      type: 'select',
      default: 'rail',
      onChangeReset: true,
      options: [
        { value: 'rail', label: 'Sliding-Rail Triad (R vs C vs L)' },
        { value: 'bstrip', label: 'Finite Magnetic B-Strip (d/R)' },
        { value: 'eind', label: 'Cylindrical Induced E_ind Field' },
      ],
    },
    {
      key: 'railLoad',
      label: 'Rail Element',
      type: 'select',
      default: 'L',
      group: 'rail',
      onChangeReset: true,
      options: [
        { value: 'R', label: 'Resistor R (Terminal v_T)' },
        { value: 'C', label: 'Capacitor C (Const. a, eff. mass)' },
        { value: 'L', label: 'Inductor L (Pure SHM)' },
      ],
    },
    { key: 'fieldB', label: 'Magnetic Field B', type: 'range', default: 1.5, min: 0.5, max: 3.0, step: 0.1, unit: 'T' },
    { key: 'pullForce', label: 'Applied Force F', type: 'range', default: 6.0, min: 1.0, max: 14.0, step: 0.5, unit: 'N', group: 'rail' },
    { key: 'stripRatio', label: 'Strip Ratio d / R', type: 'range', default: 0.72, min: 0.2, max: 1.5, step: 0.04, unit: '', group: 'bstrip', onChangeReset: true },
    { key: 'dBdt', label: 'Ramp Rate dB/dt', type: 'range', default: 2.0, min: 0.5, max: 5.0, step: 0.2, unit: 'T/s', group: 'eind' },
  ],
  presets: [
    { name: 'Inductor Rail SHM!', values: { mode: 'rail', railLoad: 'L', fieldB: 1.5, pullForce: 6 } },
    { name: 'Capacitor Effective Mass', values: { mode: 'rail', railLoad: 'C', fieldB: 1.8, pullForce: 8 } },
    { name: 'B-Strip Reflect (d > R)', values: { mode: 'bstrip', stripRatio: 1.25 } },
    { name: 'Cylinder Induced E_ind', values: { mode: 'eind', dBdt: 3.0 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.reset();
  },

  reset() {
    this.simTime = 0;
    this.x = 0; this.v = 0;
    this.vHist = [];
    this.bPos = [-2.5, 0, 0];
    this.bVel = [3.0, 0, 0];
    this.bTrail = [];
    this._render2D();
  },

  step(dt) {
    const cDt = Math.min(dt, 0.05);
    this.simTime += cDt;
    const B = Number(this.params.fieldB) || 1.5;
    const F = Number(this.params.pullForce) || 6.0;
    const m = 1.0, l = 1.0;

    if (this.params.mode === 'rail') {
      const ld = this.params.railLoad;
      let a = 0;
      if (ld === 'R') a = (F - (B * B * l * l * this.v) / 2.0) / m;
      else if (ld === 'C') a = F / (m + B * B * l * l * 0.6);
      else a = (F - (B * B * l * l * this.x) / 0.8) / m;
      this.v += a * cDt;
      this.x += this.v * cDt;
      if (ld !== 'L' && this.x > 25) this.reset();
      this.vHist.push({ x: this.simTime, y: this.v });
      if (this.vHist.length > 200) this.vHist.shift();
    } else if (this.params.mode === 'bstrip') {
      const d = Number(this.params.stripRatio) * 1.5;
      const inB = this.bPos[0] >= 0 && this.bPos[0] <= d;
      const out = borisPush(this.bPos, this.bVel, 2.0, [0, 0, 0], inB ? [0, 0, 1.0] : [0, 0, 0], cDt * 0.5);
      this.bPos = out.pos; this.bVel = out.vel;
      this.bTrail.push({ x: this.bPos[0], y: this.bPos[1] });
      if (this.bTrail.length > 240 || this.bPos[0] > 6 || this.bPos[0] < -4) {
        if (this.bPos[0] > 6 || this.bPos[0] < -4) { this.bPos = [-2.5, 0, 0]; this.bVel = [3.0, 0, 0]; this.bTrail = []; }
      }
    }
    this._render2D();
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900, h = this.stage.height || 540;
    const cx = w / 2, cy = h / 2;

    if (this.params.mode === 'eind') {
      const R = 100;
      ctx.fillStyle = 'rgba(34,211,238,0.12)'; ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      for (const r of [42, 74, 134, 168]) {
        ctx.strokeStyle = r <= R ? '#34d399' : '#fbbf24';
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 14px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`Induced E_ind: (r/2)·dB/dt inside · (R²/2r)·dB/dt outside (dB/dt=${this.params.dBdt} T/s)`, cx, 46);
      this.stage.endFrame();
      return;
    }

    if (this.params.mode === 'bstrip') {
      const sc = 78;
      const d = Number(this.params.stripRatio) * 1.5;
      ctx.fillStyle = 'rgba(34,211,238,0.16)'; ctx.fillRect(cx - 100, 60, d * sc, h - 120);
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.6; ctx.beginPath();
      this.bTrail.forEach((pt, idx) => { const px = cx - 100 + pt.x * sc, py = cy - pt.y * sc; if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); });
      ctx.stroke();
      ctx.fillStyle = Number(this.params.stripRatio) >= 1 ? '#f43f5e' : '#34d399';
      ctx.font = 'bold 15px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(Number(this.params.stripRatio) >= 1 ? `d/R = ${this.params.stripRatio} ≥ 1 → SEMICIRCULAR REFLECTION!` : `d/R = ${this.params.stripRatio} < 1 → Transmitted (sin θ = d/R)`, cx, 42);
      this.stage.endFrame();
      return;
    }

    drawLivePlot(ctx, { x: 40, y: 66, w: w - 80, h: h - 110 }, {
      title: `Sliding-Rail Velocity v(t) · Element = ${this.params.railLoad} (B=${this.params.fieldB} T)`,
      xLabel: 't (s)', yLabel: 'v (m/s)',
      data: this.vHist, xMin: Math.max(0, this.simTime - 10), xMax: Math.max(10, this.simTime), yMin: -6, yMax: 12,
      color: this.params.railLoad === 'L' ? '#a78bfa' : this.params.railLoad === 'C' ? '#fbbf24' : '#34d399',
    });
    this.stage.endFrame();
  },

  getTelemetry() {
    const B = Number(this.params.fieldB) || 1.5;
    const F = Number(this.params.pullForce) || 6.0;
    const vT = (F * 2.0) / (B * B);
    const wL = B / Math.sqrt(0.8);
    return {
      metrics: [
        { label: 'Rail Load', value: this.params.railLoad, color: 'text-amber-400' },
        { label: 'Speed v', value: `${this.v.toFixed(2)} m/s`, color: 'text-sky-400' },
        { label: 'R Terminal v_T', value: `${vT.toFixed(2)} m/s`, color: 'text-emerald-400' },
        { label: 'L SHM ω', value: `${wL.toFixed(2)} rad/s`, color: 'text-cyan-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
