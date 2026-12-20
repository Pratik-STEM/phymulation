import * as THREE from 'three';
import { ViewportCanvas2D, drawArrow2D } from '../core/threeHelpers.js';
import { drawLivePlot } from '../core/livePlotter.js';

const PLANETS = {
  earth: { label: 'Earth', g: 9.81, color: '#38bdf8' },
  moon: { label: 'Moon', g: 1.62, color: '#cbd5e1' },
  mars: { label: 'Mars', g: 3.71, color: '#f97316' },
  jupiter: { label: 'Jupiter', g: 24.79, color: '#fbbf24' },
  space: { label: 'Deep Space', g: 0.0, color: '#a78bfa' },
};

export const class9ForcesMomentumModule = {
  id: 'class9-forces-momentum',
  title: 'Forces, Momentum & Gravitation',
  category: 'Classical Mechanics',
  tags: ['Class 9', 'High School', 'Newton Laws', 'Momentum', 'Collisions', 'Impulse', 'Gravitation'],
  integratorLabel: 'Exact Analytic 1D Collision Solver',
  description:
    'Three focused labs: (1) Newton’s 2nd Law pulley & Bus-Brake Inertia demo, (2) 1D Momentum & Recoil track with exact restitution collisions, bar charts, and half-sine impulse F(t), and (3) Universal Gravitation + Mass vs. Weight across planets.',
  physicalIntuition:
    'During any collision or cannon recoil with no external horizontal force, individual momenta p₁ and p₂ jump sharply while total momentum p₁ + p₂ stays locked flat. Widening impact time Δt (like pulling hands back when catching a cricket ball) slices peak force F = Δp/Δt while keeping impulse unchanged.',
  derivationSummary:
    'Solves 1D elastic/inelastic impacts analytically via v₁′ = [m₁v₁ + m₂v₂ − m₂e(v₁ − v₂)]/(m₁+m₂) and models impact force as a half-sine F(τ) = (πΔp/2Δt)sin(πτ/Δt). Gravitation renders equal-and-opposite vectors F = GM₁M₂/r² verifying Newton’s 3rd Law.',
  equations: [
    {
      name: 'Conservation of Momentum & Restitution',
      latex: String.raw`p_{\text{total}} = m_1 v_1 + m_2 v_2 = m_1 v_1' + m_2 v_2', \qquad F(t) = \frac{\pi \Delta p}{2\Delta t}\sin\!\left(\frac{\pi t}{\Delta t}\right)`,
      legend: [
        { symbol: 'e', meaning: 'Coefficient of restitution (0 = sticky inelastic, 1 = elastic)', units: '—' },
        { symbol: String.raw`\Delta t`, meaning: 'Impact contact duration controlling peak force', units: 's' },
      ],
    },
    {
      name: 'Universal Gravitation & Weight',
      latex: String.raw`F = G\frac{M_1 M_2}{r^2}, \qquad W = m g`,
      legend: [
        { symbol: 'm, W', meaning: 'Invariant mass (kg) vs. local gravitational weight (N)', units: 'kg, N' },
      ],
    },
  ],
  parameters: [
    {
      key: 'tab',
      label: 'Lab Tab',
      type: 'select',
      default: 'momentum',
      onChangeReset: true,
      options: [
        { value: 'newton', label: "Tab 1 — Newton's 2nd Law & Inertia" },
        { value: 'momentum', label: 'Tab 2 — Momentum, Collisions & Impulse' },
        { value: 'gravity', label: 'Tab 3 — Gravitation & Mass vs Weight' },
      ],
    },
    { key: 'm1', label: 'Mass m₁ / Cart', type: 'range', default: 3, min: 0.5, max: 10, step: 0.5, unit: 'kg', onChangeReset: true },
    { key: 'm2', label: 'Mass m₂ / Hanging', type: 'range', default: 2, min: 0.5, max: 10, step: 0.5, unit: 'kg', onChangeReset: true },
    { key: 'v1Init', label: 'Initial v₁', type: 'range', default: 6, min: -10, max: 10, step: 0.5, unit: 'm/s', group: 'momentum', onChangeReset: true },
    { key: 'v2Init', label: 'Initial v₂', type: 'range', default: -4, min: -10, max: 10, step: 0.5, unit: 'm/s', group: 'momentum', onChangeReset: true },
    { key: 'restitution', label: 'Restitution e', type: 'range', default: 1.0, min: 0, max: 1.0, step: 0.05, unit: '', group: 'momentum' },
    { key: 'impactDt', label: 'Impact Duration Δt', type: 'range', default: 0.18, min: 0.05, max: 0.6, step: 0.01, unit: 's', group: 'momentum' },
    {
      key: 'planet',
      label: 'Planet (Mass vs Weight)',
      type: 'select',
      default: 'earth',
      group: 'gravity',
      options: [
        { value: 'earth', label: 'Earth (9.81 m/s²)' },
        { value: 'moon', label: 'Moon (1.62 m/s²)' },
        { value: 'mars', label: 'Mars (3.71 m/s²)' },
        { value: 'jupiter', label: 'Jupiter (24.79 m/s²)' },
        { value: 'space', label: 'Deep Space (0 m/s²)' },
      ],
    },
    {
      key: 'brakeAction',
      label: 'Trigger Demo',
      type: 'action',
      buttonLabel: 'Bus Brake / Fire',
      onAction(mod) {
        if (typeof mod.triggerDemo === 'function') mod.triggerDemo();
      },
    },
  ],
  presets: [
    { name: 'Elastic Head-On', values: { tab: 'momentum', m1: 3, m2: 2, v1Init: 6, v2Init: -4, restitution: 1.0, impactDt: 0.16 } },
    { name: 'Sticky Inelastic Crash', values: { tab: 'momentum', m1: 4, m2: 4, v1Init: 7, v2Init: -1, restitution: 0.0, impactDt: 0.3 } },
    { name: 'Cannon Recoil (p₀ = 0)', values: { tab: 'momentum', m1: 8, m2: 1, v1Init: 0, v2Init: 0, restitution: 1.0 } },
    { name: 'Moon vs Earth Weight', values: { tab: 'gravity', m1: 10, m2: 2, planet: 'moon' } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.simTime = 0;
    this.draggingMass = null;
    this.stage = new ViewportCanvas2D({ interactive: true });
    this._bindInteractions();
    this.reset();
  },

  _bindInteractions() {
    this.stage.on('pointerdown', (e) => {
      const pos = this.stage.localPos(e);
      if (this.params.tab === 'gravity') {
        if (Math.abs(pos.x - this.g1x) < 60) this.draggingMass = 'm1';
        else if (Math.abs(pos.x - this.g2x) < 60) this.draggingMass = 'm2';
      } else if (this.params.tab === 'newton') {
        this.triggerDemo();
      }
    });
    this.stage.on('pointermove', (e) => {
      if (!this.draggingMass || this.params.tab !== 'gravity') return;
      const w = this.stage.width || 900;
      const px = Math.max(90, Math.min(w - 90, this.stage.localPos(e).x));
      if (this.draggingMass === 'm1') this.g1x = Math.min(this.g2x - 100, px);
      else this.g2x = Math.max(this.g1x + 100, px);
      this._render2D();
    });
    const end = () => {
      this.draggingMass = null;
    };
    this.stage.on('pointerup', end);
    this.stage.on('pointerleave', end);
  },

  triggerDemo() {
    if (this.params.tab === 'newton') {
      this.busStopped = !this.busStopped;
      if (this.busStopped) this.coinVx = 180;
    } else if (this.params.tab === 'momentum') {
      // Trigger cannon recoil impulse if both near rest
      if (Math.abs(this.v1) < 0.2 && Math.abs(this.v2) < 0.2) {
        const m1 = Number(this.params.m1) || 8;
        const m2 = Number(this.params.m2) || 1;
        this.v2 = 8.0;
        this.v1 = -(m2 / m1) * this.v2;
        this.lastDeltaP = Math.abs(m2 * this.v2);
        this.impactTimer = 0.001;
      } else {
        this.reset();
      }
    }
    this._render2D();
  },

  reset() {
    this.simTime = 0;
    this.x1 = -4.0;
    this.x2 = 4.0;
    this.v1 = Number(this.params.v1Init) || 0;
    this.v2 = Number(this.params.v2Init) || 0;
    this.collided = false;
    this.lastDeltaP = 18;
    this.impactTimer = 0;
    // Newton tab
    this.cartX = 0;
    this.cartV = 0;
    this.busStopped = false;
    this.coinX = 0;
    this.coinVx = 0;
    // Gravity tab
    this.g1x = 260;
    this.g2x = 580;
    this._render2D();
  },

  perturb() {
    this.triggerDemo();
  },

  step(dt) {
    const clampedDt = Math.min(dt, 0.05);
    this.simTime += clampedDt;

    if (this.params.tab === 'newton') {
      const m1 = Math.max(0.5, Number(this.params.m1) || 3);
      const m2 = Math.max(0.5, Number(this.params.m2) || 2);
      const a = (m2 * 9.81) / (m1 + m2);
      if (!this.busStopped) {
        this.cartV += a * clampedDt * 0.45;
        this.cartX += this.cartV * clampedDt * 24;
        if (this.cartX > 220) {
          this.cartX = 0;
          this.cartV = 0;
        }
        this.coinX = this.cartX;
      } else {
        this.cartV = 0;
        this.coinVx *= 0.96;
        this.coinX += this.coinVx * clampedDt;
      }
      this._render2D();
      return;
    }

    if (this.params.tab === 'gravity') {
      this._render2D();
      return;
    }

    // Momentum track with exact analytic collision check
    const m1 = Math.max(0.5, Number(this.params.m1) || 3);
    const m2 = Math.max(0.5, Number(this.params.m2) || 2);
    const e = Math.max(0, Math.min(1, Number(this.params.restitution)));
    const minSep = 1.6;

    const prevX1 = this.x1;
    const prevX2 = this.x2;
    this.x1 += this.v1 * clampedDt;
    this.x2 += this.v2 * clampedDt;

    if (prevX2 - prevX1 > minSep && this.x2 - this.x1 <= minSep && this.v1 > this.v2) {
      const tHit = (prevX2 - prevX1 - minSep) / Math.max(1e-6, this.v1 - this.v2);
      this.x1 = prevX1 + this.v1 * tHit;
      this.x2 = prevX2 + this.v2 * tHit;
      const oldV1 = this.v1;
      const oldV2 = this.v2;
      this.v1 = (m1 * oldV1 + m2 * oldV2 - m2 * e * (oldV1 - oldV2)) / (m1 + m2);
      this.v2 = (m1 * oldV1 + m2 * oldV2 + m1 * e * (oldV1 - oldV2)) / (m1 + m2);
      this.lastDeltaP = Math.abs(m1 * (this.v1 - oldV1));
      this.impactTimer = 0.001;
      this.collided = true;
      const rem = Math.max(0, clampedDt - tHit);
      this.x1 += this.v1 * rem;
      this.x2 += this.v2 * rem;
    }

    if (this.impactTimer > 0) {
      this.impactTimer += clampedDt;
    }

    if (this.x1 < -12 || this.x2 > 12 || this.x2 < -12 || this.x1 > 12) {
      this.reset();
      return;
    }
    this._render2D();
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900;
    const h = this.stage.height || 540;

    if (this.params.tab === 'newton') {
      this._renderNewton(ctx, w, h);
      this.stage.endFrame();
      return;
    }
    if (this.params.tab === 'gravity') {
      this._renderGravity(ctx, w, h);
      this.stage.endFrame();
      return;
    }

    const m1 = Math.max(0.5, Number(this.params.m1) || 3);
    const m2 = Math.max(0.5, Number(this.params.m2) || 2);
    const p1 = m1 * this.v1;
    const p2 = m2 * this.v2;
    const pTot = p1 + p2;

    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('1D Exact Collision Track — watch p₁ + p₂ remain locked flat across every impact!', 24, 26);

    // Air track
    const ty = 152;
    const mapX = (xm) => w * 0.5 + (xm / 12) * (w * 0.42);
    ctx.strokeStyle = 'rgba(203,213,225,0.45)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(40, ty); ctx.lineTo(w - 40, ty); ctx.stroke();

    for (const [x, v, m, col, label] of [
      [this.x1, this.v1, m1, '#38bdf8', `m₁=${m1}kg`],
      [this.x2, this.v2, m2, '#fb7185', `m₂=${m2}kg`],
    ]) {
      const cx = mapX(x);
      const bw = 42 + m * 3.5;
      const bh = 38 + m * 2;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.roundRect(cx - bw / 2, ty - bh - 2, bw, bh, 8);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 11px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(label, cx, ty - bh / 2);
      if (Math.abs(v) > 0.2) {
        drawArrow2D(ctx, cx, ty - bh - 18, cx + Math.max(-95, Math.min(95, v * 11)), ty - bh - 18, col, 2.6, `${v.toFixed(1)}`);
      }
    }

    // Momentum Bar Chart (Bottom Left)
    const bx = 28, by = 220, bw = w * 0.46 - 20, bh = h - 246;
    ctx.fillStyle = 'rgba(15,23,42,0.72)';
    ctx.strokeStyle = 'rgba(148,163,184,0.22)';
    ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 11px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('MOMENTUM BAR CHART (kg·m/s)', bx + 14, by + 22);

    const midX = bx + bw * 0.52;
    const maxP = Math.max(25, Math.abs(p1), Math.abs(p2), Math.abs(pTot));
    ctx.strokeStyle = 'rgba(148,163,184,0.35)';
    ctx.beginPath(); ctx.moveTo(midX, by + 38); ctx.lineTo(midX, by + bh - 18); ctx.stroke();

    for (const [idx, lbl, val, col] of [
      [0, 'p₁', p1, '#38bdf8'],
      [1, 'p₂', p2, '#fb7185'],
      [2, 'p_tot', pTot, '#34d399'],
    ]) {
      const ry = by + 58 + idx * 58;
      const barLen = (val / maxP) * (bw * 0.38);
      ctx.fillStyle = col;
      ctx.fillRect(barLen >= 0 ? midX : midX + barLen, ry, Math.abs(barLen), 24);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '11px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`${lbl} = ${val.toFixed(1)}`, bx + 14, ry + 16);
    }

    // Half-Sine Impulse F(t) Plot (Bottom Right)
    const dT = Math.max(0.05, Number(this.params.impactDt) || 0.18);
    const fPeak = (Math.PI * this.lastDeltaP) / (2 * dT);
    const pts = [];
    for (let i = 0; i <= 50; i++) {
      const tau = (i / 50) * dT;
      pts.push({ x: tau, y: fPeak * Math.sin((Math.PI * tau) / dT) });
    }
    drawLivePlot(ctx, { x: bx + bw + 18, y: by, w: w - bx - bw - 46, h: bh }, {
      title: `Impulse F(t) · Peak = ${fPeak.toFixed(0)} N (Δt=${dT.toFixed(2)}s)`,
      xLabel: 'τ (s)',
      yLabel: 'N',
      data: pts,
      xMin: 0, xMax: 0.6, yMin: 0, yMax: Math.max(150, fPeak * 1.15),
      color: '#fbbf24',
      shadeToZero: true,
      shadeColor: 'rgba(251, 191, 36, 0.2)',
    });

    this.stage.endFrame();
  },

  _renderNewton(ctx, w, h) {
    const m1 = Number(this.params.m1) || 3;
    const m2 = Number(this.params.m2) || 2;
    const a = (m2 * 9.81) / (m1 + m2);
    const tableY = h * 0.56;
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Click canvas or press "Bus Brake / Fire" to watch inertia throw the rider forward when the cart stops!', 24, 26);

    // Table & pulley
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(60, tableY, w * 0.62, 18);
    const pulleyX = 60 + w * 0.62;
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(pulleyX, tableY, 16, 0, Math.PI * 2); ctx.stroke();

    // Cart
    const cx = 140 + this.cartX;
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.roundRect(cx - 42, tableY - 40, 84, 38, 8); ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 11px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`m₁=${m1}kg`, cx, tableY - 18);

    // Inertia coin/passenger on top
    const px = 140 + this.coinX;
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath(); ctx.arc(px, tableY - 54, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '10px ui-monospace, monospace';
    ctx.fillText('Inertia', px, tableY - 74);

    // String & hanging mass
    const hangY = tableY + 56 + this.cartX * 0.4;
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx + 42, tableY - 22); ctx.lineTo(pulleyX, tableY - 16); ctx.lineTo(pulleyX + 16, hangY); ctx.stroke();
    ctx.fillStyle = '#fb7185';
    ctx.fillRect(pulleyX - 6, hangY, 44, 42);
    ctx.fillStyle = '#0f172a';
    ctx.fillText(`${m2}kg`, pulleyX + 16, hangY + 24);

    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 14px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`a = m₂g / (m₁+m₂) = ${a.toFixed(2)} m/s²`, 60, h * 0.78);
  },

  _renderGravity(ctx, w, h) {
    const m1 = Math.max(0.5, Number(this.params.m1) || 10);
    const m2 = Math.max(0.5, Number(this.params.m2) || 2);
    const pl = PLANETS[this.params.planet] || PLANETS.earth;
    const dist = Math.max(100, this.g2x - this.g1x);
    const forceNorm = Math.min(95, (m1 * m2 * 1800) / (dist * dist) * 28);
    const cy = h * 0.36;

    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Drag either mass — gravitational attraction arrows stay equal & opposite (Newton’s 3rd Law)', 24, 26);

    const r1 = 22 + m1 * 2.5;
    const r2 = 22 + m2 * 2.5;
    drawArrow2D(ctx, this.g1x, cy, this.g1x + forceNorm, cy, '#34d399', 3, 'F₁₂');
    drawArrow2D(ctx, this.g2x, cy, this.g2x - forceNorm, cy, '#34d399', 3, 'F₂₁');

    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.arc(this.g1x, cy, r1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fb7185';
    ctx.beginPath(); ctx.arc(this.g2x, cy, r2, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 11px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${m1} kg`, this.g1x, cy + 4);
    ctx.fillText(`${m2} kg`, this.g2x, cy + 4);

    // Mass vs Weight card
    const wt = m1 * pl.g;
    ctx.fillStyle = 'rgba(15,23,42,0.82)';
    ctx.strokeStyle = 'rgba(148,163,184,0.22)';
    ctx.beginPath(); ctx.roundRect(w * 0.5 - 240, h * 0.62, 480, 118, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = pl.color;
    ctx.font = 'bold 13px ui-monospace, monospace';
    ctx.fillText(`PLANET: ${pl.label.toUpperCase()}  (g = ${pl.g.toFixed(2)} m/s²)`, w * 0.5, h * 0.62 + 30);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '14px ui-monospace, monospace';
    ctx.fillText(`Beam Balance Mass = ${m1.toFixed(1)} kg (CONSTANT)`, w * 0.5, h * 0.62 + 64);
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(`Spring Scale Weight W = mg = ${wt.toFixed(1)} N`, w * 0.5, h * 0.62 + 92);
  },

  getTelemetry() {
    const m1 = Math.max(0.5, Number(this.params.m1) || 3);
    const m2 = Math.max(0.5, Number(this.params.m2) || 2);
    if (this.params.tab === 'gravity') {
      const pl = PLANETS[this.params.planet] || PLANETS.earth;
      return {
        metrics: [
          { label: 'Invariant Mass m', value: `${m1.toFixed(1)} kg`, color: 'text-sky-400' },
          { label: 'Weight W = mg', value: `${(m1 * pl.g).toFixed(1)} N`, color: 'text-amber-400' },
          { label: 'Planet g', value: `${pl.g.toFixed(2)} m/s²`, color: 'text-emerald-400' },
          { label: 'Separation r', value: `${(Math.abs(this.g2x - this.g1x) / 100).toFixed(2)} u`, color: 'text-cyan-400' },
        ],
        charts: [],
      };
    }
    if (this.params.tab === 'newton') {
      return {
        metrics: [
          { label: 'Net Pull m₂g', value: `${(m2 * 9.81).toFixed(1)} N`, color: 'text-rose-400' },
          { label: 'System Mass', value: `${(m1 + m2).toFixed(1)} kg`, color: 'text-sky-400' },
          { label: 'Accel a', value: `${((m2 * 9.81) / (m1 + m2)).toFixed(2)} m/s²`, color: 'text-emerald-400' },
          { label: 'Bus State', value: this.busStopped ? 'Braked!' : 'Accelerating', color: this.busStopped ? 'text-amber-400' : 'text-sky-400' },
        ],
        charts: [],
      };
    }
    const p1 = m1 * this.v1;
    const p2 = m2 * this.v2;
    return {
      metrics: [
        { label: 'p₁ = m₁v₁', value: `${p1.toFixed(1)} kg·m/s`, color: 'text-sky-400' },
        { label: 'p₂ = m₂v₂', value: `${p2.toFixed(1)} kg·m/s`, color: 'text-rose-400' },
        { label: 'Total p_tot', value: `${(p1 + p2).toFixed(1)} kg·m/s`, color: 'text-emerald-400' },
        { label: 'Peak Force', value: `${((Math.PI * this.lastDeltaP) / (2 * Math.max(0.05, Number(this.params.impactDt) || 0.18))).toFixed(0)} N`, color: 'text-amber-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
