import * as THREE from 'three';
import { ViewportCanvas2D } from '../core/threeHelpers.js';
import { drawLivePlot } from '../utils/livePlotter.js';

export const class12RayOpticsModule = {
  id: 'class12-ray-optics',
  title: 'Lens Maker, Prism δ–i & Telescopes',
  category: 'Optics & Waves',
  tags: ['Class 12', 'Ch 9', 'Lens Maker', 'Immersed Lens', 'Prism Minimum Deviation', 'Telescope'],
  integratorLabel: 'Analytical Refractive & Instrument Optics',
  description:
    'Immerse a glass convex lens (n = 1.50) in Air, Water (1.33), or CS₂ (1.63) to watch it flip into a diverging lens! Plot the asymmetric prism δ–i curve locating minimum deviation δ_m, or inspect Compound Microscope & Telescope magnification.',
  physicalIntuition:
    'A lens bends light only because its refractive index differs from its surroundings: submerge glass in higher-index CS₂ (1.63) and (n_lens/n_med − 1) turns negative—making a convex lens act concave!',
  derivationSummary:
    'Evaluates Lens Maker 1/f = (n₂/n₁ − 1)(1/R₁ − 1/R₂), prism minimum deviation n = sin((A + δ_m)/2)/sin(A/2), and telescope angular magnification M = f_o / f_e.',
  equations: [
    {
      name: "Lens Maker's Formula & Prism Index",
      latex: String.raw`\frac{1}{f} = \left(\frac{n_2}{n_1}-1\right)\!\left(\frac{1}{R_1}-\frac{1}{R_2}\right), \qquad n = \frac{\sin\frac{A+\delta_m}{2}}{\sin\frac{A}{2}}`,
      legend: [
        { symbol: String.raw`\delta_m`, meaning: 'Minimum angle of deviation where i = e', units: 'deg' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Lab Mode',
      type: 'select',
      default: 'lensmaker',
      options: [
        { value: 'lensmaker', label: 'Mode A — Lens Maker & Immersed Medium' },
        { value: 'prism', label: 'Mode B — Prism δ–i Minimum Deviation Curve' },
        { value: 'telescope', label: 'Mode C — Astronomical Telescope (f_o / f_e)' },
      ],
    },
    { key: 'nLens', label: 'Lens Index n_lens', type: 'range', default: 1.5, min: 1.3, max: 1.9, step: 0.02, unit: '', group: 'lensmaker' },
    { key: 'nMedium', label: 'Medium Index n_med', type: 'range', default: 1.0, min: 1.0, max: 1.7, step: 0.03, unit: '', group: 'lensmaker' },
    { key: 'apexA', label: 'Prism Apex A', type: 'range', default: 60, min: 40, max: 75, step: 1, unit: '°', group: 'prism' },
    { key: 'foCm', label: 'Objective f_o', type: 'range', default: 90, min: 30, max: 150, step: 5, unit: 'cm', group: 'telescope' },
    { key: 'feCm', label: 'Eyepiece f_e', type: 'range', default: 5, min: 2, max: 20, step: 1, unit: 'cm', group: 'telescope' },
  ],
  presets: [
    { name: 'Glass Lens in Air (f > 0)', values: { mode: 'lensmaker', nLens: 1.5, nMedium: 1.0 } },
    { name: 'Glass in CS₂ (Flips Diverging!)', values: { mode: 'lensmaker', nLens: 1.5, nMedium: 1.63 } },
    { name: '60° Prism δ_m U-Curve', values: { mode: 'prism', apexA: 60, nLens: 1.52 } },
    { name: 'High-Power Telescope (18×)', values: { mode: 'telescope', foCm: 90, feCm: 5 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.reset();
  },

  _focalCm() {
    const n2 = Number(this.params.nLens) || 1.5;
    const n1 = Number(this.params.nMedium) || 1.0;
    const invF = (n2 / n1 - 1) * (1 / 20 - 1 / -20);
    return Math.abs(invF) < 1e-4 ? Infinity : 1 / invF;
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

    if (this.params.mode === 'prism') {
      const A = ((Number(this.params.apexA) || 60) * Math.PI) / 180;
      const n = Number(this.params.nLens) || 1.52;
      const pts = [];
      let dMin = 999;
      for (let iDeg = 28; iDeg <= 80; iDeg += 1) {
        const i = (iDeg * Math.PI) / 180;
        const r1 = Math.asin(Math.min(1, Math.sin(i) / n));
        const r2 = A - r1;
        const sinE = n * Math.sin(r2);
        if (Math.abs(sinE) > 1) continue;
        const e = Math.asin(sinE);
        const delDeg = ((i + e - A) * 180) / Math.PI;
        pts.push({ x: iDeg, y: delDeg });
        if (delDeg < dMin) dMin = delDeg;
      }
      drawLivePlot(ctx, { x: 40, y: 66, w: w - 80, h: h - 110 }, {
        title: `Prism δ–i Curve · Minimum Deviation δ_m = ${dMin.toFixed(1)}°`,
        xLabel: 'i (°)', yLabel: 'δ (°)',
        data: pts, xMin: 25, xMax: 85, yMin: 25, yMax: 75, color: '#fbbf24',
      });
      this.stage.endFrame();
      return;
    }

    if (this.params.mode === 'telescope') {
      const fo = Number(this.params.foCm) || 90;
      const fe = Number(this.params.feCm) || 5;
      ctx.fillStyle = '#34d399'; ctx.font = 'bold 20px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`Astronomical Telescope  ·  M = f_o / f_e = ${(fo / fe).toFixed(1)}×  ·  Tube L = ${fo + fe} cm`, w / 2, h * 0.48);
      this.stage.endFrame();
      return;
    }

    const f = this._focalCm();
    const isDiv = f < 0;
    const cx = w / 2, cy = h / 2;
    ctx.fillStyle = 'rgba(56,189,248,0.12)'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(cx, cy, 18, 96, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = isDiv ? '#f43f5e' : '#34d399'; ctx.lineWidth = 2.6;
    for (const dy of [-40, 0, 40]) {
      ctx.beginPath(); ctx.moveTo(60, cy + dy); ctx.lineTo(cx, cy + dy);
      ctx.lineTo(w - 60, isDiv ? cy + dy * 1.9 : cy - dy * 0.7);
      ctx.stroke();
    }
    ctx.fillStyle = isDiv ? '#f43f5e' : '#34d399';
    ctx.font = 'bold 16px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(
      `f = ${Number.isFinite(f) ? f.toFixed(1) + ' cm' : '∞'}  (${isDiv ? 'DIVERGING — n_med > n_lens!' : 'CONVERGING'})`,
      cx, 48,
    );
    this.stage.endFrame();
  },

  getTelemetry() {
    const f = this._focalCm();
    return {
      metrics: [
        { label: 'Focal Length f', value: Number.isFinite(f) ? `${f.toFixed(1)} cm` : '∞', color: f < 0 ? 'text-rose-400' : 'text-emerald-400' },
        { label: 'Behavior', value: f < 0 ? 'Diverging' : 'Converging', color: f < 0 ? 'text-rose-400' : 'text-sky-400' },
        { label: 'Telescope M', value: `${((Number(this.params.foCm) || 90) / Math.max(1, Number(this.params.feCm) || 5)).toFixed(1)}×`, color: 'text-amber-400' },
        { label: 'n₂ / n₁', value: `${((Number(this.params.nLens) || 1.5) / Math.max(0.5, Number(this.params.nMedium) || 1)).toFixed(2)}`, color: 'text-cyan-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
