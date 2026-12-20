import * as THREE from 'three';
import { ViewportCanvas2D, drawArrow2D } from '../core/threeHelpers.js';

export const jeeRigidBodyAdvancedModule = {
  id: 'jee-rigid-body-advanced',
  title: 'Toppling, Pure Rolling & Percussion [Adv Heavy]',
  category: 'Classical Mechanics',
  tags: ['JEE Advanced', 'Toppling', 'Slipping', 'Center of Percussion', 'Impulse'],
  integratorLabel: 'Rigid-Body Impulse Criterion Solver',
  description:
    '[Main + Adv | Adv Heavy] Slipping vs. Toppling block pushing criterion (h > b/2μ_s), horizontal impulse height h = I/mR for instant zero-friction pure rolling, and hinged-rod bullet impact at Center of Percussion y = 2L/3.',
  physicalIntuition:
    'Pushing high on a box shifts the normal reaction line forward until it hits the front corner, causing toppling before slipping whenever h > b/2μ_s. Struck at the exact Center of Percussion (2L/3 down a uniform rod), the hinge feels zero horizontal jerk!',
  derivationSummary:
    'Compares F_topple = mgb/(2h) vs F_slip = μ_s mg, instant rolling height h = I/(mR) = βR, and hinge impulse J_h = J(1 − 3y/2L).',
  equations: [
    {
      name: 'Toppling vs. Slipping & Center of Percussion',
      latex: String.raw`F_{\text{top}} = \frac{mgb}{2h}, \qquad h_{\text{roll}} = \frac{I}{mR}, \qquad y_{\text{perc}} = \frac{2}{3}L`,
      legend: [
        { symbol: 'J_h', meaning: 'Horizontal hinge impulse vanishing at y = 2L/3', units: 'N·s' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Archetype',
      type: 'select',
      default: 'topple',
      options: [
        { value: 'topple', label: 'Slipping vs. Toppling Lab' },
        { value: 'percussion', label: 'Hinged Rod Center of Percussion' },
        { value: 'impulse_roll', label: 'Instant Pure Rolling Height (I/mR)' },
      ],
    },
    { key: 'pushHeight', label: 'Push Height h/H', type: 'range', default: 0.72, min: 0.1, max: 1.0, step: 0.02, unit: '' },
    { key: 'muS', label: 'Static Friction μ_s', type: 'range', default: 0.45, min: 0.1, max: 0.9, step: 0.05, unit: '', group: 'topple' },
    { key: 'hitRatio', label: 'Impact Pos y/L', type: 'range', default: 0.67, min: 0.1, max: 1.0, step: 0.01, unit: '', group: 'percussion' },
    { key: 'betaShape', label: 'Shape β = I/mR²', type: 'range', default: 0.4, min: 0.4, max: 1.0, step: 0.1, unit: '', group: 'impulse_roll' },
  ],
  presets: [
    { name: 'Topples Before Slipping!', values: { mode: 'topple', pushHeight: 0.88, muS: 0.65 } },
    { name: 'Slips Safely Flat', values: { mode: 'topple', pushHeight: 0.25, muS: 0.35 } },
    { name: 'Sweet Spot y = 2L/3 (J_h=0)', values: { mode: 'percussion', hitRatio: 0.67 } },
    { name: 'Sphere Sweet Spot (0.4 R)', values: { mode: 'impulse_roll', betaShape: 0.4, pushHeight: 0.4 } },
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
    const cx = w / 2, cy = h * 0.56;

    if (this.params.mode === 'percussion') {
      const yR = Number(this.params.hitRatio) || 0.67;
      const Jhinge = 1 - 1.5 * yR;
      const rodH = 260, topY = 120;
      ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(cx, topY); ctx.lineTo(cx, topY + rodH); ctx.stroke();
      const hy = topY + yR * rodH;
      drawArrow2D(ctx, cx - 120, hy, cx - 10, hy, '#fbbf24', 3.4, 'J');
      drawArrow2D(ctx, cx, topY, cx - Jhinge * 110, topY, Math.abs(Jhinge) < 0.05 ? '#34d399' : '#f43f5e', 3, `J_h=${Jhinge.toFixed(2)}J`);
      ctx.fillStyle = Math.abs(Jhinge) < 0.05 ? '#34d399' : '#e2e8f0';
      ctx.font = 'bold 16px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(Math.abs(Jhinge) < 0.05 ? 'CENTER OF PERCUSSION (y = 2L/3) — ZERO HINGE IMPULSE!' : `Hinge Impulse J_h = ${Jhinge.toFixed(2)} J`, cx, 64);
      this.stage.endFrame();
      return;
    }

    if (this.params.mode === 'impulse_roll') {
      const beta = Number(this.params.betaShape) || 0.4;
      const R = 96;
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
      const sweetY = cy - beta * R;
      drawArrow2D(ctx, cx - 150, sweetY, cx - 10, sweetY, '#34d399', 3.2, `h=${beta.toFixed(1)}R`);
      ctx.fillStyle = '#34d399'; ctx.font = 'bold 16px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`Instant Pure Rolling Height h = I / mR = ${beta.toFixed(2)} R (Zero Friction Impulse)`, cx, 64);
      this.stage.endFrame();
      return;
    }

    const b = 120, H = 200;
    const hPx = Number(this.params.pushHeight) * H;
    const mu = Number(this.params.muS) || 0.45;
    const toppleFirst = (b / 2) / Math.max(10, hPx) < mu;
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(80, cy + 100); ctx.lineTo(w - 80, cy + 100); ctx.stroke();
    ctx.save();
    ctx.translate(cx + b / 2, cy + 100);
    if (toppleFirst) ctx.rotate(0.18);
    ctx.fillStyle = toppleFirst ? 'rgba(244,63,94,0.35)' : 'rgba(56,189,248,0.35)';
    ctx.strokeStyle = toppleFirst ? '#f43f5e' : '#38bdf8';
    ctx.fillRect(-b, -H, b, H); ctx.strokeRect(-b, -H, b, H);
    drawArrow2D(ctx, -b - 95, -hPx, -b, -hPx, '#fbbf24', 3.2, 'F');
    ctx.restore();
    ctx.fillStyle = toppleFirst ? '#f43f5e' : '#34d399';
    ctx.font = 'bold 16px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(toppleFirst ? 'TOPPLES FIRST! (h > b / 2μ_s)' : 'SLIPS FIRST! (h ≤ b / 2μ_s)', cx, 58);
    this.stage.endFrame();
  },

  getTelemetry() {
    const mu = Number(this.params.muS) || 0.45;
    const topFirst = (0.5 * 120) / Math.max(10, Number(this.params.pushHeight) * 200) < mu;
    return {
      metrics: [
        { label: 'Criterion', value: topFirst ? 'TOPPLES' : 'SLIPS', color: topFirst ? 'text-rose-400' : 'text-emerald-400' },
        { label: 'Hinge Impulse', value: `${(1 - 1.5 * Number(this.params.hitRatio)).toFixed(2)} J`, color: 'text-amber-400' },
        { label: 'Sweet Spot h', value: `${Number(this.params.betaShape).toFixed(2)} R`, color: 'text-sky-400' },
        { label: 'μ_s', value: `${mu.toFixed(2)}`, color: 'text-cyan-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
