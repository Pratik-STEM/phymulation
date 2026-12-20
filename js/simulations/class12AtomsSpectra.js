import * as THREE from 'three';
import { ViewportCanvas2D } from '../core/threeHelpers.js';
import { wavelengthToRgb } from '../utils/intensityShader.js';

export const class12AtomsSpectraModule = {
  id: 'class12-atoms-spectra',
  title: 'Hydrogen Spectra & de Broglie Orbits',
  category: 'Quantum Mechanics',
  tags: ['Class 12', 'Ch 12', 'Bohr Model', 'Rydberg', 'Balmer', 'Lyman', 'Standing Wave'],
  integratorLabel: 'Exact Rydberg Transition Solver',
  description:
    'Click/choose Bohr transitions n_i → n_f across Lyman (UV), Balmer (Visible), and Paschen (IR) series stamping spectral wavelengths λ via Rydberg’s formula—plus de Broglie standing-wave quantization around circumference 2πr.',
  physicalIntuition:
    'Electrons can occupy only discrete orbits where circumference holds an exact integer number of de Broglie wavelengths (2πr = nλ). Non-integer waves cancel themselves destructively; jumping downward radiates a sharp photon line matching ΔE = 13.6(1/n_f² − 1/n_i²) eV.',
  derivationSummary:
    'Computes exact transition energy ΔE = 13.6(1/n_f² − 1/n_i²) eV, photon wavelength λ = 1240/ΔE nm, and orbital radius r_n = 0.529 n² Å.',
  equations: [
    {
      name: 'Rydberg Formula & de Broglie Quantization',
      latex: String.raw`\frac{1}{\lambda} = R\!\left(\frac{1}{n_f^2}-\frac{1}{n_i^2}\right), \qquad 2\pi r = n\lambda \iff L = \frac{nh}{2\pi}`,
      legend: [
        { symbol: 'n_i, n_f', meaning: 'Initial and final principal quantum numbers', units: '—' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Lab Mode',
      type: 'select',
      default: 'spectra',
      options: [
        { value: 'spectra', label: 'Mode A — Bohr Transitions & Line Spectra' },
        { value: 'standing', label: 'Mode B — de Broglie Standing Wave (2πr=nλ)' },
      ],
    },
    { key: 'nInit', label: 'Initial Level n_i', type: 'range', default: 4, min: 2, max: 6, step: 1, unit: '', group: 'spectra' },
    { key: 'nFinal', label: 'Final Level n_f', type: 'range', default: 2, min: 1, max: 5, step: 1, unit: '', group: 'spectra' },
    { key: 'waveN', label: 'Wave Cycles (2πr / λ)', type: 'range', default: 4.0, min: 1.5, max: 6.0, step: 0.1, unit: '', group: 'standing' },
  ],
  presets: [
    { name: 'Balmer H-α Red (3 → 2)', values: { mode: 'spectra', nInit: 3, nFinal: 2 } },
    { name: 'Balmer H-β Cyan (4 → 2)', values: { mode: 'spectra', nInit: 4, nFinal: 2 } },
    { name: 'Lyman UV Jump (2 → 1)', values: { mode: 'spectra', nInit: 2, nFinal: 1 } },
    { name: 'Quantized n = 4 Standing Wave', values: { mode: 'standing', waveN: 4.0 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.simTime = 0;
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.reset();
  },

  _calc() {
    const ni = Math.max(2, Math.round(Number(this.params.nInit) || 4));
    const nf = Math.min(ni - 1, Math.max(1, Math.round(Number(this.params.nFinal) || 2)));
    const dE = 13.6 * (1 / (nf * nf) - 1 / (ni * ni));
    const lamNm = 1240 / Math.max(0.01, dE);
    const series = nf === 1 ? 'Lyman (UV)' : nf === 2 ? 'Balmer (Visible)' : 'Paschen (IR)';
    return { ni, nf, dE, lamNm, series };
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
    const cx = w / 2, cy = h / 2;

    if (this.params.mode === 'standing') {
      const nW = Number(this.params.waveN) || 4;
      const isQuant = Math.abs(nW - Math.round(nW)) < 0.08;
      const R = 118;
      ctx.strokeStyle = 'rgba(148,163,184,0.22)'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = isQuant ? '#34d399' : '#f43f5e';
      ctx.lineWidth = isQuant ? 3 : 2;
      ctx.beginPath();
      for (let i = 0; i <= 160; i++) {
        const th = (i / 160) * Math.PI * 2;
        const rr = R + Math.sin(th * nW) * Math.cos(this.simTime * 5) * 18;
        if (i === 0) ctx.moveTo(cx + Math.cos(th) * rr, cy + Math.sin(th) * rr);
        else ctx.lineTo(cx + Math.cos(th) * rr, cy + Math.sin(th) * rr);
      }
      ctx.stroke();
      ctx.fillStyle = isQuant ? '#34d399' : '#f43f5e'; ctx.font = 'bold 16px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(isQuant ? `ALLOWED ORBIT! n = ${Math.round(nW)} (Constructive Standing Wave)` : `FORBIDDEN! n = ${nW.toFixed(1)} (Destructive Phase Mismatch)`, cx, 48);
      this.stage.endFrame();
      return;
    }

    const st = this._calc();
    const [r, g, b] = wavelengthToRgb(Math.max(380, Math.min(750, st.lamNm)));
    const col = st.nf === 2 ? `rgb(${r},${g},${b})` : st.nf === 1 ? '#a855f7' : '#ef4444';

    for (let n = 1; n <= 6; n++) {
      const rr = 28 + n * 28;
      ctx.strokeStyle = n === st.ni ? '#fbbf24' : n === st.nf ? '#34d399' : 'rgba(148,163,184,0.22)';
      ctx.lineWidth = n === st.ni || n === st.nf ? 2.6 : 1.2;
      ctx.beginPath(); ctx.arc(cx, cy + 12, rr, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = col; ctx.font = 'bold 16px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(`${st.ni} → ${st.nf}  (${st.series})  ·  ΔE = ${st.dE.toFixed(2)} eV  ·  λ = ${st.lamNm.toFixed(1)} nm`, cx, 46);
    this.stage.endFrame();
  },

  getTelemetry() {
    const st = this._calc();
    return {
      metrics: [
        { label: 'Photon Energy', value: `${st.dE.toFixed(2)} eV`, color: 'text-amber-400' },
        { label: 'Wavelength λ', value: `${st.lamNm.toFixed(1)} nm`, color: 'text-sky-400' },
        { label: 'Series', value: st.series.split(' ')[0], color: 'text-emerald-400' },
        { label: 'Transition', value: `${st.ni} → ${st.nf}`, color: 'text-cyan-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
