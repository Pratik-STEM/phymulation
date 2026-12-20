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
    this.electrons = Array.from({ length: 84 }, () => ({ x: Math.random(), y: Math.random(), vy: (Math.random() - 0.5) * 0.45 }));
    this.ions = [];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 9; c++) {
        this.ions.push({ bx: (c + 0.5) / 9, by: (r + 0.5) / 4, ph: Math.random() * Math.PI * 2 });
      }
    }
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
    const drift = 0.24 * (300 / T);
    for (const e of this.electrons) {
      e.x = (e.x + drift * cDt) % 1;
      e.y = (e.y + e.vy * cDt * (T / 260) + 1) % 1;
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
    const w = this.stage.width || 900;
    const h = this.stage.height || 540;

    if (this.params.mode === 'rc') {
      const tau = Number(this.params.rcTau) || 2;
      const pts = [];
      for (let t = 0; t <= 12; t += 0.2) pts.push({ x: t, y: rcChargeFraction(t, tau, 1) * 100 });
      const tCur = (this.simTime * 1.4) % 12;
      const qCur = rcChargeFraction(tCur, tau, 1) * 100;

      // Animated charging capacitor gauge on left
      const cx = w * 0.14, cy = h * 0.54;
      ctx.fillStyle = '#1e293b'; ctx.fillRect(cx - 32, cy - 64, 64, 128);
      ctx.fillStyle = '#34d399';
      const fh = (qCur / 100) * 120;
      ctx.fillRect(cx - 28, cy + 60 - fh, 56, fh);
      ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2; ctx.strokeRect(cx - 32, cy - 64, 64, 128);
      ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 12px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`Q = ${qCur.toFixed(0)}%`, cx, cy + 86);

      drawLivePlot(ctx, { x: w * 0.26, y: 60, w: w * 0.7, h: h - 108 }, {
        title: `RC Charging q(t)/Cε  (τ = RC = ${tau.toFixed(1)} s · 63.2% at t = τ)`,
        xLabel: 't (s)',
        yLabel: '%',
        data: pts,
        marker: { x: tCur, y: qCur, color: '#fde047', label: `${qCur.toFixed(0)}%` },
        xMin: 0,
        xMax: 12,
        yMin: 0,
        yMax: 110,
        color: '#34d399',
        shadeToZero: true,
        shadeColor: 'rgba(52,211,153,0.16)',
      });
      this.stage.endFrame();
      return;
    }

    if (this.params.mode === 'cell') {
      const r = Number(this.params.internalR) || 2;
      const pts = [];
      for (let RL = 0.2; RL <= 12; RL += 0.2) pts.push({ x: RL, y: (144 * RL) / Math.pow(RL + r, 2) });
      const pMax = 144 / (4 * r);
      const sweepR = 0.5 + ((this.simTime * 1.6) % 11.5);
      const sweepP = (144 * sweepR) / Math.pow(sweepR + r, 2);
      drawLivePlot(ctx, { x: 36, y: 60, w: w - 72, h: h - 108 }, {
        title: `Load Power P(R_L) · Peak ${pMax.toFixed(1)} W at R_L = r = ${r.toFixed(1)} Ω`,
        xLabel: 'R_L (Ω)',
        yLabel: 'W',
        data: pts,
        marker: { x: sweepR, y: sweepP, color: Math.abs(sweepR - r) < 0.4 ? '#34d399' : '#fde047', label: `${sweepP.toFixed(1)}W` },
        xMin: 0,
        xMax: 12,
        yMin: 0,
        yMax: pMax * 1.22,
        color: '#fbbf24',
        shadeToZero: true,
        shadeColor: 'rgba(251,191,36,0.14)',
      });
      this.stage.endFrame();
      return;
    }

    if (this.params.mode === 'drude') {
      const T = Number(this.params.tempK) || 300;
      const bx = 48, by = 88, bw = w - 96, bh = h - 156;
      ctx.fillStyle = 'rgba(15,23,42,0.55)'; ctx.strokeStyle = 'rgba(203,213,225,0.35)';
      ctx.fillRect(bx, by, bw, bh); ctx.strokeRect(bx, by, bw, bh);

      // Vibrating metallic lattice ions
      const vibAmp = 2 + (T / 800) * 10;
      for (const ion of this.ions) {
        const ix = bx + ion.bx * bw + Math.sin(this.simTime * (4 + T / 80) + ion.ph) * vibAmp;
        const iy = by + ion.by * bh + Math.cos(this.simTime * (3.5 + T / 85) + ion.ph) * vibAmp;
        ctx.fillStyle = 'rgba(244,63,94,0.38)';
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(ix, iy, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 10px ui-monospace, monospace'; ctx.textAlign = 'center';
        ctx.fillText('+', ix, iy + 3);
      }

      // Drifting free electrons opposite to E-field
      for (const e of this.electrons) {
        const ex = bx + 6 + e.x * (bw - 12);
        const ey = by + 6 + e.y * (bh - 12);
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.arc(ex, ey, 3.8, 0, Math.PI * 2); ctx.fill();
      }
      drawArrow2D(ctx, w * 0.72, 56, w * 0.28, 56, '#f43f5e', 3, 'E-field');
      ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 13px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`Temp T = ${T} K · Higher lattice vibration shrinks τ → lower drift speed v_d!`, w / 2, h - 32);
      this.stage.endFrame();
      return;
    }

    // Mode C: 100 cm Meter Bridge with animated galvanometer needle & bridge current dots
    const l = Number(this.params.jockeyCm) || 40;
    const nullL = this._bridgeNullCm();
    const diff = l - nullL;
    const balanced = Math.abs(diff) < 1.5;
    const wx0 = 64, wx1 = w - 64, wy = h * 0.72;

    // Upper arms with R & S boxes
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(wx0, wy); ctx.lineTo(wx0, h * 0.34); ctx.lineTo(wx1, h * 0.34); ctx.lineTo(wx1, wy);
    ctx.stroke();

    const drawBox = (bx, by, lbl) => {
      ctx.fillStyle = '#1e293b'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(bx - 42, by - 20, 84, 40, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 12px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(lbl, bx, by + 4);
    };
    drawBox(wx0 + (wx1 - wx0) * 0.25, h * 0.34, `R = ${this.params.resR} Ω`);
    drawBox(wx0 + (wx1 - wx0) * 0.75, h * 0.34, `S = ${this.params.resS} Ω`);

    // Galvanometer dial at center junction
    const gx = w / 2, gy = h * 0.52;
    const jx = wx0 + (l / 100) * (wx1 - wx0);
    ctx.strokeStyle = balanced ? '#34d399' : '#fbbf24'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(gx, h * 0.34); ctx.lineTo(gx, gy - 26); ctx.moveTo(gx, gy + 26); ctx.lineTo(jx, wy - 36); ctx.stroke();

    // Animated unbalanced bridge current dots
    if (!balanced) {
      for (let i = 0; i < 4; i++) {
        const u = ((this.simTime * (diff > 0 ? 0.9 : -0.9) + i * 0.25) % 1 + 1) % 1;
        const px = gx + u * (jx - gx);
        const py = gy + 26 + u * (wy - 36 - (gy + 26));
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath(); ctx.arc(px, py, 3.2, 0, Math.PI * 2); ctx.fill();
      }
    }

    ctx.fillStyle = '#0f172a'; ctx.strokeStyle = balanced ? '#34d399' : '#fbbf24'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(gx, gy, 30, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    const nAng = -Math.PI / 2 + Math.max(-0.9, Math.min(0.9, diff * 0.035));
    ctx.strokeStyle = balanced ? '#34d399' : '#f43f5e'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(gx, gy + 6); ctx.lineTo(gx + Math.cos(nAng) * 22, gy + Math.sin(nAng) * 22); ctx.stroke();
    ctx.fillStyle = '#cbd5e1'; ctx.font = 'bold 10px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText('G', gx, gy + 20);

    // Resistance wire + ruler ticks
    ctx.strokeStyle = '#d97706'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(wx0, wy); ctx.lineTo(wx1, wy); ctx.stroke();
    ctx.fillStyle = '#94a3b8'; ctx.font = '10px ui-monospace, monospace';
    for (let cm = 0; cm <= 100; cm += 10) {
      const tx = wx0 + (cm / 100) * (wx1 - wx0);
      ctx.fillText(String(cm), tx, wy + 22);
    }

    // Jockey triangle
    ctx.fillStyle = balanced ? '#34d399' : '#fbbf24';
    ctx.beginPath(); ctx.moveTo(jx, wy - 5); ctx.lineTo(jx - 12, wy - 36); ctx.lineTo(jx + 12, wy - 36); ctx.closePath(); ctx.fill();

    ctx.fillStyle = balanced ? '#34d399' : '#e2e8f0';
    ctx.font = 'bold 15px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(
      balanced ? `NULL BALANCED! l = ${l} cm · R/S = l/(100−l)` : `Galvanometer Deflected (Null at ${nullL.toFixed(1)} cm · Slide Jockey!)`,
      w / 2, 54,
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
