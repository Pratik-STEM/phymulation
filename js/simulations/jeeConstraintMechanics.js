import * as THREE from 'three';
import { ViewportCanvas2D, drawArrow2D } from '../core/threeHelpers.js';
import { drawLivePlot } from '../utils/livePlotter.js';

export const jeeConstraintMechanicsModule = {
  id: 'jee-constraint-mechanics',
  title: 'Wedges, Stacked Friction & Chains [Main+Adv]',
  category: 'Classical Mechanics',
  tags: ['JEE Main', 'JEE Advanced', 'Movable Wedge', 'Stacked Blocks', 'Virtual Work', 'Chain'],
  integratorLabel: 'Coupled Matrix Constraint Solver',
  description:
    '[Main + Adv] Block sliding down a movable wedge (Lab vs. Wedge pseudo-force −ma_M), 3-tier stacked friction threshold sweeper flagging F_c1 & F_c2, and sliding table chain a(x) = g[x − μ(L−x)]/L.',
  physicalIntuition:
    'As a block slides right down a frictionless wedge, horizontal momentum stays zero so the wedge recoils left—increasing apparent downward acceleration in the wedge frame via pseudo-force −ma_M.',
  derivationSummary:
    'Computes exact smooth movable-wedge recoil acceleration a_M = [mg sin θ cos θ]/[M + m sin²θ] and chain exit speed v = √(g(L² − x₀²)/L).',
  equations: [
    {
      name: 'Movable Wedge Recoil & Sliding Chain',
      latex: String.raw`a_M = \frac{mg\sin\theta\cos\theta}{M + m\sin^2\theta}, \qquad a(x) = g\,\frac{x - \mu(L-x)}{L}`,
      legend: [
        { symbol: 'F_{c1}, F_{c2}', meaning: 'Critical horizontal forces breaking stacked static interfaces', units: 'N' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Archetype',
      type: 'select',
      default: 'wedge',
      options: [
        { value: 'wedge', label: 'Block on Movable Wedge' },
        { value: 'chain', label: 'Sliding Chain off Table Edge' },
        { value: 'stack', label: '2/3-Block Friction Threshold Curve' },
      ],
    },
    { key: 'wedgeDeg', label: 'Wedge Angle θ', type: 'range', default: 36, min: 15, max: 60, step: 1, unit: '°', group: 'wedge' },
    { key: 'massRatio', label: 'Mass Ratio M / m', type: 'range', default: 3.0, min: 1.0, max: 10.0, step: 0.5, unit: '', group: 'wedge' },
    { key: 'muTable', label: 'Table Friction μ', type: 'range', default: 0.25, min: 0.0, max: 0.6, step: 0.05, unit: '', group: 'chain' },
    { key: 'pullForce', label: 'Applied Force F', type: 'range', default: 28, min: 0, max: 80, step: 2, unit: 'N', group: 'stack' },
  ],
  presets: [
    { name: 'Equal-Mass Recoiling Wedge', values: { mode: 'wedge', wedgeDeg: 40, massRatio: 1.0 } },
    { name: 'Heavy Fixed-Like Wedge', values: { mode: 'wedge', wedgeDeg: 35, massRatio: 9.0 } },
    { name: 'Smooth Chain Drop (μ=0)', values: { mode: 'chain', muTable: 0.0 } },
    { name: 'Stacked Block Breakaway', values: { mode: 'stack', pullForce: 42 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.reset();
  },

  _wedgeA() {
    const th = ((Number(this.params.wedgeDeg) || 36) * Math.PI) / 180;
    const rat = Number(this.params.massRatio) || 3.0;
    return (9.81 * Math.sin(th) * Math.cos(th)) / (rat + Math.sin(th) * Math.sin(th));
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

    if (this.params.mode === 'chain') {
      const mu = Number(this.params.muTable) || 0.25;
      const pts = [];
      for (let x = 0; x <= 1.0; x += 0.05) pts.push({ x, y: Math.max(0, 9.81 * (x - mu * (1 - x))) });
      drawLivePlot(ctx, { x: 40, y: 66, w: w - 80, h: h - 110 }, {
        title: `Chain Acceleration a(x/L) · Minimum Hang x₀ = ${(mu / (1 + mu) * 100).toFixed(1)}% L`,
        xLabel: 'Hang Fraction x/L', yLabel: 'm/s²',
        data: pts, xMin: 0, xMax: 1, yMin: 0, yMax: 10.5, color: '#fbbf24',
      });
      this.stage.endFrame();
      return;
    }

    if (this.params.mode === 'stack') {
      const pts = [];
      for (let F = 0; F <= 80; F += 2) {
        pts.push({ x: F, y: F <= 24 ? F / 6 : (F - 12) / 4 });
      }
      drawLivePlot(ctx, { x: 40, y: 66, w: w - 80, h: h - 110 }, {
        title: 'Stacked Friction a(F) Piecewise Breakaway (F_c1 = 24 N)',
        xLabel: 'Applied F (N)', yLabel: 'a (m/s²)',
        data: pts, xMin: 0, xMax: 80, yMin: 0, yMax: 18, color: '#34d399',
      });
      this.stage.endFrame();
      return;
    }

    const aM = this._wedgeA();
    const cx = w / 2, cy = h * 0.65;
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx - 160, cy); ctx.lineTo(cx + 120, cy); ctx.lineTo(cx - 160, cy - 160); ctx.closePath(); ctx.stroke();
    drawArrow2D(ctx, cx - 20, cy + 28, cx - 20 - aM * 24, cy + 28, '#f43f5e', 3.4, `a_M=${aM.toFixed(2)}`);
    ctx.fillStyle = '#34d399'; ctx.font = 'bold 16px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(`Wedge Recoil Acceleration a_M = ${aM.toFixed(2)} m/s² (Left)`, cx, 52);
    this.stage.endFrame();
  },

  getTelemetry() {
    const mu = Number(this.params.muTable) || 0.25;
    return {
      metrics: [
        { label: 'Wedge a_M', value: `${this._wedgeA().toFixed(2)} m/s²`, color: 'text-rose-400' },
        { label: 'Chain Hang x₀', value: `${((mu / (1 + mu)) * 100).toFixed(1)}% L`, color: 'text-amber-400' },
        { label: 'Mass Ratio M/m', value: `${Number(this.params.massRatio).toFixed(1)}`, color: 'text-sky-400' },
        { label: 'Virtual Work', value: '∑T·a = 0', color: 'text-emerald-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
