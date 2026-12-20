import * as THREE from 'three';
import { ViewportCanvas2D, drawArrow2D } from '../core/threeHelpers.js';
import { drawLivePlot, savitzkyGolaySmooth } from '../core/livePlotter.js';

export const class9MotionGraphsModule = {
  id: 'class9-motion-graphs',
  title: 'Describing Motion Around Us',
  category: 'Classical Mechanics',
  tags: ['Class 9', 'High School', 'Kinematics', 'Motion Graphs', 'UCM', 'Circular Motion'],
  integratorLabel: 'Analytical / RK4 + SG Filter',
  description:
    'Interactive 1D Motion & Live Graph Studio (x–t, v–t, a–t with breadcrumb dots, distance vs. displacement, slope tangent, shaded v–t area, and Manual Drive) plus a top-down Uniform Circular Motion arena with "Cut the String".',
  physicalIntuition:
    'In 1D motion, reversing direction keeps increasing total path distance while signed displacement Δx = x − x₀ can return all the way to zero. The slope of x–t gives velocity v, and the signed area under v–t gives displacement. In Uniform Circular Motion, constant speed still accelerates inward toward the center—cut the string and inertia flies the puck straight along the tangent.',
  derivationSummary:
    'Constant-a mode evaluates x(t) = x₀ + ut + ½at² and v(t) = u + at analytically while accumulating path length d = ∫|v|dτ. Manual Drive derives v and a from pointer drag with Savitzky–Golay smoothing. UCM advances θ̇ = v/r and zeroes a_c upon string cut.',
  equations: [
    {
      name: '1D Equations of Motion & Distance vs. Displacement',
      latex: String.raw`x(t) = x_0 + ut + \tfrac{1}{2}at^2, \qquad v(t) = u + at, \qquad d = \int_0^t |v(\tau)|\,d\tau`,
      legend: [
        { symbol: 'd, \\Delta x', meaning: 'Total path distance vs. signed displacement x − x₀', units: 'm' },
        { symbol: 'u, v', meaning: 'Initial and instantaneous velocity', units: 'm/s' },
        { symbol: 'a', meaning: 'Constant or smoothed instantaneous acceleration', units: 'm/s²' },
      ],
    },
    {
      name: 'Uniform Circular Motion (UCM)',
      latex: String.raw`\vec{v} = v(-\sin\theta,\,\cos\theta), \qquad \vec{a}_c = -\frac{v^2}{r}(\cos\theta,\,\sin\theta)`,
      legend: [
        { symbol: 'r', meaning: 'Radius of circular track', units: 'm' },
        { symbol: String.raw`a_c`, meaning: 'Centripetal acceleration perpendicular to velocity', units: 'm/s²' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Lab Mode',
      type: 'select',
      default: 'linear',
      onChangeReset: true,
      options: [
        { value: 'linear', label: 'Mode A — 1D Motion & Live Graph Studio' },
        { value: 'ucm', label: 'Mode B — Uniform Circular Motion Arena' },
      ],
    },
    { key: 'x0', label: 'Initial Position x₀', type: 'range', default: -20, min: -40, max: 40, step: 2, unit: 'm', group: 'linear', onChangeReset: true },
    { key: 'u0', label: 'Initial Velocity u', type: 'range', default: 12, min: -20, max: 20, step: 1, unit: 'm/s', group: 'linear', onChangeReset: true },
    { key: 'accel', label: 'Acceleration a', type: 'range', default: -3, min: -10, max: 10, step: 0.5, unit: 'm/s²', group: 'linear', onChangeReset: true },
    { key: 'manualDrive', label: 'Manual Drive (Drag Car)', type: 'toggle', default: false, group: 'linear' },
    { key: 'showSlope', label: 'Show Slope on x–t', type: 'toggle', default: true, group: 'linear' },
    { key: 'shadeArea', label: 'Shade Area under v–t', type: 'toggle', default: true, group: 'linear' },
    { key: 'ucmRadius', label: 'UCM Radius r', type: 'range', default: 6, min: 2, max: 10, step: 0.5, unit: 'm', group: 'ucm' },
    { key: 'ucmSpeed', label: 'UCM Speed v', type: 'range', default: 8, min: 1, max: 18, step: 0.5, unit: 'm/s', group: 'ucm' },
    {
      key: 'cutAction',
      label: 'Release Tangent',
      type: 'action',
      buttonLabel: 'Cut the String',
      onAction(mod) {
        if (typeof mod.cutString === 'function') mod.cutString();
      },
    },
  ],
  presets: [
    { name: 'Zero Disp, 40m Distance', values: { mode: 'linear', x0: -20, u0: 10, accel: -2.5, manualDrive: false } },
    { name: 'Constant Speed Cruise', values: { mode: 'linear', x0: -35, u0: 10, accel: 0, manualDrive: false } },
    { name: 'High-a Drag Launch', values: { mode: 'linear', x0: -40, u0: 0, accel: 6, manualDrive: false } },
    { name: 'UCM Centripetal Arena', values: { mode: 'ucm', ucmRadius: 6, ucmSpeed: 9 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.simTime = 0;
    this.draggingCar = false;
    this.stage = new ViewportCanvas2D({ interactive: true });
    this._bindInteractions();
    this.reset();
  },

  _bindInteractions() {
    this.stage.on('pointerdown', (e) => {
      if (this.params.mode === 'ucm') {
        this.cutString();
        return;
      }
      if (!this.params.manualDrive) return;
      this.draggingCar = true;
      this._setManualX(this.stage.localPos(e).x);
    });
    this.stage.on('pointermove', (e) => {
      if (!this.draggingCar || !this.params.manualDrive || this.params.mode !== 'linear') return;
      this._setManualX(this.stage.localPos(e).x);
    });
    const end = () => {
      this.draggingCar = false;
    };
    this.stage.on('pointerup', end);
    this.stage.on('pointerleave', end);
  },

  _setManualX(px) {
    const w = this.stage.width || 900;
    const xMinPx = 54;
    const xMaxPx = w - 54;
    const norm = Math.max(0, Math.min(1, (px - xMinPx) / Math.max(1, xMaxPx - xMinPx)));
    const nextX = -50 + norm * 100;
    const dx = nextX - this.x;
    this.distance += Math.abs(dx);
    this.x = nextX;
    this._render2D();
  },

  cutString() {
    if (this.params.mode !== 'ucm') return;
    if (!this.stringCut) {
      this.stringCut = true;
      const v = Number(this.params.ucmSpeed) || 8;
      this.puckVx = -v * Math.sin(this.theta);
      this.puckVy = v * Math.cos(this.theta);
    } else {
      this.stringCut = false;
      this.puckTrail = [];
    }
    this._render2D();
  },

  reset() {
    this.simTime = 0;
    this.x = Number(this.params.x0) || 0;
    this.v = Number(this.params.u0) || 0;
    this.a = Number(this.params.accel) || 0;
    this.distance = 0;
    this.vtArea = 0;
    this.nextDotT = 0.5;
    this.breadcrumbs = [{ x: this.x, t: 0 }];
    this.xHist = [{ x: 0, y: this.x }];
    this.vHist = [{ x: 0, y: this.v }];
    this.aHist = [{ x: 0, y: this.a }];
    this.prevManualX = this.x;
    this.prevManualV = 0;

    // UCM state
    this.theta = 0.4;
    const r = Number(this.params.ucmRadius) || 6;
    this.puckX = r * Math.cos(this.theta);
    this.puckY = r * Math.sin(this.theta);
    this.puckVx = 0;
    this.puckVy = 0;
    this.stringCut = false;
    this.puckTrail = [];
    this._render2D();
  },

  perturb() {
    if (this.params.mode === 'ucm') this.cutString();
    else this.reset();
  },

  step(dt) {
    const clampedDt = Math.min(dt, 0.05);
    this.simTime += clampedDt;

    if (this.params.mode === 'ucm') {
      const r = Number(this.params.ucmRadius) || 6;
      const v = Number(this.params.ucmSpeed) || 8;
      if (!this.stringCut) {
        this.theta += (v / Math.max(0.5, r)) * clampedDt;
        this.puckX = r * Math.cos(this.theta);
        this.puckY = r * Math.sin(this.theta);
        this.puckVx = -v * Math.sin(this.theta);
        this.puckVy = v * Math.cos(this.theta);
      } else {
        this.puckX += this.puckVx * clampedDt;
        this.puckY += this.puckVy * clampedDt;
        if (Math.hypot(this.puckX, this.puckY) > 18) {
          this.stringCut = false;
          this.puckTrail = [];
        }
      }
      this.puckTrail.push({ x: this.puckX, y: this.puckY });
      if (this.puckTrail.length > 120) this.puckTrail.shift();
      this._render2D();
      return;
    }

    if (this.params.manualDrive) {
      const safeDt = Math.max(0.016, clampedDt);
      const rawV = (this.x - this.prevManualX) / safeDt;
      const rawA = (rawV - this.prevManualV) / safeDt;
      this.v = Math.max(-25, Math.min(25, rawV));
      this.a = Math.max(-20, Math.min(20, rawA));
      this.prevManualX = this.x;
      this.prevManualV = this.v;
    } else {
      const prevX = this.x;
      const prevV = this.v;
      const x0 = Number(this.params.x0) || 0;
      const u = Number(this.params.u0) || 0;
      const acc = Number(this.params.accel) || 0;
      this.v = u + acc * this.simTime;
      this.x = x0 + u * this.simTime + 0.5 * acc * this.simTime * this.simTime;
      this.a = acc;
      if (this.x > 52 || this.x < -52) {
        // Loop cleanly after leaving track bounds
        this.simTime = 0;
        this.x = x0;
        this.v = u;
        this.distance = 0;
        this.vtArea = 0;
        this.nextDotT = 0.5;
        this.breadcrumbs = [{ x: this.x, t: 0 }];
        this.xHist = [{ x: 0, y: this.x }];
        this.vHist = [{ x: 0, y: this.v }];
        this.aHist = [{ x: 0, y: this.a }];
      } else {
        this.distance += Math.abs(this.x - prevX);
        this.vtArea += 0.5 * (prevV + this.v) * clampedDt;
      }
    }

    if (this.simTime >= this.nextDotT) {
      this.breadcrumbs.push({ x: this.x, t: this.simTime });
      if (this.breadcrumbs.length > 40) this.breadcrumbs.shift();
      this.nextDotT += 0.5;
    }

    this.xHist.push({ x: this.simTime, y: this.x });
    this.vHist.push({ x: this.simTime, y: this.v });
    this.aHist.push({ x: this.simTime, y: this.a });
    if (this.xHist.length > 260) {
      this.xHist.shift();
      this.vHist.shift();
      this.aHist.shift();
    }
    this._render2D();
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900;
    const h = this.stage.height || 540;

    if (this.params.mode === 'ucm') {
      this._renderUCM(ctx, w, h);
      this.stage.endFrame();
      return;
    }

    // Track Strip (Top)
    const tx0 = 54, tx1 = w - 54, ty = 96;
    const mapX = (xm) => tx0 + ((xm + 50) / 100) * (tx1 - tx0);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(
      this.params.manualDrive
        ? 'Manual Drive ON: Drag the cart along the track (Savitzky–Golay smoothing active)'
        : 'Breadcrumb dots drop every 0.5 s — wider spacing means higher speed!',
      24,
      26,
    );

    ctx.strokeStyle = 'rgba(203,213,225,0.4)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(tx0, ty);
    ctx.lineTo(tx1, ty);
    ctx.stroke();

    ctx.font = '10px ui-monospace, monospace';
    ctx.textAlign = 'center';
    for (let m = -50; m <= 50; m += 10) {
      const mx = mapX(m);
      ctx.strokeStyle = m === 0 ? '#38bdf8' : 'rgba(148,163,184,0.35)';
      ctx.lineWidth = m === 0 ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(mx, ty - 7);
      ctx.lineTo(mx, ty + 7);
      ctx.stroke();
      ctx.fillStyle = m === 0 ? '#38bdf8' : '#64748b';
      ctx.fillText(`${m}m`, mx, ty + 20);
    }

    // Breadcrumb dots
    for (const dot of this.breadcrumbs) {
      const dx = mapX(Math.max(-50, Math.min(50, dot.x)));
      ctx.fillStyle = 'rgba(251, 191, 36, 0.8)';
      ctx.beginPath();
      ctx.arc(dx, ty - 3, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cart
    const cx = mapX(Math.max(-50, Math.min(50, this.x)));
    ctx.fillStyle = '#0ea5e9';
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx - 20, ty - 34, 40, 22, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(cx - 12, ty - 9, 5, 0, Math.PI * 2);
    ctx.arc(cx + 12, ty - 9, 5, 0, Math.PI * 2);
    ctx.fill();
    if (Math.abs(this.v) > 0.3) {
      drawArrow2D(ctx, cx, ty - 46, cx + Math.max(-90, Math.min(90, this.v * 4.5)), ty - 46, '#34d399', 2.5, 'v');
    }

    // 3 Synchronized Graphs
    const tMax = Math.max(8, this.simTime + 0.2);
    const tMin = Math.max(0, tMax - 12);
    const gGap = 12;
    const gW = (w - 48 - gGap * 2) / 3;
    const gY = 148;
    const gH = Math.max(180, h - gY - 26);

    const vData = this.params.manualDrive ? savitzkyGolaySmooth(this.vHist) : this.vHist;
    const aData = this.params.manualDrive ? savitzkyGolaySmooth(this.aHist) : this.aHist;

    drawLivePlot(ctx, { x: 24, y: gY, w: gW, h: gH }, {
      title: 'Position x–t',
      yLabel: 'm',
      data: this.xHist,
      xMin: tMin, xMax: tMax, yMin: -52, yMax: 52,
      color: '#38bdf8',
      showSlope: Boolean(this.params.showSlope),
    });
    drawLivePlot(ctx, { x: 24 + gW + gGap, y: gY, w: gW, h: gH }, {
      title: 'Velocity v–t',
      yLabel: 'm/s',
      data: vData,
      xMin: tMin, xMax: tMax, yMin: -25, yMax: 25,
      color: '#34d399',
      shadeToZero: Boolean(this.params.shadeArea),
      shadeColor: 'rgba(52, 211, 153, 0.2)',
    });
    drawLivePlot(ctx, { x: 24 + (gW + gGap) * 2, y: gY, w: gW, h: gH }, {
      title: 'Acceleration a–t',
      yLabel: 'm/s²',
      data: aData,
      xMin: tMin, xMax: tMax, yMin: -12, yMax: 12,
      color: '#fb7185',
    });

    this.stage.endFrame();
  },

  _renderUCM(ctx, w, h) {
    const cx = w / 2;
    const cy = h / 2 + 8;
    const scale = Math.min(w, h) / 28;
    const r = Number(this.params.ucmRadius) || 6;
    const v = Number(this.params.ucmSpeed) || 8;
    const ac = (v * v) / Math.max(0.5, r);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(
      this.stringCut
        ? 'String CUT! No inward force → puck flies straight along the tangent (click to reset)'
        : 'Click anywhere or press "Cut the String" to see tangential inertia!',
      24,
      26,
    );

    // Track ring
    ctx.strokeStyle = 'rgba(148,163,184,0.28)';
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r * scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Center pivot
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();

    // Trail
    if (this.puckTrail.length >= 2) {
      ctx.strokeStyle = this.stringCut ? '#fbbf24' : 'rgba(56,189,248,0.55)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      this.puckTrail.forEach((pt, i) => {
        const px = cx + pt.x * scale;
        const py = cy - pt.y * scale;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
    }

    const px = cx + this.puckX * scale;
    const py = cy - this.puckY * scale;

    if (!this.stringCut) {
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(px, py);
      ctx.stroke();
      // Centripetal acceleration arrow
      const dirX = cx - px;
      const dirY = cy - py;
      const dl = Math.hypot(dirX, dirY) || 1;
      const acLen = Math.min(r * scale * 0.72, 24 + ac * 2.2);
      drawArrow2D(ctx, px, py, px + (dirX / dl) * acLen, py + (dirY / dl) * acLen, '#f43f5e', 2.8, 'a_c');
    }

    // Velocity tangent vector
    const vl = Math.hypot(this.puckVx, this.puckVy) || 1;
    const vLen = 30 + vl * 3.5;
    drawArrow2D(ctx, px, py, px + (this.puckVx / vl) * vLen, py - (this.puckVy / vl) * vLen, '#34d399', 2.8, 'v');

    // Puck
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, py, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  },

  getTelemetry() {
    if (this.params.mode === 'ucm') {
      const r = Number(this.params.ucmRadius) || 6;
      const v = Number(this.params.ucmSpeed) || 8;
      const ac = (v * v) / Math.max(0.5, r);
      const T = (2 * Math.PI * r) / Math.max(0.1, v);
      return {
        metrics: [
          { label: 'Speed |v|', value: `${v.toFixed(1)} m/s`, color: 'text-emerald-400' },
          { label: 'Centripetal a_c', value: this.stringCut ? '0.0 m/s²' : `${ac.toFixed(2)} m/s²`, color: 'text-rose-400' },
          { label: 'Period T', value: `${T.toFixed(2)} s`, color: 'text-sky-400' },
          { label: 'String', value: this.stringCut ? 'CUT (Tangent)' : 'Attached', color: this.stringCut ? 'text-amber-400' : 'text-emerald-400' },
        ],
        charts: [],
      };
    }

    const disp = this.x - (Number(this.params.x0) || 0);
    return {
      metrics: [
        { label: 'Distance d', value: `${this.distance.toFixed(1)} m`, color: 'text-amber-400' },
        { label: 'Displacement Δx', value: `${disp.toFixed(1)} m`, color: 'text-sky-400' },
        { label: 'Velocity v', value: `${this.v.toFixed(1)} m/s`, color: 'text-emerald-400' },
        { label: 'v–t Area', value: `${this.vtArea.toFixed(1)} m`, color: 'text-cyan-400' },
      ],
      charts: [
        {
          title: 'Position x(t) & Velocity v(t)',
          xLabel: 't (s)',
          height: 155,
          series: [
            { label: 'x (m)', color: '#38bdf8', data: this.xHist, lineWidth: 2 },
            { label: 'v (m/s)', color: '#34d399', data: this.vHist, lineWidth: 1.8 },
          ],
        },
      ],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
