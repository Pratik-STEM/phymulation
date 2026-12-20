import * as THREE from 'three';
import { ViewportCanvas2D, drawArrow2D } from '../core/threeHelpers.js';
import { drawLivePlot } from '../utils/livePlotter.js';

export const jeeElectrostaticsAdvancedModule = {
  id: 'jee-electrostatics-advanced',
  title: 'Conducting Cavities, Images & Heat Loss [Adv]',
  category: 'Electrodynamics',
  tags: ['JEE Advanced', 'Method of Images', 'Conducting Cavity', 'Capacitor Heat Loss', 'Earthing'],
  integratorLabel: 'Analytical Image & Energy Loss Solver',
  description:
    '[Main + Adv | Adv Heavy] Hollow conducting cavity shielding & shell earthing, Method of Images near a grounded plate (σ(r) = −qd / 2π(r²+d²)^(3/2), F = kq²/4d²), and Capacitor Switching exact heat loss H = W_b − ΔU.',
  physicalIntuition:
    'Placing +q near a grounded infinite plane mimics a dipole with virtual image −q behind the mirror, pulling +q inward by F = kq²/(4d²). Reconnecting two differently charged capacitors always wastes exact energy H = ½C_eq(V₁ − V₂)² as spark/heat regardless of wire resistance!',
  derivationSummary:
    'Computes exact image force F = kq²/(4d²), induced plate density σ(r), and capacitor redistribution loss H = [C₁C₂/(2(C₁+C₂))](V₁ − V₂)².',
  equations: [
    {
      name: 'Method of Images & Capacitor Heat Loss',
      latex: String.raw`F_{\text{img}} = \frac{kq^2}{4d^2}, \qquad H = \frac{C_1 C_2}{2(C_1+C_2)}(V_1 - V_2)^2`,
      legend: [
        { symbol: String.raw`\sigma(r)`, meaning: 'Induced plate charge density −qd / 2π(r²+d²)^(3/2)', units: 'μC/m²' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Archetype',
      type: 'select',
      default: 'images',
      options: [
        { value: 'images', label: 'Method of Images (Grounded Plate)' },
        { value: 'caploss', label: 'Capacitor Switching Heat Loss' },
        { value: 'cavity', label: 'Conducting Cavity Shielding' },
      ],
    },
    { key: 'distM', label: 'Charge Distance d', type: 'range', default: 1.5, min: 0.5, max: 4.0, step: 0.1, unit: 'm', group: 'images' },
    { key: 'chargeUc', label: 'Charge q', type: 'range', default: 4.0, min: 1.0, max: 10.0, step: 0.5, unit: 'μC', group: 'images' },
    { key: 'v1', label: 'Cap 1 Voltage V₁', type: 'range', default: 20, min: -40, max: 40, step: 2, unit: 'V', group: 'caploss' },
    { key: 'v2', label: 'Cap 2 Voltage V₂', type: 'range', default: -10, min: -40, max: 40, step: 2, unit: 'V', group: 'caploss' },
    { key: 'earthOuter', label: 'Earth Outer Shell', type: 'toggle', default: true, group: 'cavity' },
  ],
  presets: [
    { name: 'Near-Plate Image Pull', values: { mode: 'images', distM: 1.0, chargeUc: 6 } },
    { name: 'Reverse Polarity Heat Spark!', values: { mode: 'caploss', v1: 30, v2: -30 } },
    { name: 'Grounded Cavity Shielding', values: { mode: 'cavity', earthOuter: true } },
    { name: 'Isolated Outer Shell (+q)', values: { mode: 'cavity', earthOuter: false } },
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

  _imageForceN() {
    const q = (Number(this.params.chargeUc) || 4) * 1e-6;
    const d = Math.max(0.2, Number(this.params.distM) || 1.5);
    return (8.988e9 * q * q) / (4 * d * d);
  },

  _heatLossUj() {
    const C1 = 4, C2 = 6; // μF
    const dv = Number(this.params.v1) - Number(this.params.v2);
    return (C1 * C2 * dv * dv) / (2 * (C1 + C2));
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900, h = this.stage.height || 540;
    const cx = w / 2, cy = h / 2;

    if (this.params.mode === 'caploss') {
      const H = this._heatLossUj();
      ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 20px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`Reconnecting C₁=4μF (${this.params.v1}V) & C₂=6μF (${this.params.v2}V)`, cx, cy - 36);
      ctx.fillStyle = '#f43f5e'; ctx.font = 'bold 24px ui-monospace, monospace';
      ctx.fillText(`Exact Heat Lost H = ${H.toFixed(0)} μJ`, cx, cy + 12);
      this.stage.endFrame();
      return;
    }

    if (this.params.mode === 'cavity') {
      ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 22;
      ctx.beginPath(); ctx.arc(cx, cy, 110, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#f43f5e'; ctx.beginPath(); ctx.arc(cx + 34, cy - 16, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = this.params.earthOuter ? '#34d399' : '#fbbf24';
      ctx.font = 'bold 15px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(this.params.earthOuter ? 'OUTER SHELL EARTHED: σ_out = 0 (Perfect External Shield!)' : 'ISOLATED: Uniform σ_out regardless of inner charge position!', cx, 52);
      this.stage.endFrame();
      return;
    }

    const d = Number(this.params.distM) || 1.5;
    const dx = d * 48;
    ctx.strokeStyle = '#34d399'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(cx, 72); ctx.lineTo(cx, h - 72); ctx.stroke();
    ctx.fillStyle = '#f43f5e'; ctx.beginPath(); ctx.arc(cx - dx, cy, 15, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#38bdf8'; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(cx + dx, cy, 15, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    drawArrow2D(ctx, cx - dx, cy, cx - dx * 0.25, cy, '#fbbf24', 3, 'F_img');
    ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 15px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(`Image Force F = kq² / (4d²) = ${(this._imageForceN() * 1e3).toFixed(2)} mN`, cx, 46);
    this.stage.endFrame();
  },

  getTelemetry() {
    return {
      metrics: [
        { label: 'Image Force', value: `${(this._imageForceN() * 1e3).toFixed(2)} mN`, color: 'text-amber-400' },
        { label: 'Cap Heat Loss', value: `${this._heatLossUj().toFixed(0)} μJ`, color: 'text-rose-400' },
        { label: 'Outer Shell', value: this.params.earthOuter ? 'Earthed (σ=0)' : 'Charged', color: 'text-emerald-400' },
        { label: 'Distance d', value: `${Number(this.params.distM).toFixed(1)} m`, color: 'text-sky-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
