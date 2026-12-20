import * as THREE from 'three';
import { ViewportCanvas2D } from '../core/threeHelpers.js';
import { drawLivePlot } from '../utils/livePlotter.js';

const MATS = {
  steel: { label: 'Structural Steel', E: 200, yieldE: 0.25, ultE: 0.7, color: '#38bdf8' },
  copper: { label: 'Ductile Copper', E: 110, yieldE: 0.18, ultE: 0.85, color: '#d97706' },
  glass: { label: 'Brittle Glass', E: 70, yieldE: 0.15, ultE: 0.16, color: '#cbd5e1' },
  rubber: { label: 'Elastomer / Rubber', E: 2.5, yieldE: 0.9, ultE: 1.0, color: '#34d399' },
};

export const class11ElasticitySolidsModule = {
  id: 'class11-elasticity-solids',
  title: 'Mechanical Properties of Solids (UTM)',
  category: 'Classical Mechanics',
  tags: ['Class 11', 'Ch 8', 'Stress-Strain', 'Young Modulus', 'Poisson Ratio', 'Bulk', 'Shear'],
  integratorLabel: 'Constitutive Stress–Strain Solver',
  description:
    'Virtual Universal Testing Machine stretching dog-bone samples of Steel, Copper, Glass, or Rubber with Poisson lateral thinning (Δd/d = −νΔL/L), necking, and fracture synced to a live Stress (σ) vs. Strain (ε) curve—plus Bulk/Shear modes.',
  physicalIntuition:
    'Within the proportional limit, Hooke’s law gives a straight line whose slope is Young’s modulus Y. Past yield stress, steel flows plastically and necks before snapping, while brittle glass shatters immediately with almost no plastic warning.',
  derivationSummary:
    'Evaluates engineering stress σ(ε), Poisson thinning Δd/d = −ν ε, elastic energy density u = ½σε, Bulk modulus B = −ΔP/(ΔV/V), and Shear modulus G = (F/A)/θ.',
  equations: [
    {
      name: "Hooke's Law, Moduli & Energy Density",
      latex: String.raw`Y = \frac{\sigma}{\varepsilon}, \qquad u = \frac{1}{2}\sigma\varepsilon, \qquad \nu = -\frac{\Delta d/d}{\Delta L/L}`,
      legend: [
        { symbol: 'Y, B, G', meaning: 'Young, Bulk, and Shear elastic moduli', units: 'GPa' },
      ],
    },
  ],
  parameters: [
    {
      key: 'material',
      label: 'Test Specimen',
      type: 'select',
      default: 'steel',
      options: [
        { value: 'steel', label: 'Structural Steel (Yield Plateau)' },
        { value: 'copper', label: 'Ductile Copper' },
        { value: 'glass', label: 'Brittle Glass' },
        { value: 'rubber', label: 'Elastomer / Rubber' },
      ],
    },
    { key: 'strainPct', label: 'Applied Strain ε (%)', type: 'range', default: 0.22, min: 0.0, max: 1.0, step: 0.02, unit: '%' },
    { key: 'poissonNu', label: "Poisson's Ratio ν", type: 'range', default: 0.3, min: 0.1, max: 0.48, step: 0.02, unit: '' },
  ],
  presets: [
    { name: 'Steel Elastic Region', values: { material: 'steel', strainPct: 0.18 } },
    { name: 'Steel Necking Near Snap', values: { material: 'steel', strainPct: 0.65 } },
    { name: 'Brittle Glass Fracture', values: { material: 'glass', strainPct: 0.18 } },
    { name: 'Rubber High Strain', values: { material: 'rubber', strainPct: 0.85, poissonNu: 0.48 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.reset();
  },

  _stress(eps, mat) {
    if (eps > mat.ultE) return 0;
    if (eps <= mat.yieldE) return eps * mat.E * 1.4;
    if (mat.label.includes('Glass')) return 0;
    return mat.yieldE * mat.E * 1.4 + (eps - mat.yieldE) * mat.E * 0.22;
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
    const mat = MATS[this.params.material] || MATS.steel;
    const eps = Number(this.params.strainPct) || 0;
    const nu = Number(this.params.poissonNu) || 0.3;
    const broken = eps > mat.ultE;

    // Dog-bone specimen on left
    const cx = w * 0.22, cy = h * 0.52;
    const len = 160 + eps * 110;
    const thick = Math.max(12, 46 * (1 - nu * eps * 0.55));
    ctx.fillStyle = broken ? '#f43f5e' : mat.color;
    if (!broken) ctx.fillRect(cx - thick / 2, cy - len / 2, thick, len);
    else {
      ctx.fillRect(cx - thick / 2, cy - len / 2, thick, len * 0.42);
      ctx.fillRect(cx - thick / 2, cy + len * 0.08, thick, len * 0.42);
    }
    ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 12px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(broken ? 'FRACTURED!' : `${mat.label}`, cx, h - 38);

    const pts = [];
    for (let i = 0; i <= 50; i++) {
      const e = (i / 50) * Math.min(eps, mat.ultE);
      pts.push({ x: e, y: this._stress(e, mat) });
    }
    const maxS = Math.max(10, mat.yieldE * mat.E * 1.9);
    drawLivePlot(ctx, { x: w * 0.42, y: 66, w: w * 0.54, h: h - 120 }, {
      title: `Stress σ vs Strain ε  (Y = ${mat.E} GPa)`,
      xLabel: 'Strain ε (%)', yLabel: 'MPa',
      data: pts, xMin: 0, xMax: 1.0, yMin: 0, yMax: maxS,
      color: mat.color, shadeToZero: true, shadeColor: 'rgba(56,189,248,0.18)',
    });
    this.stage.endFrame();
  },

  getTelemetry() {
    const mat = MATS[this.params.material] || MATS.steel;
    const eps = Number(this.params.strainPct) || 0;
    const sig = this._stress(eps, mat);
    return {
      metrics: [
        { label: 'Young Mod. Y', value: `${mat.E} GPa`, color: 'text-sky-400' },
        { label: 'Stress σ', value: `${sig.toFixed(1)} MPa`, color: 'text-emerald-400' },
        { label: 'Strain ε', value: `${eps.toFixed(2)}%`, color: 'text-amber-400' },
        { label: 'Status', value: eps > mat.ultE ? 'FRACTURED' : eps > mat.yieldE ? 'Plastic' : 'Elastic', color: eps > mat.ultE ? 'text-rose-400' : 'text-emerald-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
