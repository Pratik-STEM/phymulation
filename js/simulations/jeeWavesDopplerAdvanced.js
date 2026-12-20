import * as THREE from 'three';
import { ViewportCanvas2D } from '../core/threeHelpers.js';
import { drawLivePlot } from '../utils/livePlotter.js';

export const jeeWavesDopplerAdvancedModule = {
  id: 'jee-waves-doppler-advanced',
  title: 'Composite Strings, End Correction & 2D Doppler',
  category: 'Optics & Waves',
  tags: ['JEE Main', 'JEE Advanced', 'Composite String', 'End Correction', 'Oblique Doppler'],
  integratorLabel: 'Analytical Wave Impedance + Retarded Time',
  description:
    '[Main + Adv | Doppler: Adv Only] Joined-string amplitude reflection/transmission (A_r, A_t), Resonance Tube end-correction practical (e = (l₂−3l₁)/2), and 2D oblique moving-source Doppler S-curve.',
  physicalIntuition:
    'Entering a denser string (v₂ < v₁) flips the reflected wave upside down (A_r < 0). Real resonance columns push their pressure node slightly past the open rim by end correction e ≈ 0.6 r.',
  derivationSummary:
    'Computes exact junction ratios A_r = (v₂−v₁)/(v₂+v₁) and A_t = 2v₂/(v₂+v₁), resonance speed v = 2f(l₂−l₁), and oblique Doppler f_obs = fv/(v − v_s cos θ).',
  equations: [
    {
      name: 'String Junction & Resonance End Correction',
      latex: String.raw`A_r = \frac{v_2-v_1}{v_2+v_1}A_i, \qquad \lambda = 2(l_2 - l_1), \qquad e = \frac{l_2 - 3l_1}{2}`,
      legend: [
        { symbol: 'e', meaning: 'Pipe open-end correction (~0.6 r)', units: 'cm' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Archetype',
      type: 'select',
      default: 'junction',
      options: [
        { value: 'junction', label: 'Composite String Junction (μ₁, μ₂)' },
        { value: 'endcorr', label: 'Resonance Tube End Correction' },
        { value: 'oblique', label: '2D Oblique Doppler S-Curve [Adv]' },
      ],
    },
    { key: 'vRatio', label: 'Speed Ratio v₂ / v₁', type: 'range', default: 0.45, min: 0.2, max: 2.5, step: 0.05, unit: '', group: 'junction' },
    { key: 'l1Cm', label: '1st Resonance l₁', type: 'range', default: 16.0, min: 10, max: 25, step: 0.5, unit: 'cm', group: 'endcorr' },
    { key: 'l2Cm', label: '2nd Resonance l₂', type: 'range', default: 50.5, min: 35, max: 75, step: 0.5, unit: 'cm', group: 'endcorr' },
    { key: 'vSource', label: 'Source Speed v_s', type: 'range', default: 40, min: 10, max: 120, step: 5, unit: 'm/s', group: 'oblique' },
  ],
  presets: [
    { name: 'Into Denser Rope (Inverted!)', values: { mode: 'junction', vRatio: 0.4 } },
    { name: 'Into Lighter Rope (Upright)', values: { mode: 'junction', vRatio: 2.1 } },
    { name: 'Lab End Correction (1.25 cm)', values: { mode: 'endcorr', l1Cm: 16, l2Cm: 50.5 } },
    { name: 'Fast Oblique Doppler Pass', values: { mode: 'oblique', vSource: 85 } },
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

    if (this.params.mode === 'oblique') {
      const vs = Number(this.params.vSource) || 40;
      const pts = [];
      for (let x = -200; x <= 200; x += 10) {
        const cosT = -x / Math.hypot(x, 60);
        pts.push({ x, y: (440 * 343) / (343 - vs * cosT) });
      }
      drawLivePlot(ctx, { x: 40, y: 66, w: w - 80, h: h - 110 }, {
        title: `2D Oblique Doppler S-Curve (f₀ = 440 Hz, v_s = ${vs} m/s)`,
        xLabel: 'x (m)', yLabel: 'Hz',
        data: pts, xMin: -200, xMax: 200, yMin: 300, yMax: 650, color: '#38bdf8',
      });
      this.stage.endFrame();
      return;
    }

    if (this.params.mode === 'endcorr') {
      const l1 = Number(this.params.l1Cm) || 16, l2 = Number(this.params.l2Cm) || 50.5;
      const lam = 2 * (l2 - l1);
      const e = (l2 - 3 * l1) / 2;
      ctx.fillStyle = '#34d399'; ctx.font = 'bold 20px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`λ = 2(l₂ − l₁) = ${lam.toFixed(1)} cm  ·  End Correction e = (l₂ − 3l₁)/2 = ${e.toFixed(2)} cm`, w / 2, h * 0.48);
      this.stage.endFrame();
      return;
    }

    const r = Number(this.params.vRatio) || 0.45;
    const Ar = (r - 1) / (r + 1);
    const At = (2 * r) / (r + 1);
    ctx.fillStyle = Ar < 0 ? '#f43f5e' : '#34d399'; ctx.font = 'bold 20px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(`A_r = ${Ar.toFixed(2)} A_i (${Ar < 0 ? 'INVERTED π Shift' : 'Upright'})  ·  A_t = ${At.toFixed(2)} A_i`, w / 2, h * 0.48);
    this.stage.endFrame();
  },

  getTelemetry() {
    const r = Number(this.params.vRatio) || 0.45;
    const Ar = (r - 1) / (r + 1);
    const l1 = Number(this.params.l1Cm) || 16, l2 = Number(this.params.l2Cm) || 50.5;
    return {
      metrics: [
        { label: 'Reflected A_r', value: `${Ar.toFixed(2)} A_i`, color: Ar < 0 ? 'text-rose-400' : 'text-emerald-400' },
        { label: 'Transmitted A_t', value: `${((2 * r) / (r + 1)).toFixed(2)} A_i`, color: 'text-sky-400' },
        { label: 'End Corr. e', value: `${((l2 - 3 * l1) / 2).toFixed(2)} cm`, color: 'text-amber-400' },
        { label: 'Mode', value: String(this.params.mode).toUpperCase(), color: 'text-cyan-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
