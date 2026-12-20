import * as THREE from 'three';
import { ViewportCanvas2D } from '../core/threeHelpers.js';
import { drawLivePlot } from '../utils/livePlotter.js';

const BE_POINTS = [
  { x: 2, y: 1.11 }, { x: 4, y: 7.07 }, { x: 7, y: 5.6 }, { x: 12, y: 7.68 },
  { x: 16, y: 7.98 }, { x: 28, y: 8.45 }, { x: 40, y: 8.55 }, { x: 56, y: 8.79 },
  { x: 92, y: 8.6 }, { x: 120, y: 8.5 }, { x: 160, y: 8.2 }, { x: 208, y: 7.87 },
  { x: 238, y: 7.57 },
];

export const class12NucleiModule = {
  id: 'class12-nuclei',
  title: 'Nuclei, Binding Energy & Reactor Core',
  category: 'Quantum Mechanics',
  tags: ['Class 12', 'Ch 13', 'Binding Energy', 'Fe-56 Peak', 'Control Rods', 'Decay Law'],
  integratorLabel: 'Empirical BE/A + Reactor Control',
  description:
    'Interactive measured BE/A curve from ²H to ²³⁸U highlighting the Iron-56 stability peak (Fusion A < 56 vs. Fission A > 56), draggable Cadmium Control Rods adjusting multiplication factor k, and 400-nuclei exponential decay N₀e^(−λt).',
  physicalIntuition:
    'Moving uphill toward Fe-56 releases nuclear energy: light hydrogen fuses upward, while massive Uranium-235 splits downward into tighter-bound fragments. Cadmium control rods absorb stray thermal neutrons to lock k = 1.0 (steady critical power).',
  derivationSummary:
    'Plots empirical BE/A values, evaluates nuclear radius R = R₀A^(1/3) (constant density ρ ≈ 2.3×10¹⁷ kg/m³), and simulates exponential decay N(t) = N₀e^(−λt) with mean life τ = 1/λ.',
  equations: [
    {
      name: 'Nuclear Radius, Binding Energy & Decay Law',
      latex: String.raw`R = R_0 A^{1/3}, \qquad BE = \Delta m\,c^2, \qquad N(t) = N_0 e^{-\lambda t}`,
      legend: [
        { symbol: 'k', meaning: 'Neutron multiplication factor (<1 sub, =1 crit, >1 super)', units: '—' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Lab Mode',
      type: 'select',
      default: 'curve',
      options: [
        { value: 'curve', label: 'Mode A — BE/A Binding Energy Curve' },
        { value: 'reactor', label: 'Mode B — Reactor Control Rods (k)' },
        { value: 'decay', label: 'Mode C — Exponential Decay (400 Nuclei)' },
      ],
    },
    { key: 'rodInsertPct', label: 'Control Rod Insertion', type: 'range', default: 50, min: 0, max: 100, step: 5, unit: '%', group: 'reactor' },
    { key: 'decayLambda', label: 'Decay Constant λ', type: 'range', default: 0.16, min: 0.05, max: 0.4, step: 0.01, unit: '1/s', group: 'decay', onChangeReset: true },
  ],
  presets: [
    { name: 'Iron-56 Stability Peak', values: { mode: 'curve' } },
    { name: 'Critical Steady Core (k=1)', values: { mode: 'reactor', rodInsertPct: 50 } },
    { name: 'Supercritical Surge!', values: { mode: 'reactor', rodInsertPct: 15 } },
    { name: '400-Nuclei Exponential Decay', values: { mode: 'decay', decayLambda: 0.2 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.neutrons = [];
    this.decayOrder = Array.from({ length: 400 }, () => Math.random());
    this.reset();
  },

  reset() {
    this.simTime = 0;
    this.alive = 400;
    this.decayHist = [{ x: 0, y: 400 }];
    this.neutrons = Array.from({ length: 18 }, () => ({
      x: 0.2 + Math.random() * 0.6,
      y: 0.2 + Math.random() * 0.6,
      vx: (Math.random() - 0.5) * 0.55,
      vy: (Math.random() - 0.5) * 0.55,
    }));
    this._render2D();
  },

  step(dt) {
    const cDt = Math.min(dt, 0.05);
    this.simTime += cDt;
    if (this.params.mode === 'decay') {
      const lam = Number(this.params.decayLambda) || 0.16;
      const frac = Math.exp(-lam * this.simTime);
      this.alive = 400 * frac;
      this.decayHist.push({ x: this.simTime, y: this.alive });
      if (this.decayHist.length > 260) this.decayHist.shift();
    } else if (this.params.mode === 'reactor') {
      const k = this._kFactor();
      const targetN = Math.max(4, Math.min(64, Math.round(16 * Math.pow(k, 3.2))));
      const ins = (Number(this.params.rodInsertPct) || 50) / 100;
      for (const n of this.neutrons) {
        n.x += n.vx * cDt * (0.7 + k * 0.4);
        n.y += n.vy * cDt * (0.7 + k * 0.4);
        if (n.x < 0.04 || n.x > 0.96) n.vx *= -1;
        if (n.y < 0.04 || n.y > 0.96) n.vy *= -1;
        n.x = Math.max(0.04, Math.min(0.96, n.x));
        n.y = Math.max(0.04, Math.min(0.96, n.y));
        // Cadmium rods absorb neutrons near the top portion
        if (n.y < ins * 0.85 && Math.random() < cDt * 2.2) {
          n.y = 0.85; n.x = 0.15 + Math.random() * 0.7;
        }
      }
      if (this.neutrons.length < targetN && Math.random() < 0.4) {
        this.neutrons.push({ x: 0.2 + Math.random() * 0.6, y: 0.3 + Math.random() * 0.5, vx: (Math.random() - 0.5) * 0.6, vy: (Math.random() - 0.5) * 0.6 });
      } else if (this.neutrons.length > targetN) {
        this.neutrons.pop();
      }
    }
    this._render2D();
  },

  _kFactor() {
    return 1.65 - (Number(this.params.rodInsertPct) || 50) * 0.013;
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900;
    const h = this.stage.height || 540;

    if (this.params.mode === 'reactor') {
      const k = this._kFactor();
      const status = k < 0.96 ? 'SUBCRITICAL' : k <= 1.04 ? 'CRITICAL (STEADY)' : 'SUPERCRITICAL!';
      const ins = (Number(this.params.rodInsertPct) || 50) / 100;
      const rx0 = w * 0.24, ry0 = 86, rw = w * 0.52, rh = h - 140;

      // Cherenkov blue glow scaling with neutron flux
      const glowA = Math.min(0.36, 0.06 + (this.neutrons.length / 64) * 0.3);
      ctx.fillStyle = `rgba(56,189,248,${glowA})`;
      ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(rx0, ry0, rw, rh, 12); ctx.fill(); ctx.stroke();

      // Fuel rods (amber) + Cadmium control rods (slate descending from top)
      for (let i = 0; i < 4; i++) {
        const fx = rx0 + rw * (0.16 + i * 0.21);
        ctx.fillStyle = '#fbbf24'; ctx.fillRect(fx, ry0 + 26, 16, rh - 52);
        ctx.fillStyle = '#334155'; ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1;
        ctx.fillRect(fx - 12, ry0, 12, rh * ins); ctx.strokeRect(fx - 12, ry0, 12, rh * ins);
      }

      // Live bouncing thermal neutrons
      for (const n of this.neutrons) {
        const nx = rx0 + n.x * rw;
        const ny = ry0 + n.y * rh;
        ctx.fillStyle = k > 1.04 ? '#fb7185' : '#e0f2fe';
        ctx.beginPath(); ctx.arc(nx, ny, 4.2, 0, Math.PI * 2); ctx.fill();
      }

      ctx.fillStyle = k > 1.04 ? '#f43f5e' : k < 0.96 ? '#38bdf8' : '#34d399';
      ctx.font = 'bold 16px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`k = ${k.toFixed(2)} · ${status} · Active Neutrons: ${this.neutrons.length}`, w / 2, 52);
      this.stage.endFrame();
      return;
    }

    if (this.params.mode === 'decay') {
      const lam = Number(this.params.decayLambda) || 0.16;
      const frac = this.alive / 400;
      // 20×20 live nucleus grid decaying left of the curve!
      const gSize = Math.min(240, w * 0.28, h * 0.6);
      const cell = gSize / 20;
      const gx0 = 36, gy0 = (h - gSize) / 2;
      for (let i = 0; i < 400; i++) {
        const r = Math.floor(i / 20), c = i % 20;
        const alive = this.decayOrder[i] < frac;
        ctx.fillStyle = alive ? '#34d399' : '#334155';
        ctx.beginPath();
        ctx.arc(gx0 + (c + 0.5) * cell, gy0 + (r + 0.5) * cell, cell * 0.36, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 11px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`Undecayed: ${Math.round(this.alive)} / 400`, gx0 + gSize / 2, gy0 - 12);

      drawLivePlot(ctx, { x: gx0 + gSize + 30, y: 60, w: w - (gx0 + gSize + 64), h: h - 108 }, {
        title: `Radioactive Decay N(t) = 400 e^(−${lam}t) · T½ = ${(Math.LN2 / lam).toFixed(2)} s`,
        xLabel: 't (s)',
        yLabel: 'N',
        data: this.decayHist,
        marker: { x: this.simTime, y: this.alive, color: '#fde047' },
        xMin: 0,
        xMax: Math.max(15, this.simTime),
        yMin: 0,
        yMax: 420,
        color: '#34d399',
        shadeToZero: true,
        shadeColor: 'rgba(52,211,153,0.16)',
      });
      this.stage.endFrame();
      return;
    }

    // Mode A: BE/A curve with animated fusion & fission uphill tracer dots
    const fusionA = 2 + ((this.simTime * 11) % 54);
    const fissionA = 238 - ((this.simTime * 28) % 182);
    const interpBE = (A) => {
      for (let i = 0; i < BE_POINTS.length - 1; i++) {
        const p0 = BE_POINTS[i], p1 = BE_POINTS[i + 1];
        if (A >= p0.x && A <= p1.x) {
          const u = (A - p0.x) / (p1.x - p0.x);
          return p0.y + u * (p1.y - p0.y);
        }
      }
      return 8.79;
    };

    drawLivePlot(ctx, { x: 40, y: 60, w: w - 80, h: h - 112 }, {
      title: 'Binding Energy per Nucleon BE/A · Fusion (→Fe-56) & Fission (←Fe-56) Release Energy!',
      xLabel: 'Mass Number A',
      yLabel: 'MeV',
      data: BE_POINTS,
      marker: { x: fusionA, y: interpBE(fusionA), color: '#fbbf24', label: 'Fusion' },
      xMin: 0,
      xMax: 245,
      yMin: 0,
      yMax: 10.2,
      color: '#38bdf8',
      shadeToZero: true,
      shadeColor: 'rgba(56,189,248,0.18)',
    });
    // Overlay second live fission dot
    const px0 = 40 + 38, pw = Math.max(10, (w - 80) - 50), py0 = 60 + 22, ph = Math.max(10, (h - 112) - 40);
    const fx = px0 + (fissionA / 245) * pw;
    const fy = py0 + ph - (interpBE(fissionA) / 10.2) * ph;
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath(); ctx.arc(fx, fy, 6, 0, Math.PI * 2); ctx.fill();
    ctx.font = 'bold 10px ui-monospace, monospace'; ctx.textAlign = 'left';
    ctx.fillText('Fission', fx + 9, fy + 3);
    this.stage.endFrame();
  },

  getTelemetry() {
    const k = this._kFactor();
    const lam = Number(this.params.decayLambda) || 0.16;
    return {
      metrics: [
        { label: 'Fe-56 Peak BE/A', value: '8.79 MeV', color: 'text-emerald-400' },
        { label: 'Reactor k', value: `${k.toFixed(2)}`, color: k > 1.04 ? 'text-rose-400' : 'text-amber-400' },
        { label: 'Half-Life T½', value: `${(Math.LN2 / lam).toFixed(2)} s`, color: 'text-sky-400' },
        { label: 'Nuclear Density', value: '2.3×10¹⁷ kg/m³', color: 'text-cyan-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
