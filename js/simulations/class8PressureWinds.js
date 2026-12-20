import { ViewportCanvas2D, drawArrow2D } from '../core/threeHelpers.js';

const SOLID_OBJECTS = {
  brick_flat: { label: 'Brick (Flat Side)', areaCm2: 180, wPx: 145, hPx: 48, sharp: false },
  brick_upright: { label: 'Brick (Upright End)', areaCm2: 60, wPx: 54, hPx: 120, sharp: false },
  bag_wide: { label: 'Wide Schoolbag Strap', areaCm2: 45, wPx: 110, hPx: 40, sharp: false },
  bag_thin: { label: 'Thin Wire/String Strap', areaCm2: 6, wPx: 16, hPx: 40, sharp: false },
  nail_blunt: { label: 'Blunt Nail Head', areaCm2: 20, wPx: 34, hPx: 95, sharp: false },
  nail_sharp: { label: 'Sharp Nail Tip', areaCm2: 1.5, wPx: 26, hPx: 105, sharp: true },
};

const FLUID_DENSITIES = {
  oil: { label: 'Oil (820 kg/m³)', rho: 820, color: 'rgba(245, 158, 11, 0.38)', jet: '#fbbf24' },
  water: { label: 'Fresh Water (1000 kg/m³)', rho: 1000, color: 'rgba(56, 189, 248, 0.36)', jet: '#38bdf8' },
  saltwater: { label: 'Saltwater (1030 kg/m³)', rho: 1030, color: 'rgba(34, 211, 238, 0.42)', jet: '#22d3ee' },
};

