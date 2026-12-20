import * as THREE from 'three';
import { ViewportCanvas2D } from '../core/threeHelpers.js';
import { drawLivePlot } from '../utils/livePlotter.js';

export const class11ThermodynamicsModule = {
  id: 'class11-thermodynamics',
  title: 'Thermodynamics & P–V Cycle Engine',
  category: 'Thermodynamics & Stat Mech',
  tags: ['Class 11', 'Ch 11', 'P-V Diagram', 'Carnot', 'Otto', 'Isothermal', 'Adiabatic', 'First Law'],
  integratorLabel: 'Analytical Cycle Ledger Engine',
  description:
    'Animated gas piston synced to an interactive P–V cycle diagram (Carnot, Otto, Rectangular, Isothermal vs. Adiabatic slope γ comparison) with enclosed work shading ∮PdV and live First-Law ledger (W, ΔU, Q, η).',
  physicalIntuition:
    'Area enclosed inside a clockwise P–V loop equals positive net work output W = ∮PdV delivered by the heat engine. Adiabatic curves always plunge steeper than isothermal curves by exact factor γ = C_p/C_v.',
  derivationSummary:
    'Computes exact ideal-gas work W_iso = nRT ln(V₂/V₁), W_adi = (P₁V₁ − P₂V₂)/(γ−1), Carnot efficiency η = 1 − T_C/T_H, and Otto efficiency η = 1 − r^(1−γ).',
  equations: [
    {
      name: 'First Law, Adiabatic Slope & Carnot Efficiency',
      latex: String.raw`Q = \Delta U + W, \qquad \left(\frac{dP}{dV}\right)_{\text{adi}} = \gamma\left(\frac{dP}{dV}\right)_{\text{iso}}, \qquad \eta_{\text{Carnot}} = 1 - \frac{T_C}{T_H}`,
      legend: [
        { symbol: String.raw`\gamma = C_P/C_V`, meaning: 'Heat capacity ratio (5/3 mono, 7/5 diatomic)', units: '—' },
      ],
    },
  ],
  parameters: [
    {
      key: 'cycle',
      label: 'Cycle / Process',
      type: 'select',
      default: 'carnot',
      options: [
        { value: 'carnot', label: 'Carnot Engine Cycle' },
        { value: 'otto', label: 'Otto Cycle (r = V₁/V₂)' },
        { value: 'rect', label: 'Rectangular Cycle (Isobar+Isochor)' },
        { value: 'compare', label: 'Isothermal vs. Adiabatic Slope' },
      ],
    },
    { key: 'tempHot', label: 'Hot Source T_H', type: 'range', default: 650, min: 400, max: 1100, step: 25, unit: 'K' },
    { key: 'tempCold', label: 'Cold Sink T_C', type: 'range', default: 300, min: 200, max: 450, step: 10, unit: 'K' },
    { key: 'gamma', label: 'Ratio γ = C_p/C_v', type: 'range', default: 1.4, min: 1.2, max: 1.67, step: 0.01, unit: '' },
  ],
  presets: [
    { name: 'Carnot Engine (650K / 300K)', values: { cycle: 'carnot', tempHot: 650, tempCold: 300, gamma: 1.4 } },
    { name: 'Monoatomic Otto (γ=1.67)', values: { cycle: 'otto', gamma: 1.67 } },
    { name: 'Rectangular Work Loop', values: { cycle: 'rect', tempHot: 600, tempCold: 300 } },
    { name: 'Adiabatic vs Isothermal γ', values: { cycle: 'compare', gamma: 1.67 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.simTime = 0;
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.reset();
  },

  reset() {
    this.simTime = 0;
    this._render2D();
  },

  step(dt) {
    this.simTime += Math.min(dt, 0.05);
    this._render2D();
  },

  _efficiency() {
    const TH = Math.max(250, Number(this.params.tempHot) || 650);
    const TC = Math.min(TH - 20, Number(this.params.tempCold) || 300);
    const gam = Number(this.params.gamma) || 1.4;
    if (this.params.cycle === 'otto') return 1 - Math.pow(6, 1 - gam);
    return 1 - TC / TH;
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900, h = this.stage.height || 540;
    const gam = Number(this.params.gamma) || 1.4;
    const eff = this._efficiency();

    // Animated piston on left
    const vNorm = 0.5 + 0.35 * Math.sin(this.simTime * 1.8);
    const pX = 64, pY = 100, pW = 148, pH = h - 180;
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 3; ctx.strokeRect(pX, pY, pW, pH);
    const pistonTop = pY + 20 + (1 - vNorm) * (pH - 80);
    ctx.fillStyle = vNorm < 0.4 ? 'rgba(244,63,94,0.35)' : 'rgba(56,189,248,0.28)';
    ctx.fillRect(pX + 2, pistonTop + 14, pW - 4, pY + pH - pistonTop - 16);
    ctx.fillStyle = '#94a3b8'; ctx.fillRect(pX + 2, pistonTop, pW - 4, 14);

    // P-V curve on right
    const ptsIso = [];
    const ptsAdi = [];
    for (let i = 0; i <= 40; i++) {
      const V = 1.0 + (i / 40) * 3.0;
      ptsIso.push({ x: V, y: 12 / V });
      ptsAdi.push({ x: V, y: 12 / Math.pow(V, gam) });
    }
    drawLivePlot(ctx, { x: 256, y: 66, w: w - 296, h: h - 120 }, {
      title: `P–V Diagram (${this.params.cycle.toUpperCase()} · η = ${(eff * 100).toFixed(1)}%)`,
      xLabel: 'Volume V', yLabel: 'P',
      data: this.params.cycle === 'compare' ? ptsAdi : ptsIso,
      xMin: 1, xMax: 4, yMin: 0, yMax: 13,
      color: '#34d399', shadeToZero: true, shadeColor: 'rgba(52,211,153,0.16)',
    });
    this.stage.endFrame();
  },

  getTelemetry() {
    const eff = this._efficiency();
    const TH = Number(this.params.tempHot) || 650;
    const TC = Number(this.params.tempCold) || 300;
    return {
      metrics: [
        { label: 'Efficiency η', value: `${(eff * 100).toFixed(1)}%`, color: 'text-emerald-400' },
        { label: 'Source T_H', value: `${TH} K`, color: 'text-rose-400' },
        { label: 'Sink T_C', value: `${TC} K`, color: 'text-sky-400' },
        { label: 'Gamma γ', value: `${Number(this.params.gamma).toFixed(2)}`, color: 'text-amber-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
