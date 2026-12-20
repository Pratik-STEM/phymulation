import * as THREE from 'three';
import { ViewportCanvas2D, drawArrow2D } from '../core/threeHelpers.js';
import { substepLoop } from '../core/integrators.js';

export const class9WorkEnergyMachinesModule = {
  id: 'class9-work-energy-machines',
  title: 'Work, Energy & Simple Machines',
  category: 'Classical Mechanics',
  tags: ['Class 9', 'ICSE Class 10', 'Work', 'Energy', 'Power', 'Levers', 'Pulleys', 'Inclined Plane'],
  integratorLabel: 'RK4 Spline Energy + Machines',
  description:
    'Explore mechanical energy conservation on a rollercoaster track (K, U, E_thermal, Power), rotate pull force angle θ to inspect W = Fs cos θ, and test Class 1/2/3 Levers, 1–6 Pulley Block & Tackle, and Inclined Planes.',
  physicalIntuition:
    'Without friction, kinetic energy K and potential energy U swap seamlessly so total mechanical energy stays flat. Turning on friction bleeds mechanical energy into E_thermal. Every simple machine multiplies force (MA) only by trading proportionally longer effort distance (VR), and friction always keeps efficiency η < 100%.',
  derivationSummary:
    'Integrates skater motion along track profile y(x) using RK4 tangential acceleration a_t = −g sin φ − μg cos φ sgn(v_t) while maintaining E_thermal = E₀ − (K + U). Simple machines compute ideal VR, realistic MA = VR · η, and auto-detect lever classes from pivot order.',
  equations: [
    {
      name: 'Work, Power & Conservation of Energy',
      latex: String.raw`W = F s \cos\theta, \qquad K + U + E_{\text{th}} = E_0, \qquad P = \frac{\Delta W}{\Delta t}`,
      legend: [
        { symbol: String.raw`\theta`, meaning: 'Angle between force F and displacement s', units: 'deg' },
        { symbol: String.raw`K, U`, meaning: 'Kinetic (½mv²) and gravitational potential (mgh) energy', units: 'J' },
      ],
    },
    {
      name: 'Simple Machines Efficiency',
      latex: String.raw`\text{MA} = \frac{L}{E}, \qquad \text{VR} = \frac{d_E}{d_L}, \qquad \eta = \frac{\text{MA}}{\text{VR}} \times 100\%`,
      legend: [
        { symbol: 'MA, VR', meaning: 'Mechanical Advantage & Velocity Ratio', units: '—' },
        { symbol: String.raw`\eta`, meaning: 'Machine efficiency reduced by friction/weight', units: '%' },
      ],
    },
  ],
  parameters: [
    {
      key: 'labMode',
      label: 'Lab Mode',
      type: 'select',
      default: 'coaster',
      onChangeReset: true,
      options: [
        { value: 'coaster', label: 'Mode A1 — Energy Skate Rollercoaster' },
        { value: 'work', label: 'Mode A2 — Work-Angle Vector (W = Fs cos θ)' },
        { value: 'lever', label: 'Mode B1 — Class 1/2/3 Lever Builder' },
        { value: 'pulley', label: 'Mode B2 — Pulley Block & Tackle' },
        { value: 'ramp', label: 'Mode B3 — Inclined Plane' },
        { value: 'moments', label: 'Mode B4 — Metre-Rule Moments & CG (ICSE 10)' },
      ],
    },
    { key: 'frictionMu', label: 'Track / Ramp Friction μ', type: 'range', default: 0.04, min: 0, max: 0.35, step: 0.01, unit: '' },
    { key: 'workAngleDeg', label: 'Pull Angle θ (Work)', type: 'range', default: 35, min: 0, max: 180, step: 5, unit: '°', group: 'work' },
    { key: 'workForceN', label: 'Pull Force F', type: 'range', default: 50, min: 10, max: 100, step: 5, unit: 'N', group: 'work' },
    { key: 'fulcrumPos', label: 'Fulcrum Position', type: 'range', default: 0.5, min: 0.12, max: 0.88, step: 0.02, unit: '', group: 'lever' },
    { key: 'loadPos', label: 'Load Position', type: 'range', default: 0.2, min: 0.08, max: 0.92, step: 0.02, unit: '', group: 'lever' },
    { key: 'effortPos', label: 'Effort Position', type: 'range', default: 0.82, min: 0.08, max: 0.92, step: 0.02, unit: '', group: 'lever' },
    { key: 'pulleyCount', label: 'Pulley Count (VR = n)', type: 'range', default: 4, min: 1, max: 6, step: 1, unit: '', group: 'pulley' },
    { key: 'rampAngleDeg', label: 'Ramp Angle θ', type: 'range', default: 28, min: 10, max: 60, step: 1, unit: '°', group: 'ramp' },
  ],
  presets: [
    { name: 'Frictionless Coaster Swap', values: { labMode: 'coaster', frictionMu: 0 } },
    { name: 'Negative Work (θ = 140°)', values: { labMode: 'work', workAngleDeg: 140, workForceN: 60 } },
    { name: 'Class 2 Wheelbarrow Lever', values: { labMode: 'lever', fulcrumPos: 0.14, loadPos: 0.45, effortPos: 0.86 } },
    { name: '6-Pulley Block & Tackle', values: { labMode: 'pulley', pulleyCount: 6, frictionMu: 0.05 } },
    { name: 'Metre-Rule Balance (CG)', values: { labMode: 'moments', fulcrumPos: 0.5, loadPos: 0.25, effortPos: 0.75 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.simTime = 0;
    this.stage = new ViewportCanvas2D({ interactive: true });
    this.stage.on('pointerdown', (e) => {
      if (this.params.labMode === 'coaster') {
        this.skaterS = -0.85;
        this.skaterV = 0;
      } else if (this.params.labMode === 'pulley') {
        this.pullDist = (this.pullDist + 0.18) % 1.0;
      }
      this._render2D();
    });
    this.reset();
  },

  _trackY(x) {
    // Double-well smooth rollercoaster profile
    return 0.45 * (x * x * 1.4 - 0.55) * (x * x * 1.4 - 0.55) + 0.12 * Math.sin(x * 3.1) + 0.08 * x * x;
  },

  _trackSlope(x) {
    const eps = 1e-3;
    return (this._trackY(x + eps) - this._trackY(x - eps)) / (2 * eps);
  },

  reset() {
    this.simTime = 0;
    this.skaterS = -0.88;
    this.skaterV = 0.0;
    this.massKg = 2.0;
    this.E0 = this.massKg * 9.81 * (this._trackY(this.skaterS) * 4.5);
    this.pullDist = 0.35;
    this.workDisp = 0;
    this._render2D();
  },

  perturb() {
    this.skaterV += 1.8;
    this.pullDist = (this.pullDist + 0.25) % 1.0;
    this._render2D();
  },

  step(dt) {
    const clampedDt = Math.min(dt, 0.05);
    this.simTime += clampedDt;

    if (this.params.labMode === 'work') {
      const th = (Number(this.params.workAngleDeg) * Math.PI) / 180;
      this.workDisp = (this.workDisp + clampedDt * 1.4) % 8.0;
      this._render2D();
      return;
    }

    if (this.params.labMode === 'coaster') {
      const mu = Math.max(0, Number(this.params.frictionMu) || 0);
      substepLoop(clampedDt, 0.004, (subDt) => {
        const deriv = (x, vx) => {
          const dydx = this._trackSlope(x);
          const phi = Math.atan(dydx);
          const g = 9.81;
          const aT = -g * Math.sin(phi) - (Math.abs(vx) > 0.02 ? mu * g * Math.cos(phi) * Math.sign(vx) : 0);
          return (aT * Math.cos(phi)) / 4.5;
        };
        const k1x = this.skaterV;
        const k1v = deriv(this.skaterS, this.skaterV);
        const k2x = this.skaterV + 0.5 * subDt * k1v;
        const k2v = deriv(this.skaterS + 0.5 * subDt * k1x, k2x);
        const k3x = this.skaterV + 0.5 * subDt * k2v;
        const k3v = deriv(this.skaterS + 0.5 * subDt * k2x, k3x);
        const k4x = this.skaterV + subDt * k3v;
        const k4v = deriv(this.skaterS + subDt * k3x, k4x);
        this.skaterS += (subDt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
        this.skaterV += (subDt / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
        if (this.skaterS < -1.05 || this.skaterS > 1.05) {
          this.skaterS = Math.max(-1.05, Math.min(1.05, this.skaterS));
          this.skaterV *= -0.9;
        }
      });
    }
    this._render2D();
  },

  _leverInfo() {
    const F = Number(this.params.fulcrumPos);
    const L = Number(this.params.loadPos);
    const E = Number(this.params.effortPos);
    const mid = [
      { n: 'F', p: F },
      { n: 'L', p: L },
      { n: 'E', p: E },
    ].sort((a, b) => a.p - b.p)[1].n;
    const cls = mid === 'F' ? 'Class 1' : mid === 'L' ? 'Class 2' : 'Class 3';
    const dL = Math.max(0.04, Math.abs(L - F));
    const dE = Math.max(0.04, Math.abs(E - F));
    return { cls, ma: dE / dL, dL, dE };
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900;
    const h = this.stage.height || 540;
    const mode = this.params.labMode;

    if (mode === 'work') {
      this._renderWork(ctx, w, h);
    } else if (mode === 'lever') {
      this._renderLever(ctx, w, h);
    } else if (mode === 'pulley') {
      this._renderPulley(ctx, w, h);
    } else if (mode === 'ramp') {
      this._renderRamp(ctx, w, h);
    } else if (mode === 'moments') {
      this._renderMoments(ctx, w, h);
    } else {
      this._renderCoaster(ctx, w, h);
    }
    this.stage.endFrame();
  },

  _renderMoments(ctx, w, h) {
    const x0 = 90, x1 = w - 90, barY = h * 0.54;
    const posX = (f) => x0 + f * (x1 - x0);
    const cgX = posX(0.5);
    const fulc = Number(this.params.fulcrumPos) || 0.5;
    const loadP = Number(this.params.loadPos) || 0.25;
    const effP = Number(this.params.effortPos) || 0.75;
    const dACW = Math.abs(fulc - loadP) * 100; // cm
    const dCW = Math.abs(effP - fulc) * 100; // cm
    const tauACW = 20 * dACW;
    const tauCW = 20 * dCW;
    const net = tauCW - tauACW;
    const tilt = Math.max(-0.22, Math.min(0.22, net * 0.0005));

    ctx.save();
    ctx.translate(posX(fulc), barY);
    ctx.rotate(tilt);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(x0 - posX(fulc), -8, x1 - x0, 16);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.arc(cgX - posX(fulc), 0, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fb7185';
    ctx.fillRect(posX(loadP) - posX(fulc) - 18, -42, 36, 34);
    ctx.fillStyle = '#34d399';
    ctx.fillRect(posX(effP) - posX(fulc) - 18, -42, 36, 34);
    ctx.restore();

    ctx.fillStyle = '#fbbf24';
    ctx.beginPath(); ctx.moveTo(posX(fulc), barY + 6); ctx.lineTo(posX(fulc) - 20, barY + 42); ctx.lineTo(posX(fulc) + 20, barY + 42); ctx.closePath(); ctx.fill();
    ctx.fillStyle = Math.abs(net) < 40 ? '#34d399' : '#fbbf24';
    ctx.font = 'bold 16px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(`ACW = ${tauACW.toFixed(0)} N·cm  vs  CW = ${tauCW.toFixed(0)} N·cm  (${Math.abs(net) < 40 ? 'BALANCED!' : net > 0 ? 'Tilts CW' : 'Tilts ACW'})`, w / 2, 86);
    ctx.fillStyle = '#38bdf8'; ctx.font = '12px ui-monospace, monospace';
    ctx.fillText('Blue dot marks Centre of Gravity (50 cm mark)', w / 2, 114);
  },

  _renderCoaster(ctx, w, h) {
    const mapX = (x) => 220 + ((x + 1.08) / 2.16) * (w - 280);
    const mapY = (y) => h * 0.78 - y * (h * 0.72);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i <= 100; i++) {
      const x = -1.08 + (i / 100) * 2.16;
      const px = mapX(x);
      const py = mapY(this._trackY(x));
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    const sx = mapX(this.skaterS);
    const sy = mapY(this._trackY(this.skaterS));
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath(); ctx.arc(sx, sy - 11, 11, 0, Math.PI * 2); ctx.fill();

    // Energy bars on left
    const U = this.massKg * 9.81 * (this._trackY(this.skaterS) * 4.5);
    const dydx = this._trackSlope(this.skaterS);
    const speed = Math.abs(this.skaterV * 4.5) * Math.hypot(1, dydx);
    const K = Math.min(this.E0, 0.5 * this.massKg * speed * speed * 0.1);
    const Eth = Math.max(0, this.E0 - K - U);

    const barBase = h * 0.78;
    const barMax = h * 0.54;
    ctx.fillStyle = 'rgba(15,23,42,0.8)';
    ctx.fillRect(24, 52, 168, barBase - 40);
    for (const [i, lbl, val, col] of [
      [0, 'K', K, '#34d399'],
      [1, 'U', U, '#38bdf8'],
      [2, 'Eth', Eth, '#fb7185'],
      [3, 'Tot', K + U + Eth, '#fbbf24'],
    ]) {
      const bx = 38 + i * 36;
      const bh = Math.min(barMax, (val / Math.max(1, this.E0)) * barMax);
      ctx.fillStyle = col;
      ctx.fillRect(bx, barBase - bh, 24, bh);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 10px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(lbl, bx + 12, barBase + 16);
    }
  },

  _renderWork(ctx, w, h) {
    const F = Number(this.params.workForceN) || 50;
    const deg = Number(this.params.workAngleDeg) || 35;
    const rad = (deg * Math.PI) / 180;
    const W = F * 5 * Math.cos(rad);
    const cy = h * 0.62;
    const bx = 140 + this.workDisp * 45;
    ctx.strokeStyle = 'rgba(148,163,184,0.4)';
    ctx.beginPath(); ctx.moveTo(40, cy + 32); ctx.lineTo(w - 40, cy + 32); ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(bx - 30, cy - 28, 60, 60);
    drawArrow2D(ctx, bx, cy, bx + Math.cos(rad) * 110, cy - Math.sin(rad) * 110, '#f43f5e', 3, 'F');
    drawArrow2D(ctx, bx, cy + 44, bx + 110, cy + 44, '#34d399', 2.8, 's');
    ctx.fillStyle = W > 0.5 ? '#34d399' : W < -0.5 ? '#f43f5e' : '#fbbf24';
    ctx.font = 'bold 20px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`W = Fs cos(${deg}°) = ${W.toFixed(0)} J (for s = 5 m)`, w / 2, 110);
  },

  _renderLever(ctx, w, h) {
    const info = this._leverInfo();
    const x0 = 100, x1 = w - 100, barY = h * 0.52;
    const posX = (f) => x0 + f * (x1 - x0);
    const fx = posX(Number(this.params.fulcrumPos));
    const lx = posX(Number(this.params.loadPos));
    const ex = posX(Number(this.params.effortPos));
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(x0, barY - 6, x1 - x0, 12);
    // Fulcrum triangle
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath(); ctx.moveTo(fx, barY + 6); ctx.lineTo(fx - 22, barY + 46); ctx.lineTo(fx + 22, barY + 46); ctx.closePath(); ctx.fill();
    // Load box
    ctx.fillStyle = '#fb7185';
    ctx.fillRect(lx - 22, barY - 50, 44, 44);
    drawArrow2D(ctx, ex, barY - 64, ex, barY - 8, '#34d399', 3.2, 'Effort');
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 18px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${info.cls} Lever  ·  MA = ${info.ma.toFixed(2)}`, w / 2, 92);
  },

  _renderPulley(ctx, w, h) {
    const n = Math.max(1, Math.min(6, Math.round(Number(this.params.pulleyCount) || 4)));
    const eff = Math.max(0.55, 1 - Number(this.params.frictionMu) * 1.4);
    const ma = n * eff;
    const cx = w * 0.5;
    ctx.fillStyle = '#334155';
    ctx.fillRect(cx - 120, 48, 240, 16);
    const liftY = h * 0.72 - this.pullDist * 90;
    for (let i = 0; i < n; i++) {
      const top = i % 2 === 0;
      const px = cx - 40 + (i % 3) * 40;
      const py = top ? 105 : liftY - 65;
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(px, py, 20, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(px, top ? 64 : liftY); ctx.lineTo(px, py); ctx.stroke();
    }
    ctx.fillStyle = '#fb7185';
    ctx.fillRect(cx - 38, liftY, 76, 52);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 12px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('120 N', cx, liftY + 30);
    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 15px ui-monospace, monospace';
    ctx.fillText(`VR = ${n}  ·  MA = ${ma.toFixed(2)}  ·  Effort = ${(120 / ma).toFixed(1)} N  ·  η = ${(eff * 100).toFixed(0)}%`, cx, h - 38);
  },

  _renderRamp(ctx, w, h) {
    const deg = Number(this.params.rampAngleDeg) || 28;
    const rad = (deg * Math.PI) / 180;
    const vr = 1 / Math.sin(rad);
    const mu = Number(this.params.frictionMu) || 0;
    const eff = Math.sin(rad) / (Math.sin(rad) + mu * Math.cos(rad));
    const ma = vr * eff;
    const x0 = 150, y0 = h * 0.78;
    const len = 390;
    const x1 = x0 + Math.cos(rad) * len;
    const y1 = y0 - Math.sin(rad) * len;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineTo(x1, y0); ctx.closePath(); ctx.stroke();
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    ctx.save(); ctx.translate(mx, my); ctx.rotate(-rad);
    ctx.fillStyle = '#fb7185'; ctx.fillRect(-20, -40, 40, 40);
    ctx.restore();
    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 15px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`θ=${deg}°  ·  VR=${vr.toFixed(2)}  ·  MA=${ma.toFixed(2)}  ·  Efficiency η=${(eff * 100).toFixed(1)}%`, w / 2, 90);
  },

  getTelemetry() {
    const mode = this.params.labMode;
    if (mode === 'lever') {
      const info = this._leverInfo();
      return { metrics: [
        { label: 'Lever Class', value: info.cls, color: 'text-amber-400' },
        { label: 'Mech. Adv. MA', value: `${info.ma.toFixed(2)}`, color: 'text-emerald-400' },
        { label: 'Effort Arm d_E', value: `${info.dE.toFixed(2)}`, color: 'text-sky-400' },
        { label: 'Load Arm d_L', value: `${info.dL.toFixed(2)}`, color: 'text-rose-400' },
      ], charts: [] };
    }
    if (mode === 'pulley') {
      const n = Math.max(1, Math.min(6, Math.round(Number(this.params.pulleyCount) || 4)));
      const eff = Math.max(0.55, 1 - Number(this.params.frictionMu) * 1.4);
      return { metrics: [
        { label: 'Velocity Ratio', value: `${n}`, color: 'text-sky-400' },
        { label: 'Mech. Adv. MA', value: `${(n * eff).toFixed(2)}`, color: 'text-emerald-400' },
        { label: 'Efficiency η', value: `${(eff * 100).toFixed(0)}%`, color: 'text-amber-400' },
        { label: 'Actual Effort', value: `${(120 / (n * eff)).toFixed(1)} N`, color: 'text-rose-400' },
      ], charts: [] };
    }
    const th = (Number(this.params.workAngleDeg) * Math.PI) / 180;
    const W = (Number(this.params.workForceN) || 50) * 5 * Math.cos(th);
    return {
      metrics: [
        { label: 'Total Energy E₀', value: `${this.E0.toFixed(1)} J`, color: 'text-amber-400' },
        { label: 'Work W (s=5m)', value: `${W.toFixed(0)} J`, color: W >= 0 ? 'text-emerald-400' : 'text-rose-400' },
        { label: 'Skater Speed', value: `${Math.abs(this.skaterV * 4.5).toFixed(2)} m/s`, color: 'text-sky-400' },
        { label: 'Friction μ', value: `${Number(this.params.frictionMu).toFixed(2)}`, color: 'text-rose-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
