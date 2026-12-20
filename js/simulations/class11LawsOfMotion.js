import { ViewportCanvas2D, drawArrow2D } from '../core/threeHelpers.js';
import { drawLivePlot } from '../utils/livePlotter.js';

export const class11LawsOfMotionModule = {
  id: 'class11-laws-of-motion',
  title: 'Laws of Motion, Friction & Banked Roads',
  category: 'Classical Mechanics',
  tags: ['Class 11', 'Ch 4', 'FBD', 'Atwood', 'Elevator Pseudo-Force', 'Banked Road', 'Friction Cone'],
  integratorLabel: 'Analytical Constraint + Skid Solver',
  description:
    'Interactive FBD sandbox (Atwood machine & Accelerating Elevator showing non-inertial pseudo-force −ma), Inclined Plane friction vs. Angle of Repose plot, and dual-view Banked Circular Road displaying optimum speed v₀, v_min, and v_max skidding bounds.',
  physicalIntuition:
    'On a banked road, normal force tilts inward to provide centripetal acceleration: at exact speed v₀ = √(Rg tan θ), zero friction is needed! Slow below v₀ and friction points up-slope; race past v_max and tires break grip outward.',
  derivationSummary:
    'Computes exact banked-road bounds v_min = √(Rg (tan θ − μ_s)/(1 + μ_s tan θ)) and v_max = √(Rg (tan θ + μ_s)/(1 − μ_s tan θ)). Apparent weight in elevator frame uses W_app = m(g + a).',
  equations: [
    {
      name: 'Banked Road Speed Bounds & Elevator Pseudo-Force',
      latex: String.raw`v_{\max} = \sqrt{Rg\,\frac{\tan\theta + \mu_s}{1 - \mu_s\tan\theta}}, \qquad W_{\text{app}} = m(g + a_{\text{elev}})`,
      legend: [
        { symbol: 'v_0', meaning: 'Optimum zero-friction speed √(Rg tan θ)', units: 'm/s' },
        { symbol: String.raw`\theta_r`, meaning: 'Angle of repose arctan(μ_s)', units: 'deg' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Lab Mode',
      type: 'select',
      default: 'banked',
      onChangeReset: true,
      options: [
        { value: 'banked', label: 'Mode C — Banked Circular Road' },
        { value: 'repose', label: 'Mode B — Inclined Plane Friction Cone' },
        { value: 'elevator', label: 'Mode A — Elevator Frame (−ma Pseudo-Force)' },
      ],
    },
    { key: 'bankDeg', label: 'Bank / Ramp Angle θ', type: 'range', default: 24, min: 0, max: 65, step: 1, unit: '°' },
    { key: 'muS', label: 'Static Friction μ_s', type: 'range', default: 0.35, min: 0.05, max: 0.85, step: 0.05, unit: '' },
    { key: 'carSpeed', label: 'Car Speed v', type: 'range', default: 18, min: 2, max: 38, step: 0.5, unit: 'm/s', group: 'banked' },
    { key: 'elevAccel', label: 'Elevator Accel a', type: 'range', default: 2.5, min: -9, max: 9, step: 0.5, unit: 'm/s²', group: 'elevator' },
    { key: 'massKg', label: 'Passenger Mass m', type: 'range', default: 60, min: 10, max: 120, step: 5, unit: 'kg', group: 'elevator' },
  ],
  presets: [
    { name: 'Optimum Zero-Friction Bank', values: { mode: 'banked', bankDeg: 25, muS: 0.3, carSpeed: 16.5 } },
    { name: 'Skid Outward (v > v_max)', values: { mode: 'banked', bankDeg: 20, muS: 0.25, carSpeed: 28 } },
    { name: 'Angle of Repose Drop', values: { mode: 'repose', bankDeg: 22, muS: 0.35 } },
    { name: 'Free-Fall Weightless (a=-g)', values: { mode: 'elevator', elevAccel: -9.0, massKg: 60 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.reset();
  },

  reset() {
    this.simTime = 0;
    this.skidOffset = 0;
    this.rampSlide = 0;
    this.elevY = 0;
    this._render2D();
  },

  step(dt) {
    const cDt = Math.min(dt, 0.04);
    this.simTime += cDt;
    const bb = this._bankBounds();
    const v = Number(this.params.carSpeed) || 18;
    if (this.params.mode === 'banked') {
      if (v > bb.vMax) this.skidOffset = (this.skidOffset + 78 * cDt) % 140;
      else if (v < bb.vMin) this.skidOffset = -((-this.skidOffset + 58 * cDt) % 140);
      else this.skidOffset *= Math.max(0, 1 - cDt * 6);
    } else if (this.params.mode === 'repose') {
      const thRep = (Math.atan(Number(this.params.muS) || 0.35) * 180) / Math.PI;
      if (Number(this.params.bankDeg) > thRep) this.rampSlide = (this.rampSlide + 95 * cDt) % 190;
      else this.rampSlide = 0;
    } else {
      const a = Number(this.params.elevAccel) || 0;
      this.elevY = Math.sin(this.simTime * 1.4) * Math.min(34, Math.abs(a) * 4.5 + 8);
    }
    this._render2D();
  },

  _bankBounds() {
    const R = 60, g = 9.81;
    const th = ((Number(this.params.bankDeg) || 24) * Math.PI) / 180;
    const mu = Number(this.params.muS) || 0.35;
    const tanT = Math.tan(th);
    const v0 = Math.sqrt(R * g * Math.max(0, tanT));
    const vMin = tanT > mu ? Math.sqrt((R * g * (tanT - mu)) / (1 + mu * tanT)) : 0;
    const vMax = mu * tanT < 0.98 ? Math.sqrt((R * g * (tanT + mu)) / (1 - mu * tanT)) : 99;
    return { v0, vMin, vMax };
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900, h = this.stage.height || 540;
    const cx = w / 2;

    if (this.params.mode === 'elevator') {
      const m = Number(this.params.massKg) || 60;
      const a = Number(this.params.elevAccel) || 0;
      const Wapp = Math.max(0, m * (9.81 + a));
      const cy = h * 0.54 + this.elevY;

      // Cable & shaft guide lines
      ctx.strokeStyle = 'rgba(148,163,184,0.22)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx - 126, 70); ctx.lineTo(cx - 126, h - 30); ctx.moveTo(cx + 126, 70); ctx.lineTo(cx + 126, h - 30); ctx.stroke();
      ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(cx, 66); ctx.lineTo(cx, cy - 115); ctx.stroke();

      // Moving elevator cabin
      ctx.fillStyle = 'rgba(15,23,42,0.85)'; ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 3.5;
      ctx.fillRect(cx - 102, cy - 115, 204, 215); ctx.strokeRect(cx - 102, cy - 115, 204, 215);

      // Weighing scale + passenger
      ctx.fillStyle = '#334155'; ctx.fillRect(cx - 56, cy + 78, 112, 18);
      ctx.fillStyle = Wapp < 5 ? '#f43f5e' : '#38bdf8';
      ctx.fillRect(cx - 28, cy + 12, 56, 66);
      ctx.fillStyle = '#e0f2fe'; ctx.font = 'bold 12px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`${m} kg`, cx, cy + 48);

      drawArrow2D(ctx, cx - 54, cy + 72, cx - 54, cy + 72 - Math.min(95, Wapp * 0.1), '#34d399', 3.2, 'N');
      drawArrow2D(ctx, cx + 54, cy + 28, cx + 54, cy + 28 + 52, '#38bdf8', 2.8, 'mg');
      if (Math.abs(a) > 0.2) {
        drawArrow2D(ctx, cx + 78, cy + 46, cx + 78, cy + 46 + (a > 0 ? 1 : -1) * Math.min(60, Math.abs(a) * 6), '#fb7185', 3, '−ma');
      }
      ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 15px ui-monospace, monospace';
      ctx.fillText(`Apparent Weight N = m(g + a) = ${Wapp.toFixed(1)} N ${Wapp < 5 ? '(WEIGHTLESS!)' : ''}`, cx, 42);
      this.stage.endFrame();
      return;
    }

    if (this.params.mode === 'repose') {
      const muS = Number(this.params.muS) || 0.35;
      const thDeg = Number(this.params.bankDeg) || 24;
      const thRad = (thDeg * Math.PI) / 180;
      const thRep = (Math.atan(muS) * 180) / Math.PI;
      const sliding = thDeg > thRep;

      // Animated ramp on left
      const rx = w * 0.25, ry = h * 0.68;
      ctx.save(); ctx.translate(rx, ry); ctx.rotate(-thRad);
      ctx.strokeStyle = '#64748b'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-120, 0); ctx.lineTo(140, 0); ctx.stroke();
      const bx = 95 - this.rampSlide;
      ctx.fillStyle = sliding ? '#f43f5e' : '#34d399';
      ctx.fillRect(bx - 18, -32, 36, 30);
      drawArrow2D(ctx, bx, -17, bx + 42, -17, '#fbbf24', 2.4, 'f');
      ctx.restore();

      const pts = [];
      for (let d = 0; d <= 60; d += 2) {
        const rad = (d * Math.PI) / 180;
        const f = d <= thRep ? Math.sin(rad) : 0.8 * muS * Math.cos(rad);
        pts.push({ x: d, y: f * 100 });
      }
      const fCur = thDeg <= thRep ? Math.sin(thRad) * 100 : 0.8 * muS * Math.cos(thRad) * 100;
      drawLivePlot(ctx, { x: w * 0.46, y: 74, w: w * 0.50, h: h - 122 }, {
        title: `Friction vs Slope θ (Repose θ_r = ${thRep.toFixed(1)}° · ${sliding ? 'SLIDING!' : 'Static'})`,
        xLabel: 'θ (°)', yLabel: 'f / mg (%)',
        data: pts, xMin: 0, xMax: 60, yMin: 0, yMax: 75, color: '#fbbf24',
        marker: { x: thDeg, y: fCur, color: sliding ? '#f43f5e' : '#34d399' },
      });
      this.stage.endFrame();
      return;
    }

    // Animated Dual-View Banked Circular Road (top-down orbit + rear banked car FBD!)
    const bb = this._bankBounds();
    const v = Number(this.params.carSpeed) || 18;
    const th = ((Number(this.params.bankDeg) || 24) * Math.PI) / 180;
    const status = v > bb.vMax ? 'SKID OUTWARD!' : v < bb.vMin ? 'SLIP INWARD!' : 'Safe Grip';

    // Top-down orbiting circular track on left
    const ox = w * 0.23, oy = h * 0.56, or = Math.min(92, w * 0.12);
    ctx.strokeStyle = 'rgba(148,163,184,0.28)'; ctx.lineWidth = 22;
    ctx.beginPath(); ctx.arc(ox, oy, or, 0, Math.PI * 2); ctx.stroke();
    const ang = this.simTime * (v / 22);
    const carOx = ox + Math.cos(ang) * or, carOy = oy + Math.sin(ang) * or;
    ctx.fillStyle = v > bb.vMax || v < bb.vMin ? '#f43f5e' : '#38bdf8';
    ctx.beginPath(); ctx.arc(carOx, carOy, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#94a3b8'; ctx.font = 'bold 11px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText('TOP-DOWN CURVE', ox, oy + or + 30);

    // Rear cross-section banked road on right with dynamic skid & force arrows
    const bx = w * 0.68, by = h * 0.62;
    ctx.save(); ctx.translate(bx, by); ctx.rotate(-th);
    ctx.strokeStyle = '#64748b'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-185, 0); ctx.lineTo(185, 0); ctx.stroke();
    ctx.fillStyle = v > bb.vMax || v < bb.vMin ? '#f43f5e' : '#38bdf8';
    ctx.fillRect(this.skidOffset - 36, -42, 72, 38);
    drawArrow2D(ctx, this.skidOffset, -24, this.skidOffset, -92, '#34d399', 2.8, 'N');
    const fDir = v > bb.v0 + 0.4 ? -1 : v < bb.v0 - 0.4 ? 1 : 0;
    if (fDir !== 0) drawArrow2D(ctx, this.skidOffset, -4, this.skidOffset + fDir * 68, -4, '#fbbf24', 2.8, fDir < 0 ? 'f↓' : 'f↑');
    ctx.restore();
    drawArrow2D(ctx, bx + Math.cos(-th) * this.skidOffset, by + Math.sin(-th) * this.skidOffset, bx + Math.cos(-th) * this.skidOffset, by + Math.sin(-th) * this.skidOffset + 78, '#f43f5e', 2.6, 'mg');

    ctx.fillStyle = v > bb.vMax || v < bb.vMin ? '#f43f5e' : '#34d399';
    ctx.font = 'bold 14px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(`v=${v.toFixed(1)} · v_min=${bb.vMin.toFixed(1)} · v₀=${bb.v0.toFixed(1)} · v_max=${bb.vMax.toFixed(1)} m/s  (${status})`, cx, 44);
    this.stage.endFrame();
  },

  getTelemetry() {
    const bb = this._bankBounds();
    const v = Number(this.params.carSpeed) || 18;
    return {
      metrics: [
        { label: 'Optimum v₀', value: `${bb.v0.toFixed(1)} m/s`, color: 'text-emerald-400' },
        { label: 'v_max Bound', value: `${bb.vMax.toFixed(1)} m/s`, color: 'text-amber-400' },
        { label: 'v_min Bound', value: `${bb.vMin.toFixed(1)} m/s`, color: 'text-sky-400' },
        { label: 'Grip State', value: v > bb.vMax ? 'SKID!' : v < bb.vMin ? 'SLIP!' : 'Safe', color: v > bb.vMax || v < bb.vMin ? 'text-rose-400' : 'text-emerald-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
