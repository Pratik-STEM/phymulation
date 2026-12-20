import * as THREE from 'three';
import { ViewportCanvas2D, drawArrow2D } from '../core/threeHelpers.js';
import { substepLoop } from '../core/integrators.js';

const MATERIALS = {
  wood: { label: 'Pine Wood', density: 520, color: '#d97706', stroke: '#fbbf24', shape: 'block' },
  ice: { label: 'Ice Cube', density: 917, color: '#7dd3fc', stroke: '#e0f2fe', shape: 'block' },
  rubber: { label: 'Rubber Stopper', density: 1120, color: '#475569', stroke: '#94a3b8', shape: 'block' },
  stone: { label: 'Irregular Stone', density: 2650, color: '#64748b', stroke: '#cbd5e1', shape: 'irregular' },
  iron: { label: 'Iron Block', density: 7870, color: '#334155', stroke: '#38bdf8', shape: 'block' },
};

const FLUIDS = {
  oil: { label: 'Cooking Oil (820 kg/m³)', density: 820, color: 'rgba(250, 204, 21, 0.34)', surface: '#fde047' },
  water: { label: 'Fresh Water (1000 kg/m³)', density: 1000, color: 'rgba(56, 189, 248, 0.34)', surface: '#38bdf8' },
  saltwater: { label: 'Saltwater (1150 kg/m³)', density: 1150, color: 'rgba(45, 212, 191, 0.38)', surface: '#2dd4bf' },
  glycerin: { label: 'Glycerin (1260 kg/m³)', density: 1260, color: 'rgba(196, 181, 253, 0.38)', surface: '#c4b5fd' },
};

const G = 9.81;

