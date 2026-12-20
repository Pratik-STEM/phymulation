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
    this.reset();
  },

  reset() {
    this.simTime = 0;
    this.alive = 400;
    this.decayHist = [{ x: 0, y: 400 }];
    this._render2D();
  },

  step(dt) {
    const cDt = Math.min(dt, 0.05);
    this.simTime += cDt;
    if (this.params.mode === 'decay') {
      const lam = Number(this.params.decayLambda) || 0.16;
      this.alive = 400 * Math.exp(-lam * this.simTime);
      this.decayHist.push({ x: this.simTime, y: this.alive });
      if (this.decayHist.length > 200) this.decayHist.shift();
    }
    this._render2D();
  },

  _kFactor() {
    return 1.65 - (Number(this.params.rodInsertPct) || 50) * 0.013;
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900, h = this.stage.height || 540;

    if (this.params.mode === 'reactor') {
      const k = this._kFactor();
      const status = k < 0.96 ? 'SUBCRITICAL' : k <= 1.04 ? 'CRITICAL (STEADY)' : 'SUPERCRITICAL!';
      const ins = (Number(this.params.rodInsertPct) || 50) / 100;
      ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 3; ctx.strokeRect(w * 0.3, 120, w * 0.4, h - 200);
      for (let i = 0; i < 4; i++) {
        const rx = w * 0.35 + i * (w * 0.09);
        ctx.fillStyle = '#fbbf24'; ctx.fillRect(rx, 150, 14, h - 240);
        ctx.fillStyle = '#334155'; ctx.fillRect(rx - 4, 120, 22, (h - 200) * ins);
      }
      ctx.fillStyle = k > 1.04 ? '#f43f5e' : k < 0.96 ? '#38bdf8' : '#34d399';
      ctx.font = 'bold 17px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`Multiplication Factor k = ${k.toFixed(2)}  ·  ${status}`, w / 2, 76);
      this.stage.endFrame();
      return;
    }

    if (this.params.mode === 'decay') {
      const lam = Number(this.params.decayLambda) || 0.16;
      drawLivePlot(ctx, { x: 40, y: 66, w: w - 80, h: h - 110 }, {
        title: `Radioactive Decay N(t) = 400 e^(−${lam}t)  ·  T½ = ${(Math.LN2 / lam).toFixed(2)} s`,
        xLabel: 't (s)', yLabel: 'N',
        data: this.decayHist, xMin: 0, xMax: Math.max(15, this.simTime), yMin: 0, yMax: 420,
        color: '#34d399', shadeToZero: true, shadeColor: 'rgba(52,211,153,0.16)',
      });
      this.stage.endFrame();
      return;
    }

    drawLivePlot(ctx, { x: 40, y: 66, w: w - 80, h: h - 110 }, {
      title: 'Binding Energy per Nucleon BE/A vs Mass Number A (Peak: Fe-56 = 8.79 MeV)',
      xLabel: 'Mass Number A', yLabel: 'MeV',
      data: BE_POINTS, xMin: 0, xMax: 245, yMin: 0, yMax: 10,
      color: '#38bdf8', shadeToZero: true, shadeColor: 'rgba(56,189,248,0.18)',
    });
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
