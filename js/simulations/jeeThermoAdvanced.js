import * as THREE from 'three';
import { ViewportCanvas2D } from '../core/threeHelpers.js';
import { drawLivePlot } from '../utils/livePlotter.js';

export const jeeThermoAdvancedModule = {
  id: 'jee-thermo-advanced',
  title: 'Polytropic Heat Flip & P–V↔V–T↔P–T [Main+Adv]',
  category: 'Thermodynamics & Stat Mech',
  tags: ['JEE Main', 'JEE Advanced', 'Graph Converter', 'Polytropic', 'Heat Sign Flip'],
  integratorLabel: 'Polytropic Tangent-Adiabat Solver',
  description:
    '[Main + Adv] Bi-directional thermodynamic cycle converter (P–V ↔ V–T ↔ P–T) plus the classic straight-line P = P₀ − αV process automatically finding volume V* where heat dQ flips from absorbed (C > 0) to rejected (C < 0).',
  physicalIntuition:
    'Moving down a straight line on a P–V diagram crosses an adiabat tangentially at V*: above V* the curve is flatter than the adiabat so gas absorbs heat; past V* it plunges steeper so gas rejects heat!',
  derivationSummary:
    'Computes exact heat-reversal volume V* = [(γ)/(γ+1)]·(P₀/α) for straight-line P = P₀ − αV, and polytropic molar heat capacity C = C_V + R/(1 − n).',
  equations: [
    {
      name: 'Polytropic Molar Heat & Straight-Line V*',
      latex: String.raw`C = C_V + \frac{R}{1-n}, \qquad V^* = \frac{\gamma}{\gamma + 1}\,\frac{P_0}{\alpha}`,
      legend: [
        { symbol: 'n', meaning: 'Polytropic index in PV^n = const', units: '—' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Archetype',
      type: 'select',
      default: 'straight',
      options: [
        { value: 'straight', label: 'Straight-Line P=P₀−αV Heat Sign Flip' },
        { value: 'convert', label: 'Bi-Directional P–V ↔ V–T ↔ P–T Cycle' },
      ],
    },
    { key: 'gamma', label: 'Gas γ = C_p/C_v', type: 'range', default: 1.4, min: 1.33, max: 1.67, step: 0.01, unit: '' },
    { key: 'polyN', label: 'Polytropic Index n', type: 'range', default: 1.2, min: 0.0, max: 2.5, step: 0.1, unit: '' },
  ],
  presets: [
    { name: 'Monoatomic Straight Line', values: { mode: 'straight', gamma: 1.67 } },
    { name: 'Diatomic Heat Flip V*', values: { mode: 'straight', gamma: 1.4 } },
    { name: 'Cycle P–V ↔ V–T ↔ P–T', values: { mode: 'convert' } },
    { name: 'Negative Heat Cap (1<n<γ)', values: { mode: 'straight', gamma: 1.67, polyN: 1.3 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.reset();
  },

  reset() {
    this._render2D();
  },

  step() {
    this._render2D();
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900, h = this.stage.height || 540;
    const gam = Number(this.params.gamma) || 1.4;

    if (this.params.mode === 'convert') {
      const pv = [{ x: 1, y: 2 }, { x: 1, y: 6 }, { x: 3, y: 6 }, { x: 3, y: 2 }, { x: 1, y: 2 }];
      const vt = pv.map((p) => ({ x: p.x, y: p.x * p.y }));
      const pt = pv.map((p) => ({ x: p.x * p.y, y: p.y }));
      const gw = (w - 92) / 3;
      drawLivePlot(ctx, { x: 28, y: 66, w: gw, h: h - 120 }, { title: 'P–V Plane', data: pv, xMin: 0, xMax: 4, yMin: 0, yMax: 8, color: '#38bdf8' });
      drawLivePlot(ctx, { x: 46 + gw, y: 66, w: gw, h: h - 120 }, { title: 'V–T Plane', data: vt, xMin: 0, xMax: 4, yMin: 0, yMax: 22, color: '#34d399' });
      drawLivePlot(ctx, { x: 64 + gw * 2, y: 66, w: gw, h: h - 120 }, { title: 'P–T Plane', data: pt, xMin: 0, xMax: 22, yMin: 0, yMax: 8, color: '#fbbf24' });
      this.stage.endFrame();
      return;
    }

    const pts = [];
    for (let v = 0.5; v <= 9.5; v += 0.25) pts.push({ x: v, y: 10 - v });
    const vStar = (gam / (gam + 1)) * 10;
    drawLivePlot(ctx, { x: 40, y: 66, w: w - 80, h: h - 110 }, {
      title: `Straight-Line P = 10 − V  ·  Heat Flips Sign at V* = ${vStar.toFixed(2)} (dQ>0 left, dQ<0 right)`,
      xLabel: 'Volume V', yLabel: 'P',
      data: pts, xMin: 0, xMax: 10, yMin: 0, yMax: 10.5, color: '#34d399',
    });
    this.stage.endFrame();
  },

  getTelemetry() {
    const gam = Number(this.params.gamma) || 1.4;
    const n = Number(this.params.polyN) || 1.2;
    const Cv = 1 / (gam - 1);
    const C = Math.abs(1 - n) < 0.01 ? Infinity : Cv + 1 / (1 - n);
    return {
      metrics: [
        { label: 'Flip Vol V*', value: `${((gam / (gam + 1)) * 10).toFixed(2)}`, color: 'text-emerald-400' },
        { label: 'Polytropic C', value: Number.isFinite(C) ? `${C.toFixed(2)} R` : '∞', color: C < 0 ? 'text-rose-400' : 'text-amber-400' },
        { label: 'Gamma γ', value: `${gam.toFixed(2)}`, color: 'text-sky-400' },
        { label: 'Index n', value: `${n.toFixed(1)}`, color: 'text-cyan-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
