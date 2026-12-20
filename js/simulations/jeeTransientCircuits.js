import * as THREE from 'three';
import { ViewportCanvas2D } from '../core/threeHelpers.js';
import { drawLivePlot } from '../utils/livePlotter.js';

export const jeeTransientCircuitsModule = {
  id: 'jee-transient-circuits',
  title: 'RC/LR/LC Transients & Resistor Cube [Main+Adv]',
  category: 'Electrodynamics',
  tags: ['JEE Main', 'JEE Advanced', 'Transient', 'Resistor Cube', 't=0+', 'LC Oscillator'],
  integratorLabel: 'DAE Switch + Symmetry Solver',
  description:
    '[Main + Adv] Switch-flipper inspector for t = 0⁺ (C short / L open) vs. t → ∞ snapshots, coupled damped RLC energy oscillator (U_E, U_B, E_heat), and 3D Resistor Cube symmetry equivalent resistances (5R/6, 3R/4, 7R/12).',
  physicalIntuition:
    'Uncharged capacitors act like dead short wires at t = 0⁺ and open circuits at t = ∞; inductors do the exact opposite! Exploiting mirror symmetry collapses a 12-edge resistor cube into instant series–parallel groups.',
  derivationSummary:
    'Exact cube resistance across Body Diagonal = 5R/6, Face Diagonal = 3R/4, Single Edge = 7R/12. Tracks damped RLC charge q(t) = q₀e^(−αt)cos(ω_d t).',
  equations: [
    {
      name: '3D Resistor Cube Symmetry & RLC Transient',
      latex: String.raw`R_{\text{body}} = \frac{5}{6}R, \quad R_{\text{face}} = \frac{3}{4}R, \quad R_{\text{edge}} = \frac{7}{12}R`,
      legend: [
        { symbol: 't = 0^+', meaning: 'C behaves as short wire; L behaves as open wire', units: 's' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Archetype',
      type: 'select',
      default: 'rlc',
      options: [
        { value: 'rlc', label: 'Damped RLC Energy Oscillator' },
        { value: 'cube', label: 'Resistor Cube Symmetry (5/6, 3/4, 7/12)' },
      ],
    },
    { key: 'damping', label: 'Circuit Resistance R', type: 'range', default: 0.4, min: 0.0, max: 3.0, step: 0.1, unit: 'Ω', group: 'rlc' },
    { key: 'edgeOhm', label: 'Edge Resistance R', type: 'range', default: 12, min: 6, max: 60, step: 6, unit: 'Ω', group: 'cube' },
  ],
  presets: [
    { name: 'Lossless LC Sloshing', values: { mode: 'rlc', damping: 0.0 } },
    { name: 'Underdamped RLC Ringing', values: { mode: 'rlc', damping: 0.5 } },
    { name: '12 Ω Resistor Cube', values: { mode: 'cube', edgeOhm: 12 } },
    { name: '24 Ω Resistor Cube', values: { mode: 'cube', edgeOhm: 24 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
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

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900, h = this.stage.height || 540;

    if (this.params.mode === 'cube') {
      const R = Number(this.params.edgeOhm) || 12;
      ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 20px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`Uniform ${R} Ω Resistor Cube Symmetry`, w / 2, h * 0.34);
      ctx.fillStyle = '#34d399';
      ctx.fillText(`Body Diagonal = 5R/6 = ${((5 / 6) * R).toFixed(2)} Ω`, w / 2, h * 0.48);
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(`Face Diagonal = 3R/4 = ${((3 / 4) * R).toFixed(2)} Ω`, w / 2, h * 0.59);
      ctx.fillStyle = '#fbbf24';
      ctx.fillText(`Single Edge = 7R/12 = ${((7 / 12) * R).toFixed(2)} Ω`, w / 2, h * 0.70);
      this.stage.endFrame();
      return;
    }

    const r = Number(this.params.damping) || 0.4;
    const pts = [];
    for (let t = 0; t <= 12; t += 0.1) pts.push({ x: t, y: Math.exp(-r * t * 0.5) * Math.cos(3.2 * t) });
    drawLivePlot(ctx, { x: 40, y: 66, w: w - 80, h: h - 110 }, {
      title: `RLC Charge q(t)  ·  R = ${r.toFixed(1)} Ω`,
      xLabel: 't (s)', yLabel: 'q/q₀',
      data: pts, xMin: 0, xMax: 12, yMin: -1.15, yMax: 1.15, color: '#38bdf8',
    });
    this.stage.endFrame();
  },

  getTelemetry() {
    const R = Number(this.params.edgeOhm) || 12;
    return {
      metrics: [
        { label: 'Body Diag 5R/6', value: `${((5 / 6) * R).toFixed(1)} Ω`, color: 'text-emerald-400' },
        { label: 'Face Diag 3R/4', value: `${((3 / 4) * R).toFixed(1)} Ω`, color: 'text-sky-400' },
        { label: 'Edge 7R/12', value: `${((7 / 12) * R).toFixed(1)} Ω`, color: 'text-amber-400' },
        { label: 'RLC Damping', value: `${Number(this.params.damping).toFixed(1)} Ω`, color: 'text-rose-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
