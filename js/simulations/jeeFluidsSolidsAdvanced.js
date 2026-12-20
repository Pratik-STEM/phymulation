import * as THREE from 'three';
import { ViewportCanvas2D } from '../core/threeHelpers.js';
import { drawLivePlot } from '../utils/livePlotter.js';

export const jeeFluidsSolidsAdvancedModule = {
  id: 'jee-fluids-solids-advanced',
  title: 'Non-Inertial Fluids & Self-Weight Rod [Main+Adv]',
  category: 'Fluid Mechanics',
  tags: ['JEE Main', 'JEE Advanced', 'Accelerating Tank', 'Paraboloid', 'Thermal Stress', 'Searle'],
  integratorLabel: 'Analytical Non-Inertial Hydrostatics',
  description:
    '[Main + Adv] Horizontally accelerating fluid tank (tan θ = a/g), rotating beaker paraboloid z(r) = z₀ + ω²r²/2g, self-weight elongation ΔL = ρgL²/(2Y), and clamped thermal stress YαΔT.',
  physicalIntuition:
    'In a frame accelerating rightward at a, effective gravity tilts backward by tan θ = a/g—so free liquid surfaces tilt perpendicular to g_eff while submerged helium balloons lean FORWARD! Spinning a bucket forms an exact parabola.',
  derivationSummary:
    'Evaluates tilted surface tan θ = a/g, paraboloid height rise Δz = ω²R²/(2g), self-weight stretch ΔL = ρgL²/(2Y), and thermal stress σ = YαΔT.',
  equations: [
    {
      name: 'Non-Inertial Surface Tilt & Paraboloid',
      latex: String.raw`\tan\theta = \frac{a}{g}, \qquad z(r) = z_0 + \frac{\omega^2 r^2}{2g}, \qquad \Delta L_{\text{self}} = \frac{\rho g L^2}{2Y}`,
      legend: [
        { symbol: 'g_{\\text{eff}}', meaning: 'Effective gravity √(g² + a²) in tank frame', units: 'm/s²' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Archetype',
      type: 'select',
      default: 'paraboloid',
      options: [
        { value: 'paraboloid', label: 'Rotating Liquid Paraboloid z(r)' },
        { value: 'accel_tank', label: 'Accelerating Tank (tan θ = a/g)' },
        { value: 'selfweight', label: 'Self-Weight Rod & Thermal Stress' },
      ],
    },
    { key: 'omegaRad', label: 'Spin Speed ω', type: 'range', default: 5.5, min: 0.5, max: 11.0, step: 0.5, unit: 'rad/s', group: 'paraboloid' },
    { key: 'tankAccel', label: 'Tank Accel a', type: 'range', default: 4.5, min: -9.0, max: 9.0, step: 0.5, unit: 'm/s²', group: 'accel_tank' },
    { key: 'rodLenM', label: 'Rod Length L', type: 'range', default: 4.0, min: 1.0, max: 10.0, step: 0.5, unit: 'm', group: 'selfweight' },
    { key: 'deltaTC', label: 'Heating ΔT', type: 'range', default: 80, min: 0, max: 200, step: 10, unit: '°C', group: 'selfweight' },
  ],
  presets: [
    { name: 'Fast Vortex Paraboloid', values: { mode: 'paraboloid', omegaRad: 9.0 } },
    { name: '45° Tilt (a = g)', values: { mode: 'accel_tank', tankAccel: 9.0 } },
    { name: 'Clamped Thermal Stress', values: { mode: 'selfweight', deltaTC: 160 } },
    { name: 'Long Heavy Cable', values: { mode: 'selfweight', rodLenM: 9.0, deltaTC: 0 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.reset();
  },

  reset() {
    this._render2D();
  },

  step() {
    this._render2D();
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900, h = this.stage.height || 540;

    if (this.params.mode === 'selfweight') {
      const L = Number(this.params.rodLenM) || 4;
      const dT = Number(this.params.deltaTC) || 80;
      const selfMm = ((7870 * 9.81 * L * L) / (2 * 2e11)) * 1000;
      const thermMpa = (2e11 * 12e-6 * dT) / 1e6;
      ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 19px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`Self-Weight Elongation ΔL = ${selfMm.toFixed(4)} mm (L=${L} m)`, w / 2, h * 0.42);
      ctx.fillStyle = '#f43f5e';
      ctx.fillText(`Clamped Thermal Stress YαΔT = ${thermMpa.toFixed(1)} MPa`, w / 2, h * 0.56);
      this.stage.endFrame();
      return;
    }

    if (this.params.mode === 'accel_tank') {
      const a = Number(this.params.tankAccel) || 4.5;
      const tilt = Math.atan(a / 9.81);
      const cx = w / 2, cy = h * 0.55;
      ctx.save(); ctx.translate(cx, cy);
      ctx.fillStyle = 'rgba(56,189,248,0.34)';
      ctx.beginPath();
      ctx.moveTo(-140, 80); ctx.lineTo(140, 80);
      ctx.lineTo(140, -Math.tan(tilt) * 140); ctx.lineTo(-140, Math.tan(tilt) * 140);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 3; ctx.strokeRect(-140, -90, 280, 170);
      ctx.restore();
      ctx.fillStyle = '#34d399'; ctx.font = 'bold 15px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`Free Surface Tilt θ = atan(a/g) = ${((tilt * 180) / Math.PI).toFixed(1)}°`, cx, 52);
      this.stage.endFrame();
      return;
    }

    const om = Number(this.params.omegaRad) || 5.5;
    const pts = [];
    for (let r = -0.35; r <= 0.35; r += 0.02) pts.push({ x: r, y: (om * om * r * r) / (2 * 9.81) });
    drawLivePlot(ctx, { x: 40, y: 66, w: w - 80, h: h - 110 }, {
      title: `Rotating Paraboloid z(r) = ω²r² / 2g  (ω = ${om.toFixed(1)} rad/s)`,
      xLabel: 'r (m)', yLabel: 'z (m)',
      data: pts, xMin: -0.38, xMax: 0.38, yMin: 0, yMax: Math.max(0.25, (om * om * 0.125) / 19.62 * 1.2),
      color: '#38bdf8', shadeToZero: true, shadeColor: 'rgba(56,189,248,0.2)',
    });
    this.stage.endFrame();
  },

  getTelemetry() {
    const om = Number(this.params.omegaRad) || 5.5;
    const tiltDeg = (Math.atan((Number(this.params.tankAccel) || 0) / 9.81) * 180) / Math.PI;
    const rise = (om * om * 0.35 * 0.35) / (2 * 9.81);
    return {
      metrics: [
        { label: 'Paraboloid Rise', value: `${(rise * 100).toFixed(1)} cm`, color: 'text-sky-400' },
        { label: 'Tilt atan(a/g)', value: `${tiltDeg.toFixed(1)}°`, color: 'text-emerald-400' },
        { label: 'Thermal YαΔT', value: `${((2e11 * 12e-6 * Number(this.params.deltaTC)) / 1e6).toFixed(1)} MPa`, color: 'text-rose-400' },
        { label: 'Mode', value: String(this.params.mode).toUpperCase(), color: 'text-amber-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
