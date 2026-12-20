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
      onChangeReset: true,
      options: [
        { value: 'cavity', label: 'Off-Center Spherical Gravity Cavity' },
        { value: 'cut', label: 'Cut String vs. Cut Spring (t = 0⁺)' },
        { value: 'reduced', label: 'Two-Block Reduced Mass (μ)' },
      ],
    },
    { key: 'm1', label: 'Mass m₁', type: 'range', default: 2, min: 1, max: 10, step: 0.5, unit: 'kg', onChangeReset: true },
    { key: 'm2', label: 'Mass m₂', type: 'range', default: 6, min: 1, max: 10, step: 0.5, unit: 'kg', onChangeReset: true },
    { key: 'springK', label: 'Spring k', type: 'range', default: 24, min: 5, max: 60, step: 1, unit: 'N/m', group: 'reduced', onChangeReset: true },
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

  _muStats() {
    const m1 = Number(this.params.m1) || 2, m2 = Number(this.params.m2) || 6;
    const mu = (m1 * m2) / (m1 + m2);
    const w = Math.sqrt((Number(this.params.springK) || 24) / mu);
    return { m1, m2, mu, w };
  },

  reset() {
    this.simTime = 0;
    this.cutPhase = 0;
    this.y1 = 0; this.v1 = 0;
    this.y2 = 0; this.v2 = 0;
    this._render2D();
  },

  step(dt) {
    const cDt = Math.min(dt, 0.04);
    this.simTime += cDt;

    if (this.params.mode === 'cut') {
      const st = this._muStats();
      this.cutPhase += cDt;
      if (this.cutPhase > 0.75) {
        const a1 = -(st.m2 * 9.81) / st.m1;
        this.v1 += (a1 - 12 * this.y1) * cDt * 0.4;
        this.y1 += this.v1 * cDt;
        this.v2 += 9.81 * cDt * 18;
        this.y2 += this.v2 * cDt;
      }
      if (this.cutPhase > 3.6) {
        this.cutPhase = 0; this.y1 = 0; this.v1 = 0; this.y2 = 0; this.v2 = 0;
      }
    }
    this._render2D();
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900, h = this.stage.height || 540;
    const cx = w / 2, cy = h * 0.54;

    if (this.params.mode === 'cavity') {
      const R = Math.min(148, h * 0.34);
      const cavX = cx + R * 0.42, cavY = cy - R * 0.14, cavR = R * 0.36;

      // Planet sphere
      const pGrad = ctx.createRadialGradient(cx - 20, cy - 20, 10, cx, cy, R);
      pGrad.addColorStop(0, 'rgba(56,189,248,0.34)'); pGrad.addColorStop(1, 'rgba(15,23,42,0.85)');
      ctx.fillStyle = pGrad; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      // Offset vector d
      drawArrow2D(ctx, cx, cy, cavX, cavY, '#a78bfa', 2.2, 'd');

      // Cavity
      ctx.fillStyle = '#060911'; ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(cavX, cavY, cavR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      // Parallel uniform field arrows inside cavity
      const dx = cavX - cx, dy = cavY - cy;
      const dLen = Math.hypot(dx, dy) || 1;
      const ux = -dx / dLen, uy = -dy / dLen;
      for (const off of [-cavR * 0.42, 0, cavR * 0.42]) {
        const sx = cavX - uy * off - ux * cavR * 0.45;
        const sy = cavY + ux * off - uy * cavR * 0.45;
        drawArrow2D(ctx, sx, sy, sx + ux * cavR * 0.9, sy + uy * cavR * 0.9, '#34d399', 2.2);
      }

      // Falling test particles moving strictly in parallel inside the cavity
      for (let i = 0; i < 3; i++) {
        const u = ((this.simTime * 0.55 + i * 0.33) % 1);
        const off = (i - 1) * cavR * 0.4;
        const px = cavX - uy * off + ux * (-cavR * 0.65 + u * cavR * 1.3);
        const py = cavY + ux * off + uy * (-cavR * 0.65 + u * cavR * 1.3);
        ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(px, py, 4.5, 0, Math.PI * 2); ctx.fill();
      }

      ctx.fillStyle = '#34d399'; ctx.font = 'bold 14.5px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText('STRICTLY UNIFORM FIELD INSIDE CAVITY: g = −(4/3)πGρd', cx, 42);
      ctx.fillStyle = '#94a3b8'; ctx.font = '11.5px ui-monospace, monospace';
      ctx.fillText('Test masses fall along identical parallel paths independent of position', cx, 64);
      this.stage.endFrame();
      return;
    }

    const st = this._muStats();
    if (this.params.mode === 'cut') {
      const isCut = this.cutPhase > 0.75;
      const ceilY = 82;
      const m1y = 215 + this.y1 * 18;
      const m2y = 325 + this.y2;

      // Ceiling
      ctx.strokeStyle = '#64748b'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(cx - 80, ceilY); ctx.lineTo(cx + 80, ceilY); ctx.stroke();

      // Top spring (stretches/contracts smoothly)
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.6; ctx.beginPath();
      const coils = 10;
      for (let i = 0; i <= coils; i++) {
        const py = ceilY + ((m1y - 22 - ceilY) * i) / coils;
        const px = cx + (i === 0 || i === coils ? 0 : (i % 2 === 0 ? -12 : 12));
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Connecting string (snaps at cutPhase = 0.75)
      if (!isCut) {
        ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(cx, m1y + 22); ctx.lineTo(cx, m2y - 22); ctx.stroke();
      } else if (this.cutPhase < 1.1) {
        ctx.strokeStyle = '#f43f5e'; ctx.font = 'bold 14px ui-monospace, monospace'; ctx.textAlign = 'left';
        ctx.fillText('✂ SNIP! T_string = 0', cx + 18, (m1y + m2y) * 0.5);
      }

      // Blocks
      ctx.fillStyle = '#38bdf8'; ctx.fillRect(cx - 26, m1y - 22, 52, 44);
      ctx.fillStyle = '#0f172a'; ctx.font = 'bold 12px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`m₁=${st.m1}`, cx, m1y + 4);
      ctx.fillStyle = '#fbbf24'; ctx.fillRect(cx - 26, m2y - 22, 52, 44);
      ctx.fillStyle = '#0f172a'; ctx.fillText(`m₂=${st.m2}`, cx, m2y + 4);

      if (isCut) {
        const a1Up = (st.m2 * 9.81) / st.m1;
        drawArrow2D(ctx, cx - 50, m1y, cx - 50, m1y - Math.min(85, a1Up * 4.5), '#34d399', 3, `a₁↑`);
        drawArrow2D(ctx, cx + 50, m2y, cx + 50, m2y + 48, '#f43f5e', 3, 'g↓');
      }

      ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 14px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(isCut ? `t = 0⁺: Top snaps UP at a₁ = ${((st.m2 * 9.81) / st.m1).toFixed(2)} m/s² · Bottom falls at g` : 'Equilibrium: Spring force = (m₁ + m₂)g', cx, 42);
      this.stage.endFrame();
      return;
    }

    // Animated Reduced Mass Two-Block Spring Oscillator about fixed COM
    const trackY = h * 0.56;
    const comX = cx;
    const amp = 95;
    const rel = amp * Math.cos(st.w * this.simTime * 0.65);
    const x1 = comX - (st.m2 / (st.m1 + st.m2)) * rel - 55;
    const x2 = comX + (st.m1 / (st.m1 + st.m2)) * rel + 55;

    ctx.strokeStyle = '#334155'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(60, trackY + 26); ctx.lineTo(w - 60, trackY + 26); ctx.stroke();

    // Fixed COM dashed marker
    ctx.save(); ctx.setLineDash([5, 5]); ctx.strokeStyle = 'rgba(251,191,36,0.55)';
    ctx.beginPath(); ctx.moveTo(comX, trackY - 70); ctx.lineTo(comX, trackY + 55); ctx.stroke(); ctx.restore();
    ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 11px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText('FIXED COM', comX, trackY + 72);

    // Spring connecting blocks
    ctx.strokeStyle = '#34d399'; ctx.lineWidth = 2.6; ctx.beginPath();
    for (let i = 0; i <= 14; i++) {
      const px = x1 + 26 + ((x2 - 26 - (x1 + 26)) * i) / 14;
      const py = trackY + (i === 0 || i === 14 ? 0 : (i % 2 === 0 ? -12 : 12));
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Blocks
    const s1 = 44 + st.m1 * 1.8, s2 = 44 + st.m2 * 1.8;
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(x1 - s1 / 2, trackY - s1 / 2, s1, s1);
    ctx.fillStyle = '#0f172a'; ctx.font = 'bold 12px ui-monospace, monospace'; ctx.fillText(`m₁`, x1, trackY + 4);
    ctx.fillStyle = '#f43f5e'; ctx.fillRect(x2 - s2 / 2, trackY - s2 / 2, s2, s2);
    ctx.fillStyle = '#0f172a'; ctx.fillText(`m₂`, x2, trackY + 4);

    ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 15px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(`Reduced Mass μ = ${st.mu.toFixed(2)} kg  ·  ω = √(k/μ) = ${st.w.toFixed(2)} rad/s`, cx, 46);
    this.stage.endFrame();
  },

  getTelemetry() {
    const st = this._muStats();
    return {
      metrics: [
        { label: 'Reduced Mass μ', value: `${st.mu.toFixed(2)} kg`, color: 'text-sky-400' },
        { label: 'Freq ω', value: `${st.w.toFixed(2)} rad/s`, color: 'text-emerald-400' },
        { label: 'Top a₁ (t=0⁺)', value: `${((st.m2 * 9.81) / st.m1).toFixed(1)} m/s²`, color: 'text-amber-400' },
        { label: 'Cavity Field', value: 'Uniform!', color: 'text-cyan-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
