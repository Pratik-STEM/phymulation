import * as THREE from 'three';
import { ViewportCanvas2D, drawArrow2D } from '../core/threeHelpers.js';
import { substepLoop } from '../core/integrators.js';

const SURFACES = {
  ice: { label: 'Ice (Smooth)', muS: 0.08, color: '#38bdf8', bumpAmp: 2 },
  oil: { label: 'Oiled Steel', muS: 0.12, color: '#22d3ee', bumpAmp: 4 },
  wood: { label: 'Wood Plank', muS: 0.35, color: '#d97706', bumpAmp: 9 },
  carpet: { label: 'Rough Carpet', muS: 0.65, color: '#f43f5e', bumpAmp: 15 },
};

export const class8ForcesFrictionModule = {
  id: 'class8-forces-friction',
  title: 'Exploring Forces & Friction',
  category: 'Classical Mechanics',
  tags: ['Class 8', 'High School', 'Forces', 'Friction', 'Torque', 'ICSE'],
  integratorLabel: 'RK4 1D Force & Friction Solver',
  description:
    'Interactive Canvas2D physics track showing balanced vs. unbalanced push/pull forces, static-to-kinetic friction breakaway with a microscopic roughness inset, plus a top-down Door/Wrench Torque lever scene.',
  physicalIntuition:
    'Static friction grows automatically to cancel gentle pushes until applied force breaks μ_s mg; once sliding, weaker kinetic friction μ_k mg acts opposite motion so unbalanced F_net = ma accelerates the crate. On a hinged door, pushing farther from the pivot multiplies torque τ = F·d.',
  derivationSummary:
    'Computes F_app = F_right − F_left and max static threshold f_s,max = μ_s mg. While |v| < ε and |F_app| ≤ f_s,max, static friction locks acceleration a = 0; otherwise kinetic friction f_k = −sgn(v)0.8μ_s mg enters RK4 integration dv/dt = (F_app + f_k)/m.',
  equations: [
    {
      name: "Newton's Second Law & Static/Kinetic Friction",
      latex: String.raw`F_{\text{net}} = F_{\text{right}} - F_{\text{left}} + f_{\text{fric}} = m a, \qquad f_{s,\max} = \mu_s m g`,
      legend: [
        { symbol: String.raw`F_{\text{app}}`, meaning: 'Net horizontal applied push (right − left)', units: 'N' },
        { symbol: String.raw`\mu_s, \mu_k`, meaning: 'Static & kinetic friction coefficients (μ_k ≈ 0.8μ_s)', units: '—' },
        { symbol: 'N = mg', meaning: 'Normal reaction balancing crate weight W', units: 'N' },
      ],
    },
    {
      name: 'Moment of Force (Torque)',
      latex: String.raw`\tau = F_{\perp} \cdot d = I\alpha`,
      legend: [
        { symbol: String.raw`\tau`, meaning: 'Turning moment around hinge/nut pivot', units: 'N·m' },
        { symbol: 'd', meaning: 'Perpendicular lever arm distance from hinge', units: 'm' },
      ],
    },
  ],
  parameters: [
    {
      key: 'sceneMode',
      label: 'Lab Scene',
      type: 'select',
      default: 'track',
      onChangeReset: true,
      options: [
        { value: 'track', label: 'Scene 1 — Force & Friction Track' },
        { value: 'torque', label: 'Scene 2 — Door & Wrench Torque (τ = F·d)' },
      ],
    },
    { key: 'leftPush', label: 'Left Push F_left (←)', type: 'range', default: 10, min: 0, max: 100, step: 1, unit: 'N', group: 'track' },
    { key: 'rightPush', label: 'Right Push F_right (→)', type: 'range', default: 32, min: 0, max: 100, step: 1, unit: 'N', group: 'track' },
    { key: 'massKg', label: 'Crate Mass m', type: 'range', default: 6, min: 1, max: 20, step: 1, unit: 'kg', group: 'track' },
    {
      key: 'surface',
      label: 'Surface Material',
      type: 'select',
      default: 'wood',
      group: 'track',
      options: [
        { value: 'ice', label: 'Ice (μ_s = 0.08)' },
        { value: 'oil', label: 'Oiled Steel (μ_s = 0.12)' },
        { value: 'wood', label: 'Wood Plank (μ_s = 0.35)' },
        { value: 'carpet', label: 'Rough Carpet (μ_s = 0.65)' },
      ],
    },
    { key: 'showMicro', label: 'Show Microscopic Roughness', type: 'toggle', default: true, group: 'track' },
    { key: 'showNetForce', label: 'Show Net Force F_net', type: 'toggle', default: true, group: 'track' },
    { key: 'leverArmM', label: 'Lever Arm Distance d', type: 'range', default: 1.4, min: 0.2, max: 2.0, step: 0.05, unit: 'm', group: 'torque' },
    { key: 'torqueForceN', label: 'Applied Force F', type: 'range', default: 35, min: 5, max: 100, step: 5, unit: 'N', group: 'torque' },
  ],
  presets: [
    { name: 'Balanced Static Lock', values: { sceneMode: 'track', leftPush: 15, rightPush: 30, massKg: 8, surface: 'wood' } },
    { name: 'Break Static Threshold', values: { sceneMode: 'track', leftPush: 0, rightPush: 42, massKg: 6, surface: 'wood' } },
    { name: 'Ice Zero-Drag Glide', values: { sceneMode: 'track', leftPush: 0, rightPush: 25, massKg: 5, surface: 'ice' } },
    { name: 'Long Wrench High Torque', values: { sceneMode: 'torque', leverArmM: 1.85, torqueForceN: 60 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.simTime = 0;
    this.overlaysVisible = true;
    this.draggingSide = null; // 'left' | 'right' | 'lever'

    this.stage = new ViewportCanvas2D({ interactive: true });
    this._bindInteractions();
    this.velHistory = [];
    this.reset();
  },

  _bindInteractions() {
    this.stage.on('pointerdown', (e) => {
      const pos = this.stage.localPos(e);
      if (this.params.sceneMode === 'torque') {
        this.draggingSide = 'lever';
        this._updateLeverFromPointer(pos.x);
        return;
      }
      const crateX = this._crateScreenX();
      if (pos.x < crateX) this.draggingSide = 'left';
      else this.draggingSide = 'right';
      this._updateForceFromPointer(pos.x);
    });
    this.stage.on('pointermove', (e) => {
      if (!this.draggingSide) return;
      const pos = this.stage.localPos(e);
      if (this.draggingSide === 'lever') this._updateLeverFromPointer(pos.x);
      else this._updateForceFromPointer(pos.x);
    });
    const endDrag = () => {
      this.draggingSide = null;
    };
    this.stage.on('pointerup', endDrag);
    this.stage.on('pointerleave', endDrag);
  },

  _crateScreenX() {
    const w = this.stage.width || 900;
    return w * 0.5 + ((this.xPos % 8) / 8) * (w * 0.35);
  },

  _updateLeverFromPointer(px) {
    const w = this.stage.width || 900;
    const pivotX = w * 0.25;
    const maxArmPx = w * 0.48;
    const norm = Math.max(0.1, Math.min(1, (px - pivotX) / maxArmPx));
    this.params.leverArmM = Number((norm * 2.0).toFixed(2));
    this._render2D();
  },

  _updateForceFromPointer(px) {
    const cx = this._crateScreenX();
    const dx = Math.abs(px - cx);
    const val = Math.round(Math.min(100, Math.max(0, (dx / 180) * 100)));
    if (this.draggingSide === 'left') this.params.leftPush = val;
    else this.params.rightPush = val;
    this._render2D();
  },

  reset() {
    this.simTime = 0;
    this.xPos = 0;
    this.vel = 0;
    this.doorAngle = 0;
    this.doorOmega = 0;
    this.velHistory = [];
    this._render2D();
  },

  perturb() {
    if (this.params.sceneMode === 'track') {
      this.vel += 2.6;
    } else {
      this.doorOmega += 1.4;
    }
    this._render2D();
  },

  _evalForces(v = this.vel) {
    const p = this.params;
    const surf = SURFACES[p.surface] || SURFACES.wood;
    const m = Math.max(1, p.massKg);
    const g = 9.81;
    const normal = m * g;
    const fsMax = surf.muS * normal;
    const fkMag = 0.8 * fsMax;
    const fApp = p.rightPush - p.leftPush;

    let fFric = 0;
    let isStatic = false;
    if (Math.abs(v) < 0.03 && Math.abs(fApp) <= fsMax) {
      fFric = -fApp;
      isStatic = true;
    } else {
      const dir = Math.abs(v) >= 0.03 ? Math.sign(v) : Math.sign(fApp);
      fFric = -dir * fkMag;
    }
    const fNet = isStatic ? 0 : fApp + fFric;
    const acc = fNet / m;
    return { m, normal, fsMax, fkMag, fApp, fFric, fNet, acc, isStatic, surf };
  },

  step(dt) {
    const clampedDt = Math.min(dt, 0.05);
    if (this.params.sceneMode === 'track') {
      substepLoop(clampedDt, 0.0025, (subDt) => {
        const evalAcc = (vTest) => this._evalForces(vTest).acc;
        const k1x = this.vel;
        const k1v = evalAcc(this.vel);
        const k2x = this.vel + 0.5 * subDt * k1v;
        const k2v = evalAcc(k2x);
        const k3x = this.vel + 0.5 * subDt * k2v;
        const k3v = evalAcc(k3x);
        const k4x = this.vel + subDt * k3v;
        const k4v = evalAcc(k4x);
        const nextV = this.vel + (subDt / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
        if (this.vel !== 0 && nextV !== 0 && Math.sign(this.vel) !== Math.sign(nextV) && this._evalForces(0).isStatic) {
          this.vel = 0;
        } else {
          this.vel = nextV;
        }
        this.xPos += (subDt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
        this.simTime += subDt;
      });
      this.velHistory.push([this.simTime, this.vel]);
      if (this.velHistory.length > 220) this.velHistory.shift();
    } else {
      const tau = this.params.torqueForceN * this.params.leverArmM;
      substepLoop(clampedDt, 0.004, (subDt) => {
        const I = 18.0;
        const alpha = (tau - 14.0 * this.doorOmega - 12.0 * this.doorAngle) / I;
        this.doorOmega += alpha * subDt;
        this.doorAngle = Math.max(-0.9, Math.min(0.9, this.doorAngle + this.doorOmega * subDt));
        this.simTime += subDt;
      });
      this.velHistory.push([this.simTime, tau]);
      if (this.velHistory.length > 220) this.velHistory.shift();
    }
    this._render2D();
  },

  _render2D() {
    const ctx = this.stage.beginFrame('#03050a');
    if (!ctx) return;
    const w = this.stage.width;
    const h = this.stage.height;

    if (this.params.sceneMode === 'torque') {
      this._renderTorqueScene(ctx, w, h);
    } else {
      this._renderTrackScene(ctx, w, h);
    }
    this.stage.endFrame();
  },

  _renderTrackScene(ctx, w, h) {
    const p = this.params;
    const f = this._evalForces();
    const groundY = h * 0.64;

    // Ground Track + Surface Texture
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, groundY, w, h - groundY);
    ctx.strokeStyle = f.surf.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.lineTo(w, groundY);
    ctx.stroke();

    // Moving surface ticks so velocity feels vivid
    const tickSpacing = 48;
    const shift = ((this.xPos * 42) % tickSpacing + tickSpacing) % tickSpacing;
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    for (let tx = -shift; tx < w; tx += tickSpacing) {
      ctx.beginPath();
      ctx.moveTo(tx, groundY + 2);
      ctx.lineTo(tx - 10, groundY + 14);
      ctx.stroke();
    }

    // Crate
    const crateSize = 68 + p.massKg * 2.1;
    const cx = Math.max(110, Math.min(w - 110, w * 0.5 + Math.sin(this.xPos * 0.45) * Math.min(180, w * 0.2)));
    const cy = groundY - crateSize * 0.5;

    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.fillRect(cx - crateSize * 0.5, cy - crateSize * 0.5, crateSize, crateSize);
    ctx.strokeRect(cx - crateSize * 0.5, cy - crateSize * 0.5, crateSize, crateSize);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 13px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${p.massKg} kg`, cx, cy);

    // Draggable Left & Right Force Handles
    const scaleN = 1.65;
    if (p.leftPush > 0) {
      drawArrow2D(ctx, cx - crateSize * 0.5, cy, cx - crateSize * 0.5 - p.leftPush * scaleN, cy, '#f43f5e', 3.2, `F_L=${p.leftPush}N`);
    }
    if (p.rightPush > 0) {
      drawArrow2D(ctx, cx + crateSize * 0.5, cy, cx + crateSize * 0.5 + p.rightPush * scaleN, cy, '#38bdf8', 3.2, `F_R=${p.rightPush}N`);
    }

    // Friction Arrow at contact floor
    if (Math.abs(f.fFric) > 0.2) {
      drawArrow2D(
        ctx,
        cx,
        groundY - 4,
        cx + f.fFric * scaleN,
        groundY - 4,
        '#f59e0b',
        3.0,
        `${f.isStatic ? 'f_s' : 'f_k'}=${Math.abs(f.fFric).toFixed(1)}N`,
      );
    }

    // Weight W & Normal N vertical arrows
    const vertLen = Math.min(90, f.normal * 0.55);
    drawArrow2D(ctx, cx, cy, cx, cy + vertLen + 20, '#94a3b8', 1.8, `W=${f.normal.toFixed(0)}N`);
    drawArrow2D(ctx, cx, cy, cx, cy - vertLen - 20, '#a78bfa', 1.8, `N=${f.normal.toFixed(0)}N`);

    // Net Force Arrow
    if (p.showNetForce && Math.abs(f.fNet) > 0.1) {
      drawArrow2D(ctx, cx, cy - crateSize * 0.5 - 26, cx + f.fNet * scaleN, cy - crateSize * 0.5 - 26, '#34d399', 3.4, `F_net=${f.fNet.toFixed(1)}N`);
    }

    // Spring-Scale Gauge + Speedometer (top-left)
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(7, 10, 18, 0.88)';
    ctx.fillRect(16, 16, 235, 86);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.strokeRect(16, 16, 235, 86);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 11px "IBM Plex Mono", monospace';
    ctx.fillText(`Speedometer: ${Math.abs(this.vel).toFixed(2)} m/s`, 26, 36);
    ctx.fillStyle = f.isStatic ? '#fbbf24' : '#34d399';
    ctx.fillText(f.isStatic ? `Static Lock (max ${f.fsMax.toFixed(1)} N)` : `Sliding Kinetic (a = ${f.acc.toFixed(2)} m/s²)`, 26, 58);
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('Drag left/right of crate to push', 26, 80);

    // Zoomed Microscopic Roughness Inset (bottom-left above dock)
    if (p.showMicro) {
      const mx = 16, my = h - 148, mw = 220, mh = 86;
      ctx.fillStyle = 'rgba(5, 8, 15, 0.92)';
      ctx.fillRect(mx, my, mw, mh);
      ctx.strokeStyle = f.surf.color;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(mx, my, mw, mh);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 10px "IBM Plex Mono", monospace';
      ctx.fillText(`MICROSCOPIC VIEW (${f.surf.label})`, mx + 8, my + 16);

      // Interlocking sawtooth asperities
      const amp = f.surf.bumpAmp;
      const toothShift = ((this.xPos * 25) % 18 + 18) % 18;
      ctx.strokeStyle = '#cbd5e1';
      ctx.beginPath();
      for (let x = mx + 8; x <= mx + mw - 8; x += 6) {
        const y = my + 46 + (((x + toothShift) % 12 < 6) ? -amp * 0.4 : amp * 0.4);
        if (x === mx + 8) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      ctx.strokeStyle = f.surf.color;
      ctx.beginPath();
      for (let x = mx + 8; x <= mx + mw - 8; x += 6) {
        const y = my + 56 + ((x % 12 < 6) ? -amp * 0.45 : amp * 0.45);
        if (x === mx + 8) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  },

  _renderTorqueScene(ctx, w, h) {
    const p = this.params;
    const pivotX = w * 0.25;
    const pivotY = h * 0.56;
    const maxArmPx = Math.min(360, w * 0.48);
    const leverPx = (p.leverArmM / 2.0) * maxArmPx;

    // Wall + Hinge
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(pivotX - 36, pivotY - 12, 36, 24);
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, 10, 0, Math.PI * 2);
    ctx.fill();

    // Hinged Door/Wrench Bar rotated by doorAngle
    ctx.save();
    ctx.translate(pivotX, pivotY);
    ctx.rotate(-this.doorAngle * 0.4);
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.fillRect(0, -10, maxArmPx, 20);
    ctx.strokeRect(0, -10, maxArmPx, 20);

    // Distance ruler ticks
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(leverPx, 0, 8, 0, Math.PI * 2);
    ctx.fill();

    // Force arrow applied perpendicular to door
    const fLen = p.torqueForceN * 1.4;
    drawArrow2D(ctx, leverPx, fLen + 14, leverPx, 10, '#34d399', 3.2, `F=${p.torqueForceN}N`);
    ctx.restore();

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 13px "IBM Plex Mono", monospace';
    ctx.textAlign = 'left';
    const tau = p.torqueForceN * p.leverArmM;
    ctx.fillText(`Pivot Hinge · Lever Arm d = ${p.leverArmM.toFixed(2)} m · Torque τ = ${tau.toFixed(1)} N·m`, 24, 34);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 11px "IBM Plex Mono", monospace';
    ctx.fillText('Drag horizontally along the wrench/door to change lever arm d', 24, 56);
  },

  getTelemetry() {
    const p = this.params;
    if (p.sceneMode === 'torque') {
      const tau = p.torqueForceN * p.leverArmM;
      return {
        metrics: [
          { label: 'Torque τ = F·d', value: `${tau.toFixed(1)} N·m`, color: 'text-emerald-400' },
          { label: 'Lever Arm d', value: `${p.leverArmM.toFixed(2)} m`, color: 'text-sky-400' },
          { label: 'Applied Force F', value: `${p.torqueForceN.toFixed(0)} N`, color: 'text-amber-400' },
          { label: 'Hinge Deflection', value: `${((this.doorAngle * 180) / Math.PI).toFixed(1)}°`, color: 'text-violet-400' },
        ],
        charts: [
          {
            title: 'Moment of Force τ(t)',
            xLabel: 't (s)',
            height: 165,
            series: [{ label: 'Torque τ (N·m)', color: '#34D399', data: this.velHistory, lineWidth: 2 }],
          },
        ],
      };
    }

    const f = this._evalForces();
    return {
      metrics: [
        { label: 'Net Force F_net', value: `${f.fNet.toFixed(1)} N`, color: 'text-emerald-400' },
        { label: 'Friction Force f', value: `${f.fFric.toFixed(1)} N`, color: 'text-amber-400' },
        { label: 'Crate Speed v', value: `${this.vel.toFixed(2)} m/s`, color: 'text-sky-400' },
        { label: 'Acceleration a', value: `${f.acc.toFixed(2)} m/s²`, color: 'text-rose-400' },
      ],
      charts: [
        {
          title: 'Crate Velocity v(t) vs Time',
          xLabel: 't (s)',
          height: 165,
          series: [{ label: 'v (m/s)', color: '#38BDF8', data: this.velHistory, lineWidth: 2 }],
        },
      ],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
