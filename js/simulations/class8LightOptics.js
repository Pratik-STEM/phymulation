import { ViewportCanvas2D, drawArrow2D } from '../core/threeHelpers.js';

export class RayBench2DEngine {
  /**
   * Reusable analytical 2D geometric optics solver (mirrors + lenses + protractor reflection).
   */
  solveGaussian(element, uMag, fMag, hObj) {
    // Textbook sign convention: object left of vertex => u = -uMag
    const u = -Math.abs(uMag);
    if (element === 'plane_mirror') {
      return { isPlane: true, u, v: Math.abs(uMag), m: 1, hImg: hObj, isVirtual: true, atInfinity: false };
    }
    const isMirror = element === 'concave_mirror' || element === 'convex_mirror';
    const f =
      element === 'concave_mirror' || element === 'concave_lens' ? -Math.abs(fMag) : Math.abs(fMag);

    const invV = isMirror ? 1 / f - 1 / u : 1 / f + 1 / u;
    if (Math.abs(invV) < 0.008) {
      return { isPlane: false, isMirror, f, u, v: Infinity, m: Infinity, hImg: Infinity, isVirtual: false, atInfinity: true };
    }
    const v = 1 / invV;
    const m = isMirror ? -v / u : v / u;
    const hImg = m * hObj;
    // Real for mirrors when v < 0 (same side), real for lenses when v > 0 (opposite side)
    const isVirtual = isMirror ? v > 0 : v < 0;
    return { isPlane: false, isMirror, f, u, v, m, hImg, isVirtual, atInfinity: false };
  }
}

const benchEngine = new RayBench2DEngine();

