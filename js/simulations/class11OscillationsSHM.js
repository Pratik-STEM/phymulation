import * as THREE from 'three';
import { ViewportCanvas2D, drawArrow2D } from '../core/threeHelpers.js';
import { rk4Step } from '../utils/rk4Solver.js';
import { drawLivePlot } from '../utils/livePlotter.js';

export const class11OscillationsSHMModule = {
  id: 'class11-oscillations-shm',
  title: 'Oscillations, SHM & Phase Space',
  category: 'Classical Mechanics',
  tags: ['Class 11', 'Ch 13', 'SHM', 'Phasor', 'Phase Portrait', 'Damping', 'Resonance'],
  integratorLabel: 'RK4 Damped/Forced Oscillator',
  description:
    'Four-pane SHM laboratory: rotating Phasor projection onto spring-mass motion, x(t) & v(t) waveforms, live (x, v) Phase-Space Portrait (ellipse → inward spiral), and Damped/Forced Resonance amplitude curve A(ω_d).',
  physicalIntuition:
    'Simple harmonic motion traces a closed ellipse in (x, v) phase space because energy swaps cleanly between K and U. Adding damping spirals the trajectory toward the origin; driving near natural frequency ω₀ triggers dramatic resonance amplification.',
  derivationSummary:
    'Integrates m·ẍ + b·ẋ + k·x = F₀ cos(ω_d t) via rk4Step(). Computes damping ratio ζ = b/(2√mk) and steady-state amplitude A(ω_d) = (F₀/m) / √((ω₀²−ω_d²)² + (bω_d/m)²).',
  equations: [
    {
      name: 'Damped Driven Harmonic Oscillator',
      latex: String.raw`m\ddot{x} + b\dot{x} + kx = F_0\cos(\omega_d t), \qquad \zeta = \frac{b}{2\sqrt{mk}}`,
      legend: [
        { symbol: String.raw`\zeta`, meaning: 'Underdamped (<1), Critically Damped (=1), Overdamped (>1)', units: '—' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Lab Mode',
      type: 'select',
      default: 'shm',
      onChangeReset: true,
      options: [
        { value: 'shm', label: 'Mode A — SHM Phasor & Phase Portrait' },
        { value: 'damped', label: 'Mode B — Damped Decay (ζ)' },
        { value: 'resonance', label: 'Mode C — Forced Resonance A(ω_d)' },
      ],
    },
    { key: 'springK', label: 'Spring Constant k', type: 'range', default: 16, min: 4, max: 40, step: 1, unit: 'N/m' },
    { key: 'massKg', label: 'Mass m', type: 'range', default: 1.0, min: 0.5, max: 4.0, step: 0.1, unit: 'kg' },
    { key: 'dampingB', label: 'Damping b', type: 'range', default: 0.0, min: 0.0, max: 14.0, step: 0.2, unit: 'N·s/m' },
    { key: 'driveOmega', label: 'Drive Freq ω_d', type: 'range', default: 4.0, min: 0.5, max: 10.0, step: 0.2, unit: 'rad/s', group: 'resonance' },
  ],
  presets: [
    { name: 'Pure SHM Ellipse', values: { mode: 'shm', springK: 16, massKg: 1.0, dampingB: 0.0 } },
    { name: 'Underdamped Spiral', values: { mode: 'damped', springK: 16, massKg: 1.0, dampingB: 1.2 } },
    { name: 'Critically Damped (ζ=1)', values: { mode: 'damped', springK: 16, massKg: 1.0, dampingB: 8.0 } },
    { name: 'Resonance Peak (ω_d=ω₀)', values: { mode: 'resonance', springK: 16, massKg: 1.0, dampingB: 0.8, driveOmega: 4.0 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.reset();
  },

  reset() {
    this.simTime = 0;
    this.x = 2.0;
    this.v = 0;
    this.xHist = [];
    this.phaseHist = [];
    this._render2D();
  },

  step(dt) {
    const cDt = Math.min(dt, 0.05);
    const m = Math.max(0.2, Number(this.params.massKg) || 1);
    const k = Number(this.params.springK) || 16;
    const b = this.params.mode === 'shm' ? 0 : Number(this.params.dampingB) || 0;
    const F0 = this.params.mode === 'resonance' ? 8.0 : 0.0;
    const wd = Number(this.params.driveOmega) || 4.0;
    const next = rk4Step([this.x, this.v], this.simTime, cDt, (s, t) => [s[1], (F0 * Math.cos(wd * t) - b * s[1] - k * s[0]) / m]);
    this.x = next[0];
    this.v = next[1];
    this.simTime += cDt;
    this.xHist.push({ x: this.simTime, y: this.x });
    this.phaseHist.push({ x: this.x, y: this.v });
    if (this.xHist.length > 260) {
      this.xHist.shift();
      this.phaseHist.shift();
    }
    this._render2D();
  },

  _stats() {
    const m = Math.max(0.2, Number(this.params.massKg) || 1);
    const k = Number(this.params.springK) || 16;
    const b = Number(this.params.dampingB) || 0;
    const w0 = Math.sqrt(k / m);
    const zeta = b / (2 * Math.sqrt(m * k));
    return { w0, zeta, regime: zeta < 0.02 ? 'SHM' : zeta < 0.98 ? 'Underdamped' : zeta <= 1.05 ? 'Critical' : 'Overdamped' };
  },

  _drawSpring(ctx, x0, y0, x1, y1, coils, amp) {
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    const len = x1 - x0;
    for (let i = 1; i < coils * 2; i++) {
      const f = i / (coils * 2);
      const px = x0 + len * f;
      const py = y0 + (i % 2 === 0 ? -amp : amp);
      ctx.lineTo(px, py);
    }
    ctx.lineTo(x1, y1);
    ctx.stroke();
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900;
    const h = this.stage.height || 540;
    const st = this._stats();

    if (this.params.mode === 'resonance') {
      const m = Math.max(0.2, Number(this.params.massKg) || 1);
      const b = Math.max(0.25, Number(this.params.dampingB) || 0.8);
      const wdCur = Number(this.params.driveOmega) || 4.0;
      const pts = [];
      let maxA = 1;
      for (let wd = 0.5; wd <= 10; wd += 0.15) {
        const A = 8 / m / Math.hypot(st.w0 * st.w0 - wd * wd, (b * wd) / m);
        pts.push({ x: wd, y: A });
        if (A > maxA) maxA = A;
      }
      const curA = 8 / m / Math.hypot(st.w0 * st.w0 - wdCur * wdCur, (b * wdCur) / m);

      // Top strip: Live driven mass-spring reacting to ω_d!
      const sy = 88;
      const wallX = 72;
      const eqX = w * 0.48;
      const bobX = Math.max(150, Math.min(w - 100, eqX + Math.sin(this.simTime * wdCur) * Math.min(120, (curA / maxA) * 120)));
      ctx.fillStyle = '#475569'; ctx.fillRect(wallX - 10, sy - 28, 10, 56);
      this._drawSpring(ctx, wallX, sy, bobX - 20, sy, 9, 10);
      ctx.fillStyle = Math.abs(wdCur - st.w0) < 0.35 ? '#fde047' : '#38bdf8';
      ctx.beginPath(); ctx.roundRect(bobX - 20, sy - 20, 40, 40, 6); ctx.fill();
      ctx.fillStyle = '#0f172a'; ctx.font = 'bold 11px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText('m', bobX, sy + 4);
      const drvForce = Math.cos(this.simTime * wdCur) * 44;
      drawArrow2D(ctx, bobX, sy - 30, bobX + drvForce, sy - 30, '#f43f5e', 2.4, 'F₀cos(ω_dt)');

      drawLivePlot(ctx, { x: 36, y: 148, w: w - 72, h: h - 186 }, {
        title: `Resonance Curve A(ω_d) · Natural ω₀ = ${st.w0.toFixed(2)} rad/s · Drive ω_d = ${wdCur.toFixed(1)} rad/s`,
        xLabel: 'ω_d (rad/s)',
        yLabel: 'A (m)',
        data: pts,
        marker: { x: wdCur, y: curA, color: '#fde047', label: `A=${curA.toFixed(2)}m` },
        xMin: 0.5,
        xMax: 10,
        yMin: 0,
        yMax: maxA * 1.18,
        color: '#fbbf24',
        shadeToZero: true,
        shadeColor: 'rgba(251,191,36,0.16)',
      });
      this.stage.endFrame();
      return;
    }

    // Top animated strip: Rotating Phasor + live oscillating spring-mass!
    const topH = 148;
    const eqX = w * 0.62;
    const ampPx = Math.min(130, w * 0.16);
    const bobX = eqX + (this.x / 2.6) * ampPx;
    const sy = 86;

    // Phasor circle on top-left
    const phX = w * 0.17, phY = 86, phR = 46;
    ctx.strokeStyle = 'rgba(148,163,184,0.3)';
    ctx.beginPath(); ctx.arc(phX, phY, phR, 0, Math.PI * 2); ctx.stroke();
    const ang = this.simTime * st.w0;
    const px = phX + Math.cos(ang) * phR;
    const py = phY - Math.sin(ang) * phR;
    drawArrow2D(ctx, phX, phY, px, py, '#fbbf24', 2.4, 'A');
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.arc(px, phY, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(56,189,248,0.4)'; ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, phY); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#94a3b8'; ctx.font = '10px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText('SHM Phasor', phX, phY + phR + 14);

    // Horizontal spring-mass
    const wallX = w * 0.34;
    ctx.fillStyle = '#475569'; ctx.fillRect(wallX - 10, sy - 26, 10, 52);
    ctx.strokeStyle = 'rgba(148,163,184,0.22)'; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(eqX, sy - 34); ctx.lineTo(eqX, sy + 34); ctx.stroke(); ctx.setLineDash([]);
    this._drawSpring(ctx, wallX, sy, bobX - 18, sy, 9, 10);
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.roundRect(bobX - 18, sy - 18, 36, 36, 6); ctx.fill();
    ctx.fillStyle = '#0f172a'; ctx.font = 'bold 11px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText('m', bobX, sy + 4);
    drawArrow2D(ctx, bobX, sy - 26, bobX + this.v * 7, sy - 26, '#34d399', 2, 'v');

    // Bottom split plots: x(t) + (x, v) Phase Portrait with glowing marker
    drawLivePlot(ctx, { x: 28, y: topH + 8, w: w * 0.48 - 32, h: h - topH - 36 }, {
      title: `x(t) Waveform (${st.regime} · ζ=${st.zeta.toFixed(2)})`,
      data: this.xHist,
      marker: { x: this.simTime, y: this.x, color: '#fde047' },
      xMin: Math.max(0, this.simTime - 6),
      xMax: Math.max(6, this.simTime),
      yMin: -3.2,
      yMax: 3.2,
      color: '#38bdf8',
    });
    drawLivePlot(ctx, { x: w * 0.5 + 8, y: topH + 8, w: w * 0.48 - 32, h: h - topH - 36 }, {
      title: 'Phase Space Portrait (x, v)',
      xLabel: 'x (m)',
      yLabel: 'v',
      data: this.phaseHist,
      marker: { x: this.x, y: this.v, color: '#fde047' },
      xMin: -3.2,
      xMax: 3.2,
      yMin: -12,
      yMax: 12,
      color: '#34d399',
    });
    this.stage.endFrame();
  },

  getTelemetry() {
    const st = this._stats();
    return {
      metrics: [
        { label: 'Natural ω₀', value: `${st.w0.toFixed(2)} rad/s`, color: 'text-amber-400' },
        { label: 'Damping ζ', value: `${st.zeta.toFixed(2)}`, color: 'text-rose-400' },
        { label: 'Regime', value: st.regime, color: 'text-emerald-400' },
        { label: 'Position x', value: `${this.x.toFixed(2)} m`, color: 'text-sky-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
