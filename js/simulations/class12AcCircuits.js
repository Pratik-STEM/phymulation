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
    const f = Number(this.params.driveFreqHz) || 50;
    const omega = 2 * Math.PI * f;
    return { ...lcrImpedance(R, L, C, omega), R, L, C, f, omega };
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
    const w = this.stage.width || 900;
    const h = this.stage.height || 540;
    const st = this._calc();
    const f0 = st.omega0 / (2 * Math.PI);

    if (this.params.mode === 'resonance') {
      const pts = [];
      let maxI = 0.5;
      for (let f = 15; f <= 150; f += 1.5) {
        const res = lcrImpedance(st.R, st.L, st.C, 2 * Math.PI * f);
        const I = 220 / res.Z;
        pts.push({ x: f, y: I });
        if (I > maxI) maxI = I;
      }
      // Subtle animated sweep ghost showing how close the drive freq is to resonance
      const curI = 220 / st.Z;
      const sweepF = 15 + ((this.simTime * 22) % 135);
      const sweepI = 220 / lcrImpedance(st.R, st.L, st.C, 2 * Math.PI * sweepF).Z;

      drawLivePlot(ctx, { x: 36, y: 58, w: w - 72, h: h - 122 }, {
        title: `Resonance I_rms(f) · f₀ = ${f0.toFixed(1)} Hz · Drive f = ${st.f.toFixed(0)} Hz · Q = ${st.Q.toFixed(2)}`,
        xLabel: 'f (Hz)',
        yLabel: 'I_rms (A)',
        data: pts,
        marker: { x: st.f, y: curI, color: Math.abs(st.f - f0) < 4 ? '#fde047' : '#38bdf8', label: `${curI.toFixed(1)}A` },
        xMin: 15,
        xMax: 150,
        yMin: 0,
        yMax: maxI * 1.18,
        color: '#34d399',
        shadeToZero: true,
        shadeColor: 'rgba(52,211,153,0.16)',
      });

      // Live LCR lamp brightness indicator bar at bottom
      const ratio = Math.min(1, curI / Math.max(0.1, 220 / st.R));
      const bw = w - 120;
      ctx.fillStyle = 'rgba(15,23,42,0.8)';
      ctx.beginPath(); ctx.roundRect(60, h - 48, bw, 20, 10); ctx.fill();
      ctx.fillStyle = ratio > 0.85 ? '#fde047' : '#34d399';
      ctx.beginPath(); ctx.roundRect(62, h - 46, Math.max(12, (bw - 4) * ratio), 16, 8); ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 11px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        ratio > 0.9 ? 'AT RESONANCE! X_L ≈ X_C → Maximum Current & Unity Power Factor' : `Current Ratio I/I_max = ${(ratio * 100).toFixed(0)}% · Probe @ ${sweepF.toFixed(0)} Hz (${sweepI.toFixed(1)} A)`,
        w / 2, h - 34,
      );
      this.stage.endFrame();
      return;
    }

    // Mode A: Rotating V_R, V_L, V_C, V_net phasors + synced v(t), i(t), p(t)
    const cx = w * 0.24;
    const cy = h * 0.5;
    const r = Math.min(110, w * 0.125, h * 0.24);

    // Reference circles
    ctx.strokeStyle = 'rgba(148,163,184,0.22)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(52,211,153,0.18)';
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.72, 0, Math.PI * 2); ctx.stroke();

    const ang = this.simTime * (1.5 + st.f / 65);
    const iAng = ang - st.phiRad;
    const maxRef = Math.max(st.Z, st.XL, st.XC, st.R, 1);
    const vrLen = Math.max(20, (st.R / maxRef) * r);
    const vlLen = Math.max(14, (st.XL / maxRef) * r * 0.95);
    const vcLen = Math.max(14, (st.XC / maxRef) * r * 0.95);

    // V_R (along I), V_L (+90°), V_C (-90°)
    drawArrow2D(ctx, cx, cy, cx + Math.cos(iAng) * vrLen, cy - Math.sin(iAng) * vrLen, '#34d399', 2.4, 'V_R');
    drawArrow2D(ctx, cx, cy, cx + Math.cos(iAng + Math.PI / 2) * vlLen, cy - Math.sin(iAng + Math.PI / 2) * vlLen, '#a78bfa', 2.0, 'V_L');
    drawArrow2D(ctx, cx, cy, cx + Math.cos(iAng - Math.PI / 2) * vcLen, cy - Math.sin(iAng - Math.PI / 2) * vcLen, '#f43f5e', 2.0, 'V_C');

    // Net V & I
    const vx = cx + Math.cos(ang) * r;
    const vy = cy - Math.sin(ang) * r;
    drawArrow2D(ctx, cx, cy, vx, vy, '#38bdf8', 3.2, 'V');
    const ix = cx + Math.cos(iAng) * (r * 0.72);
    const iy = cy - Math.sin(iAng) * (r * 0.72);
    drawArrow2D(ctx, cx, cy, ix, iy, '#fde047', 2.8, 'I');

    // Horizontal projection guide from V tip to waveform start
    ctx.strokeStyle = 'rgba(56,189,248,0.28)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(vx, vy); ctx.lineTo(w * 0.48, vy); ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 11px ui-monospace, monospace';
    ctx.textAlign = 'center';
    const phiDeg = (st.phiRad * 180) / Math.PI;
    ctx.fillText(`φ = ${phiDeg >= 0 ? '+' : ''}${phiDeg.toFixed(1)}° (${Math.abs(phiDeg) < 3 ? 'Resonant' : phiDeg > 0 ? 'I lags V' : 'I leads V'})`, cx, h - 54);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px ui-monospace, monospace';
    ctx.fillText(`X_L=${st.XL.toFixed(0)}Ω · X_C=${st.XC.toFixed(0)}Ω · cos φ=${st.cosPhi.toFixed(2)}`, cx, h - 34);

    // Synced v(t), i(t), and instantaneous power p(t)
    const iScale = Math.min(0.95, Math.max(0.2, st.R / Math.max(1, st.Z)));
    const ptsV = [];
    const ptsI = [];
    const ptsP = [];
    for (let k = 0; k <= 80; k++) {
      const t = k / 80;
      const vv = Math.sin(t * Math.PI * 4 - ang);
      const ii = iScale * Math.sin(t * Math.PI * 4 - iAng);
      ptsV.push({ x: t, y: vv });
      ptsI.push({ x: t, y: ii });
      ptsP.push({ x: t, y: vv * ii });
    }
    const pAvg = 0.5 * iScale * st.cosPhi;
    drawLivePlot(ctx, { x: w * 0.47, y: 58, w: w * 0.49, h: h - 104 }, {
      title: `v(t) blue · i(t) yellow · p(t) green  (Z = ${st.Z.toFixed(1)} Ω · I = ${(220 / st.Z).toFixed(2)} A)`,
      xLabel: 'cycles',
      yLabel: 'norm.',
      data: ptsV,
      secondarySeries: [
        { data: ptsI, color: '#fde047', lineWidth: 2.2 },
        { data: ptsP, color: 'rgba(52,211,153,0.75)', lineWidth: 1.5, dashed: true },
      ],
      marker: { x: 0, y: Math.sin(-ang), color: '#38bdf8' },
      xMin: 0,
      xMax: 1,
      yMin: -1.3,
      yMax: 1.3,
      color: '#38bdf8',
    });

    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 10px ui-monospace, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`P_avg = V·I·cos φ = ${(220 * (220 / st.Z) * st.cosPhi).toFixed(0)} W (norm ${pAvg.toFixed(2)})`, w * 0.96, h - 24);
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
