import * as THREE from 'three';
import { ViewportCanvas2D } from '../core/threeHelpers.js';
import { drawLivePlot } from '../utils/livePlotter.js';

export const jeeModernPhysicsAdvancedModule = {
  id: 'jee-modern-physics-advanced',
  title: 'Coolidge X-Rays, Recoil & Decay Chains [Adv]',
  category: 'Quantum Mechanics',
  tags: ['JEE Advanced', 'X-Rays', 'Moseley Law', 'Sequential Decay', 'Atomic Recoil', 'Threshold KE'],
  integratorLabel: 'Bateman Decay + Bremsstrahlung',
  description:
    '[Adv Only: X-Rays & Decay / Main + Adv: Recoil] Coolidge X-ray tube continuous spectrum (λ_min = 12400/V Å) + K_α/K_β spikes & Moseley line, atomic recoil photon shift ΔE − (ΔE)²/2Mc², and sequential decay A → B → C marking exact daughter peak t_max.',
  physicalIntuition:
    'Doubling X-ray tube voltage cuts minimum cutoff wavelength λ_min in half regardless of target metal—characteristic K_α spikes only appear once electron energy eV beats the shell binding energy! In sequential decay A→B→C, daughter population peaks when production equals decay (λ₁N_A = λ₂N_B).',
  derivationSummary:
    'Evaluates Duane–Hunt cutoff λ_min = 12400/V Å, Bateman daughter curve N_B(t) = N₀[λ₁/(λ₂−λ₁)](e^(−λ₁t) − e^(−λ₂t)), peak t_max = ln(λ₂/λ₁)/(λ₂−λ₁), and endothermic threshold K_th = |Q|(1 + m_p/m_t).',
  equations: [
    {
      name: 'X-Ray Cutoff, Moseley & Bateman Peak',
      latex: String.raw`\lambda_{\min} = \frac{12400}{V}\,\text{\AA}, \qquad t_{\max} = \frac{\ln(\lambda_2/\lambda_1)}{\lambda_2 - \lambda_1}, \qquad K_{\text{th}} = |Q|\!\left(1 + \frac{m_p}{m_t}\right)`,
      legend: [
        { symbol: 't_{\\max}', meaning: 'Exact time when daughter B reaches maximum population', units: 's' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Archetype',
      type: 'select',
      default: 'xray',
      options: [
        { value: 'xray', label: 'Coolidge X-Ray Spectrum [Adv Only]' },
        { value: 'chain', label: 'Sequential Decay A→B→C [Adv Only]' },
      ],
    },
    { key: 'tubeKv', label: 'Tube Voltage V', type: 'range', default: 40, min: 15, max: 80, step: 5, unit: 'kV', group: 'xray' },
    { key: 'lam1', label: 'Parent Decay λ₁', type: 'range', default: 0.25, min: 0.1, max: 0.6, step: 0.05, unit: '1/s', group: 'chain' },
    { key: 'lam2', label: 'Daughter Decay λ₂', type: 'range', default: 0.6, min: 0.15, max: 1.2, step: 0.05, unit: '1/s', group: 'chain' },
  ],
  presets: [
    { name: '40 kV X-Ray (0.31 Å Cutoff)', values: { mode: 'xray', tubeKv: 40 } },
    { name: '80 kV Hard X-Ray (0.155 Å)', values: { mode: 'xray', tubeKv: 80 } },
    { name: 'Bateman Daughter Peak', values: { mode: 'chain', lam1: 0.25, lam2: 0.7 } },
    { name: 'Slow Daughter Accumulation', values: { mode: 'chain', lam1: 0.5, lam2: 0.2 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.reset();
  },

  _tMax() {
    const l1 = Number(this.params.lam1) || 0.25;
    const l2 = Number(this.params.lam2) || 0.6;
    if (Math.abs(l1 - l2) < 0.01) return 1 / l1;
    return Math.log(l2 / l1) / (l2 - l1);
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
      const l1 = Number(this.params.lam1) || 0.25, l2 = Number(this.params.lam2) || 0.6;
      const pts = [];
      for (let t = 0; t <= 12; t += 0.2) {
        const NB = Math.abs(l1 - l2) < 0.01 ? 100 * l1 * t * Math.exp(-l1 * t) : 100 * (l1 / (l2 - l1)) * (Math.exp(-l1 * t) - Math.exp(-l2 * t));
        pts.push({ x: t, y: Math.max(0, NB) });
      }
      drawLivePlot(ctx, { x: 40, y: 66, w: w - 80, h: h - 110 }, {
        title: `Bateman Daughter N_B(t) · Exact Peak t_max = ${this._tMax().toFixed(2)} s`,
        xLabel: 't (s)', yLabel: 'N_B',
        data: pts, xMin: 0, xMax: 12, yMin: 0, yMax: 85, color: '#34d399',
      });
      this.stage.endFrame();
      return;
    }

    const V = (Number(this.params.tubeKv) || 40) * 1000;
    const lamMin = 12400 / V;
    const pts = [];
    for (let l = 0.05; l <= 2.2; l += 0.025) {
      let I = l < lamMin ? 0 : (1 / (l * l)) * (1 - lamMin / l) * 0.45;
      if (V >= 35000 && Math.abs(l - 0.71) < 0.03) I += 1.9; // K_alpha spike
      if (V >= 35000 && Math.abs(l - 0.63) < 0.025) I += 0.9; // K_beta spike
      pts.push({ x: l, y: I });
    }
    drawLivePlot(ctx, { x: 40, y: 66, w: w - 80, h: h - 110 }, {
      title: `Coolidge X-Ray Spectrum (${this.params.tubeKv} kV) · λ_min = ${lamMin.toFixed(3)} Å`,
      xLabel: 'Wavelength λ (Å)', yLabel: 'I (rel.)',
      data: pts, xMin: 0, xMax: 2.2, yMin: 0, yMax: 2.8, color: '#38bdf8',
    });
    this.stage.endFrame();
  },

  getTelemetry() {
    const V = (Number(this.params.tubeKv) || 40) * 1000;
    return {
      metrics: [
        { label: 'Cutoff λ_min', value: `${(12400 / V).toFixed(3)} Å`, color: 'text-sky-400' },
        { label: 'Bateman t_max', value: `${this._tMax().toFixed(2)} s`, color: 'text-emerald-400' },
        { label: 'Tube Voltage', value: `${this.params.tubeKv} kV`, color: 'text-amber-400' },
        { label: 'K_α Line', value: V >= 35000 ? 'Excited!' : 'Sub-threshold', color: V >= 35000 ? 'text-rose-400' : 'text-slate-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
