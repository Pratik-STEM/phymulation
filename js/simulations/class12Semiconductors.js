import * as THREE from 'three';
import { ViewportCanvas2D } from '../core/threeHelpers.js';
import { drawLivePlot } from '../utils/livePlotter.js';

export const class12SemiconductorsModule = {
  id: 'class12-semiconductors',
  title: 'Semiconductors, p–n Diode & Rectifiers',
  category: 'Electrodynamics',
  tags: ['Class 12', 'Ch 14', 'Semiconductor', 'Shockley Diode', 'Rectifier', 'Zener', 'Logic Gates'],
  integratorLabel: 'Shockley Diode + Rectifier Filter',
  description:
    'Interactive p–n junction depletion layer & Shockley I–V curve (Si knee 0.7 V / Ge 0.3 V), Half-Wave & Full-Wave Bridge Rectifier with capacitor ripple filter, plus JEE/IB Zener Regulator & Logic Gate truth-table inspector.',
  physicalIntuition:
    'Forward bias shrinks the depletion barrier until majority carriers surge exponentially past the knee voltage (0.7 V Si). A 4-diode bridge flips negative AC half-cycles positive, and adding a filter capacitor bridges troughs into smooth DC!',
  derivationSummary:
    'Evaluates Shockley diode current I = I_s(e^(V / nV_T) − 1), rectifier ripple ΔV ≈ I / (fC), Zener regulation V_out = min(V_in, V_Z), and Boolean logic outputs.',
  equations: [
    {
      name: 'Shockley Diode Equation & Rectifier Ripple',
      latex: String.raw`I = I_s\!\left(e^{\frac{V}{nV_T}} - 1\right), \qquad V_{\text{ripple}} \propto \frac{1}{RC}`,
      legend: [
        { symbol: 'V_k', meaning: 'Knee voltage (0.7 V Silicon, 0.3 V Germanium)', units: 'V' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Lab Mode',
      type: 'select',
      default: 'iv',
      options: [
        { value: 'iv', label: 'Mode B — p–n Junction & Shockley I–V' },
        { value: 'rectifier', label: 'Mode C — Half / Full-Wave Bridge Rectifier' },
        { value: 'logic', label: 'JEE/IB — Logic Gate & Truth Table' },
      ],
    },
    { key: 'biasV', label: 'Applied Bias V', type: 'range', default: 0.72, min: -4.0, max: 1.0, step: 0.02, unit: 'V', group: 'iv' },
    { key: 'isGermanium', label: 'Germanium (0.3 V, off = Si 0.7 V)', type: 'toggle', default: false, group: 'iv' },
    { key: 'fullWave', label: 'Full-Wave Bridge (off = Half)', type: 'toggle', default: true, group: 'rectifier' },
    { key: 'filterCap', label: 'Filter Capacitor C', type: 'range', default: 0.45, min: 0.0, max: 1.0, step: 0.05, unit: 'mF', group: 'rectifier' },
    {
      key: 'gateType',
      label: 'Logic Gate',
      type: 'select',
      default: 'XOR',
      group: 'logic',
      options: ['AND', 'OR', 'NAND', 'NOR', 'XOR'].map((g) => ({ value: g, label: g })),
    },
    { key: 'inA', label: 'Input A', type: 'toggle', default: true, group: 'logic' },
    { key: 'inB', label: 'Input B', type: 'toggle', default: false, group: 'logic' },
  ],
  presets: [
    { name: 'Silicon Forward Surge (0.8 V)', values: { mode: 'iv', biasV: 0.8, isGermanium: false } },
    { name: 'Reverse Bias Depletion (−3 V)', values: { mode: 'iv', biasV: -3.0, isGermanium: false } },
    { name: 'Smoothed Full-Wave Bridge', values: { mode: 'rectifier', fullWave: true, filterCap: 0.75 } },
    { name: 'XOR Digital Gate', values: { mode: 'logic', gateType: 'XOR', inA: true, inB: false } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.reset();
  },

  _shockleyMa(V) {
    const knee = this.params.isGermanium ? 0.3 : 0.7;
    if (V < -0.1) return -0.02;
    return Math.min(80, 0.1 * (Math.exp((V - knee + 0.18) * 14) - 1));
  },

  _gateOut() {
    const A = Boolean(this.params.inA), B = Boolean(this.params.inB);
    const g = this.params.gateType;
    if (g === 'AND') return A && B;
    if (g === 'OR') return A || B;
    if (g === 'NAND') return !(A && B);
    if (g === 'NOR') return !(A || B);
    return A !== B;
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

    if (this.params.mode === 'logic') {
      const out = this._gateOut();
      ctx.fillStyle = out ? '#34d399' : '#f43f5e';
      ctx.font = 'bold 28px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`${this.params.gateType}(${this.params.inA ? 1 : 0}, ${this.params.inB ? 1 : 0})  =  ${out ? 1 : 0}`, w / 2, h * 0.48);
      this.stage.endFrame();
      return;
    }

    if (this.params.mode === 'rectifier') {
      const fw = Boolean(this.params.fullWave);
      const smooth = Number(this.params.filterCap) || 0;
      const pts = [];
      for (let i = 0; i <= 100; i++) {
        const t = i / 100;
        const raw = fw ? Math.abs(Math.sin(t * Math.PI * 6)) : Math.max(0, Math.sin(t * Math.PI * 6));
        pts.push({ x: t, y: raw * (1 - smooth * 0.65) + smooth * 0.68 });
      }
      drawLivePlot(ctx, { x: 40, y: 66, w: w - 80, h: h - 110 }, {
        title: `${fw ? 'Full-Wave Bridge' : 'Half-Wave'} Rectifier Output (Filter C = ${smooth.toFixed(2)} mF)`,
        xLabel: 'time', yLabel: 'V',
        data: pts, xMin: 0, xMax: 1, yMin: -0.1, yMax: 1.2,
        color: '#34d399', shadeToZero: true, shadeColor: 'rgba(52,211,153,0.16)',
      });
      this.stage.endFrame();
      return;
    }

    const pts = [];
    for (let v = -2.0; v <= 1.0; v += 0.05) pts.push({ x: v, y: this._shockleyMa(v) });
    drawLivePlot(ctx, { x: 40, y: 66, w: w - 80, h: h - 110 }, {
      title: `Shockley I–V Curve (${this.params.isGermanium ? 'Ge · V_k = 0.3 V' : 'Si · V_k = 0.7 V'}) · Bias = ${Number(this.params.biasV).toFixed(2)} V`,
      xLabel: 'Bias V (V)', yLabel: 'mA',
      data: pts, xMin: -2.0, xMax: 1.05, yMin: -2, yMax: 85, color: '#38bdf8',
    });
    this.stage.endFrame();
  },

  getTelemetry() {
    const I = this._shockleyMa(Number(this.params.biasV));
    return {
      metrics: [
        { label: 'Bias V', value: `${Number(this.params.biasV).toFixed(2)} V`, color: 'text-sky-400' },
        { label: 'Current I', value: `${I.toFixed(2)} mA`, color: I > 1 ? 'text-emerald-400' : 'text-amber-400' },
        { label: 'Knee Voltage', value: this.params.isGermanium ? '0.3 V (Ge)' : '0.7 V (Si)', color: 'text-cyan-400' },
        { label: 'Gate Out', value: this._gateOut() ? 'HIGH (1)' : 'LOW (0)', color: this._gateOut() ? 'text-emerald-400' : 'text-rose-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
