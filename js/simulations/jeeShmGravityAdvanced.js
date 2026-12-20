import * as THREE from 'three';
import { ViewportCanvas2D, drawArrow2D } from '../core/threeHelpers.js';

export const jeeShmGravityAdvancedModule = {
  id: 'jee-shm-gravity-advanced',
  title: 'Cut-Spring t=0⁺, Reduced Mass & Cavity [Main+Adv]',
  category: 'Classical Mechanics',
  tags: ['JEE Main', 'JEE Advanced', 'Cut Spring', 'Reduced Mass', 'Gravity Cavity', 'Uniform Field'],
  integratorLabel: 'Instantaneous Constraint + Superposition',
  description:
    '[Main + Adv] Compare cutting a string (instant zero tension!) vs. cutting a spring (unchanged spring force at t=0⁺), two-block reduced-mass ω = √(k/μ), and off-center gravitational cavity uniform field g = −(4/3)πGρd.',
  physicalIntuition:
    'Springs cannot teleport their stretch, so force stays frozen right at t = 0⁺ after scissors snip an adjacent string! Inside any off-center spherical planet cavity, superposition (+ρ sphere plus −ρ cavity) cancels position dependence completely—yielding a strictly uniform field.',
  derivationSummary:
    'Evaluates reduced mass μ = m₁m₂/(m₁+m₂), physical pendulum optimal pivot l = k_gyr, and exact uniform cavity field g = −(4/3)πGρd.',
  equations: [
    {
      name: 'Reduced Mass & Uniform Gravity Cavity',
      latex: String.raw`\mu = \frac{m_1 m_2}{m_1+m_2}, \qquad \omega = \sqrt{\frac{k}{\mu}}, \qquad \vec{g}_{\text{cav}} = -\frac{4}{3}\pi G\rho\,\vec{d}`,
      legend: [
        { symbol: 'd', meaning: 'Offset vector from planet center to cavity center', units: 'm' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Archetype',
      type: 'select',
      default: 'cavity',
      options: [
        { value: 'cavity', label: 'Off-Center Spherical Gravity Cavity' },
        { value: 'cut', label: 'Cut String vs. Cut Spring (t = 0⁺)' },
        { value: 'reduced', label: 'Two-Block Reduced Mass (μ)' },
      ],
    },
    { key: 'm1', label: 'Mass m₁', type: 'range', default: 2, min: 1, max: 10, step: 0.5, unit: 'kg' },
    { key: 'm2', label: 'Mass m₂', type: 'range', default: 6, min: 1, max: 10, step: 0.5, unit: 'kg' },
    { key: 'springK', label: 'Spring k', type: 'range', default: 24, min: 5, max: 60, step: 1, unit: 'N/m', group: 'reduced' },
  ],
  presets: [
    { name: 'Uniform Cavity Field', values: { mode: 'cavity' } },
    { name: 'Instant t=0⁺ Cut String', values: { mode: 'cut', m1: 2, m2: 4 } },
    { name: 'Reduced Mass ω', values: { mode: 'reduced', m1: 2, m2: 6, springK: 24 } },
    { name: 'Equal-Mass System', values: { mode: 'reduced', m1: 4, m2: 4, springK: 32 } },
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

  _muStats() {
    const m1 = Number(this.params.m1) || 2, m2 = Number(this.params.m2) || 6;
    const mu = (m1 * m2) / (m1 + m2);
    const w = Math.sqrt((Number(this.params.springK) || 24) / mu);
    return { m1, m2, mu, w };
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900, h = this.stage.height || 540;
    const cx = w / 2, cy = h / 2;

    if (this.params.mode === 'cavity') {
      ctx.fillStyle = 'rgba(56,189,248,0.2)'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, cy, 130, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#060911'; ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(cx + 52, cy - 18, 44, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      for (const dy of [-18, 0, 18]) {
        drawArrow2D(ctx, cx + 68, cy - 18 + dy, cx + 30, cy - 8 + dy, '#34d399', 2.4);
      }
      ctx.fillStyle = '#34d399'; ctx.font = 'bold 15px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText('STRICTLY UNIFORM FIELD INSIDE CAVITY: g = −(4/3)πGρd', cx, 46);
      this.stage.endFrame();
      return;
    }

    const st = this._muStats();
    if (this.params.mode === 'cut') {
      const a1 = ((st.m1 + st.m2) * 9.81) / st.m1;
      ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 18px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`Cut bottom string at t = 0⁺ → Bottom m₂ falls at g = 9.81 m/s²`, cx, cy - 30);
      ctx.fillStyle = '#34d399';
      ctx.fillText(`Top m₁ snaps UP at a₁ = (m₁+m₂)g/m₁ = ${a1.toFixed(2)} m/s²`, cx, cy + 16);
      this.stage.endFrame();
      return;
    }

    ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 20px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(`Reduced Mass μ = ${st.mu.toFixed(2)} kg  ·  ω = √(k/μ) = ${st.w.toFixed(2)} rad/s`, cx, cy);
    this.stage.endFrame();
  },

  getTelemetry() {
    const st = this._muStats();
    return {
      metrics: [
        { label: 'Reduced Mass μ', value: `${st.mu.toFixed(2)} kg`, color: 'text-sky-400' },
        { label: 'Freq ω', value: `${st.w.toFixed(2)} rad/s`, color: 'text-emerald-400' },
        { label: 'Top a₁ (t=0⁺)', value: `${(((st.m1 + st.m2) * 9.81) / st.m1).toFixed(1)} m/s²`, color: 'text-amber-400' },
        { label: 'Cavity Field', value: 'Uniform!', color: 'text-cyan-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
