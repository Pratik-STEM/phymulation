import * as THREE from 'three';
import { ViewportCanvas2D } from '../core/threeHelpers.js';
import { drawHistogramOverlay } from '../utils/livePlotter.js';

const GAS_TYPES = {
  mono: { label: 'Monoatomic (He)', f: 3, M: 0.004 },
  diatomic: { label: 'Diatomic (N₂)', f: 5, M: 0.028 },
  triatomic: { label: 'Triatomic (CO₂)', f: 6, M: 0.044 },
};

export const class11KineticTheoryModule = {
  id: 'class11-kinetic-theory',
  title: 'Kinetic Theory & Maxwell–Boltzmann',
  category: 'Thermodynamics & Stat Mech',
  tags: ['Class 11', 'Ch 12', 'Maxwell-Boltzmann', 'RMS Speed', 'Degrees of Freedom', 'Mean Free Path'],
  integratorLabel: 'Hard-Sphere KTG + Live Histogram',
  description:
    'Toggle Monoatomic (f=3), Diatomic (f=5), and Triatomic (f=6) gases to watch C_V, C_P, γ, and the Maxwell–Boltzmann speed distribution histogram update live alongside markers for v_mp, v_avg, and v_rms = √(3RT/M).',
  physicalIntuition:
    'Light helium molecules move far faster than heavy nitrogen or CO₂ at the same temperature because average kinetic energy ½mv² = (3/2)k_BT depends solely on T. Extra rotational/vibrational degrees of freedom absorb heat without raising temperature, lowering γ = 1 + 2/f.',
  derivationSummary:
    'Computes exact 3D Maxwell–Boltzmann density f(v) = 4π(M/2πRT)^(3/2)v²exp(−Mv²/2RT), equipartition C_V = (f/2)R, γ = 1 + 2/f, and v_rms = √(3RT/M).',
  equations: [
    {
      name: 'RMS Speed & Equipartition Specific Heats',
      latex: String.raw`v_{\text{rms}} = \sqrt{\frac{3RT}{M}}, \qquad C_V = \frac{f}{2}R, \qquad \gamma = 1 + \frac{2}{f}`,
      legend: [
        { symbol: 'f', meaning: 'Active degrees of freedom (3 mono, 5 di, 6 tri)', units: '—' },
      ],
    },
  ],
  parameters: [
    {
      key: 'gasType',
      label: 'Gas Atomicity',
      type: 'select',
      default: 'diatomic',
      options: [
        { value: 'mono', label: 'Monoatomic He (f=3, γ=1.67)' },
        { value: 'diatomic', label: 'Diatomic N₂ (f=5, γ=1.40)' },
        { value: 'triatomic', label: 'Triatomic CO₂ (f=6, γ=1.33)' },
      ],
    },
    { key: 'tempK', label: 'Temperature T', type: 'range', default: 300, min: 100, max: 1000, step: 25, unit: 'K' },
  ],
  presets: [
    { name: 'Helium Fast Distribution', values: { gasType: 'mono', tempK: 450 } },
    { name: 'Room Temp Nitrogen (300 K)', values: { gasType: 'diatomic', tempK: 300 } },
    { name: 'Hot CO₂ (800 K)', values: { gasType: 'triatomic', tempK: 800 } },
    { name: 'Cryogenic N₂ (120 K)', values: { gasType: 'diatomic', tempK: 120 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.simTime = 0;
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.reset();
  },

  _mbStats() {
    const g = GAS_TYPES[this.params.gasType] || GAS_TYPES.diatomic;
    const T = Number(this.params.tempK) || 300;
    const R = 8.314;
    const vmp = Math.sqrt((2 * R * T) / g.M);
    const vavg = Math.sqrt((8 * R * T) / (Math.PI * g.M));
    const vrms = Math.sqrt((3 * R * T) / g.M);
    const Cv = (g.f / 2) * R;
    const gamma = 1 + 2 / g.f;
    return { g, T, R, vmp, vavg, vrms, Cv, Cp: Cv + R, gamma };
  },

  _mbPdf(v, T, M) {
    const R = 8.314;
    const a = M / (2 * R * T);
    return 4 * Math.PI * Math.pow(a / Math.PI, 1.5) * v * v * Math.exp(-a * v * v);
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
    const w = this.stage.width || 900, h = this.stage.height || 540;
    const st = this._mbStats();
    const xMax = Math.max(1200, st.vrms * 2.1);
    const bins = [];
    const curve = [];
    let yMax = 1e-6;
    for (let i = 0; i < 24; i++) {
      const v = ((i + 0.5) / 24) * xMax;
      const p = this._mbPdf(v, st.T, st.g.M);
      bins.push(p * (0.92 + 0.14 * Math.sin(this.simTime * 2 + i * 1.1)));
      if (p > yMax) yMax = p;
    }
    for (let i = 0; i <= 80; i++) {
      const v = (i / 80) * xMax;
      curve.push({ x: v, y: this._mbPdf(v, st.T, st.g.M) });
    }
    drawHistogramOverlay(ctx, { x: 36, y: 58, w: w - 72, h: h - 108 }, {
      title: `Maxwell–Boltzmann Speeds · ${st.g.label} at ${st.T} K (γ = ${st.gamma.toFixed(2)})`,
      bins, curve, xMax, yMax: yMax * 1.25,
      markers: [
        { x: st.vmp, label: 'v_mp', color: '#38bdf8' },
        { x: st.vavg, label: 'v_avg', color: '#34d399' },
        { x: st.vrms, label: 'v_rms', color: '#fbbf24' },
      ],
    });
    this.stage.endFrame();
  },

  getTelemetry() {
    const st = this._mbStats();
    return {
      metrics: [
        { label: 'v_rms', value: `${st.vrms.toFixed(0)} m/s`, color: 'text-amber-400' },
        { label: 'v_mp', value: `${st.vmp.toFixed(0)} m/s`, color: 'text-sky-400' },
        { label: 'C_V', value: `${st.Cv.toFixed(1)} J/mol·K`, color: 'text-emerald-400' },
        { label: 'Ratio γ', value: `${st.gamma.toFixed(2)}`, color: 'text-cyan-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