export const class8DensityFloatationModule = {
  id: 'class8-density-floatation',
  title: 'Density & Eureka Can',
  category: 'Fluid Mechanics',
  tags: ['Class 8', 'High School', 'Density', 'Buoyancy', 'Archimedes', 'Eureka Can'],
  integratorLabel: 'RK4 Archimedes Buoyancy Solver',
  description:
    'Drag regular blocks or an irregular stone into a Eureka overflow can or graduated measuring cylinder to measure displaced volume ΔV, compute density ρ = m/V, and watch Archimedes buoyancy decide floating vs. sinking.',
  physicalIntuition:
    'Submerging any solid pushes aside an exact volume of liquid equal to its submerged part. If object density ρ_obj is less than liquid density ρ_fluid, the upward buoyant force exceeds weight before full submersion so the object bobs and floats with fraction ρ_obj/ρ_fluid below the surface; otherwise it sinks and displaces its entire volume.',
  derivationSummary:
    'Computes submerged fraction f_sub(y) from object height relative to water surface, upward buoyant force F_b = ρ_fluid · g · V_obj · f_sub, and integrates vertical motion m·ÿ = F_b − m·g − c·ẏ via RK4. In Eureka mode, overflow rate matches newly displaced volume above the spout level.',
  equations: [
    {
      name: 'Density & Archimedes Buoyant Force',
      latex: String.raw`\rho = \frac{m}{V}, \qquad F_b = \rho_{\text{fluid}}\, g\, V_{\text{sub}}`,
      legend: [
        { symbol: String.raw`\rho`, meaning: 'Mass density of object or fluid', units: 'kg/m³ (or g/cm³)' },
        { symbol: String.raw`V_{\text{sub}}`, meaning: 'Submerged object volume = displaced fluid volume ΔV', units: 'cm³' },
        { symbol: String.raw`F_b`, meaning: 'Upward buoyant upthrust exerted by displaced liquid', units: 'N' },
      ],
    },
    {
      name: 'Floatation Equilibrium Fraction',
      latex: String.raw`\frac{V_{\text{sub}}}{V_{\text{obj}}} = \min\!\left(\frac{\rho_{\text{obj}}}{\rho_{\text{fluid}}},\, 1\right)`,
      legend: [
        { symbol: String.raw`\rho_{\text{obj}}/\rho_{\text{fluid}}`, meaning: 'Relative density (specific gravity vs. chosen liquid)', units: '—' },
      ],
    },
  ],
  parameters: [
    {
      key: 'vesselMode',
      label: 'Apparatus Mode',
      type: 'select',
      default: 'eureka',
      options: [
        { value: 'eureka', label: 'Eureka Overflow Can + Catch Beaker' },
        { value: 'cylinder', label: 'Measuring Cylinder (V₁ − V₀)' },
      ],
    },
    {
      key: 'material',
      label: 'Object Material',
      type: 'select',
      default: 'wood',
      onChangeReset: true,
      options: [
        { value: 'wood', label: 'Pine Wood (520 kg/m³)' },
        { value: 'ice', label: 'Ice Cube (917 kg/m³)' },
        { value: 'rubber', label: 'Rubber Stopper (1120 kg/m³)' },
        { value: 'stone', label: 'Irregular Stone (2650 kg/m³)' },
        { value: 'iron', label: 'Iron Block (7870 kg/m³)' },
      ],
    },
    {
      key: 'fluid',
      label: 'Liquid Medium',
      type: 'select',
      default: 'water',
      options: [
        { value: 'oil', label: 'Cooking Oil (820 kg/m³)' },
        { value: 'water', label: 'Fresh Water (1000 kg/m³)' },
        { value: 'saltwater', label: 'Saltwater (1150 kg/m³)' },
        { value: 'glycerin', label: 'Glycerin (1260 kg/m³)' },
      ],
    },
    { key: 'volumeCm3', label: 'Object Volume V', type: 'range', default: 140, min: 40, max: 260, step: 10, unit: 'cm³' },
    { key: 'showVectors', label: 'Show W & F_b Vectors', type: 'toggle', default: true },
    { key: 'showScale', label: 'Show Spring-Balance / Formula', type: 'toggle', default: true },
    {
      key: 'dropAction',
      label: 'Release Into Liquid',
      type: 'action',
      buttonLabel: 'Drop Object',
      onAction(mod) {
        if (typeof mod.dropObject === 'function') mod.dropObject();
      },
    },
  ],
  presets: [
    { name: 'Wood Floats (52% Sub)', values: { vesselMode: 'eureka', material: 'wood', fluid: 'water', volumeCm3: 150 } },
    { name: 'Stone Displaces Eureka', values: { vesselMode: 'eureka', material: 'stone', fluid: 'water', volumeCm3: 160 } },
    { name: 'Rubber Floats in Saltwater', values: { vesselMode: 'cylinder', material: 'rubber', fluid: 'saltwater', volumeCm3: 130 } },
    { name: 'Iceberg Tip (92% Sub)', values: { vesselMode: 'cylinder', material: 'ice', fluid: 'water', volumeCm3: 180 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.simTime = 0;
    this.dragging = false;
    this.dragOffsetX = 0;
    this.dragOffsetY = 0;

    this.stage = new ViewportCanvas2D({ interactive: true });
    this._bindInteractions();
    this.heightHistory = [];
    this.reset();
  },

  _layout() {
    const w = this.stage.width || 900;
    const h = this.stage.height || 540;
    const isEureka = this.params.vesselMode !== 'cylinder';
    const tankW = isEureka ? Math.min(250, w * 0.28) : Math.min(180, w * 0.22);
    const tankH = Math.min(280, h * 0.56);
    const tankX = isEureka ? w * 0.42 - tankW / 2 : w * 0.5 - tankW / 2;
    const tankY = h * 0.84 - tankH;
    const baseWaterH = tankH * 0.72;
    const beakerX = tankX + tankW + 58;
    const beakerW = Math.min(145, w * 0.16);
    const beakerH = 148;
    const beakerY = h * 0.84 - beakerH;
    return { w, h, isEureka, tankW, tankH, tankX, tankY, baseWaterH, beakerX, beakerW, beakerH, beakerY };
  },

  _objSizePx() {
    const v = Number(this.params.volumeCm3) || 140;
    const s = 42 + ((v - 40) / 220) * 44;
    return { ow: s, oh: this.params.material === 'stone' ? s * 0.88 : s };
  },

  _bindInteractions() {
    this.stage.on('pointerdown', (e) => {
      const pos = this.stage.localPos(e);
      const { ow, oh } = this._objSizePx();
      const dx = pos.x - this.objX;
      const dy = pos.y - this.objY;
      if (Math.abs(dx) <= ow * 0.85 && Math.abs(dy) <= oh * 0.85) {
        this.dragging = true;
        this.dragOffsetX = dx;
        this.dragOffsetY = dy;
        this.objVy = 0;
      } else {
        // Click inside or above tank to move object right there and drop
        this.objX = pos.x;
        this.objY = pos.y;
        this.objVy = 0;
        this.dragging = true;
        this.dragOffsetX = 0;
        this.dragOffsetY = 0;
      }
    });
    this.stage.on('pointermove', (e) => {
      if (!this.dragging) return;
      const pos = this.stage.localPos(e);
      const L = this._layout();
      this.objX = Math.max(50, Math.min(L.w - 50, pos.x - this.dragOffsetX));
      this.objY = Math.max(56, Math.min(L.tankY + L.tankH - 28, pos.y - this.dragOffsetY));
      this.objVy = 0;
    });
    const endDrag = () => {
      this.dragging = false;
    };
    this.stage.on('pointerup', endDrag);
    this.stage.on('pointerleave', endDrag);
  },

  dropObject() {
    const L = this._layout();
    this.objX = L.tankX + L.tankW * 0.5;
    this.objY = L.tankY - 26;
    this.objVy = 0;
    this.dragging = false;
    this.overflowCm3 = 0;
    this.spoutFlow = 0;
    this._render2D();
  },

  reset() {
    this.simTime = 0;
    const L = this._layout();
    this.objX = L.tankX + L.tankW * 0.5;
    this.objY = L.tankY + L.tankH * 0.14;
    this.objVy = 0;
    this.submergedFrac = 0;
    this.overflowCm3 = 0;
    this.spoutFlow = 0;
    this.baseVolumeCm3 = 400;
    this.heightHistory = [];
    this.droplets = [];
    // Compute one clean initial settle snapshot so thumbnails and first load look informative
    this.objY = L.tankY + L.tankH - L.baseWaterH;
    this._updateBuoyancyState(0);
    this._render2D();
  },

  perturb() {
    const L = this._layout();
    this.objX = L.tankX + L.tankW * 0.5;
    this.objY = Math.min(this.objY, L.tankY + L.tankH * 0.35);
    this.objVy = 120;
    this._render2D();
  },

  _computePhysics() {
    const mat = MATERIALS[this.params.material] || MATERIALS.wood;
    const fl = FLUIDS[this.params.fluid] || FLUIDS.water;
    const volCm3 = Number(this.params.volumeCm3) || 140;
    const volM3 = volCm3 * 1e-6;
    const massKg = mat.density * volM3;
    const weightN = massKg * G;

    const L = this._layout();
    const { ow, oh } = this._objSizePx();
    const insideHoriz =
      this.objX + ow * 0.3 > L.tankX + 6 && this.objX - ow * 0.3 < L.tankX + L.tankW - 6;

    // Water surface rise equal to displaced volume
    const maxRisePx = L.tankH * 0.22;
    const displacedForRise = L.isEureka ? 0 : (this.submergedFrac * volCm3) / 400;
    const waterSurfaceY = L.tankY + L.tankH - L.baseWaterH - displacedForRise * maxRisePx;

    let subFrac = 0;
    if (insideHoriz) {
      const objBottom = this.objY + oh / 2;
      const objTop = this.objY - oh / 2;
      const subPx = Math.max(0, Math.min(oh, objBottom - waterSurfaceY));
      subFrac = objTop >= L.tankY + L.tankH ? 1 : subPx / oh;
    }

    const displacedCm3 = subFrac * volCm3;
    const buoyantN = fl.density * G * (displacedCm3 * 1e-6);
    const netN = weightN - buoyantN;
    const apparentWeightN = Math.max(0, netN);
    const eqFrac = Math.min(1, mat.density / fl.density);
    const status = mat.density < fl.density ? 'Floating' : mat.density === fl.density ? 'Neutral' : 'Sinking';

    return {
      mat,
      fl,
      volCm3,
      massKg,
      massG: massKg * 1000,
      weightN,
      buoyantN,
      apparentWeightN,
      subFrac,
      displacedCm3,
      eqFrac,
      status,
      insideHoriz,
      waterSurfaceY,
    };
  },

  _updateBuoyancyState(dt) {
    const L = this._layout();
    const { ow, oh } = this._objSizePx();
    const info = this._computePhysics();
    this.submergedFrac = info.subFrac;

    if (L.isEureka) {
      const targetOverflow = info.displacedCm3;
      if (targetOverflow > this.overflowCm3) {
        const delta = Math.min(targetOverflow - this.overflowCm3, Math.max(25, (targetOverflow - this.overflowCm3) * 4.5) * Math.max(dt, 0.016));
        this.overflowCm3 += delta;
        this.spoutFlow = Math.min(1, delta / 1.4);
        if (Math.random() < 0.75 && this.droplets.length < 36) {
          this.droplets.push({
            x: L.tankX + L.tankW + 30,
            y: L.tankY + L.tankH - L.baseWaterH + 4,
            vx: 28 + Math.random() * 20,
            vy: 10 + Math.random() * 20,
          });
        }
      } else {
        this.spoutFlow *= 0.88;
      }
    } else {
      this.overflowCm3 = 0;
      this.spoutFlow = 0;
    }

    // Update falling overflow droplets
    const beakerSurfaceY = L.beakerY + L.beakerH - Math.min(L.beakerH - 12, (this.overflowCm3 / 280) * (L.beakerH - 18));
    for (let i = this.droplets.length - 1; i >= 0; i--) {
      const d = this.droplets[i];
      d.vy += 420 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.y > beakerSurfaceY) this.droplets.splice(i, 1);
    }

    // Clamp object above tank floor
    if (info.insideHoriz) {
      const floorY = L.tankY + L.tankH - oh / 2 - 4;
      if (this.objY > floorY) {
        this.objY = floorY;
        if (this.objVy > 0) this.objVy *= -0.15;
      }
      // Keep horizontally within tank walls while submerged
      const minX = L.tankX + ow / 2 + 8;
      const maxX = L.tankX + L.tankW - ow / 2 - 8;
      if (this.objY + oh / 2 > L.tankY + 12) {
        this.objX = Math.max(minX, Math.min(maxX, this.objX));
      }
    }
  },

  step(dt) {
    const clampedDt = Math.min(dt, 0.05);
    const L = this._layout();
    const { oh } = this._objSizePx();

    if (!this.dragging) {
      const mat = MATERIALS[this.params.material] || MATERIALS.wood;
      const fl = FLUIDS[this.params.fluid] || FLUIDS.water;
      const volCm3 = Number(this.params.volumeCm3) || 140;
      const volM3 = volCm3 * 1e-6;
      const massKg = Math.max(0.01, mat.density * volM3);
      const pxPerM = 120;

      substepLoop(clampedDt, 0.005, (subDt) => {
        const insideHoriz = this.objX > L.tankX && this.objX < L.tankX + L.tankW;
        const maxRisePx = L.tankH * 0.22;
        const waterY = L.tankY + L.tankH - L.baseWaterH - (L.isEureka ? 0 : (this.submergedFrac * volCm3 / 400) * maxRisePx);

        const accel = (y, vy) => {
          let sub = 0;
          if (insideHoriz) {
            sub = Math.max(0, Math.min(1, (y + oh / 2 - waterY) / oh));
          }
          const Fb = fl.density * G * volM3 * sub;
          const W = massKg * G;
          const dragCoeff = sub > 0 ? 11.5 * massKg + 0.9 : 0.25 * massKg;
          const ay = (W - Fb) / massKg - (dragCoeff / massKg) * (vy / pxPerM);
          return ay * pxPerM;
        };

        const k1x = this.objVy;
        const k1v = accel(this.objY, this.objVy);
        const k2x = this.objVy + 0.5 * subDt * k1v;
        const k2v = accel(this.objY + 0.5 * subDt * k1x, k2x);
        const k3x = this.objVy + 0.5 * subDt * k2v;
        const k3v = accel(this.objY + 0.5 * subDt * k2x, k3x);
        const k4x = this.objVy + subDt * k3v;
        const k4v = accel(this.objY + subDt * k3x, k4x);

        this.objY += (subDt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
        this.objVy += (subDt / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);

        const floorY = L.tankY + L.tankH - oh / 2 - 4;
        if (this.objY >= floorY) {
          this.objY = floorY;
          if (this.objVy > 0) this.objVy *= -0.1;
        }
        this.simTime += subDt;
      });
    }

    this._updateBuoyancyState(clampedDt);
    const info = this._computePhysics();
    this.heightHistory.push({ x: this.simTime, y: info.displacedCm3 });
    if (this.heightHistory.length > 220) this.heightHistory.shift();
    this._render2D();
  },

  _drawObject(ctx, mat, cx, cy, ow, oh) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = mat.color;
    ctx.strokeStyle = mat.stroke;
    ctx.lineWidth = 2.2;
    if (mat.shape === 'irregular') {
      ctx.beginPath();
      ctx.moveTo(-ow * 0.45, -oh * 0.15);
      ctx.lineTo(-ow * 0.25, -oh * 0.48);
      ctx.lineTo(ow * 0.18, -oh * 0.42);
      ctx.lineTo(ow * 0.48, -oh * 0.08);
      ctx.lineTo(ow * 0.36, oh * 0.44);
      ctx.lineTo(-ow * 0.28, oh * 0.48);
      ctx.lineTo(-ow * 0.48, oh * 0.22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.roundRect(-ow / 2, -oh / 2, ow, oh, 6);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 11px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(mat.label.split(' ')[0], 0, -6);
    ctx.font = '10px ui-monospace, monospace';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(`${mat.density} kg/m³`, 0, 9);
    ctx.restore();
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;

    const L = this._layout();
    const { ow, oh } = this._objSizePx();
    const info = this._computePhysics();

    // Subtle bench surface
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, L.h * 0.84, L.w, L.h * 0.16);
    ctx.strokeStyle = 'rgba(148,163,184,0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, L.h * 0.84);
    ctx.lineTo(L.w, L.h * 0.84);
    ctx.stroke();

    // Instructions badge
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(
      L.isEureka
        ? 'Drag the object into the Eureka overflow can to displace water into the catch beaker'
        : 'Drag the object into the measuring cylinder to measure V₁ − V₀',
      24,
      28,
    );

    // Liquid inside tank/cylinder
    const waterTop = info.waterSurfaceY;
    const waterH = L.tankY + L.tankH - waterTop;
    ctx.fillStyle = info.fl.color;
    ctx.fillRect(L.tankX + 2, waterTop, L.tankW - 4, waterH - 2);
    ctx.strokeStyle = info.fl.surface;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(L.tankX + 2, waterTop);
    ctx.lineTo(L.tankX + L.tankW - 2, waterTop);
    ctx.stroke();

    // Object (drawn behind glass edges)
    this._drawObject(ctx, info.mat, this.objX, this.objY, ow, oh);

    // Tank walls
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(L.tankX, L.tankY);
    ctx.lineTo(L.tankX, L.tankY + L.tankH);
    ctx.lineTo(L.tankX + L.tankW, L.tankY + L.tankH);
    if (L.isEureka) {
      const spoutY = L.tankY + L.tankH - L.baseWaterH;
      ctx.lineTo(L.tankX + L.tankW, spoutY + 12);
      ctx.moveTo(L.tankX + L.tankW, spoutY - 2);
      ctx.lineTo(L.tankX + L.tankW, L.tankY);
      // Overflow spout pipe
      ctx.moveTo(L.tankX + L.tankW, spoutY);
      ctx.lineTo(L.tankX + L.tankW + 34, spoutY + 12);
      ctx.moveTo(L.tankX + L.tankW, spoutY + 12);
      ctx.lineTo(L.tankX + L.tankW + 30, spoutY + 22);
    } else {
      ctx.lineTo(L.tankX + L.tankW, L.tankY);
    }
    ctx.stroke();

    // Graduation ticks on measuring cylinder
    if (!L.isEureka) {
      ctx.font = '10px ui-monospace, monospace';
      ctx.fillStyle = '#94a3b8';
      ctx.textAlign = 'right';
      for (let mL = 100; mL <= 700; mL += 100) {
        const frac = (mL - 0) / 555;
        const ty = L.tankY + L.tankH - frac * L.baseWaterH;
        if (ty < L.tankY + 12) continue;
        ctx.strokeStyle = 'rgba(203,213,225,0.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(L.tankX, ty);
        ctx.lineTo(L.tankX + 14, ty);
        ctx.stroke();
        ctx.fillText(`${mL} mL`, L.tankX - 6, ty + 3);
      }
      // Show initial level marker V₀
      const v0Y = L.tankY + L.tankH - L.baseWaterH;
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.4)';
      ctx.beginPath();
      ctx.moveTo(L.tankX, v0Y);
      ctx.lineTo(L.tankX + L.tankW + 46, v0Y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(`V₀ = ${this.baseVolumeCm3} mL`, L.tankX + L.tankW + 8, v0Y + 3);
      if (info.displacedCm3 > 1) {
        ctx.fillStyle = info.fl.surface;
        ctx.fillText(`V₁ = ${(this.baseVolumeCm3 + info.displacedCm3).toFixed(0)} mL`, L.tankX + L.tankW + 8, waterTop - 4);
      }
    }

    // Eureka overflow droplets & catch beaker
    if (L.isEureka) {
      ctx.fillStyle = info.fl.surface;
      for (const d of this.droplets) {
        ctx.beginPath();
        ctx.arc(d.x, d.y, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      const fillH = Math.min(L.beakerH - 12, (this.overflowCm3 / 280) * (L.beakerH - 18));
      ctx.fillStyle = info.fl.color;
      ctx.fillRect(L.beakerX + 2, L.beakerY + L.beakerH - fillH - 2, L.beakerW - 4, fillH);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(L.beakerX, L.beakerY);
      ctx.lineTo(L.beakerX, L.beakerY + L.beakerH);
      ctx.lineTo(L.beakerX + L.beakerW, L.beakerY + L.beakerH);
      ctx.lineTo(L.beakerX + L.beakerW, L.beakerY);
      ctx.stroke();

      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 11px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Catch Beaker', L.beakerX + L.beakerW / 2, L.beakerY + L.beakerH + 18);
      ctx.fillStyle = info.fl.surface;
      ctx.fillText(`ΔV = ${this.overflowCm3.toFixed(1)} cm³`, L.beakerX + L.beakerW / 2, L.beakerY - 10);
    }

    // Weight & Buoyant Force vectors
    if (this.params.showVectors) {
      const scale = 28;
      drawArrow2D(ctx, this.objX - 14, this.objY, this.objX - 14, this.objY + Math.min(95, info.weightN * scale), '#f43f5e', 3, 'W');
      if (info.buoyantN > 0.02) {
        drawArrow2D(ctx, this.objX + 14, this.objY, this.objX + 14, this.objY - Math.min(95, info.buoyantN * scale), '#34d399', 3, 'F_b');
      }
    }

    // Formula & Spring-Balance Readout card
    if (this.params.showScale) {
      const cardX = 24;
      const cardY = 52;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.strokeStyle = 'rgba(148,163,184,0.22)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(cardX, cardY, 218, 128, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 11px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('ARCHIMEDES READOUT', cardX + 14, cardY + 22);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '12px ui-monospace, monospace';
      ctx.fillText(`m = ${info.massG.toFixed(1)} g   V = ${info.volCm3.toFixed(0)} cm³`, cardX + 14, cardY + 46);
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(`ρ = m/V = ${(info.massG / info.volCm3).toFixed(2)} g/cm³`, cardX + 14, cardY + 68);
      ctx.fillStyle = info.status === 'Floating' ? '#34d399' : '#f59e0b';
      ctx.fillText(`State: ${info.status} (${(info.subFrac * 100).toFixed(0)}% sub)`, cardX + 14, cardY + 90);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(`App. Wt = ${info.apparentWeightN.toFixed(2)} N`, cardX + 14, cardY + 112);
    }

    this.stage.endFrame();
  },

  getTelemetry() {
    const info = this._computePhysics();
    return {
      metrics: [
        { label: 'Object Density ρ', value: `${info.mat.density} kg/m³`, color: 'text-sky-400' },
        { label: 'Displaced Vol ΔV', value: `${info.displacedCm3.toFixed(1)} cm³`, color: 'text-cyan-400' },
        { label: 'Buoyant Force F_b', value: `${info.buoyantN.toFixed(2)} N`, color: 'text-emerald-400' },
        { label: 'State', value: `${info.status} (${(info.subFrac * 100).toFixed(0)}%)`, color: info.status === 'Floating' ? 'text-emerald-400' : 'text-amber-400' },
      ],
      charts: [
        {
          title: 'Displaced Volume ΔV(t)',
          xLabel: 't (s)',
          height: 155,
          series: [{ label: 'ΔV (cm³)', color: '#38bdf8', data: this.heightHistory, lineWidth: 2 }],
        },
      ],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
