import * as THREE from 'three';
import { ViewportCanvas2D, drawArrow2D } from '../core/threeHelpers.js';
import { substepLoop } from '../core/integrators.js';
import { drawLivePlot } from '../core/livePlotter.js';

export const class9MeasurementsPendulumModule = {
  id: 'class9-measurements-pendulum',
  title: 'Measurements & Simple Pendulum',
  category: 'Classical Mechanics',
  tags: ['Class 9', 'ICSE', 'Vernier Callipers', 'Screw Gauge', 'Simple Pendulum', 'Measurement'],
  integratorLabel: 'RK4 Nonlinear Pendulum ODE',
  description:
    'Read Vernier Callipers & Micrometer Screw Gauge scales (with zero-error correction) and run a nonlinear RK4 Simple Pendulum plotting T² vs. L to verify T = 2π√(L/g).',
  physicalIntuition:
    'Vernier and micrometer scales subdivide a millimeter using differential division spacing so you read down to 0.1 mm or 0.01 mm. A simple pendulum obeys T² ∝ L strictly for small angles; pushing initial angle past 45° visibly slows the period relative to the linear approximation.',
  derivationSummary:
    'Vernier total reading = MSR + (VSR × LC) − ZeroError. Pendulum integrates θ̈ = −(g/L) sin θ via RK4 and overlays measured T²(L) against the exact linear small-angle line T² = (4π²/g) L.',
  equations: [
    {
      name: 'Vernier / Screw Gauge & Simple Pendulum',
      latex: String.raw`\text{Reading} = \text{MSR} + (\text{VSR}\cdot\text{LC}) - e_0, \qquad T = 2\pi\sqrt{\frac{L}{g}} \;\;(\theta \ll 1)`,
      legend: [
        { symbol: 'LC', meaning: 'Least Count (0.1 mm Vernier, 0.01 mm Screw Gauge)', units: 'mm' },
        { symbol: String.raw`T^2 \propto L`, meaning: 'Linear slope equals 4π²/g ≈ 4.02 s²/m on Earth', units: 's²' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Instrument / Lab',
      type: 'select',
      default: 'pendulum',
      options: [
        { value: 'pendulum', label: 'Simple Pendulum (T² vs L Plot)' },
        { value: 'vernier', label: 'Vernier Callipers (LC = 0.1 mm)' },
        { value: 'screw', label: 'Screw Gauge (LC = 0.01 mm)' },
      ],
    },
    { key: 'lengthM', label: 'Pendulum Length L', type: 'range', default: 1.0, min: 0.25, max: 2.5, step: 0.05, unit: 'm', group: 'pendulum', onChangeReset: true },
    { key: 'initAngleDeg', label: 'Initial Angle θ₀', type: 'range', default: 18, min: 5, max: 75, step: 1, unit: '°', group: 'pendulum', onChangeReset: true },
    { key: 'jawReadingMm', label: 'Object Size (mm)', type: 'range', default: 18.4, min: 0, max: 45, step: 0.1, unit: 'mm', group: 'vernier' },
    { key: 'screwReadingMm', label: 'Wire Diameter (mm)', type: 'range', default: 3.47, min: 0, max: 12, step: 0.01, unit: 'mm', group: 'screw' },
    { key: 'zeroErrorMm', label: 'Zero Error e₀', type: 'range', default: 0.0, min: -0.3, max: 0.3, step: 0.02, unit: 'mm' },
  ],
  presets: [
    { name: 'Small Angle 1 m Pendulum', values: { mode: 'pendulum', lengthM: 1.0, initAngleDeg: 15 } },
    { name: 'Large Nonlinear Swing (70°)', values: { mode: 'pendulum', lengthM: 1.0, initAngleDeg: 70 } },
    { name: 'Vernier +0.1mm Zero Error', values: { mode: 'vernier', jawReadingMm: 22.6, zeroErrorMm: 0.1 } },
    { name: 'Screw Gauge Thin Wire', values: { mode: 'screw', screwReadingMm: 2.38, zeroErrorMm: 0.02 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.simTime = 0;
    this.animRead = 18.4;
    this.stage = new ViewportCanvas2D({ interactive: true });
    this.reset();
  },

  reset() {
    this.simTime = 0;
    this.theta = ((Number(this.params.initAngleDeg) || 18) * Math.PI) / 180;
    this.omega = 0;
    this.trail = [];
    this.periodPts = [];
    for (let L = 0.25; L <= 2.5; L += 0.25) {
      const T = 2 * Math.PI * Math.sqrt(L / 9.81);
      this.periodPts.push({ x: L, y: T * T });
    }
    this._render2D();
  },

  perturb() {
    this.omega += 1.2;
  },

  step(dt) {
    const clampedDt = Math.min(dt, 0.05);
    const L = Math.max(0.2, Number(this.params.lengthM) || 1.0);
    if (this.params.mode === 'pendulum') {
      substepLoop(clampedDt, 0.004, (subDt) => {
        const deriv = (th) => -(9.81 / L) * Math.sin(th);
        const k1x = this.omega, k1v = deriv(this.theta);
        const k2x = this.omega + 0.5 * subDt * k1v, k2v = deriv(this.theta + 0.5 * subDt * k1x);
        const k3x = this.omega + 0.5 * subDt * k2v, k3v = deriv(this.theta + 0.5 * subDt * k2x);
        const k4x = this.omega + subDt * k3v, k4v = deriv(this.theta + subDt * k3x);
        this.theta += (subDt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
        this.omega += (subDt / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
        this.simTime += subDt;
      });
      this.trail.push(this.theta);
      if (this.trail.length > 42) this.trail.shift();
    } else {
      this.simTime += clampedDt;
      const target = this.params.mode === 'screw' ? Number(this.params.screwReadingMm) : Number(this.params.jawReadingMm);
      this.animRead += (target - this.animRead) * Math.min(1, clampedDt * 6);
    }
    this._render2D();
  },

  _periodExact() {
    const L = Math.max(0.2, Number(this.params.lengthM) || 1.0);
    const th0 = ((Number(this.params.initAngleDeg) || 18) * Math.PI) / 180;
    const T0 = 2 * Math.PI * Math.sqrt(L / 9.81);
    return T0 * (1 + (1 / 16) * th0 * th0 + (11 / 3072) * Math.pow(th0, 4));
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900;
    const h = this.stage.height || 540;

    if (this.params.mode === 'pendulum') {
      const L = Math.max(0.2, Number(this.params.lengthM) || 1.0);
      const px = w * 0.25, py = 74;
      const lenPx = Math.min(h * 0.65, 90 + L * 115);

      // Swing arc trail
      ctx.strokeStyle = 'rgba(251,191,36,0.28)'; ctx.lineWidth = 3;
      if (this.trail.length > 1) {
        ctx.beginPath();
        this.trail.forEach((th, i) => {
          const tx = px + Math.sin(th) * lenPx, ty = py + Math.cos(th) * lenPx;
          if (i === 0) ctx.moveTo(tx, ty); else ctx.lineTo(tx, ty);
        });
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(148,163,184,0.22)'; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py + lenPx + 18); ctx.stroke(); ctx.setLineDash([]);

      const bx = px + Math.sin(this.theta) * lenPx;
      const by = py + Math.cos(this.theta) * lenPx;
      ctx.strokeStyle = 'rgba(203,213,225,0.75)'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(bx, by); ctx.stroke();
      const vx = Math.cos(this.theta) * this.omega * lenPx * 0.14;
      const vy = -Math.sin(this.theta) * this.omega * lenPx * 0.14;
      drawArrow2D(ctx, bx, by, bx + vx, by + vy, '#34d399', 2.2);
      ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(bx, by, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#94a3b8'; ctx.fillRect(px - 42, py - 8, 84, 8);

      const T = this._periodExact();
      drawLivePlot(ctx, { x: w * 0.49, y: 58, w: w * 0.46, h: h - 110 }, {
        title: `T² vs L (T = ${T.toFixed(2)} s · T² = ${(T * T).toFixed(2)} s²)`,
        xLabel: 'L (m)',
        yLabel: 's²',
        data: this.periodPts,
        marker: { x: L, y: T * T, color: '#fde047', label: `L=${L.toFixed(2)}` },
        xMin: 0, xMax: 2.6, yMin: 0, yMax: 11.2,
        color: '#34d399',
      });
      this.stage.endFrame();
      return;
    }

    const isScrew = this.params.mode === 'screw';
    const raw = isScrew ? Number(this.params.screwReadingMm) : Number(this.params.jawReadingMm);
    const e0 = Number(this.params.zeroErrorMm) || 0;
    const corrected = raw - e0;
    const msr = isScrew ? Math.floor(raw * 2) / 2 : Math.floor(raw);
    const vsr = isScrew ? Math.round((raw - msr) / 0.01) : Math.round((raw - msr) / 0.1);
    const maxS = isScrew ? 12 : 45;

    ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 16px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(isScrew ? 'MICROMETER SCREW GAUGE (LC = 0.01 mm)' : 'VERNIER CALLIPERS (LC = 0.1 mm)', w / 2, 54);

    const sx0 = 72, sw = w - 144, sy = h * 0.36;
    ctx.fillStyle = '#1e293b'; ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(sx0, sy - 24, sw, 48, 4); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#cbd5e1';
    for (let i = 0; i <= 40; i++) {
      const x = sx0 + (i / 40) * sw;
      ctx.beginPath(); ctx.moveTo(x, sy - 24); ctx.lineTo(x, sy - (i % 5 === 0 ? 4 : 12)); ctx.stroke();
      if (i % 5 === 0) {
        ctx.fillStyle = '#cbd5e1'; ctx.font = '10px ui-monospace, monospace';
        ctx.fillText(`${Math.round((i / 40) * maxS)}`, x, sy + 16);
      }
    }
    const markerX = sx0 + (Math.max(0, Math.min(maxS, this.animRead)) / maxS) * sw;
    // Fixed jaw + measured cylinder + animated sliding jaw
    ctx.fillStyle = '#475569'; ctx.fillRect(sx0 - 12, sy - 24, 14, 96);
    ctx.fillStyle = '#d97706'; ctx.fillRect(sx0 + 2, sy + 32, Math.max(8, markerX - sx0 - 2), 28);
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(markerX - 2, sy - 38, 18, 108);

    // Highlighted coinciding division pulse inside readout card
    const glow = 0.7 + Math.sin(this.simTime * 4) * 0.3;
    ctx.fillStyle = 'rgba(15,23,42,0.88)';
    ctx.strokeStyle = `rgba(52,211,153,${glow})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(w / 2 - 220, h * 0.62, 440, 108, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#34d399'; ctx.font = 'bold 16px ui-monospace, monospace';
    ctx.fillText(`MSR = ${msr.toFixed(isScrew ? 1 : 0)} mm · VSR = ${vsr} · e₀ = ${e0.toFixed(2)} mm`, w / 2, h * 0.62 + 40);
    ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 22px ui-monospace, monospace';
    ctx.fillText(`Corrected = ${corrected.toFixed(isScrew ? 2 : 1)} mm`, w / 2, h * 0.62 + 80);

    this.stage.endFrame();
  },

  getTelemetry() {
    if (this.params.mode === 'pendulum') {
      const T = this._periodExact();
      return { metrics: [
        { label: 'Length L', value: `${Number(this.params.lengthM).toFixed(2)} m`, color: 'text-sky-400' },
        { label: 'Period T', value: `${T.toFixed(3)} s`, color: 'text-emerald-400' },
        { label: 'T²', value: `${(T * T).toFixed(2)} s²`, color: 'text-amber-400' },
        { label: 'Slope 4π²/g', value: '4.02 s²/m', color: 'text-cyan-400' },
      ], charts: [] };
    }
    const isScrew = this.params.mode === 'screw';
    const raw = isScrew ? Number(this.params.screwReadingMm) : Number(this.params.jawReadingMm);
    const e0 = Number(this.params.zeroErrorMm) || 0;
    return { metrics: [
      { label: 'Raw Reading', value: `${raw.toFixed(isScrew ? 2 : 1)} mm`, color: 'text-sky-400' },
      { label: 'Zero Error e₀', value: `${e0.toFixed(2)} mm`, color: 'text-rose-400' },
      { label: 'Corrected', value: `${(raw - e0).toFixed(isScrew ? 2 : 1)} mm`, color: 'text-emerald-400' },
      { label: 'Least Count', value: isScrew ? '0.01 mm' : '0.1 mm', color: 'text-amber-400' },
    ], charts: [] };
  },

  dispose() {
    this.stage?.dispose();
  },
};
