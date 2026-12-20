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
    const w = this.stage.width || 900;
    const h = this.stage.height || 540;
    const cx = w * 0.5;
    const cy = h * 0.45;

    if (this.params.mode === 'standing') {
      const nW = Number(this.params.waveN) || 4;
      const isQuant = Math.abs(nW - Math.round(nW)) < 0.08;
      const R = Math.min(130, Math.min(w, h) * 0.28);

      // Nucleus glow
      const nGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, 24);
      nGrad.addColorStop(0, '#fbbf24'); nGrad.addColorStop(1, 'rgba(251,191,36,0)');
      ctx.fillStyle = nGrad; ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.arc(cx, cy, 7, 0, Math.PI * 2); ctx.fill();

      ctx.strokeStyle = 'rgba(148,163,184,0.22)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);

      // Show two full wraps when non-integer to visually prove destructive self-interference
      const wraps = isQuant ? 1 : 2;
      ctx.strokeStyle = isQuant ? '#34d399' : '#f43f5e';
      ctx.lineWidth = isQuant ? 3.2 : 2.1;
      ctx.beginPath();
      const samples = 220 * wraps;
      for (let i = 0; i <= samples; i++) {
        const th = (i / 220) * Math.PI * 2;
        const rr = R + Math.sin(th * nW) * Math.cos(this.simTime * 5) * 20;
        const px = cx + Math.cos(th) * rr;
        const py = cy + Math.sin(th) * rr;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Orbiting marker dot on the wave
      const eAng = this.simTime * 1.4;
      const eRad = R + Math.sin(eAng * nW) * Math.cos(this.simTime * 5) * 20;
      ctx.fillStyle = isQuant ? '#a7f3d0' : '#fda4af';
      ctx.beginPath(); ctx.arc(cx + Math.cos(eAng) * eRad, cy + Math.sin(eAng) * eRad, 5.5, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = isQuant ? '#34d399' : '#f43f5e';
      ctx.font = 'bold 15px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        isQuant ? `ALLOWED ORBIT! n = ${Math.round(nW)} (2πr = ${Math.round(nW)}λ Standing Wave)` : `FORBIDDEN! n = ${nW.toFixed(1)} (Phase Mismatch Self-Cancels)`,
        cx, 44,
      );
      this.stage.endFrame();
      return;
    }

    const st = this._calc();
    const [r, g, b] = wavelengthToRgb(Math.max(380, Math.min(750, st.lamNm)));
    const col = st.nf === 2 ? `rgb(${r},${g},${b})` : st.nf === 1 ? '#a855f7' : '#ef4444';
    const atomX = w * 0.36;
    const atomY = h * 0.44;
    const stepR = Math.min(27, (h * 0.34) / 6);

    // Nucleus glow
    const ng = ctx.createRadialGradient(atomX, atomY, 2, atomX, atomY, 22);
    ng.addColorStop(0, '#fb7185'); ng.addColorStop(1, 'rgba(244,63,94,0)');
    ctx.fillStyle = ng; ctx.beginPath(); ctx.arc(atomX, atomY, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f43f5e'; ctx.beginPath(); ctx.arc(atomX, atomY, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 9px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText('+', atomX, atomY + 3);

    // Shells n = 1..6
    for (let n = 1; n <= 6; n++) {
      const rr = 22 + n * stepR;
      ctx.strokeStyle = n === st.ni ? '#fbbf24' : n === st.nf ? '#34d399' : 'rgba(148,163,184,0.2)';
      ctx.lineWidth = n === st.ni || n === st.nf ? 2.4 : 1.1;
      ctx.beginPath(); ctx.arc(atomX, atomY, rr, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = n === st.ni ? '#fbbf24' : n === st.nf ? '#34d399' : '#64748b';
      ctx.font = '10px ui-monospace, monospace';
      ctx.fillText(`n=${n}`, atomX, atomY - rr - 3);
    }

    // Periodic transition cycle: orbit on n_i → jump to n_f → emit photon wave packet!
    const cycle = this.simTime % 3.6;
    const rInit = 22 + st.ni * stepR;
    const rFin = 22 + st.nf * stepR;
    const eAng = this.simTime * (cycle < 1.3 ? 1.8 / st.ni * 2.5 : 2.6 / st.nf * 1.4);
    let eR = rInit;
    let jumping = false;
    let photonT = -1;

    if (cycle >= 1.3 && cycle < 1.65) {
      const f = (cycle - 1.3) / 0.35;
      eR = rInit + (rFin - rInit) * f;
      jumping = true;
    } else if (cycle >= 1.65 && cycle < 3.1) {
      eR = rFin;
      photonT = (cycle - 1.65) / 1.45;
    } else if (cycle >= 3.1) {
      const f = (cycle - 3.1) / 0.5;
      eR = rFin + (rInit - rFin) * f;
    }

    const ex = atomX + Math.cos(eAng) * eR;
    const ey = atomY + Math.sin(eAng) * eR;

    // Glowing emitted photon wave packet radiating outward
    if (photonT >= 0) {
      const startX = atomX + Math.cos(-0.2) * rFin;
      const startY = atomY + Math.sin(-0.2) * rFin;
      const dist = photonT * (w * 0.42);
      const px = startX + dist;
      const py = startY - dist * 0.14;
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.6;
      ctx.globalAlpha = Math.max(0, 1 - photonT * 0.85);
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const u = i / 40;
        const wx = px - 26 + u * 52;
        const wy = py + Math.sin(u * Math.PI * 5 - this.simTime * 22) * Math.sin(u * Math.PI) * 11;
        if (i === 0) ctx.moveTo(wx, wy);
        else ctx.lineTo(wx, wy);
      }
      ctx.stroke();
      ctx.fillStyle = col;
      ctx.font = 'bold 11px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`hν = ${st.dE.toFixed(2)} eV`, px, py - 18);
      ctx.restore();
    }

    // Electron glow
    const eg = ctx.createRadialGradient(ex, ey, 2, ex, ey, jumping ? 18 : 13);
    eg.addColorStop(0, jumping ? '#fde047' : '#38bdf8');
    eg.addColorStop(1, 'rgba(56,189,248,0)');
    ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(ex, ey, jumping ? 18 : 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e0f2fe'; ctx.beginPath(); ctx.arc(ex, ey, 5.5, 0, Math.PI * 2); ctx.fill();

    // Right: Energy-level ladder diagram
    const lx = w * 0.72;
    const lw = Math.min(180, w * 0.22);
    for (let n = 1; n <= 6; n++) {
      const En = -13.6 / (n * n);
      const ly = h * 0.14 + (1 - (-En / 13.6)) * (h * 0.56);
      ctx.strokeStyle = n === st.ni ? '#fbbf24' : n === st.nf ? '#34d399' : 'rgba(148,163,184,0.3)';
      ctx.lineWidth = n === st.ni || n === st.nf ? 2.6 : 1.2;
      ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + lw, ly); ctx.stroke();
      ctx.fillStyle = '#94a3b8'; ctx.font = '10px ui-monospace, monospace'; ctx.textAlign = 'left';
      ctx.fillText(`n=${n} (${En.toFixed(2)} eV)`, lx + lw + 6, ly + 3);
    }
    const yNi = h * 0.14 + (1 - (1 / (st.ni * st.ni))) * (h * 0.56);
    const yNf = h * 0.14 + (1 - (1 / (st.nf * st.nf))) * (h * 0.56);
    ctx.strokeStyle = col; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(lx + lw * 0.5, yNi); ctx.lineTo(lx + lw * 0.5, yNf); ctx.stroke();
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(lx + lw * 0.5, yNf);
    ctx.lineTo(lx + lw * 0.5 - 6, yNf - 10);
    ctx.lineTo(lx + lw * 0.5 + 6, yNf - 10);
    ctx.closePath(); ctx.fill();

    // Bottom Emission Line Spectrum strip (Balmer visible lines + active marker)
    const sx0 = 60, sw = w - 120, sy0 = h - 68;
    ctx.fillStyle = '#020617'; ctx.strokeStyle = 'rgba(148,163,184,0.28)';
    ctx.beginPath(); ctx.roundRect(sx0, sy0, sw, 36, 6); ctx.fill(); ctx.stroke();
    for (const ni of [3, 4, 5, 6]) {
      const lam = 1240 / (13.6 * (0.25 - 1 / (ni * ni)));
      const [rr, gg, bb] = wavelengthToRgb(lam);
      const px = sx0 + ((lam - 380) / (720 - 380)) * sw;
      const active = st.nf === 2 && st.ni === ni;
      ctx.strokeStyle = `rgb(${rr},${gg},${bb})`;
      ctx.lineWidth = active ? 4.5 : 2;
      ctx.globalAlpha = active ? 1 : 0.48;
      ctx.beginPath(); ctx.moveTo(px, sy0 + 4); ctx.lineTo(px, sy0 + 32); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = '#94a3b8'; ctx.font = '10px ui-monospace, monospace'; ctx.textAlign = 'left';
    ctx.fillText('Balmer Emission Spectrum (380 nm Violet → 720 nm Red)', sx0, sy0 - 6);

    ctx.fillStyle = col;
    ctx.font = 'bold 15px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${st.ni} → ${st.nf} (${st.series}) · ΔE = ${st.dE.toFixed(2)} eV · λ = ${st.lamNm.toFixed(1)} nm`, cx, 42);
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
