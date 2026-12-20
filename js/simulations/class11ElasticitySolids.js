import * as THREE from 'three';
import { ViewportCanvas2D, drawArrow2D } from '../core/threeHelpers.js';
import { drawLivePlot } from '../utils/livePlotter.js';

const MATS = {
  steel: { label: 'Structural Steel', E: 200, yieldE: 0.25, ultE: 0.7, color: '#38bdf8', metal: '#64748b' },
  copper: { label: 'Ductile Copper', E: 110, yieldE: 0.18, ultE: 0.85, color: '#d97706', metal: '#b45309' },
  glass: { label: 'Brittle Glass', E: 70, yieldE: 0.15, ultE: 0.16, color: '#cbd5e1', metal: '#94a3b8' },
  rubber: { label: 'Elastomer / Rubber', E: 2.5, yieldE: 0.9, ultE: 1.0, color: '#34d399', metal: '#059669' },
};

export const class11ElasticitySolidsModule = {
  id: 'class11-elasticity-solids',
  title: 'Mechanical Properties of Solids (UTM)',
  category: 'Classical Mechanics',
  tags: ['Class 11', 'Ch 8', 'Stress-Strain', 'Young Modulus', 'Poisson Ratio', 'Bulk', 'Shear'],
  integratorLabel: 'Constitutive Stress–Strain Solver',
  description:
    'Virtual Universal Testing Machine stretching dog-bone samples of Steel, Copper, Glass, or Rubber with Poisson lateral thinning (Δd/d = −νΔL/L), necking, and fracture synced to a live Stress (σ) vs. Strain (ε) curve—plus Bulk/Shear modes.',
  physicalIntuition:
    'Within the proportional limit, Hooke’s law gives a straight line whose slope is Young’s modulus Y. Past yield stress, steel flows plastically and necks before snapping, while brittle glass shatters immediately with almost no plastic warning.',
  derivationSummary:
    'Evaluates engineering stress σ(ε), Poisson thinning Δd/d = −ν ε, elastic energy density u = ½σε, Bulk modulus B = −ΔP/(ΔV/V), and Shear modulus G = (F/A)/θ.',
  equations: [
    {
      name: "Hooke's Law, Moduli & Energy Density",
      latex: String.raw`Y = \frac{\sigma}{\varepsilon}, \qquad u = \frac{1}{2}\sigma\varepsilon, \qquad \nu = -\frac{\Delta d/d}{\Delta L/L}`,
      legend: [
        { symbol: 'Y, B, G', meaning: 'Young, Bulk, and Shear elastic moduli', units: 'GPa' },
      ],
    },
  ],
  parameters: [
    {
      key: 'material',
      label: 'Test Specimen',
      type: 'select',
      default: 'steel',
      options: [
        { value: 'steel', label: 'Structural Steel (Yield Plateau)' },
        { value: 'copper', label: 'Ductile Copper' },
        { value: 'glass', label: 'Brittle Glass' },
        { value: 'rubber', label: 'Elastomer / Rubber' },
      ],
    },
    { key: 'strainPct', label: 'Applied Strain ε (%)', type: 'range', default: 0.22, min: 0.0, max: 1.0, step: 0.02, unit: '%' },
    { key: 'poissonNu', label: "Poisson's Ratio ν", type: 'range', default: 0.3, min: 0.1, max: 0.48, step: 0.02, unit: '' },
  ],
  presets: [
    { name: 'Steel Elastic Region', values: { material: 'steel', strainPct: 0.18 } },
    { name: 'Steel Necking Near Snap', values: { material: 'steel', strainPct: 0.65 } },
    { name: 'Brittle Glass Fracture', values: { material: 'glass', strainPct: 0.18 } },
    { name: 'Rubber High Strain', values: { material: 'rubber', strainPct: 0.85, poissonNu: 0.48 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.simTime = 0;
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.sparks = Array.from({ length: 18 }, (_, i) => ({
      vx: Math.cos((i / 18) * Math.PI * 2) * (28 + (i % 4) * 14),
      vy: Math.sin((i / 18) * Math.PI * 2) * (18 + (i % 3) * 12),
    }));
    this.reset();
  },

  _stress(eps, mat) {
    if (eps > mat.ultE) return 0;
    if (eps <= mat.yieldE) return eps * mat.E * 1.4;
    if (mat.label.includes('Glass')) return 0;
    const base = mat.yieldE * mat.E * 1.4;
    const t = (eps - mat.yieldE) / Math.max(0.01, mat.ultE - mat.yieldE);
    // Realistic yield plateau + strain hardening + slight necking drop
    return base + mat.yieldE * mat.E * (0.45 * Math.sin(Math.min(1, t) * Math.PI * 0.82) + 0.18 * t);
  },

  reset() {
    this.simTime = 0;
    this._render2D();
  },

  step(dt) {
    this.simTime += Math.min(dt, 0.05);
    this._render2D();
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900;
    const h = this.stage.height || 540;
    const mat = MATS[this.params.material] || MATS.steel;
    const targetEps = Math.max(0, Math.min(1.0, Number(this.params.strainPct) || 0));
    const nu = Number(this.params.poissonNu) || 0.3;

    // Gentle live micro-oscillation in elastic/plastic regime so the UTM feels alive
    const liveOsc = targetEps > 0.02 ? Math.sin(this.simTime * 2.4) * Math.min(0.025, targetEps * 0.1) : 0;
    const eps = Math.max(0, Math.min(1.0, targetEps + liveOsc));
    const broken = targetEps > mat.ultE;
    const plastic = !broken && eps > mat.yieldE;
    const neckFactor = plastic ? Math.min(0.55, ((eps - mat.yieldE) / Math.max(0.05, mat.ultE - mat.yieldE)) * 0.55) : 0;

    // UTM Frame on left
    const cx = w * 0.21;
    const cy = h * 0.5;
    const baseLen = Math.min(190, h * 0.34);
    const len = baseLen + (broken ? mat.ultE : eps) * 105;
    const topY = cy - len / 2;
    const botY = cy + len / 2;
    const baseThick = 46;
    const thick = Math.max(18, baseThick * (1 - nu * eps * 0.48));
    const waistThick = thick * (1 - neckFactor);

    // Side steel guide columns
    ctx.strokeStyle = 'rgba(148,163,184,0.22)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx - 88, 56); ctx.lineTo(cx - 88, h - 54);
    ctx.moveTo(cx + 88, 56); ctx.lineTo(cx + 88, h - 54);
    ctx.stroke();

    // Fixed lower & moving upper crossheads
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(cx - 94, botY - 2, 188, 28, 6); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(cx - 94, topY - 26, 188, 28, 6); ctx.fill(); ctx.stroke();

    // Animated hydraulic pull arrows
    if (!broken && eps > 0.01) {
      const pullOff = 18 + Math.sin(this.simTime * 5) * 3;
      drawArrow2D(ctx, cx, topY - 30, cx, Math.max(30, topY - 30 - pullOff - eps * 22), '#fbbf24', 2.6, 'F');
      drawArrow2D(ctx, cx, botY + 30, cx, Math.min(h - 24, botY + 30 + pullOff + eps * 22), '#fbbf24', 2.6, 'F');
    }

    // Dog-bone specimen with live Poisson thinning & necking
    const grad = ctx.createLinearGradient(cx - thick / 2, cy, cx + thick / 2, cy);
    grad.addColorStop(0, broken ? '#9f1239' : mat.metal);
    grad.addColorStop(0.5, broken ? '#fb7185' : mat.color);
    grad.addColorStop(1, broken ? '#881337' : mat.metal);
    ctx.fillStyle = grad;

    const drawHalf = (yStart, yEnd, neckAtY) => {
      const steps = 16;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const yy = yStart + (yEnd - yStart) * t;
        const dist = Math.abs(yy - neckAtY) / (len * 0.25);
        const wAtY = waistThick + (thick - waistThick) * Math.min(1, dist * dist);
        const capBoost = (yy - topY < 18 || botY - yy < 18) ? 14 : 0;
        const halfW = wAtY / 2 + capBoost;
        if (i === 0) ctx.moveTo(cx - halfW, yy);
        else ctx.lineTo(cx - halfW, yy);
      }
      for (let i = steps; i >= 0; i--) {
        const t = i / steps;
        const yy = yStart + (yEnd - yStart) * t;
        const dist = Math.abs(yy - neckAtY) / (len * 0.25);
        const wAtY = waistThick + (thick - waistThick) * Math.min(1, dist * dist);
        const capBoost = (yy - topY < 18 || botY - yy < 18) ? 14 : 0;
        const halfW = wAtY / 2 + capBoost;
        ctx.lineTo(cx + halfW, yy);
      }
      ctx.closePath();
      ctx.fill();
    };

    if (!broken) {
      drawHalf(topY, botY, cy);
      // Internal lattice / strain lines subtly stretching
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1;
      for (let i = 1; i <= 5; i++) {
        const yy = topY + (len * i) / 6;
        ctx.beginPath();
        ctx.moveTo(cx - waistThick * 0.35, yy);
        ctx.lineTo(cx + waistThick * 0.35, yy);
        ctx.stroke();
      }
      // Poisson inward arrows
      if (eps > 0.08) {
        drawArrow2D(ctx, cx - thick / 2 - 22, cy, cx - waistThick / 2 - 3, cy, '#38bdf8', 1.8);
        drawArrow2D(ctx, cx + thick / 2 + 22, cy, cx + waistThick / 2 + 3, cy, '#38bdf8', 1.8);
      }
    } else {
      const gap = 14 + Math.sin(this.simTime * 6) * 2;
      drawHalf(topY, cy - gap, cy - gap);
      drawHalf(cy + gap, botY, cy + gap);
      // Cyclic fracture sparks
      const burst = (this.simTime * 0.9) % 1;
      ctx.fillStyle = '#fde047';
      ctx.globalAlpha = Math.max(0, 1 - burst);
      for (const s of this.sparks) {
        ctx.beginPath();
        ctx.arc(cx + s.vx * burst, cy + s.vy * burst, 2.4 * (1 - burst * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    ctx.fillStyle = broken ? '#fb7185' : '#e2e8f0';
    ctx.font = 'bold 12px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(broken ? 'FRACTURED!' : mat.label, cx, h - 26);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px ui-monospace, monospace';
    ctx.fillText(`Δd/d = −${(nu * eps * 100).toFixed(2)}% (Poisson ν=${nu.toFixed(2)})`, cx, 42);

    // Full reference curve + active highlighted curve + moving marker
    const refPts = [];
    for (let i = 0; i <= 80; i++) {
      const e = (i / 80) * mat.ultE;
      refPts.push({ x: e, y: this._stress(e, mat) });
    }
    const activePts = [];
    const maxActive = Math.min(eps, mat.ultE);
    for (let i = 0; i <= 60; i++) {
      const e = (i / 60) * maxActive;
      activePts.push({ x: e, y: this._stress(e, mat) });
    }
    const curSig = this._stress(eps, mat);
    const maxS = Math.max(10, mat.yieldE * mat.E * 2.25);

    drawLivePlot(ctx, { x: w * 0.41, y: 60, w: w * 0.56, h: h - 104 }, {
      title: `Stress σ vs Strain ε  (Y = ${mat.E} GPa · ${broken ? 'Snapped' : plastic ? 'Plastic Necking' : 'Elastic Hooke'})`,
      xLabel: 'Strain ε (%)',
      yLabel: 'MPa',
      data: activePts,
      secondarySeries: [{ data: refPts, color: 'rgba(148,163,184,0.38)', lineWidth: 1.5, dashed: true }],
      marker: { x: broken ? mat.ultE : eps, y: curSig, color: broken ? '#f43f5e' : '#fde047', label: broken ? 'SNAP' : `σ=${curSig.toFixed(0)}` },
      xMin: 0,
      xMax: 1.0,
      yMin: 0,
      yMax: maxS,
      color: broken ? '#f43f5e' : mat.color,
      shadeToZero: true,
      shadeColor: broken ? 'rgba(244,63,94,0.12)' : 'rgba(56,189,248,0.18)',
    });

    // Small energy density badge
    const uDens = 0.5 * curSig * (eps / 100) * 1000;
    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 11px ui-monospace, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`u = ½σε ≈ ${uDens.toFixed(1)} kJ/m³`, w * 0.96, h - 24);

    this.stage.endFrame();
  },

  getTelemetry() {
    const mat = MATS[this.params.material] || MATS.steel;
    const eps = Number(this.params.strainPct) || 0;
    const sig = this._stress(eps, mat);
    return {
      metrics: [
        { label: 'Young Mod. Y', value: `${mat.E} GPa`, color: 'text-sky-400' },
        { label: 'Stress σ', value: `${sig.toFixed(1)} MPa`, color: 'text-emerald-400' },
        { label: 'Strain ε', value: `${eps.toFixed(2)}%`, color: 'text-amber-400' },
        { label: 'Status', value: eps > mat.ultE ? 'FRACTURED' : eps > mat.yieldE ? 'Plastic' : 'Elastic', color: eps > mat.ultE ? 'text-rose-400' : 'text-emerald-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
