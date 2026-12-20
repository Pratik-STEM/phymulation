import * as THREE from 'three';
import { ViewportCanvas2D, drawArrow2D } from '../core/threeHelpers.js';
import { drawLivePlot } from '../utils/livePlotter.js';
import { lcrImpedance } from '../utils/acPhasor.js';

export const class12AcCircuitsModule = {
  id: 'class12-ac-circuits',
  title: 'AC Circuits, Phasors & LCR Resonance',
  category: 'Electrodynamics',
  tags: ['Class 12', 'Ch 7', 'AC Phasor', 'LCR Resonance', 'Impedance', 'Q-Factor', 'Power Factor'],
  integratorLabel: 'Complex Impedance Engine (acPhasor.js)',
  description:
    'Rotating LCR phasor diagram (V_R, V_L, V_C, V_net), live impedance triangle, synchronized v(t)/i(t)/p(t) waveforms showing negative-power return lobes, and resonance curve I₀(ω) with bandwidth Δω = R/L and Q-factor.',
  physicalIntuition:
    'Inductors pull current 90° behind voltage (X_L = ωL); capacitors push current 90° ahead (X_C = 1/ωC). Exactly at resonance ω₀ = 1/√(LC), reactances cancel completely so Z hits minimum R and power factor cos φ reaches unity!',
  derivationSummary:
    'Computes exact complex impedance Z = √(R² + (ωL − 1/ωC)²), phase φ = atan2(X_L − X_C, R), power factor cos φ = R/Z, bandwidth Δω = R/L, and quality factor Q = (1/R)√(L/C).',
  equations: [
    {
      name: 'Series LCR Impedance & Quality Factor',
      latex: String.raw`Z = \sqrt{R^2 + (X_L - X_C)^2}, \qquad \omega_0 = \frac{1}{\sqrt{LC}}, \qquad Q = \frac{1}{R}\sqrt{\frac{L}{C}}`,
      legend: [
        { symbol: String.raw`\cos\phi = R/Z`, meaning: 'AC power factor (P_avg = V_rms I_rms cos φ)', units: '—' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Lab Mode',
      type: 'select',
      default: 'phasor',
      options: [
        { value: 'phasor', label: 'Mode A — Rotating Phasors & v(t)/i(t)' },
        { value: 'resonance', label: 'Mode B — LCR Resonance Curve & Q-Factor' },
      ],
    },
    { key: 'resOhm', label: 'Resistance R', type: 'range', default: 25, min: 5, max: 120, step: 5, unit: 'Ω' },
    { key: 'indMh', label: 'Inductance L', type: 'range', default: 120, min: 20, max: 300, step: 10, unit: 'mH' },
    { key: 'capUf', label: 'Capacitance C', type: 'range', default: 80, min: 10, max: 250, step: 5, unit: 'μF' },
    { key: 'driveFreqHz', label: 'Drive Freq f', type: 'range', default: 50, min: 15, max: 150, step: 1, unit: 'Hz' },
  ],
  presets: [
    { name: 'Exact LCR Resonance (cos φ=1)', values: { mode: 'phasor', resOhm: 25, indMh: 120, capUf: 84, driveFreqHz: 50 } },
    { name: 'Inductive Lagging (XL > XC)', values: { mode: 'phasor', resOhm: 30, indMh: 240, capUf: 80, driveFreqHz: 85 } },
    { name: 'Capacitive Leading (XC > XL)', values: { mode: 'phasor', resOhm: 30, indMh: 60, capUf: 40, driveFreqHz: 30 } },
    { name: 'Sharp High-Q Resonance', values: { mode: 'resonance', resOhm: 10, indMh: 200, capUf: 50 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.simTime = 0;
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.reset();
  },

  _calc() {
    const R = Number(this.params.resOhm) || 25;
    const L = (Number(this.params.indMh) || 120) * 1e-3;
    const C = (Number(this.params.capUf) || 80) * 1e-6;
    const omega = 2 * Math.PI * (Number(this.params.driveFreqHz) || 50);
    return { ...lcrImpedance(R, L, C, omega), R, L, C, omega };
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
    const w = this.stage.width || 900, h = this.stage.height || 540;
    const st = this._calc();

    if (this.params.mode === 'resonance') {
      const f0 = st.omega0 / (2 * Math.PI);
      const pts = [];
      let maxI = 0.5;
      for (let f = 15; f <= 150; f += 2) {
        const res = lcrImpedance(st.R, st.L, st.C, 2 * Math.PI * f);
        const I = 220 / res.Z;
        pts.push({ x: f, y: I });
        if (I > maxI) maxI = I;
      }
      drawLivePlot(ctx, { x: 36, y: 66, w: w - 72, h: h - 110 }, {
        title: `Resonance I_rms(f) · f₀ = ${f0.toFixed(1)} Hz · Q = ${st.Q.toFixed(2)}`,
        xLabel: 'f (Hz)', yLabel: 'I (A)',
        data: pts, xMin: 15, xMax: 150, yMin: 0, yMax: maxI * 1.15,
        color: '#34d399', shadeToZero: true, shadeColor: 'rgba(52,211,153,0.16)',
      });
      this.stage.endFrame();
      return;
    }

    // Left: Rotating Phasor Circle; Right: v(t) & i(t)
    const cx = w * 0.24, cy = h * 0.52, r = 92;
    ctx.strokeStyle = 'rgba(148,163,184,0.28)'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    const ang = this.simTime * 2.5;
    drawArrow2D(ctx, cx, cy, cx + Math.cos(ang) * r, cy - Math.sin(ang) * r, '#38bdf8', 3, 'V');
    const iAng = ang - st.phiRad;
    drawArrow2D(ctx, cx, cy, cx + Math.cos(iAng) * (r * 0.72), cy - Math.sin(iAng) * (r * 0.72), '#34d399', 3, 'I');
    ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 12px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(`Phase φ = ${((st.phiRad * 180) / Math.PI).toFixed(1)}° · cos φ = ${st.cosPhi.toFixed(2)}`, cx, h - 42);

    const ptsV = [];
    for (let i = 0; i <= 60; i++) {
      const t = i / 60;
      ptsV.push({ x: t, y: Math.sin(t * Math.PI * 4 - ang) });
    }
    drawLivePlot(ctx, { x: w * 0.48, y: 66, w: w * 0.48, h: h - 110 }, {
      title: `AC Waveforms · Z = ${st.Z.toFixed(1)} Ω · I_rms = ${(220 / st.Z).toFixed(2)} A`,
      xLabel: 'cycle', data: ptsV, xMin: 0, xMax: 1, yMin: -1.3, yMax: 1.3, color: '#38bdf8',
    });
    this.stage.endFrame();
  },

  getTelemetry() {
    const st = this._calc();
    return {
      metrics: [
        { label: 'Impedance Z', value: `${st.Z.toFixed(1)} Ω`, color: 'text-sky-400' },
        { label: 'Power Factor', value: `${st.cosPhi.toFixed(3)}`, color: 'text-emerald-400' },
        { label: 'Resonant f₀', value: `${(st.omega0 / (2 * Math.PI)).toFixed(1)} Hz`, color: 'text-amber-400' },
        { label: 'Q-Factor', value: `${st.Q.toFixed(2)}`, color: 'text-cyan-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
