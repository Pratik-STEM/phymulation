import * as THREE from 'three';
import { ViewportCanvas2D, drawArrow2D } from '../core/threeHelpers.js';

const FLUIDS = {
  water: { label: 'Fresh Water (1000)', density: 1000, color: 'rgba(56,189,248,0.34)', surf: '#38bdf8' },
  oil: { label: 'Oil (800)', density: 800, color: 'rgba(250,204,21,0.32)', surf: '#fde047' },
  brine: { label: 'Brine / Saltwater (1200)', density: 1200, color: 'rgba(45,212,191,0.38)', surf: '#2dd4bf' },
  mercury: { label: 'Mercury (13600)', density: 13600, color: 'rgba(203,213,225,0.52)', surf: '#f8fafc' },
};

const OBJECTS = {
  iron: { label: 'Iron Weight', density: 7870, color: '#475569' },
  copper: { label: 'Copper Block', density: 8960, color: '#d97706' },
  aluminum: { label: 'Aluminum Cylinder', density: 2700, color: '#94a3b8' },
  wood: { label: 'Oak Wood', density: 750, color: '#a16207' },
};

export const class9BuoyancyArchimedesModule = {
  id: 'class9-buoyancy-archimedes',
  title: 'Upthrust & Archimedes Tank',
  category: 'Fluid Mechanics',
  tags: ['Class 9', 'ICSE', 'Archimedes', 'Upthrust', 'Spring Balance', 'Buoyancy'],
  integratorLabel: 'Exact Hydrostatic Upthrust Solver',
  description:
    'Lower a block suspended from a spring balance into water, oil, brine, or mercury. Read the apparent weight loss directly on the spring balance and verify it equals the displaced fluid weight on the side digital scale.',
  physicalIntuition:
    'When a solid dips into liquid, it pushes aside fluid whose weight pushes back upward as buoyant upthrust F_B. Mercury is so dense (13,600 kg/m³) that even solid iron blocks float effortlessly on top of it!',
  derivationSummary:
    'Computes exact submerged volume V_sub = V_obj · f_sub from lowering depth, F_B = ρ_fluid · V_sub · g, apparent spring reading W_app = max(0, W_air − F_B), and digital overflow scale reading equal to F_B.',
  equations: [
    {
      name: 'Archimedes Principle (Apparent Weight Loss)',
      latex: String.raw`F_B = \rho_{\text{fluid}} V_{\text{sub}} g = W_{\text{air}} - W_{\text{app}}`,
      legend: [
        { symbol: String.raw`W_{\text{air}}, W_{\text{app}}`, meaning: 'True weight in air vs. apparent spring balance reading', units: 'N' },
        { symbol: String.raw`F_B`, meaning: 'Upthrust = exact weight of displaced fluid collected', units: 'N' },
      ],
    },
  ],
  parameters: [
    {
      key: 'objectMat',
      label: 'Suspended Block',
      type: 'select',
      default: 'iron',
      options: [
        { value: 'iron', label: 'Iron (7870 kg/m³)' },
        { value: 'copper', label: 'Copper (8960 kg/m³)' },
        { value: 'aluminum', label: 'Aluminum (2700 kg/m³)' },
        { value: 'wood', label: 'Oak Wood (750 kg/m³)' },
      ],
    },
    {
      key: 'fluid',
      label: 'Tank Liquid',
      type: 'select',
      default: 'water',
      options: [
        { value: 'oil', label: 'Oil (800 kg/m³)' },
        { value: 'water', label: 'Fresh Water (1000 kg/m³)' },
        { value: 'brine', label: 'Brine (1200 kg/m³)' },
        { value: 'mercury', label: 'Mercury (13600 kg/m³)' },
      ],
    },
    { key: 'volumeCm3', label: 'Block Volume V', type: 'range', default: 250, min: 100, max: 500, step: 25, unit: 'cm³' },
    { key: 'lowerDepth', label: 'Lower Depth (0–100%)', type: 'range', default: 0.85, min: 0.0, max: 1.0, step: 0.05, unit: '' },
  ],
  presets: [
    { name: 'Iron Sinks in Water', values: { objectMat: 'iron', fluid: 'water', volumeCm3: 250, lowerDepth: 1.0 } },
    { name: 'Iron Floats in Mercury!', values: { objectMat: 'iron', fluid: 'mercury', volumeCm3: 250, lowerDepth: 1.0 } },
    { name: 'Half-Submerged Copper', values: { objectMat: 'copper', fluid: 'brine', volumeCm3: 300, lowerDepth: 0.5 } },
    { name: 'Aluminum in Oil', values: { objectMat: 'aluminum', fluid: 'oil', volumeCm3: 250, lowerDepth: 1.0 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.simTime = 0;
    this.stage = new ViewportCanvas2D({ interactive: true });
    this.reset();
  },

  reset() {
    this.simTime = 0;
    this._render2D();
  },

  perturb() {
    this.params.lowerDepth = this.params.lowerDepth > 0.5 ? 0.2 : 1.0;
    this._render2D();
  },

  step(dt) {
    this.simTime += Math.min(dt, 0.05);
    this._render2D();
  },

  _calc() {
    const obj = OBJECTS[this.params.objectMat] || OBJECTS.iron;
    const fl = FLUIDS[this.params.fluid] || FLUIDS.water;
    const V = (Number(this.params.volumeCm3) || 250) * 1e-6;
    const Wair = obj.density * V * 9.81;
    const maxFloatSub = Math.min(1, obj.density / fl.density);
    const subFrac = Math.min(maxFloatSub, Math.max(0, Number(this.params.lowerDepth)));
    const Fb = fl.density * V * subFrac * 9.81;
    const Wapp = Math.max(0, Wair - Fb);
    return { obj, fl, Wair, Fb, Wapp, subFrac, floats: obj.density < fl.density };
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900;
    const h = this.stage.height || 540;
    const c = this._calc();

    // Spring balance housing
    const tx = w * 0.42;
    const tankY = h * 0.44;
    const tankH = h * 0.4;
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.fillRect(tx - 24, 34, 48, 92);
    ctx.strokeRect(tx - 24, 34, 48, 92);
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 12px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${c.Wapp.toFixed(1)}N`, tx, 84);

    // Block lowered from balance
    const blockH = 72;
    const waterSurf = tankY + 46;
    const blockBottom = waterSurf + c.subFrac * blockH;
    const blockY = blockBottom - blockH;
    ctx.strokeStyle = '#e2e8f0';
    ctx.beginPath(); ctx.moveTo(tx, 126); ctx.lineTo(tx, blockY); ctx.stroke();

    // Tank liquid
    ctx.fillStyle = c.fl.color;
    ctx.fillRect(tx - 96, waterSurf, 192, tankY + tankH - waterSurf);
    ctx.strokeStyle = c.fl.surf;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(tx - 96, waterSurf); ctx.lineTo(tx + 96, waterSurf); ctx.stroke();

    // Block
    ctx.fillStyle = c.obj.color;
    ctx.fillRect(tx - 36, blockY, 72, blockH);
    ctx.strokeStyle = '#f8fafc';
    ctx.strokeRect(tx - 36, blockY, 72, blockH);

    // Tank walls
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(tx - 96, tankY); ctx.lineTo(tx - 96, tankY + tankH); ctx.lineTo(tx + 96, tankY + tankH); ctx.lineTo(tx + 96, tankY);
    ctx.stroke();

    if (c.Fb > 0.1) {
      drawArrow2D(ctx, tx + 46, blockY + blockH / 2, tx + 46, Math.max(40, blockY + blockH / 2 - Math.min(85, c.Fb * 2.5)), '#34d399', 3, 'F_B');
    }

    // Side digital scale (displaced fluid weight)
    const sx = tx + 210, sy = tankY + tankH - 94;
    ctx.fillStyle = 'rgba(15,23,42,0.88)';
    ctx.strokeStyle = '#34d399';
    ctx.beginPath(); ctx.roundRect(sx - 80, sy, 160, 92, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#94a3b8'; ctx.font = 'bold 10px ui-monospace, monospace'; ctx.fillText('DISPLACED FLUID SCALE', sx, sy + 24);
    ctx.fillStyle = '#34d399'; ctx.font = 'bold 20px ui-monospace, monospace'; ctx.fillText(`${c.Fb.toFixed(2)} N`, sx, sy + 56);
    ctx.fillStyle = '#cbd5e1'; ctx.font = '11px ui-monospace, monospace'; ctx.fillText(`Loss = ${(c.Wair - c.Wapp).toFixed(2)} N`, sx, sy + 78);

    this.stage.endFrame();
  },

  getTelemetry() {
    const c = this._calc();
    return {
      metrics: [
        { label: 'Weight in Air', value: `${c.Wair.toFixed(2)} N`, color: 'text-sky-400' },
        { label: 'Spring Reading', value: `${c.Wapp.toFixed(2)} N`, color: 'text-amber-400' },
        { label: 'Upthrust F_B', value: `${c.Fb.toFixed(2)} N`, color: 'text-emerald-400' },
        { label: 'Buoyancy State', value: c.floats ? 'Floats!' : 'Sinks', color: c.floats ? 'text-emerald-400' : 'text-rose-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