export const class8PressureWindsModule = {
  id: 'class8-pressure-winds',
  title: 'Pressure, Winds, Storms & Cyclones',
  category: 'Fluid Mechanics',
  tags: ['Class 8', 'High School', 'Pressure', 'Torricelli', 'Cyclone', 'Wind'],
  integratorLabel: 'Hydrostatic & 2D Advection Field',
  description:
    'Three interactive Canvas2D experiments covering Solid Pressure P = F/A on a foam pad, Hydrostatic Column Pressure & 3-Hole Torricelli Jets, and Thermal Wind Convection + Spinning Top-Down Cyclones.',
  physicalIntuition:
    'Concentrating force into a tiny contact area multiplies pressure P = F/A (why sharp nails pierce and wide bag straps feel comfortable). In liquids, pressure increases linearly with depth; in the atmosphere, warm rising air creates Low Pressure (L) that pulls cooler High-Pressure (H) air inward, spinning into a cyclone via Coriolis deflection.',
  derivationSummary:
    'Solid tab solves spring-damped foam depression y ∝ P = F/A; Liquid tab computes P(h) = P_atm + ρgh and 3 jet ranges R = 2√(h(H−h)); Wind tab advects ~600 streak particles under ΔT convection and radial −k/r + swirling ±Γ/r cyclone velocity damped inside eye r < r_eye.',
  equations: [
    {
      name: 'Solid & Hydrostatic Fluid Pressure',
      latex: String.raw`P_{\text{solid}} = \frac{F}{A}, \qquad P_{\text{fluid}} = P_{\text{atm}} + \rho g h, \qquad R = 2\sqrt{h(H - h)}`,
      legend: [
        { symbol: 'P', meaning: 'Normal stress / fluid pressure', units: 'Pa (N/m²)' },
        { symbol: 'A', meaning: 'Contact footprint area on foam pad', units: 'cm²' },
        { symbol: 'R', meaning: 'Horizontal jet landing range from depth h', units: 'm' },
      ],
    },
    {
      name: 'Thermal Wind & Cyclone Swirl Field',
      latex: String.raw`v_x \propto \Delta P \propto \Delta T, \qquad v_r = -\frac{k}{r}, \qquad v_\theta = \pm \frac{\Gamma}{r}\left(1 - e^{-(r/r_{\text{eye}})^2}\right)`,
      legend: [
        { symbol: String.raw`\Delta T`, meaning: 'Ground heating temperature difference', units: '°C' },
        { symbol: String.raw`\Gamma`, meaning: 'Coriolis circulation strength (+N / −S)', units: 'm²/s' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Pressure Tab',
      type: 'select',
      default: 'solid',
      options: [
        { value: 'solid', label: 'Tab 1 — Solid Pressure Pad (P = F/A)' },
        { value: 'liquid', label: 'Tab 2 — Liquid Column & 3-Hole Jets' },
        { value: 'wind', label: 'Tab 3 — Wind Convection & Cyclone' },
      ],
    },
    {
      key: 'solidObj',
      label: 'Object / Orientation',
      type: 'select',
      default: 'brick_upright',
      group: 'solid',
      options: [
        { value: 'brick_flat', label: 'Brick Flat (180 cm²)' },
        { value: 'brick_upright', label: 'Brick Upright (60 cm²)' },
        { value: 'bag_wide', label: 'Wide Bag Strap (45 cm²)' },
        { value: 'bag_thin', label: 'Thin Strap (6 cm²)' },
        { value: 'nail_blunt', label: 'Blunt Nail (20 cm²)' },
        { value: 'nail_sharp', label: 'Sharp Nail Tip (1.5 cm²)' },
      ],
    },
    { key: 'solidForceN', label: 'Applied Weight / Force F', type: 'range', default: 60, min: 10, max: 200, step: 5, unit: 'N', group: 'solid' },
    {
      key: 'fluidType',
      label: 'Fluid Density ρ',
      type: 'select',
      default: 'water',
      group: 'liquid',
      options: [
        { value: 'oil', label: 'Oil (820 kg/m³)' },
        { value: 'water', label: 'Water (1000 kg/m³)' },
        { value: 'saltwater', label: 'Saltwater (1030 kg/m³)' },
      ],
    },
    { key: 'holeTop', label: 'Top Hole h₁ Open (0.25 H)', type: 'toggle', default: true, group: 'liquid' },
    { key: 'holeMid', label: 'Middle Hole h₂ Open (0.50 H)', type: 'toggle', default: true, group: 'liquid' },
    { key: 'holeBot', label: 'Bottom Hole h₃ Open (0.75 H)', type: 'toggle', default: true, group: 'liquid' },
    { key: 'tempLeft', label: 'Left Ground Temp (Sea/Cool)', type: 'range', default: 18, min: 5, max: 48, step: 1, unit: '°C', group: 'wind' },
    { key: 'tempRight', label: 'Right Ground Temp (Land/Warm)', type: 'range', default: 38, min: 5, max: 48, step: 1, unit: '°C', group: 'wind' },
    { key: 'cycloneView', label: 'Top-Down Cyclone View', type: 'toggle', default: false, group: 'wind' },
    { key: 'northHemisphere', label: 'Northern Hemisphere Spin (CCW)', type: 'toggle', default: true, group: 'wind' },
  ],
  presets: [
    { name: 'Sharp Nail High Pressure', values: { mode: 'solid', solidObj: 'nail_sharp', solidForceN: 80 } },
    { name: 'Wide vs Upright Brick', values: { mode: 'solid', solidObj: 'brick_flat', solidForceN: 80 } },
    { name: 'Middle Hole Max Range', values: { mode: 'liquid', fluidType: 'water', holeTop: true, holeMid: true, holeBot: true } },
    { name: 'Spinning Tropical Cyclone', values: { mode: 'wind', cycloneView: true, tempLeft: 16, tempRight: 42, northHemisphere: true } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.simTime = 0;
    this.probeDepthFrac = 0.5;
    this.foamDepth = 0;
    this.foamVel = 0;
    this.draggingProbe = false;

    this.stage = new ViewportCanvas2D({ interactive: true });
    this.stage.on('pointerdown', (e) => {
      if (this.params.mode === 'liquid') {
        this.draggingProbe = true;
        this._moveProbe(this.stage.localPos(e).y);
      }
    });
    this.stage.on('pointermove', (e) => {
      if (this.draggingProbe && this.params.mode === 'liquid') {
        this._moveProbe(this.stage.localPos(e).y);
      }
    });
    const stopDrag = () => (this.draggingProbe = false);
    this.stage.on('pointerup', stopDrag);
    this.stage.on('pointerleave', stopDrag);

    // 600 advected air particles for Wind & Cyclone tab
    this.airParticles = Array.from({ length: 600 }, () => ({
      x: Math.random(),
      y: Math.random(),
      px: 0,
      py: 0,
    }));
    this.reset();
  },

  _moveProbe(py) {
    const h = this.stage.height || 560;
    const topY = h * 0.16;
    const tankH = h * 0.62;
    this.probeDepthFrac = Math.max(0.05, Math.min(0.95, (py - topY) / tankH));
    this._render2D();
  },

  reset() {
    this.simTime = 0;
    this.foamDepth = 0;
    this.foamVel = 0;
    for (const pt of this.airParticles) {
      pt.x = Math.random();
      pt.y = Math.random();
      pt.px = pt.x;
      pt.py = pt.y;
    }
    this._render2D();
  },

  perturb() {
    if (this.params.mode === 'solid') {
      this.foamVel += 1.6;
    } else if (this.params.mode === 'wind') {
      for (const pt of this.airParticles) {
        pt.x = Math.random();
        pt.y = Math.random();
      }
    } else {
      this.probeDepthFrac = Number((0.15 + Math.random() * 0.75).toFixed(2));
    }
    this._render2D();
  },

  _calcSolidPressure() {
    const spec = SOLID_OBJECTS[this.params.solidObj] || SOLID_OBJECTS.brick_upright;
    const areaM2 = spec.areaCm2 * 1e-4;
    const P = this.params.solidForceN / areaM2;
    return { spec, P };
  },

  step(dt) {
    const clampedDt = Math.min(dt, 0.05);
    this.simTime += clampedDt;
    const p = this.params;

    if (p.mode === 'solid') {
      const { P } = this._calcSolidPressure();
      const target = Math.min(1, P / 250000);
      const accel = (target - this.foamDepth) * 48 - this.foamVel * 8.5;
      this.foamVel += accel * clampedDt;
      this.foamDepth = Math.max(0, Math.min(1.05, this.foamDepth + this.foamVel * clampedDt));
    } else if (p.mode === 'wind') {
      const dT = p.tempRight - p.tempLeft;
      const windGain = Math.min(1.8, Math.abs(dT) / 18 + 0.15);
      const signH = p.northHemisphere ? -1 : 1;

      for (const pt of this.airParticles) {
        pt.px = pt.x;
        pt.py = pt.y;
        if (p.cycloneView) {
          const dx = pt.x - 0.5;
          const dy = pt.y - 0.5;
          const r = Math.max(0.025, Math.hypot(dx, dy));
          const rEye = 0.09;
          const swirlFactor = 1 - Math.exp(-(r * r) / (rEye * rEye));
          const vr = -0.055 * windGain / Math.max(0.08, r);
          const vt = signH * 0.16 * windGain * swirlFactor / Math.max(0.08, r);
          const vx = (dx / r) * vr - (dy / r) * vt;
          const vy = (dy / r) * vr + (dx / r) * vt;
          pt.x += vx * clampedDt;
          pt.y += vy * clampedDt;
          if (r < 0.038 || pt.x < 0 || pt.x > 1 || pt.y < 0 || pt.y > 1) {
            const ang = Math.random() * Math.PI * 2;
            const rr = 0.35 + Math.random() * 0.14;
            pt.x = 0.5 + rr * Math.cos(ang);
            pt.y = 0.5 + rr * Math.sin(ang);
            pt.px = pt.x;
            pt.py = pt.y;
          }
        } else {
          // 2D Thermal Convection Loop (warm rises on hotter side, cooler air rushes in near ground)
          const hotSide = dT >= 0 ? 1 : -1;
          const u = (pt.x - 0.5) * 2;
          const v = (pt.y - 0.5) * 2; // y=0 top, y=1 ground
          const vx = hotSide * 0.32 * windGain * (pt.y > 0.5 ? 1 : -1) * (1 - 0.35 * u * u);
          const vy = -hotSide * 0.32 * windGain * u * (1 - 0.4 * v * v);
          pt.x += vx * clampedDt;
          pt.y += vy * clampedDt;
          if (pt.x < 0.04 || pt.x > 0.96 || pt.y < 0.08 || pt.y > 0.92) {
            pt.x = 0.08 + Math.random() * 0.84;
            pt.y = 0.15 + Math.random() * 0.72;
            pt.px = pt.x;
            pt.py = pt.y;
          }
        }
      }
    }

    this._render2D();
  },

  _render2D() {
    const ctx = this.stage.beginFrame('#03050a');
    if (!ctx) return;
    const w = this.stage.width;
    const h = this.stage.height;
    const mode = this.params.mode;

    if (mode === 'solid') this._drawSolidTab(ctx, w, h);
    else if (mode === 'liquid') this._drawLiquidTab(ctx, w, h);
    else this._drawWindTab(ctx, w, h);

    this.stage.endFrame();
  },

  _drawSolidTab(ctx, w, h) {
    const { spec, P } = this._calcSolidPressure();
    const foamTopY = h * 0.62;
    const sinkPx = this.foamDepth * 62;
    const cx = w * 0.5;

    // Deformable foam pad
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(w * 0.18, foamTopY);
    const halfW = spec.wPx * 0.5 + 14;
    ctx.lineTo(cx - halfW - 24, foamTopY);
    ctx.quadraticCurveTo(cx - halfW, foamTopY + sinkPx, cx - spec.wPx * 0.5, foamTopY + sinkPx);
    ctx.lineTo(cx + spec.wPx * 0.5, foamTopY + sinkPx);
    ctx.quadraticCurveTo(cx + halfW, foamTopY + sinkPx, cx + halfW + 24, foamTopY);
    ctx.lineTo(w * 0.82, foamTopY);
    ctx.lineTo(w * 0.82, foamTopY + 95);
    ctx.lineTo(w * 0.18, foamTopY + 95);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Solid object sitting inside depression
    const objBottom = foamTopY + sinkPx;
    ctx.fillStyle = spec.sharp ? '#94a3b8' : '#d97706';
    if (spec.sharp) {
      ctx.fillRect(cx - 20, objBottom - spec.hPx, 40, 14);
      ctx.beginPath();
      ctx.moveTo(cx - 6, objBottom - spec.hPx + 14);
      ctx.lineTo(cx + 6, objBottom - spec.hPx + 14);
      ctx.lineTo(cx + 2, objBottom);
      ctx.lineTo(cx - 2, objBottom);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(cx - spec.wPx * 0.5, objBottom - spec.hPx, spec.wPx, spec.hPx);
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.strokeRect(cx - spec.wPx * 0.5, objBottom - spec.hPx, spec.wPx, spec.hPx);
    }

    drawArrow2D(ctx, cx, objBottom - spec.hPx - 65, cx, objBottom - spec.hPx - 4, '#f43f5e', 3, `F = ${this.params.solidForceN} N`);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 14px "IBM Plex Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`Solid Pressure P = ${(P / 1000).toFixed(2)} kPa (${P.toFixed(0)} Pa)`, 24, 34);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 11px "IBM Plex Mono", monospace';
    ctx.fillText(`Object: ${spec.label} · Contact Area A = ${spec.areaCm2} cm²`, 24, 56);
  },

  _drawLiquidTab(ctx, w, h) {
    const p = this.params;
    const fl = FLUID_DENSITIES[p.fluidType] || FLUID_DENSITIES.water;
    const tankX = w * 0.16, tankY = h * 0.16, tankW = w * 0.24, tankH = h * 0.62;
    const H = 4.0; // 4m tall column

    // Fluid Column
    ctx.fillStyle = fl.color;
    ctx.fillRect(tankX, tankY, tankW, tankH);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(tankX, tankY, tankW, tankH);

    // 3 Holes at 0.25H, 0.50H, 0.75H
    const holes = [
      { frac: 0.25, open: p.holeTop, col: '#fbbf24', label: 'h₁' },
      { frac: 0.50, open: p.holeMid, col: '#34d399', label: 'h₂ (max R)' },
      { frac: 0.75, open: p.holeBot, col: '#f43f5e', label: 'h₃' },
    ];
    const pxPerM = tankH / H;

    for (const hl of holes) {
      const hy = tankY + hl.frac * tankH;
      ctx.fillStyle = hl.open ? hl.col : '#475569';
      ctx.beginPath();
      ctx.arc(tankX + tankW, hy, 5, 0, Math.PI * 2);
      ctx.fill();

      if (hl.open) {
        const depthM = hl.frac * H;
        const dropM = (1 - hl.frac) * H;
        const vx = Math.sqrt(2 * 9.81 * depthM);
        const tMax = Math.sqrt((2 * dropM) / 9.81);
        ctx.strokeStyle = hl.col;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let s = 0; s <= 40; s++) {
          const t = (s / 40) * tMax;
          const x = tankX + tankW + vx * t * pxPerM;
          const y = hy + 0.5 * 9.81 * t * t * pxPerM;
          if (s === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }

    // Draggable pressure probe inside tank
    const probeY = tankY + this.probeDepthFrac * tankH;
    const depthM = this.probeDepthFrac * H;
    const Ptot = 101325 + fl.rho * 9.81 * depthM;
    ctx.strokeStyle = '#ffffff';
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(tankX, probeY);
    ctx.lineTo(tankX + tankW * 0.5, probeY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(tankX + tankW * 0.5, probeY, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 13px "IBM Plex Mono", monospace';
    ctx.fillText(`Probe Depth h = ${depthM.toFixed(2)} m · Total P = ${(Ptot / 1000).toFixed(2)} kPa`, tankX, 34);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 11px "IBM Plex Mono", monospace';
    ctx.fillText('Drag the white probe vertically inside tank · Middle hole (h = H/2) shoots farthest', tankX, 56);
  },

  _drawWindTab(ctx, w, h) {
    const p = this.params;
    if (p.cycloneView) {
      // Top-down cyclone eye & pressure rings
      const cx = w * 0.5, cy = h * 0.5;
      for (let i = 1; i <= 4; i++) {
        ctx.strokeStyle = i === 1 ? 'rgba(244,63,94,0.55)' : 'rgba(56,189,248,0.22)';
        ctx.beginPath();
        ctx.arc(cx, cy, i * 62, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#f43f5e';
      ctx.font = '700 16px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('L (Calm Eye)', cx, cy);

      for (const pt of this.airParticles) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(pt.px * w, pt.py * h);
        ctx.lineTo(pt.x * w, pt.y * h);
        ctx.stroke();
      }
      ctx.textAlign = 'left';
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '600 12px "IBM Plex Mono", monospace';
      ctx.fillText(`Top-Down Cyclone (${p.northHemisphere ? 'Northern Hemisphere CCW' : 'Southern Hemisphere CW'}) · ΔT = ${Math.abs(p.tempRight - p.tempLeft)} °C`, 24, 34);
    } else {
      // Ground thermal pads (Left vs Right)
      const gY = h * 0.76;
      const colFromT = (T) => (T > 28 ? '#ef4444' : T < 20 ? '#3b82f6' : '#f59e0b');
      ctx.fillStyle = colFromT(p.tempLeft);
      ctx.fillRect(w * 0.08, gY, w * 0.4, 22);
      ctx.fillStyle = colFromT(p.tempRight);
      ctx.fillRect(w * 0.52, gY, w * 0.4, 22);

      const leftHot = p.tempLeft > p.tempRight;
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '700 14px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${leftHot ? 'L (Warm)' : 'H (Cool)'} ${p.tempLeft}°C`, w * 0.28, gY + 42);
      ctx.fillText(`${!leftHot && p.tempRight !== p.tempLeft ? 'L (Warm)' : 'H (Cool)'} ${p.tempRight}°C`, w * 0.72, gY + 42);

      for (const pt of this.airParticles) {
        ctx.fillStyle = pt.y < 0.4 ? '#fbbf24' : '#38bdf8';
        ctx.beginPath();
        ctx.arc(pt.x * w, pt.y * gY, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.textAlign = 'left';
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '600 12px "IBM Plex Mono", monospace';
      ctx.fillText(`Surface Wind Flows H → L · Thermal ΔT = ${(p.tempRight - p.tempLeft).toFixed(0)} °C`, 24, 34);
    }
  },

  getTelemetry() {
    const p = this.params;
    if (p.mode === 'solid') {
      const { spec, P } = this._calcSolidPressure();
      return {
        metrics: [
          { label: 'Pressure P = F/A', value: `${(P / 1000).toFixed(2)} kPa`, color: 'text-rose-400' },
          { label: 'Contact Area A', value: `${spec.areaCm2} cm²`, color: 'text-sky-400' },
          { label: 'Applied Force F', value: `${p.solidForceN} N`, color: 'text-amber-400' },
          { label: 'Foam Sink Depth', value: `${(this.foamDepth * 100).toFixed(0)}%`, color: 'text-emerald-400' },
        ],
        charts: [],
      };
    }
    if (p.mode === 'liquid') {
      const fl = FLUID_DENSITIES[p.fluidType] || FLUID_DENSITIES.water;
      const depthM = this.probeDepthFrac * 4.0;
      const gaugeP = fl.rho * 9.81 * depthM;
      const rMid = 2 * Math.sqrt(2.0 * 2.0);
      return {
        metrics: [
          { label: 'Gauge Pressure ρgh', value: `${(gaugeP / 1000).toFixed(2)} kPa`, color: 'text-sky-400' },
          { label: 'Probe Depth h', value: `${depthM.toFixed(2)} m`, color: 'text-amber-400' },
          { label: 'Mid Hole Max Range', value: `${rMid.toFixed(2)} m`, color: 'text-emerald-400' },
          { label: 'Fluid Density ρ', value: `${fl.rho} kg/m³`, color: 'text-cyan-400' },
        ],
        charts: [],
      };
    }
    const dT = Math.abs(p.tempRight - p.tempLeft);
    return {
      metrics: [
        { label: 'Temp Gradient |ΔT|', value: `${dT.toFixed(0)} °C`, color: 'text-rose-400' },
        { label: 'Wind Regime', value: p.cycloneView ? 'Coriolis Cyclone' : 'Convection Breeze', color: 'text-sky-400' },
        { label: 'Spin Sense', value: p.northHemisphere ? 'CCW (North)' : 'CW (South)', color: 'text-emerald-400' },
        { label: 'Tracer Particles', value: '600 active', color: 'text-amber-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
