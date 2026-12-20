import * as THREE from 'three';
import { ViewportCanvas2D, drawArrow2D } from '../core/threeHelpers.js';
import { rk4Step } from '../utils/rk4Solver.js';

export const class11WorkEnergyCollisionsModule = {
  id: 'class11-work-energy-collisions',
  title: 'Potential Wells, Vertical Circle & 2D Collisions',
  category: 'Classical Mechanics',
  tags: ['Class 11', 'Ch 5', 'Potential Energy', 'Vertical Circle', 'Oblique Collisions', '90 Deg'],
  integratorLabel: 'RK4 + Exact 2D Impulse Solver',
  description:
    'Explore U(x) potential energy wells (Harmonic / Double Well / Lennard-Jones) with total energy E and turning points, launch a bob around a Vertical Circle (String slack transition T ≤ 0 → parabola), and test 2D oblique collisions highlighting the 90° elastic equal-mass law.',
  physicalIntuition:
    'Particles are classically forbidden wherever E < U(x) because kinetic energy K cannot go negative. Around a vertical string loop, launching with speed √(2gR) < u < √(5gR) drops tension to zero before the top, detaching into a free-fall parabola! Equal-mass elastic oblique hits always split at exactly 90°.',
  derivationSummary:
    'Evaluates vertical string tension T = m(v²/R + g cos θ) and hands off to free-fall when T ≤ 0. 2D collisions apply scalar impulse J = −(1+e)(v₁−v₂)·n̂ / (1/m₁ + 1/m₂) along line-of-centers n̂.',
  equations: [
    {
      name: 'Potential Equilibrium & Vertical String Tension',
      latex: String.raw`F(x) = -\frac{dU}{dx}, \qquad T(\theta) = m\!\left(\frac{v^2}{R} + g\cos\theta\right)`,
      legend: [
        { symbol: 'u_c', meaning: 'Minimum bottom speed √(5gR) for taut full string loop', units: 'm/s' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Lab Mode',
      type: 'select',
      default: 'vertical',
      onChangeReset: true,
      options: [
        { value: 'vertical', label: 'Mode B — Vertical Circle Tension Lab' },
        { value: 'well', label: 'Mode A — U(x) Potential Energy Explorer' },
        { value: 'collision2d', label: 'Mode C — 2D Oblique Collisions' },
      ],
    },
    { key: 'launchU', label: 'Bottom Launch Speed u', type: 'range', default: 11.5, min: 4, max: 18, step: 0.2, unit: 'm/s', group: 'vertical', onChangeReset: true },
    { key: 'isString', label: 'String (off = Rigid Rod)', type: 'toggle', default: true, group: 'vertical' },
    { key: 'energyE', label: 'Total Energy E', type: 'range', default: 4.5, min: 0.5, max: 10, step: 0.2, unit: 'J', group: 'well' },
    {
      key: 'wellType',
      label: 'Potential Profile',
      type: 'select',
      default: 'double',
      group: 'well',
      options: [
        { value: 'harmonic', label: 'Harmonic Spring ½kx²' },
        { value: 'double', label: 'Double Well (x²−1)²' },
      ],
    },
    { key: 'mass1', label: 'Puck Mass m₁', type: 'range', default: 2, min: 1, max: 8, step: 0.5, unit: 'kg', group: 'collision2d', onChangeReset: true },
    { key: 'mass2', label: 'Puck Mass m₂', type: 'range', default: 2, min: 1, max: 8, step: 0.5, unit: 'kg', group: 'collision2d', onChangeReset: true },
    { key: 'restitution', label: 'Restitution e', type: 'range', default: 1.0, min: 0, max: 1.0, step: 0.05, unit: '', group: 'collision2d' },
  ],
  presets: [
    { name: 'String Slackens Mid-Loop!', values: { mode: 'vertical', launchU: 10.6, isString: true } },
    { name: 'Full Taut Loop (u > √5gR)', values: { mode: 'vertical', launchU: 14.5, isString: true } },
    { name: 'Double Well Tunnel Barrier', values: { mode: 'well', wellType: 'double', energyE: 2.2 } },
    { name: '90° Equal-Mass Elastic Hit', values: { mode: 'collision2d', mass1: 2, mass2: 2, restitution: 1.0 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.reset();
  },

  _U(x) {
    if (this.params.wellType === 'harmonic') return 1.2 * x * x;
    return 1.6 * Math.pow(x * x - 1.4, 2);
  },

  _dUdx(x) {
    if (this.params.wellType === 'harmonic') return 2.4 * x;
    return 6.4 * x * (x * x - 1.4);
  },

  reset() {
    this.simTime = 0;
    this.R = 2.6;
    const u = Number(this.params.launchU) || 11.5;
    this.theta = 0;
    this.omega = u / this.R;
    this.slack = false;
    this.fx = 0;
    this.fy = -this.R;
    this.fvx = u;
    this.fvy = 0;
    this.trail = [];
    // Potential well bouncing particle
    this.wx = this.params.wellType === 'harmonic' ? -1.4 : -1.2;
    this.wv = 1.6;
    // 2D collision pucks
    this.p1 = { x: -4.2, y: 0.55, vx: 4.5, vy: 0 };
    this.p2 = { x: 0.5, y: 0, vx: 0, vy: 0 };
    this.collDone = false;
    this.curTension = 0;
    this._render2D();
  },

  step(dt) {
    const cDt = Math.min(dt, 0.05);
    this.simTime += cDt;

    if (this.params.mode === 'well') {
      const E = Number(this.params.energyE) || 4.5;
      // Keep kinetic energy K = E - U(x) consistent by integrating particle inside well
      const next = rk4Step([this.wx, this.wv], this.simTime, cDt, (s) => [s[1], -this._dUdx(s[0]) * 1.4]);
      this.wx = Math.max(-2.3, Math.min(2.3, next[0]));
      this.wv = next[1];
      const uVal = this._U(this.wx);
      if (uVal > E) {
        this.wv *= -0.95;
        this.wx = this.wx > 0 ? this.wx - 0.03 : this.wx + 0.03;
      }
      // Gently re-sync speed to E - U(x) so bead bounces cleanly between exact turning points
      const targetV = Math.sqrt(Math.max(0.05, 2.8 * (E - this._U(this.wx))));
      if (Math.abs(this.wv) > 0.02) this.wv = Math.sign(this.wv) * (0.85 * Math.abs(this.wv) + 0.15 * targetV);
    } else if (this.params.mode === 'vertical') {
      const g = 9.81, R = this.R;
      if (!this.slack) {
        const next = rk4Step([this.theta, this.omega], this.simTime, cDt, (s) => [s[1], -(g / R) * Math.sin(s[0])]);
        this.theta = next[0];
        this.omega = next[1];
        const v2 = (this.omega * R) ** 2;
        const T = v2 / R + g * Math.cos(this.theta);
        this.curTension = Math.max(0, T);
        this.fx = R * Math.sin(this.theta);
        this.fy = -R * Math.cos(this.theta);
        if (this.params.isString && T <= 0 && Math.cos(this.theta) < 0) {
          this.slack = true;
          this.fvx = this.omega * R * Math.cos(this.theta);
          this.fvy = this.omega * R * Math.sin(this.theta);
        }
      } else {
        this.fvy -= g * cDt;
        this.fx += this.fvx * cDt;
        this.fy += this.fvy * cDt;
        if (this.fy < -R * 1.6) this.reset();
      }
      this.trail.push({ x: this.fx, y: this.fy });
      if (this.trail.length > 95) this.trail.shift();
    } else if (this.params.mode === 'collision2d') {
      this.p1.x += this.p1.vx * cDt;
      this.p1.y += this.p1.vy * cDt;
      this.p2.x += this.p2.vx * cDt;
      this.p2.y += this.p2.vy * cDt;
      const dx = this.p1.x - this.p2.x;
      const dy = this.p1.y - this.p2.y;
      const dist = Math.hypot(dx, dy);
      if (!this.collDone && dist <= 1.2) {
        this.collDone = true;
        const nx = dx / (dist || 1);
        const ny = dy / (dist || 1);
        const rvx = this.p1.vx - this.p2.vx;
        const rvy = this.p1.vy - this.p2.vy;
        const m1 = Number(this.params.mass1) || 2;
        const m2 = Number(this.params.mass2) || 2;
        const e = Number(this.params.restitution);
        const J = (-(1 + e) * (rvx * nx + rvy * ny)) / (1 / m1 + 1 / m2);
        this.p1.vx += (J / m1) * nx;
        this.p1.vy += (J / m1) * ny;
        this.p2.vx -= (J / m2) * nx;
        this.p2.vy -= (J / m2) * ny;
      }
      if (this.p1.x > 7 || this.p2.x > 7) this.reset();
    }
    this._render2D();
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900;
    const h = this.stage.height || 540;
    const cx = w / 2;
    const cy = h / 2;

    if (this.params.mode === 'well') {
      const E = Number(this.params.energyE) || 4.5;
      const sx = (x) => 70 + ((x + 2.4) / 4.8) * (w - 140);
      const sy = (u) => h - 60 - (Math.min(11, u) / 10.5) * (h - 120);

      // Shade forbidden regions where U(x) > E
      for (let i = 0; i < 96; i++) {
        const x = -2.4 + (i / 96) * 4.8;
        if (this._U(x) > E) {
          ctx.fillStyle = 'rgba(244,63,94,0.12)';
          ctx.fillRect(sx(x), 56, (w - 140) / 96 + 1, sy(E) - 56);
        }
      }

      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i <= 120; i++) {
        const x = -2.4 + (i / 120) * 4.8;
        if (i === 0) ctx.moveTo(sx(x), sy(this._U(x)));
        else ctx.lineTo(sx(x), sy(this._U(x)));
      }
      ctx.stroke();

      // Total energy line E
      ctx.strokeStyle = '#34d399'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.moveTo(60, sy(E)); ctx.lineTo(w - 60, sy(E)); ctx.stroke();
      ctx.setLineDash([]);

      // Live bouncing particle + K/U vertical bar + force vector F = -dU/dx
      const bx = sx(this.wx);
      const by = sy(this._U(this.wx));
      const fVal = -this._dUdx(this.wx);
      drawArrow2D(ctx, bx, by, bx + Math.max(-55, Math.min(55, fVal * 7)), by, '#fbbf24', 2.4, 'F');
      ctx.fillStyle = '#fde047';
      ctx.beginPath(); ctx.arc(bx, by, 9, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 14px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`Total Energy E = ${E.toFixed(1)} J · K = ${Math.max(0, E - this._U(this.wx)).toFixed(2)} J · Red = Forbidden (U > E)`, cx, 40);
      this.stage.endFrame();
      return;
    }

    if (this.params.mode === 'collision2d') {
      const sc = 56;
      const drawPuck = (p, col, lbl) => {
        const px = cx + p.x * sc, py = cy - p.y * sc;
        drawArrow2D(ctx, px, py, px + p.vx * 14, py - p.vy * 14, col, 2.4);
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(px, py, 22, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0f172a'; ctx.font = 'bold 11px ui-monospace, monospace'; ctx.textAlign = 'center';
        ctx.fillText(lbl, px, py + 4);
      };
      drawPuck(this.p1, '#38bdf8', 'm₁');
      drawPuck(this.p2, '#fb7185', 'm₂');
      let angleStr = 'Approaching…';
      if (this.collDone) {
        const a1 = Math.atan2(this.p1.vy, this.p1.vx);
        const a2 = Math.atan2(this.p2.vy, this.p2.vx);
        angleStr = `Split Angle = ${Math.abs(((a1 - a2) * 180) / Math.PI).toFixed(1)}°`;
      }
      ctx.fillStyle = '#34d399'; ctx.font = 'bold 15px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`2D Oblique Collision (e=${Number(this.params.restitution).toFixed(2)}) · ${angleStr}`, cx, 44);
      this.stage.endFrame();
      return;
    }

    // Mode B: Vertical Circle with Tension vector arrow
    const sc = Math.min(w, h) / 7.2;
    ctx.strokeStyle = 'rgba(148,163,184,0.28)'; ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.arc(cx, cy, this.R * sc, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    if (this.trail.length >= 2) {
      ctx.strokeStyle = this.slack ? '#f43f5e' : '#38bdf8'; ctx.lineWidth = 2.2;
      ctx.beginPath();
      this.trail.forEach((pt, idx) => {
        const px = cx + pt.x * sc, py = cy - pt.y * sc;
        if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.stroke();
    }
    const bx = cx + this.fx * sc, by = cy - this.fy * sc;
    if (!this.slack) {
      ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(bx, by); ctx.stroke();
      const tLen = Math.min(60, (this.curTension || 0) * 1.1);
      if (tLen > 6) {
        const nx = (cx - bx) / Math.max(1, Math.hypot(cx - bx, cy - by));
        const ny = (cy - by) / Math.max(1, Math.hypot(cx - bx, cy - by));
        drawArrow2D(ctx, bx, by, bx + nx * tLen, by + ny * tLen, '#34d399', 2.4, 'T');
      }
    }
    drawArrow2D(ctx, bx, by, bx, by + 32, '#f43f5e', 2, 'mg');
    ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(bx, by, 12, 0, Math.PI * 2); ctx.fill();
    const uCrit = Math.sqrt(5 * 9.81 * this.R);
    ctx.fillStyle = this.slack ? '#f43f5e' : '#34d399'; ctx.font = 'bold 14px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(`u = ${Number(this.params.launchU).toFixed(1)} m/s (√5gR = ${uCrit.toFixed(1)} m/s) · ${this.slack ? 'SLACK → PARABOLA!' : 'Taut Loop'}`, cx, 42);
    this.stage.endFrame();
  },

  getTelemetry() {
    const uCrit = Math.sqrt(5 * 9.81 * this.R);
    return {
      metrics: [
        { label: 'Critical √(5gR)', value: `${uCrit.toFixed(1)} m/s`, color: 'text-amber-400' },
        { label: 'String Tension', value: this.slack ? '0.0 (Slack)' : `${(this.curTension || 0).toFixed(1)} N/kg`, color: this.slack ? 'text-rose-400' : 'text-emerald-400' },
        { label: 'Launch Speed u', value: `${Number(this.params.launchU).toFixed(1)} m/s`, color: 'text-sky-400' },
        { label: 'Mode', value: String(this.params.mode).toUpperCase(), color: 'text-cyan-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
