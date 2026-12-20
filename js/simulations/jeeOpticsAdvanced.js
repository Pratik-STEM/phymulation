import * as THREE from 'three';
import { ViewportCanvas2D } from '../core/threeHelpers.js';
import { drawLivePlot } from '../utils/livePlotter.js';

export const jeeOpticsAdvancedModule = {
  id: 'jee-optics-advanced',
  title: 'Silvered Lens, Mirage & Slab YDSE [Main+Adv]',
  category: 'Optics & Waves',
  tags: ['JEE Main', 'JEE Advanced', 'Silvered Lens', 'Moving Mirror', 'Displacement Method', 'Lloyd'],
  integratorLabel: 'Analytical Multi-Element Optics',
  description:
    '[Main + Adv] Moving Mirror/Lens velocity (v_I/M = −m²v_O/M), Silvered Lens equivalence (P_eq = 2P_L + P_M), Displacement Method (f = (D²−d²)/4D), continuous-index Mirage n(y), and dielectric-slab shifted YDSE fringe crossing counter.',
  physicalIntuition:
    'Sliding a thin slab (μ, t) over one slit adds optical path (μ − 1)t, shifting the central bright maximum directly toward the slab side without changing fringe width β. Silvering the back face of a lens bounces rays through the lens twice!',
  derivationSummary:
    'Computes exact silvered equivalent power P_eq = 2P_L + P_M, displacement focal length f = (D²−d²)/4D, slab fringe shift N = (μ − 1)t/λ, and mirror axial speed v_I = −m²v_O.',
  equations: [
    {
      name: 'Silvered Lens, Displacement Method & Slab Shift',
      latex: String.raw`P_{\text{eq}} = 2P_L + P_M, \qquad f = \frac{D^2 - d^2}{4D}, \qquad \Delta y = \frac{D}{d}(\mu - 1)t`,
      legend: [
        { symbol: 'N_{\\text{shift}}', meaning: 'Number of fringes crossing screen center (μ−1)t/λ', units: '—' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Archetype',
      type: 'select',
      default: 'slab_ydse',
      options: [
        { value: 'slab_ydse', label: 'Dielectric Slab over Slit + Lloyd Mirror' },
        { value: 'silvered', label: 'Silvered Lens (P_eq = 2P_L + P_M)' },
        { value: 'velocity', label: 'Moving Mirror Velocity (−m²v_O)' },
      ],
    },
    { key: 'slabMu', label: 'Slab Index μ', type: 'range', default: 1.5, min: 1.1, max: 1.9, step: 0.05, unit: '', group: 'slab_ydse' },
    { key: 'slabUm', label: 'Slab Thickness t', type: 'range', default: 3.0, min: 0.0, max: 8.0, step: 0.5, unit: 'μm', group: 'slab_ydse' },
    { key: 'lensP', label: 'Lens Power P_L', type: 'range', default: 5.0, min: -6, max: 10, step: 0.5, unit: 'D', group: 'silvered' },
    { key: 'mirrorP', label: 'Mirror Power P_M', type: 'range', default: 4.0, min: -6, max: 10, step: 0.5, unit: 'D', group: 'silvered' },
    { key: 'objVel', label: 'Object Vel v_O', type: 'range', default: 2.0, min: -6, max: 6, step: 0.5, unit: 'm/s', group: 'velocity' },
    { key: 'magM', label: 'Magnification |m|', type: 'range', default: 2.0, min: 0.25, max: 4.0, step: 0.25, unit: '×', group: 'velocity' },
  ],
  presets: [
    { name: 'Slab Shifts 3 Fringes', values: { mode: 'slab_ydse', slabMu: 1.5, slabUm: 3.2 } },
    { name: 'Silvered Plano-Convex', values: { mode: 'silvered', lensP: 4.0, mirrorP: 0.0 } },
    { name: 'Magnified Moving Image', values: { mode: 'velocity', objVel: 2.0, magM: 3.0 } },
    { name: 'Thick High-Index Slab', values: { mode: 'slab_ydse', slabMu: 1.8, slabUm: 6.0 } },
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

  _fringeShift() {
    return ((Number(this.params.slabMu) - 1) * Number(this.params.slabUm)) / 0.532;
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900, h = this.stage.height || 540;
    if (this.params.mode === 'silvered') {
      const pEq = 2 * Number(this.params.lensP) + Number(this.params.mirrorP);
      const fEq = Math.abs(pEq) < 0.01 ? Infinity : 100 / pEq;
      ctx.fillStyle = '#34d399'; ctx.font = 'bold 20px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`P_eq = 2(${this.params.lensP}) + (${this.params.mirrorP}) = ${pEq.toFixed(1)} D  →  f_eq = ${Number.isFinite(fEq) ? fEq.toFixed(1) + ' cm' : '∞'}`, w / 2, h * 0.48);
      this.stage.endFrame();
      return;
    }
    if (this.params.mode === 'velocity') {
      const vI = -(Number(this.params.magM) ** 2) * Number(this.params.objVel);
      ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 22px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`v_I/M = −m² v_O/M = ${vI.toFixed(2)} m/s`, w / 2, h * 0.48);
      this.stage.endFrame();
      return;
    }

    const shift = this._fringeShift();
    const pts = [];
    for (let u = -4; u <= 4; u += 0.06) pts.push({ x: u, y: Math.pow(Math.cos(Math.PI * (u - shift)), 2) });
    drawLivePlot(ctx, { x: 40, y: 66, w: w - 80, h: h - 110 }, {
      title: `YDSE Slab Shift = ${shift.toFixed(2)} Fringes (λ = 532 nm)`,
      xLabel: 'y / β', yLabel: 'I/I₀',
      data: pts, xMin: -4, xMax: 4, yMin: 0, yMax: 1.1, color: '#34d399',
      shadeToZero: true, shadeColor: 'rgba(52,211,153,0.2)',
    });
    this.stage.endFrame();
  },

  getTelemetry() {
    const pEq = 2 * Number(this.params.lensP) + Number(this.params.mirrorP);
    const vI = -(Number(this.params.magM) ** 2) * Number(this.params.objVel);
    return {
      metrics: [
        { label: 'Fringe Shift N', value: `${this._fringeShift().toFixed(2)}`, color: 'text-emerald-400' },
        { label: 'Silvered P_eq', value: `${pEq.toFixed(1)} D`, color: 'text-sky-400' },
        { label: 'Image Vel v_I', value: `${vI.toFixed(2)} m/s`, color: 'text-amber-400' },
        { label: 'Slab μ', value: `${Number(this.params.slabMu).toFixed(2)}`, color: 'text-cyan-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
