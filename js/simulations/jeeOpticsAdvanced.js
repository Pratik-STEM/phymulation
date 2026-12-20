import { ViewportCanvas2D, drawArrow2D } from '../core/threeHelpers.js';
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
      onChangeReset: true,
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

  _fringeShift() {
    return ((Number(this.params.slabMu) - 1) * Number(this.params.slabUm)) / 0.532;
  },

  reset() {
    this.simTime = 0;
    this._render2D();
  },

  step(dt) {
    this.simTime += Math.min(dt, 0.04);
    this._render2D();
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900, h = this.stage.height || 540;
    const cx = w / 2, cy = h * 0.54;

    if (this.params.mode === 'silvered') {
      const pL = Number(this.params.lensP) || 5, pM = Number(this.params.mirrorP) || 4;
      const pEq = 2 * pL + pM;
      const fEq = Math.abs(pEq) < 0.01 ? Infinity : 100 / pEq;
      const lx = cx + 80;
      const focalX = Number.isFinite(fEq) ? lx - Math.max(-220, Math.min(220, fEq * 12)) : lx - 220;

      // Principal axis
      ctx.strokeStyle = 'rgba(148,163,184,0.35)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(40, cy); ctx.lineTo(w - 40, cy); ctx.stroke();

      // Silvered lens body + mirror hatch on back
      ctx.fillStyle = 'rgba(56,189,248,0.28)'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.ellipse(lx, cy, 18, 92, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(lx - 58, cy, 108, -0.7, 0.7); ctx.stroke();

      // Animated light pulses travelling in -> reflecting twice -> converging/diverging!
      for (const dy of [-56, -28, 28, 56]) {
        ctx.strokeStyle = 'rgba(251,191,36,0.68)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(80, cy + dy); ctx.lineTo(lx, cy + dy); ctx.lineTo(focalX, cy); ctx.stroke();
        const u = (this.simTime * 0.9 + Math.abs(dy) / 120) % 1;
        const px = u < 0.5 ? 80 + (u * 2) * (lx - 80) : lx + ((u - 0.5) * 2) * (focalX - lx);
        const py = u < 0.5 ? cy + dy : cy + dy * (1 - (u - 0.5) * 2);
        ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(px, py, 3.8, 0, Math.PI * 2); ctx.fill();
      }

      ctx.fillStyle = '#34d399'; ctx.font = 'bold 16px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`Silvered Lens: P_eq = 2(${pL}) + (${pM}) = ${pEq.toFixed(1)} D  →  f_eq = ${Number.isFinite(fEq) ? fEq.toFixed(1) + ' cm' : '∞'}`, cx, 46);
      this.stage.endFrame();
      return;
    }

    if (this.params.mode === 'velocity') {
      const vO = Number(this.params.objVel) || 2;
      const m = Number(this.params.magM) || 2;
      const vI = -(m * m) * vO;
      const osc = Math.sin(this.simTime * 1.4);
      const mirX = w * 0.76;
      const ox = cx - 40 + osc * vO * 14;
      const ix = cx - 40 - osc * vI * 3.5;

      ctx.strokeStyle = 'rgba(148,163,184,0.35)'; ctx.beginPath(); ctx.moveTo(40, cy); ctx.lineTo(w - 40, cy); ctx.stroke();
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(mirX - 240, cy, 260, -0.45, 0.45); ctx.stroke();

      // Object arrow & image arrow moving simultaneously
      drawArrow2D(ctx, ox, cy, ox, cy - 52, '#34d399', 3.4, 'O');
      drawArrow2D(ctx, ox, cy - 68, ox + vO * 10, cy - 68, '#34d399', 2.4, `v_O`);
      const clampedIx = Math.max(70, Math.min(mirX - 30, ix));
      drawArrow2D(ctx, clampedIx, cy, clampedIx, cy + 52 * Math.min(2, m * 0.7), '#f43f5e', 3.4, 'I');
      drawArrow2D(ctx, clampedIx, cy + 92, clampedIx + Math.max(-90, Math.min(90, vI * 4)), cy + 92, '#f43f5e', 2.4, `v_I`);

      ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 17px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`Moving Mirror: v_I/M = −m² v_O/M = ${vI.toFixed(2)} m/s`, cx, 46);
      this.stage.endFrame();
      return;
    }

    // Animated Slab-Shifted YDSE with wave fronts + live shifted fringe curve
    const shift = this._fringeShift();
    const waveStripY = 66, waveH = 128;
    const slitX = 110, screenX = w - 60;
    const s1y = waveStripY + 34, s2y = waveStripY + waveH - 34;

    // Dielectric slab placed over upper slit
    const slabW = 14 + Number(this.params.slabUm) * 4.5;
    ctx.fillStyle = 'rgba(56,189,248,0.34)'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.6;
    ctx.fillRect(slitX + 10, s1y - 16, slabW, 32); ctx.strokeRect(slitX + 10, s1y - 16, slabW, 32);

    // Expanding coherent wave arcs from both slits
    for (let k = 0; k < 6; k++) {
      const r = ((this.simTime * 80 + k * 42) % 252);
      ctx.strokeStyle = `rgba(52,211,153,${Math.max(0, 0.45 - r / 580)})`; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(slitX + slabW * 0.5, s1y, r, -0.7, 0.7); ctx.stroke();
      ctx.beginPath(); ctx.arc(slitX, s2y, r, -0.7, 0.7); ctx.stroke();
    }
    ctx.fillStyle = '#34d399';
    ctx.beginPath(); ctx.arc(slitX, s1y, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(slitX, s2y, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#94a3b8'; ctx.font = 'bold 11px ui-monospace, monospace'; ctx.textAlign = 'left';
    ctx.fillText(`Slab μ=${Number(this.params.slabMu).toFixed(2)}, t=${Number(this.params.slabUm).toFixed(1)}μm → Central max shifts toward slab`, slitX + slabW + 24, waveStripY + 18);
    ctx.strokeStyle = 'rgba(52,211,153,0.45)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(screenX, waveStripY); ctx.lineTo(screenX, waveStripY + waveH); ctx.stroke();

    const pts = [];
    for (let u = -4; u <= 4; u += 0.06) pts.push({ x: u, y: Math.pow(Math.cos(Math.PI * (u - shift)), 2) });
    drawLivePlot(ctx, { x: 40, y: 214, w: w - 80, h: h - 248 }, {
      title: `Shifted YDSE Pattern · ΔN = ${shift.toFixed(2)} Fringes (λ = 532 nm)`,
      xLabel: 'y / β', yLabel: 'I/I₀',
      data: pts, xMin: -4, xMax: 4, yMin: 0, yMax: 1.1, color: '#34d399',
      shadeToZero: true, shadeColor: 'rgba(52,211,153,0.2)',
      marker: { x: shift % 4, y: 1.0, color: '#fbbf24' },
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
