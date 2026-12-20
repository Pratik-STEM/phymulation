import * as THREE from 'three';
import { ViewportCanvas2D, drawArrow2D } from '../core/threeHelpers.js';
import { rk4Step } from '../utils/rk4Solver.js';
import { drawLivePlot } from '../utils/livePlotter.js';

export const class11KinematicsPlaneModule = {
  id: 'class11-kinematics-plane',
  title: 'Kinematics in 1D/2D & Vectors',
  category: 'Classical Mechanics',
  tags: ['Class 11', 'Ch 2', 'Ch 3', 'Projectile', 'Air Drag', 'Vectors', 'River-Boat', 'Calculus'],
  integratorLabel: 'RK4 + Exact Landing Bisection',
  description:
    'Calculus-based 1D kinematics (a(t) → v(t) → x(t)), Vector Algebra & River-Boat/Rain-Man relative frame switcher, and a Projectile Studio comparing Vacuum vs. Linear Drag (−bv) vs. Quadratic Drag (−cv²) over flat or inclined terrain.',
  physicalIntuition:
    'Air drag breaks the symmetric parabola of textbook projectiles: quadratic drag −cv² shortens range dramatically and steepens the descent leg. Switching into the river or runner reference frame eliminates frame drift immediately and tilts rain at tan θ = v_man / v_rain.',
  derivationSummary:
    'Integrates dv/dt = g − (k₁/m)v − (k₂/m)|v|v using shared rk4Step(), interpolating ground intersection y = x tan β to locate exact range and time of flight.',
  equations: [
    {
      name: 'Projectile with Linear & Quadratic Air Drag',
      latex: String.raw`\frac{d\vec{v}}{dt} = \vec{g} - \frac{k_1}{m}\vec{v} - \frac{k_2}{m}|\vec{v}|\vec{v}, \qquad \tan\theta_{\text{rain}} = \frac{v_{\text{man}}}{v_{\text{rain}}}`,
      legend: [
        { symbol: 'k_1, k_2', meaning: 'Linear Stokes and quadratic aerodynamic drag coefficients', units: 'kg/s, kg/m' },
        { symbol: String.raw`\beta`, meaning: 'Terrain incline angle', units: 'deg' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Lab Mode',
      type: 'select',
      default: 'projectile',
      onChangeReset: true,
      options: [
        { value: 'projectile', label: 'Mode C — Projectile Studio (Drag + Incline)' },
        { value: 'calculus', label: 'Mode A — 1D Calculus Kinematics a(t)→v→x' },
        { value: 'relative', label: 'Mode B — Relative Motion (River-Boat / Rain)' },
      ],
    },
    { key: 'launchSpeed', label: 'Launch Speed v₀', type: 'range', default: 28, min: 10, max: 45, step: 1, unit: 'm/s', group: 'projectile', onChangeReset: true },
    { key: 'launchDeg', label: 'Launch Angle θ', type: 'range', default: 48, min: 10, max: 82, step: 1, unit: '°', group: 'projectile', onChangeReset: true },
    { key: 'inclineDeg', label: 'Terrain Incline β', type: 'range', default: 0, min: 0, max: 30, step: 2, unit: '°', group: 'projectile', onChangeReset: true },
    { key: 'dragQuad', label: 'Quadratic Drag c', type: 'range', default: 0.025, min: 0, max: 0.08, step: 0.005, unit: '1/m', group: 'projectile', onChangeReset: true },
    { key: 'riverSpeed', label: 'River / Man Speed', type: 'range', default: 6, min: 0, max: 12, step: 0.5, unit: 'm/s', group: 'relative' },
    { key: 'comFrame', label: 'Switch to River/Man Frame', type: 'toggle', default: false, group: 'relative' },
    { key: 'jerkAmp', label: 'Sinusoidal a(t) Amp', type: 'range', default: 4, min: 1, max: 10, step: 0.5, unit: 'm/s²', group: 'calculus', onChangeReset: true },
  ],
  presets: [
    { name: 'Vacuum vs Quad Drag', values: { mode: 'projectile', launchSpeed: 30, launchDeg: 45, inclineDeg: 0, dragQuad: 0.03 } },
    { name: 'Uphill Incline Launch (20°)', values: { mode: 'projectile', launchSpeed: 32, launchDeg: 55, inclineDeg: 20, dragQuad: 0.015 } },
    { name: 'Sinusoidal a(t) Integration', values: { mode: 'calculus', jerkAmp: 6 } },
    { name: 'Rain Tilts in Man Frame', values: { mode: 'relative', riverSpeed: 8, comFrame: true } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.reset();
  },

  _computeTraj(k1, k2) {
    const v0 = Number(this.params.launchSpeed) || 28;
    const rad = ((Number(this.params.launchDeg) || 45) * Math.PI) / 180;
    const beta = ((Number(this.params.inclineDeg) || 0) * Math.PI) / 180;
    const tanB = Math.tan(beta);
    let st = [0, 0, v0 * Math.cos(rad), v0 * Math.sin(rad)];
    const pts = [{ x: 0, y: 0 }];
    let t = 0, maxY = 0;
    const dt = 0.025;
    for (let i = 0; i < 600; i++) {
      const next = rk4Step(st, t, dt, (s) => {
        const spd = Math.hypot(s[2], s[3]);
        return [s[2], s[3], -(k1 + k2 * spd) * s[2], -9.81 - (k1 + k2 * spd) * s[3]];
      });
      t += dt;
      maxY = Math.max(maxY, next[1]);
      if (t > 0.1 && next[1] <= next[0] * tanB) {
        const f0 = st[1] - st[0] * tanB;
        const f1 = next[1] - next[0] * tanB;
        const alpha = Math.max(0, Math.min(1, f0 / Math.max(1e-6, f0 - f1)));
        const hx = st[0] + alpha * (next[0] - st[0]);
        pts.push({ x: hx, y: hx * tanB });
        return { pts, range: hx, maxY, tof: t - (1 - alpha) * dt };
      }
      pts.push({ x: next[0], y: next[1] });
      st = next;
    }
    return { pts, range: st[0], maxY, tof: t };
  },

  reset() {
    this.simTime = 0;
    this.vac = this._computeTraj(0, 0);
    this.lin = this._computeTraj(0.28, 0);
    this.quad = this._computeTraj(0, Number(this.params.dragQuad) || 0.025);
    this.calcA = []; this.calcV = []; this.calcX = [];
    this._render2D();
  },

  step(dt) {
    const cDt = Math.min(dt, 0.05);
    this.simTime += cDt;
    if (this.params.mode === 'calculus') {
      const amp = Number(this.params.jerkAmp) || 4;
      const a = amp * Math.sin(this.simTime * 1.6);
      const prevV = this.calcV.length ? this.calcV[this.calcV.length - 1].y : 0;
      const prevX = this.calcX.length ? this.calcX[this.calcX.length - 1].y : 0;
      const v = prevV + a * cDt;
      const x = prevX + v * cDt;
      this.calcA.push({ x: this.simTime, y: a });
      this.calcV.push({ x: this.simTime, y: v });
      this.calcX.push({ x: this.simTime, y: x });
      if (this.calcA.length > 200) { this.calcA.shift(); this.calcV.shift(); this.calcX.shift(); }
    }
    this._render2D();
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900, h = this.stage.height || 540;

    if (this.params.mode === 'calculus') {
      const tMax = Math.max(8, this.simTime), tMin = Math.max(0, tMax - 10);
      const gh = (h - 90) / 3;
      drawLivePlot(ctx, { x: 28, y: 24, w: w - 56, h: gh }, { title: 'a(t) Acceleration', data: this.calcA, xMin: tMin, xMax: tMax, yMin: -12, yMax: 12, color: '#fb7185' });
      drawLivePlot(ctx, { x: 28, y: 36 + gh, w: w - 56, h: gh }, { title: 'v(t) = ∫a(t)dt', data: this.calcV, xMin: tMin, xMax: tMax, yMin: -10, yMax: 14, color: '#34d399', shadeToZero: true });
      drawLivePlot(ctx, { x: 28, y: 48 + gh * 2, w: w - 56, h: gh }, { title: 'x(t) = ∫v(t)dt', data: this.calcX, xMin: tMin, xMax: tMax, yMin: -5, yMax: 45, color: '#38bdf8', showSlope: true });
      this.stage.endFrame();
      return;
    }

    if (this.params.mode === 'relative') {
      const vMan = Number(this.params.riverSpeed) || 6;
      const vRain = 10;
      const tilt = Math.atan2(vMan, vRain);
      ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 14px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(this.params.comFrame ? `MAN FRAME: Rain tilts at θ = ${(tilt * 180 / Math.PI).toFixed(1)}°` : 'LAB FRAME: Rain falls vertically while man moves right', w / 2, 46);
      const vx = this.params.comFrame ? -vMan : 0;
      for (let i = 0; i < 24; i++) {
        const rx = ((i * 67 + this.simTime * vx * 24) % w + w) % w;
        const ry = ((i * 93 + this.simTime * vRain * 28) % h + h) % h;
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + vx * 3.5, ry + vRain * 3.5); ctx.stroke();
      }
      drawArrow2D(ctx, w / 2, h * 0.72, w / 2 + (this.params.comFrame ? 0 : vMan * 10), h * 0.72, '#fbbf24', 3.5, 'Man');
      this.stage.endFrame();
      return;
    }

    const maxX = Math.max(40, this.vac.range * 1.08);
    const maxY = Math.max(20, this.vac.maxY * 1.25);
    const sx = (x) => 48 + (x / maxX) * (w - 96);
    const sy = (y) => h - 56 - (y / maxY) * (h - 110);

    // Terrain incline
    const beta = ((Number(this.params.inclineDeg) || 0) * Math.PI) / 180;
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(sx(0), sy(0)); ctx.lineTo(sx(maxX), sy(maxX * Math.tan(beta))); ctx.stroke();

    for (const [tr, col] of [[this.vac, 'rgba(148,163,184,0.45)'], [this.lin, '#38bdf8'], [this.quad, '#34d399']]) {
      ctx.strokeStyle = col; ctx.lineWidth = 2.6;
      ctx.beginPath();
      tr.pts.forEach((pt, idx) => { if (idx === 0) ctx.moveTo(sx(pt.x), sy(pt.y)); else ctx.lineTo(sx(pt.x), sy(pt.y)); });
      ctx.stroke();
    }

    ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 12px ui-monospace, monospace'; ctx.textAlign = 'left';
    ctx.fillText(`Vacuum R=${this.vac.range.toFixed(1)}m · Linear R=${this.lin.range.toFixed(1)}m · Quad Drag R=${this.quad.range.toFixed(1)}m`, 28, 30);
    this.stage.endFrame();
  },

  getTelemetry() {
    return {
      metrics: [
        { label: 'Vacuum Range', value: `${this.vac.range.toFixed(1)} m`, color: 'text-slate-300' },
        { label: 'Quad Drag R', value: `${this.quad.range.toFixed(1)} m`, color: 'text-emerald-400' },
        { label: 'Quad Max H', value: `${this.quad.maxY.toFixed(1)} m`, color: 'text-sky-400' },
        { label: 'Flight Time', value: `${this.quad.tof.toFixed(2)} s`, color: 'text-amber-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
