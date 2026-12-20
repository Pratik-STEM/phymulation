import * as THREE from 'three';
import { ViewportCanvas2D, drawArrow2D } from '../core/threeHelpers.js';
import { drawLivePlot } from '../utils/livePlotter.js';

export const class11LawsOfMotionModule = {
  id: 'class11-laws-of-motion',
  title: 'Laws of Motion, Friction & Banked Roads',
  category: 'Classical Mechanics',
  tags: ['Class 11', 'Ch 4', 'FBD', 'Atwood', 'Elevator Pseudo-Force', 'Banked Road', 'Friction Cone'],
  integratorLabel: 'Analytical Constraint + Skid Solver',
  description:
    'Interactive FBD sandbox (Atwood machine & Accelerating Elevator showing non-inertial pseudo-force −ma), Inclined Plane friction vs. Angle of Repose plot, and dual-view Banked Circular Road displaying optimum speed v₀, v_min, and v_max skidding bounds.',
  physicalIntuition:
    'On a banked road, normal force tilts inward to provide centripetal acceleration: at exact speed v₀ = √(Rg tan θ), zero friction is needed! Slow below v₀ and friction points up-slope; race past v_max and tires break grip outward.',
  derivationSummary:
    'Computes exact banked-road bounds v_min = √(Rg (tan θ − μ_s)/(1 + μ_s tan θ)) and v_max = √(Rg (tan θ + μ_s)/(1 − μ_s tan θ)). Apparent weight in elevator frame uses W_app = m(g + a).',
  equations: [
    {
      name: 'Banked Road Speed Bounds & Elevator Pseudo-Force',
      latex: String.raw`v_{\max} = \sqrt{Rg\,\frac{\tan\theta + \mu_s}{1 - \mu_s\tan\theta}}, \qquad W_{\text{app}} = m(g + a_{\text{elev}})`,
      legend: [
        { symbol: 'v_0', meaning: 'Optimum zero-friction speed √(Rg tan θ)', units: 'm/s' },
        { symbol: String.raw`\theta_r`, meaning: 'Angle of repose arctan(μ_s)', units: 'deg' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Lab Mode',
      type: 'select',
      default: 'banked',
      options: [
        { value: 'banked', label: 'Mode C — Banked Circular Road' },
        { value: 'repose', label: 'Mode B — Inclined Plane Friction Cone' },
        { value: 'elevator', label: 'Mode A — Elevator Frame (−ma Pseudo-Force)' },
      ],
    },
    { key: 'bankDeg', label: 'Bank / Ramp Angle θ', type: 'range', default: 24, min: 0, max: 65, step: 1, unit: '°' },
    { key: 'muS', label: 'Static Friction μ_s', type: 'range', default: 0.35, min: 0.05, max: 0.85, step: 0.05, unit: '' },
    { key: 'carSpeed', label: 'Car Speed v', type: 'range', default: 18, min: 2, max: 38, step: 0.5, unit: 'm/s', group: 'banked' },
    { key: 'elevAccel', label: 'Elevator Accel a', type: 'range', default: 2.5, min: -9, max: 9, step: 0.5, unit: 'm/s²', group: 'elevator' },
    { key: 'massKg', label: 'Passenger Mass m', type: 'range', default: 60, min: 10, max: 120, step: 5, unit: 'kg', group: 'elevator' },
  ],
  presets: [
    { name: 'Optimum Zero-Friction Bank', values: { mode: 'banked', bankDeg: 25, muS: 0.3, carSpeed: 16.5 } },
    { name: 'Skid Outward (v > v_max)', values: { mode: 'banked', bankDeg: 20, muS: 0.25, carSpeed: 28 } },
    { name: 'Angle of Repose Drop', values: { mode: 'repose', bankDeg: 22, muS: 0.35 } },
    { name: 'Free-Fall Weightless (a=-g)', values: { mode: 'elevator', elevAccel: -9.0, massKg: 60 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.reset();
  },

  reset() {
    this._render2D();
  },

  step() {
    this._render2D();
  },

  _bankBounds() {
    const R = 60, g = 9.81;
    const th = ((Number(this.params.bankDeg) || 24) * Math.PI) / 180;
    const mu = Number(this.params.muS) || 0.35;
    const tanT = Math.tan(th);
    const v0 = Math.sqrt(R * g * Math.max(0, tanT));
    const vMin = tanT > mu ? Math.sqrt((R * g * (tanT - mu)) / (1 + mu * tanT)) : 0;
    const vMax = mu * tanT < 0.98 ? Math.sqrt((R * g * (tanT + mu)) / (1 - mu * tanT)) : 99;
    return { v0, vMin, vMax };
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900, h = this.stage.height || 540;
    if (this.params.mode === 'elevator') {
      const m = Number(this.params.massKg) || 60;
      const a = Number(this.params.elevAccel) || 0;
      const Wapp = Math.max(0, m * (9.81 + a));
      const cx = w / 2, cy = h * 0.52;
      ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 4; ctx.strokeRect(cx - 110, cy - 130, 220, 240);
      ctx.fillStyle = '#38bdf8'; ctx.fillRect(cx - 32, cy + 40, 64, 66);
      drawArrow2D(ctx, cx - 50, cy + 70, cx - 50, cy + 70 - Math.min(90, Wapp * 0.1), '#34d399', 3, 'N');
      drawArrow2D(ctx, cx + 50, cy + 70, cx + 50, cy + 70 + Math.abs(a) * 6, '#fb7185', 3, '−ma');
      ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 16px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`Scale Apparent Weight N = m(g + a) = ${Wapp.toFixed(1)} N`, cx, 48);
      this.stage.endFrame();
      return;
    }

    if (this.params.mode === 'repose') {
      const muS = Number(this.params.muS) || 0.35;
      const thRep = (Math.atan(muS) * 180) / Math.PI;
      const pts = [];
      for (let d = 0; d <= 60; d += 2) {
        const rad = (d * Math.PI) / 180;
        const f = d <= thRep ? Math.sin(rad) : 0.8 * muS * Math.cos(rad);
        pts.push({ x: d, y: f * 100 });
      }
      drawLivePlot(ctx, { x: 40, y: 66, w: w - 80, h: h - 110 }, {
        title: `Friction Force vs Slope Angle θ (Angle of Repose θ_r = ${thRep.toFixed(1)}°)`,
        xLabel: 'θ (°)', yLabel: 'f / mg (%)',
        data: pts, xMin: 0, xMax: 60, yMin: 0, yMax: 75, color: '#fbbf24',
      });
      this.stage.endFrame();
      return;
    }

    const bb = this._bankBounds();
    const v = Number(this.params.carSpeed) || 18;
    const status = v > bb.vMax ? 'SKID OUTWARD!' : v < bb.vMin ? 'SLIP INWARD!' : 'Safe Grip';
    const th = ((Number(this.params.bankDeg) || 24) * Math.PI) / 180;
    const cx = w / 2, cy = h * 0.62;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(-th);
    ctx.strokeStyle = '#64748b'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-220, 0); ctx.lineTo(220, 0); ctx.stroke();
    ctx.fillStyle = v > bb.vMax ? '#f43f5e' : '#38bdf8';
    ctx.fillRect(-38, -42, 76, 40);
    ctx.restore();
    ctx.fillStyle = v > bb.vMax || v < bb.vMin ? '#f43f5e' : '#34d399';
    ctx.font = 'bold 15px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(`v=${v.toFixed(1)} m/s · v_min=${bb.vMin.toFixed(1)} · v₀=${bb.v0.toFixed(1)} · v_max=${bb.vMax.toFixed(1)} m/s  (${status})`, cx, 48);
    this.stage.endFrame();
  },

  getTelemetry() {
    const bb = this._bankBounds();
    const v = Number(this.params.carSpeed) || 18;
    return {
      metrics: [
        { label: 'Optimum v₀', value: `${bb.v0.toFixed(1)} m/s`, color: 'text-emerald-400' },
        { label: 'v_max Bound', value: `${bb.vMax.toFixed(1)} m/s`, color: 'text-amber-400' },
        { label: 'v_min Bound', value: `${bb.vMin.toFixed(1)} m/s`, color: 'text-sky-400' },
        { label: 'Grip State', value: v > bb.vMax ? 'SKID!' : 'Safe', color: v > bb.vMax ? 'text-rose-400' : 'text-emerald-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