export const class8LightOpticsModule = {
  id: 'class8-light-optics',
  title: 'Light: Mirrors & Lenses',
  category: 'Optics & Waves',
  tags: ['Class 8', 'High School', 'Optics', 'Mirrors', 'Lenses', 'Ray Diagrams'],
  integratorLabel: 'Analytical 2D Ray Bench Engine',
  description:
    'Interactive dark-mode optical bench with a draggable candle object, Plane Mirror protractor (∠i = ∠r), Concave/Convex Mirrors, Convex/Concave Lenses, real vs. virtual ray paths, and a movable screen preview.',
  physicalIntuition:
    'Real images form where solid reflected or refracted rays actually converge and can be caught on a screen. When rays diverge instead, our eye traces backward along dashed virtual lines to see an upright virtual image—impossible to project onto a physical screen.',
  derivationSummary:
    'Analytically traces principal rays (parallel ↔ F, through C/O) using Cartesian sign conventions: 1/v = 1/f − 1/u for mirrors and 1/v = 1/f + 1/u for lenses, handling the |u| ≈ |f| parallel-ray asymptote cleanly.',
  equations: [
    {
      name: 'Mirror & Lens Sign-Convention Formulae',
      latex: String.raw`\text{Mirror: }\frac{1}{v} = \frac{1}{f} - \frac{1}{u},\; m = -\frac{v}{u} \qquad \text{Lens: }\frac{1}{v} = \frac{1}{f} + \frac{1}{u},\; m = \frac{v}{u}`,
      legend: [
        { symbol: 'u, v', meaning: 'Signed object & image positions (object on left: u < 0)', units: 'cm' },
        { symbol: 'f', meaning: 'Focal length (P/O to F)', units: 'cm' },
        { symbol: 'm', meaning: 'Magnification (+ upright, − inverted)', units: '—' },
      ],
    },
    {
      name: 'Laws of Specular Reflection',
      latex: String.raw`\angle i = \angle r`,
      legend: [
        { symbol: String.raw`\angle i, \angle r`, meaning: 'Angles of incidence & reflection measured from normal', units: 'deg' },
      ],
    },
  ],
  parameters: [
    {
      key: 'element',
      label: 'Optical Element',
      type: 'select',
      default: 'convex_lens',
      options: [
        { value: 'plane_mirror', label: 'Plane Mirror (∠i = ∠r + Lateral Inv.)' },
        { value: 'concave_mirror', label: 'Concave Mirror (f < 0)' },
        { value: 'convex_mirror', label: 'Convex Mirror (f > 0)' },
        { value: 'convex_lens', label: 'Convex Lens (f > 0)' },
        { value: 'concave_lens', label: 'Concave Lens (f < 0)' },
      ],
    },
    { key: 'uDist', label: 'Object Distance |u|', type: 'range', default: 50, min: 10, max: 95, step: 1, unit: 'cm' },
    { key: 'focalLen', label: 'Focal Length |f|', type: 'range', default: 25, min: 12, max: 45, step: 1, unit: 'cm' },
    { key: 'hObj', label: 'Candle Height h_o', type: 'range', default: 22, min: 8, max: 36, step: 1, unit: 'cm' },
    { key: 'laserAngleDeg', label: 'Laser Angle ∠i (Plane Mirror)', type: 'range', default: 38, min: 5, max: 78, step: 1, unit: '°', group: 'plane_mirror' },
    { key: 'manyRays', label: 'Many Rays Bundle', type: 'toggle', default: false },
    { key: 'showScreen', label: 'Show Screen Check', type: 'toggle', default: false },
  ],
  presets: [
    { name: 'Convex Lens Real Inverted', values: { element: 'convex_lens', uDist: 56, focalLen: 24, hObj: 22, manyRays: false } },
    { name: 'Magnifying Virtual Image', values: { element: 'convex_lens', uDist: 16, focalLen: 26, hObj: 18, manyRays: false } },
    { name: 'Concave Mirror Focus', values: { element: 'concave_mirror', uDist: 48, focalLen: 24, hObj: 22, manyRays: true } },
    { name: 'Plane Mirror Laser Protractor', values: { element: 'plane_mirror', laserAngleDeg: 42, uDist: 45, hObj: 22 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.simTime = 0;
    this.stage = new ViewportCanvas2D({ interactive: true });
    this.dragging = false;

    this.stage.on('pointerdown', (e) => {
      this.dragging = true;
      this._handlePointer(this.stage.localPos(e));
    });
    this.stage.on('pointermove', (e) => {
      if (this.dragging) this._handlePointer(this.stage.localPos(e));
    });
    const end = () => (this.dragging = false);
    this.stage.on('pointerup', end);
    this.stage.on('pointerleave', end);

    this._render2D();
  },

  _handlePointer(pos) {
    const w = this.stage.width || 900;
    const h = this.stage.height || 560;
    const cx = w * 0.5;
    const cy = h * 0.54;
    if (this.params.element === 'plane_mirror') {
      const dx = Math.max(20, cx - pos.x);
      const dy = Math.max(5, cy - pos.y);
      const deg = Math.round(Math.min(78, Math.max(5, (Math.atan2(dy, dx) * 180) / Math.PI)));
      this.params.laserAngleDeg = deg;
    } else {
      const pxPerCm = Math.min(3.8, w / 240);
      const cm = Math.round(Math.min(95, Math.max(10, (cx - pos.x) / pxPerCm)));
      this.params.uDist = cm;
    }
    this._render2D();
  },

  reset() {
    this.simTime = 0;
    this._render2D();
  },

  perturb() {
    if (this.params.element === 'plane_mirror') {
      this.params.laserAngleDeg = Math.round(15 + Math.random() * 55);
    } else {
      this.params.uDist = Math.round(15 + Math.random() * 65);
    }
    this._render2D();
  },

  step(dt) {
    this.simTime += Math.min(dt, 0.05);
  },

  _render2D() {
    const ctx = this.stage.beginFrame('#03050a');
    if (!ctx) return;
    const w = this.stage.width;
    const h = this.stage.height;
    const cx = w * 0.5;
    const cy = h * 0.55;
    const pxPerCm = Math.min(3.8, w / 240);
    const p = this.params;

    // Principal Axis
    ctx.strokeStyle = 'rgba(148,163,184,0.35)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(20, cy);
    ctx.lineTo(w - 20, cy);
    ctx.stroke();

    if (p.element === 'plane_mirror') {
      this._drawPlaneMirror(ctx, w, h, cx, cy, pxPerCm);
      this.stage.endFrame();
      return;
    }

    const res = benchEngine.solveGaussian(p.element, p.uDist, p.focalLen, p.hObj);
    const fAbsPx = p.focalLen * pxPerCm;

    // Landmark Points: P/O, F, 2F/C
    const marks = [
      { x: cx, lbl: res.isMirror ? 'P' : 'O', col: '#94a3b8' },
      { x: cx - fAbsPx, lbl: 'F₁', col: '#34d399' },
      { x: cx + fAbsPx, lbl: 'F₂', col: '#34d399' },
      { x: cx - 2 * fAbsPx, lbl: res.isMirror ? 'C' : '2F₁', col: '#64748b' },
      { x: cx + 2 * fAbsPx, lbl: res.isMirror ? '2F' : '2F₂', col: '#64748b' },
    ];
    for (const mk of marks) {
      if (mk.x < 18 || mk.x > w - 18) continue;
      ctx.fillStyle = mk.col;
      ctx.beginPath();
      ctx.arc(mk.x, cy, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '600 10px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(mk.lbl, mk.x, cy + 16);
    }

    // Draw Optical Element at cx
    const apH = Math.min(165, h * 0.32);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    if (res.isMirror) {
      const curve = p.element === 'concave_mirror' ? 22 : -22;
      ctx.beginPath();
      ctx.moveTo(cx - curve * 0.4, cy - apH);
      ctx.quadraticCurveTo(cx + curve, cy, cx - curve * 0.4, cy + apH);
      ctx.stroke();
    } else if (p.element === 'convex_lens') {
      ctx.fillStyle = 'rgba(56,189,248,0.16)';
      ctx.beginPath();
      ctx.moveTo(cx, cy - apH);
      ctx.quadraticCurveTo(cx + 22, cy, cx, cy + apH);
      ctx.quadraticCurveTo(cx - 22, cy, cx, cy - apH);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(56,189,248,0.16)';
      ctx.beginPath();
      ctx.moveTo(cx - 14, cy - apH);
      ctx.quadraticCurveTo(cx - 2, cy, cx - 14, cy + apH);
      ctx.lineTo(cx + 14, cy + apH);
      ctx.quadraticCurveTo(cx + 2, cy, cx + 14, cy - apH);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Draggable Glowing Object Candle/Arrow at u
    const objX = cx + res.u * pxPerCm;
    const objTopY = cy - p.hObj * pxPerCm;
    drawArrow2D(ctx, objX, cy, objX, objTopY, '#f59e0b', 3.5, 'Object');
    // Candle flame glow
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(objX, objTopY - 4, 5, 0, Math.PI * 2);
    ctx.fill();

    // Helper for solid + dashed rays
    const drawRaySeg = (x1, y1, x2, y2, col, dashed = false) => {
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = dashed ? 1.5 : 2.1;
      if (dashed) ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      if (!dashed && Math.hypot(x2 - x1, y2 - y1) > 35) {
        const mx = (x1 + x2) * 0.5, my = (y1 + y2) * 0.5;
        const ang = Math.atan2(y2 - y1, x2 - x1);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(mx + 6 * Math.cos(ang), my + 6 * Math.sin(ang));
        ctx.lineTo(mx - 5 * Math.cos(ang - 0.5), my - 5 * Math.sin(ang - 0.5));
        ctx.lineTo(mx - 5 * Math.cos(ang + 0.5), my - 5 * Math.sin(ang + 0.5));
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    };

    if (res.atInfinity) {
      drawRaySeg(objX, objTopY, cx, objTopY, '#f43f5e');
      drawRaySeg(objX, objTopY, cx, cy, '#38bdf8');
      ctx.fillStyle = '#fbbf24';
      ctx.font = '700 13px "IBM Plex Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText('Rays Parallel — Image at Infinity (|u| ≈ |f|)', 24, 34);
      this.stage.endFrame();
      return;
    }

    const imgX = cx + res.v * pxPerCm;
    const imgTopY = cy - res.hImg * pxPerCm;

    // Principal Ray 1: Parallel -> Focal / Image
    drawRaySeg(objX, objTopY, cx, objTopY, '#f43f5e');
    if (res.isVirtual) {
      const slope = (objTopY - imgTopY) / (cx - imgX || 1);
      const outX = res.isMirror ? 30 : w - 30;
      drawRaySeg(cx, objTopY, outX, objTopY + (outX - cx) * slope, '#f43f5e');
      drawRaySeg(cx, objTopY, imgX, imgTopY, '#f43f5e', true);
    } else {
      drawRaySeg(cx, objTopY, imgX, imgTopY, '#f43f5e');
    }

    // Principal Ray 2: Through P/O (undeviated for lens, equal reflection angle for mirror)
    drawRaySeg(objX, objTopY, cx, cy, '#38bdf8');
    if (res.isVirtual) {
      const slope2 = (cy - imgTopY) / (cx - imgX || 1);
      const outX = res.isMirror ? 30 : w - 30;
      drawRaySeg(cx, cy, outX, cy + (outX - cx) * slope2, '#38bdf8');
      drawRaySeg(cx, cy, imgX, imgTopY, '#38bdf8', true);
    } else {
      drawRaySeg(cx, cy, imgX, imgTopY, '#38bdf8');
    }

    // Principal Ray 3: Mirror C or Lens opposite F
    if (!res.isVirtual && Math.abs(imgTopY - cy) < apH) {
      drawRaySeg(objX, objTopY, cx, imgTopY, '#fbbf24');
      drawRaySeg(cx, imgTopY, imgX, imgTopY, '#fbbf24');
    }

    // Optional Many-Rays Fan
    if (p.manyRays) {
      for (let k = -2; k <= 2; k++) {
        if (k === 0) continue;
        const apY = cy + k * (apH * 0.28);
        drawRaySeg(objX, objTopY, cx, apY, 'rgba(167,139,250,0.45)');
        if (!res.isVirtual) drawRaySeg(cx, apY, imgX, imgTopY, 'rgba(167,139,250,0.45)');
      }
    }

    // Image Arrow (solid if real, translucent/dashed tint if virtual)
    if (imgX > 15 && imgX < w - 15) {
      drawArrow2D(ctx, imgX, cy, imgX, imgTopY, res.isVirtual ? '#a78bfa' : '#34d399', 3.2, res.isVirtual ? 'Virtual' : 'Real');
    }

    // Optional Screen Check
    if (p.showScreen) {
      const sx = res.isMirror ? cx - Math.abs(res.v) * pxPerCm : cx + Math.abs(res.v) * pxPerCm;
      ctx.strokeStyle = res.isVirtual ? '#f43f5e' : '#34d399';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(sx, cy - 110);
      ctx.lineTo(sx, cy + 110);
      ctx.stroke();
      ctx.fillStyle = res.isVirtual ? '#fda4af' : '#6ee7b7';
      ctx.font = '600 10px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(res.isVirtual ? 'No image on screen (virtual!)' : 'Sharp image captured on screen!', sx, cy - 120);
    }

    // Image Inspector Card HUD
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(7,10,18,0.88)';
    ctx.fillRect(16, 16, 290, 62);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.strokeRect(16, 16, 290, 62);
    ctx.fillStyle = res.isVirtual ? '#c4b5fd' : '#6ee7b7';
    ctx.font = '700 12px "IBM Plex Mono", monospace';
    ctx.fillText(`${res.isVirtual ? 'Virtual · Upright' : 'Real · Inverted'} · m = ${res.m.toFixed(2)}×`, 26, 36);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 11px "IBM Plex Mono", monospace';
    ctx.fillText(`u = ${res.u.toFixed(0)} cm · v = ${res.v.toFixed(1)} cm · Drag candle`, 26, 58);

    this.stage.endFrame();
  },

  _drawPlaneMirror(ctx, w, h, cx, cy, pxPerCm) {
    const p = this.params;
    const apH = Math.min(165, h * 0.34);

    // Mirror vertical silver line + hatching
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy - apH);
    ctx.lineTo(cx, cy + apH);
    ctx.stroke();

    // Semicircular protractor around P
    ctx.strokeStyle = 'rgba(148,163,184,0.3)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, 95, Math.PI * 0.5, Math.PI * 1.5);
    ctx.stroke();

    const rad = (p.laserAngleDeg * Math.PI) / 180;
    const len = 185;
    const ix = cx - len * Math.cos(rad);
    const iy = cy - len * Math.sin(rad);
    const rx = cx - len * Math.cos(rad);
    const ry = cy + len * Math.sin(rad);

    drawArrow2D(ctx, ix, iy, cx, cy, '#f43f5e', 3, `∠i = ${p.laserAngleDeg}°`);
    drawArrow2D(ctx, cx, cy, rx, ry, '#34d399', 3, `∠r = ${p.laserAngleDeg}°`);

    // Virtual lateral inversion preview ("R" vs mirrored "Я")
    const dPx = p.uDist * pxPerCm;
    ctx.fillStyle = '#f59e0b';
    ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('R', cx - dPx, cy + 85);

    ctx.save();
    ctx.translate(cx + dPx, cy + 85);
    ctx.scale(-1, 1);
    ctx.fillStyle = 'rgba(167,139,250,0.75)';
    ctx.fillText('R', 0, 0);
    ctx.restore();
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 10px "IBM Plex Mono", monospace';
    ctx.fillText('Laterally inverted virtual image (v = u)', cx + dPx, cy + 112);
    ctx.textAlign = 'left';
    ctx.fillText('Drag laser angle anywhere left of mirror', 24, 34);
  },

  getTelemetry() {
    const p = this.params;
    const res = benchEngine.solveGaussian(p.element, p.uDist, p.focalLen, p.hObj);
    if (res.isPlane) {
      return {
        metrics: [
          { label: 'Incident ∠i', value: `${p.laserAngleDeg}°`, color: 'text-rose-400' },
          { label: 'Reflected ∠r', value: `${p.laserAngleDeg}°`, color: 'text-emerald-400' },
          { label: 'Magnification m', value: '+1.00×', color: 'text-sky-400' },
          { label: 'Image Type', value: 'Virtual · Upright', color: 'text-violet-400' },
        ],
        charts: [],
      };
    }

    const pts = [];
    for (let u = 12; u <= 95; u += 2) {
      const r = benchEngine.solveGaussian(p.element, u, p.focalLen, p.hObj);
      if (!r.atInfinity && Math.abs(r.v) < 160) pts.push([u, r.v]);
    }

    return {
      metrics: [
        { label: 'Image Position v', value: res.atInfinity ? '∞ cm' : `${res.v.toFixed(1)} cm`, color: 'text-sky-400' },
        { label: 'Magnification m', value: res.atInfinity ? '∞' : `${res.m.toFixed(2)}×`, color: 'text-amber-400' },
        { label: 'Image Type', value: res.atInfinity ? 'Parallel (∞)' : res.isVirtual ? 'Virtual Upright' : 'Real Inverted', color: res.isVirtual ? 'text-violet-400' : 'text-emerald-400' },
        { label: 'Focal Length f', value: `${res.f > 0 ? '+' : ''}${res.f} cm`, color: 'text-rose-400' },
      ],
      charts: [
        {
          title: 'Image Distance v vs Object Distance |u|',
          xLabel: '|u| (cm)',
          height: 165,
          series: [{ label: 'v(u)', color: '#38BDF8', data: pts, lineWidth: 2 }],
          markers: !res.atInfinity && Math.abs(res.v) < 160 ? [{ x: p.uDist, y: res.v, color: '#F59E0B' }] : [],
        },
      ],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
