import * as THREE from 'three';
import { ViewportCanvas2D } from '../core/threeHelpers.js';
import { drawLivePlot } from '../utils/livePlotter.js';

const ROD_K = {
  copper: { label: 'Copper', k: 400 },
  aluminum: { label: 'Aluminum', k: 237 },
  iron: { label: 'Iron', k: 80 },
  glass: { label: 'Glass', k: 1.0 },
};

function blackbodyColor(T) {
  const t = Math.max(0, Math.min(1, (T - 1000) / 11000));
  if (t < 0.25) return '#ef4444';
  if (t < 0.5) return '#f59e0b';
  if (t < 0.75) return '#fef08a';
  return '#93c5fd';
}

export const class11ThermalPropertiesModule = {
  id: 'class11-thermal-properties',
  title: 'Thermal Conduction & Blackbody Radiation',
  category: 'Thermodynamics & Stat Mech',
  tags: ['Class 11', 'Ch 10', 'Heat Conduction', 'Planck Spectrum', 'Wien Law', 'Stefan T4', 'Newton Cooling'],
  integratorLabel: '80-Node 1D Heat PDE + Planck',
  description:
    'Solve the 1D heat diffusion PDE across an 80-node composite rod (Copper/Aluminum/Iron/Glass), tune Blackbody temperature 1000–12000 K to watch Planck radiance, Wien peak λ_max, and Stefan T⁴ glow, or plot Newton’s Cooling curve.',
  physicalIntuition:
    'In steady-state series heat conduction, heat flux stays equal across both rods so the poorer conductor carries the much steeper temperature drop. Heating a blackbody pushes its peak wavelength λ_max shorter (red → yellow → blue-white) while skyrocketing total power as T⁴.',
  derivationSummary:
    'Integrates T_i^(n+1) = T_i^n + (αΔt/Δx²)(T_{i+1} − 2T_i + T_{i−1}) over 80 nodes. Evaluates Planck B(λ,T) = (2hc²/λ⁵)/(exp(hc/λk_BT) − 1), Wien λ_max = 2.898×10⁻³/T, and Newton T(t) = T_env + (T₀−T_env)e^(−kt).',
  equations: [
    {
      name: '1D Heat Equation, Wien Peak & Stefan–Boltzmann',
      latex: String.raw`\frac{\partial T}{\partial t} = \alpha\frac{\partial^2 T}{\partial x^2}, \qquad \lambda_{\max} = \frac{2.898\times 10^{-3}}{T}, \qquad P = \varepsilon\sigma A T^4`,
      legend: [
        { symbol: 'T_J', meaning: 'Steady-state junction temperature between rod 1 and rod 2', units: '°C' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Lab Mode',
      type: 'select',
      default: 'blackbody',
      options: [
        { value: 'blackbody', label: 'Mode B — Blackbody Planck Spectrum' },
        { value: 'conduction', label: 'Mode A — 80-Node Composite Rod PDE' },
        { value: 'cooling', label: "Mode C — Newton's Law of Cooling" },
      ],
    },
    { key: 'tempK', label: 'Blackbody Temp T', type: 'range', default: 5800, min: 1000, max: 12000, step: 100, unit: 'K', group: 'blackbody' },
    { key: 'rod1', label: 'Left Rod Material', type: 'select', default: 'copper', group: 'conduction', onChangeReset: true, options: Object.entries(ROD_K).map(([v, o]) => ({ value: v, label: o.label })) },
    { key: 'rod2', label: 'Right Rod Material', type: 'select', default: 'iron', group: 'conduction', onChangeReset: true, options: Object.entries(ROD_K).map(([v, o]) => ({ value: v, label: o.label })) },
    { key: 'coolK', label: 'Cooling Constant k', type: 'range', default: 0.08, min: 0.02, max: 0.25, step: 0.01, unit: '1/s', group: 'cooling' },
  ],
  presets: [
    { name: 'Sun Photosphere (5800 K)', values: { mode: 'blackbody', tempK: 5800 } },
    { name: 'Blue Supergiant (11000 K)', values: { mode: 'blackbody', tempK: 11000 } },
    { name: 'Copper–Iron Junction PDE', values: { mode: 'conduction', rod1: 'copper', rod2: 'iron' } },
    { name: 'Rapid Coffee Cooling', values: { mode: 'cooling', coolK: 0.14 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.reset();
  },

  reset() {
    this.simTime = 0;
    this.N = 80;
    this.T = Array.from({ length: this.N }, (_, i) => (i === 0 ? 100 : 20));
    this.T[this.N - 1] = 20;
    this._render2D();
  },

  step(dt) {
    this.simTime += Math.min(dt, 0.05);
    if (this.params.mode === 'conduction') {
      const k1 = (ROD_K[this.params.rod1] || ROD_K.copper).k;
      const k2 = (ROD_K[this.params.rod2] || ROD_K.iron).k;
      for (let sub = 0; sub < 8; sub++) {
        const next = this.T.slice();
        for (let i = 1; i < this.N - 1; i++) {
          const alpha = i < 40 ? 0.36 * (k1 / 400) : 0.36 * (k2 / 400);
          next[i] = this.T[i] + Math.max(0.02, alpha) * (this.T[i + 1] - 2 * this.T[i] + this.T[i - 1]);
        }
        next[0] = 100; next[this.N - 1] = 20;
        this.T = next;
      }
    }
    this._render2D();
  },

  _planck(nm, T) {
    const lam = nm * 1e-9;
    const h = 6.626e-34, c = 3e8, kB = 1.38e-23;
    const expArg = Math.min(40, (h * c) / (lam * kB * T));
    return (2 * h * c * c) / (Math.pow(lam, 5) * (Math.exp(expArg) - 1));
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900, h = this.stage.height || 540;

    if (this.params.mode === 'conduction') {
      const k1 = (ROD_K[this.params.rod1] || ROD_K.copper).k;
      const k2 = (ROD_K[this.params.rod2] || ROD_K.iron).k;
      const TjSteady = (k1 * 100 + k2 * 20) / (k1 + k2);
      const pts = this.T.map((val, i) => ({ x: i, y: val }));
      drawLivePlot(ctx, { x: 36, y: 66, w: w - 72, h: h - 110 }, {
        title: `80-Node Heat PDE · Steady Junction T_J = ${TjSteady.toFixed(1)} °C`,
        xLabel: 'Grid Node i', yLabel: '°C',
        data: pts, xMin: 0, xMax: 79, yMin: 10, yMax: 105, color: '#f97316',
      });
      this.stage.endFrame();
      return;
    }

    if (this.params.mode === 'cooling') {
      const k = Number(this.params.coolK) || 0.08;
      const pts = [];
      for (let t = 0; t <= 40; t += 1) pts.push({ x: t, y: 24 + 76 * Math.exp(-k * t) });
      drawLivePlot(ctx, { x: 36, y: 66, w: w - 72, h: h - 110 }, {
        title: `Newton's Cooling Curve (T_env=24°C, k=${k.toFixed(2)} s⁻¹)`,
        xLabel: 't (s)', yLabel: '°C',
        data: pts, xMin: 0, xMax: 40, yMin: 20, yMax: 105, color: '#38bdf8',
      });
      this.stage.endFrame();
      return;
    }

    const T = Number(this.params.tempK) || 5800;
    const pts = [];
    let maxB = 1e-10;
    for (let nm = 150; nm <= 2200; nm += 25) {
      const B = this._planck(nm, T);
      if (B > maxB) maxB = B;
      pts.push({ x: nm, y: B });
    }
    const lamMaxNm = (2.898e6 / T);
    ctx.fillStyle = blackbodyColor(T);
    ctx.beginPath(); ctx.arc(w - 92, 92, 30, 0, Math.PI * 2); ctx.fill();
    drawLivePlot(ctx, { x: 36, y: 66, w: w - 190, h: h - 110 }, {
      title: `Planck Spectrum B(λ, ${T} K) · Wien λ_max = ${lamMaxNm.toFixed(0)} nm`,
      xLabel: 'λ (nm)', yLabel: 'rel.',
      data: pts.map((p) => ({ x: p.x, y: p.y / maxB })), xMin: 150, xMax: 2200, yMin: 0, yMax: 1.08,
      color: blackbodyColor(T), shadeToZero: true, shadeColor: 'rgba(251,191,36,0.16)',
    });
    this.stage.endFrame();
  },

  getTelemetry() {
    const T = Number(this.params.tempK) || 5800;
    const lamMaxNm = 2.898e6 / T;
    const fluxMw = (5.67e-8 * Math.pow(T, 4)) / 1e6;
    return {
      metrics: [
        { label: 'Wien λ_max', value: `${lamMaxNm.toFixed(0)} nm`, color: 'text-amber-400' },
        { label: 'Stefan σT⁴', value: `${fluxMw.toFixed(1)} MW/m²`, color: 'text-rose-400' },
        { label: 'Blackbody T', value: `${T} K`, color: 'text-sky-400' },
        { label: 'Junction Node', value: `${this.T[40].toFixed(1)} °C`, color: 'text-emerald-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
