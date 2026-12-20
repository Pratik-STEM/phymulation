import * as THREE from 'three';
import { ViewportCanvas2D } from '../core/threeHelpers.js';
import { drawLivePlot } from '../core/livePlotter.js';

const METALS = {
  copper: { label: 'Copper', c: 385, color: '#d97706' },
  iron: { label: 'Iron', c: 450, color: '#64748b' },
  aluminum: { label: 'Aluminum', c: 900, color: '#cbd5e1' },
  lead: { label: 'Lead', c: 128, color: '#475569' },
};

export const class10CalorimetryModule = {
  id: 'class10-calorimetry',
  title: 'Calorimetry & Latent Heat',
  category: 'Thermodynamics & Stat Mech',
  tags: ['Class 10', 'ICSE', 'Calorimetry', 'Specific Heat', 'Latent Heat', 'Heating Curve'],
  integratorLabel: 'Thermal Equilibrium + Phase Plateaus',
  description:
    'Drop heated metal cubes (Copper, Iron, Aluminum, Lead) into a calorimeter to verify Heat Lost = Heat Gained and equilibrium T_eq (with optional air-loss toggle), or heat ice from −20 °C to 120 °C showing flat 0 °C & 100 °C latent-heat plateaus.',
  physicalIntuition:
    'Materials with high specific heat capacity c (like water) soak up huge thermal energy with tiny temperature rise. During melting (0 °C) and boiling (100 °C), incoming heat goes entirely into breaking intermolecular bonds—so temperature stays flat on the heating curve until the phase change finishes.',
  derivationSummary:
    'Method of mixtures solves m₁c₁(T₁ − T_eq) = (m_wc_w + m_cc_c)(T_eq − T_w) with optional cooling loss to air. Heating curve integrates ice (c=2100), fusion plateau (L_f=334 kJ/kg), water (c=4186), vaporization plateau (L_v=2260 kJ/kg), and steam (c=2010).',
  equations: [
    {
      name: 'Principle of Calorimetry & Latent Heat',
      latex: String.raw`m_1 c_1 (T_1 - T_{\text{eq}}) = (m_w c_w + m_c c_c)(T_{\text{eq}} - T_w), \qquad Q = mL`,
      legend: [
        { symbol: 'c', meaning: 'Specific heat capacity', units: 'J/(kg·K)' },
        { symbol: String.raw`L_f, L_v`, meaning: 'Latent heat of fusion / vaporization', units: 'J/kg' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Lab Mode',
      type: 'select',
      default: 'mixtures',
      options: [
        { value: 'mixtures', label: 'Method of Mixtures (Calorimeter)' },
        { value: 'heating', label: 'Heating Curve (−20 °C → 120 °C)' },
      ],
    },
    {
      key: 'metal',
      label: 'Heated Metal Cube',
      type: 'select',
      default: 'copper',
      group: 'mixtures',
      options: [
        { value: 'copper', label: 'Copper (c = 385)' },
        { value: 'iron', label: 'Iron (c = 450)' },
        { value: 'aluminum', label: 'Aluminum (c = 900)' },
        { value: 'lead', label: 'Lead (c = 128)' },
      ],
    },
    { key: 'metalMassG', label: 'Metal Mass m₁', type: 'range', default: 200, min: 50, max: 500, step: 25, unit: 'g', group: 'mixtures', onChangeReset: true },
    { key: 'metalTempC', label: 'Initial Metal T₁', type: 'range', default: 100, min: 50, max: 140, step: 5, unit: '°C', group: 'mixtures', onChangeReset: true },
    { key: 'waterTempC', label: 'Initial Water T_w', type: 'range', default: 22, min: 5, max: 40, step: 1, unit: '°C', group: 'mixtures', onChangeReset: true },
    { key: 'airLoss', label: 'Heat Loss to Air', type: 'toggle', default: false, group: 'mixtures' },
    { key: 'heatAddedKj', label: 'Heat Supplied Q (Curve)', type: 'range', default: 180, min: 0, max: 3100, step: 20, unit: 'kJ', group: 'heating' },
  ],
  presets: [
    { name: 'Aluminum High c Jump', values: { mode: 'mixtures', metal: 'aluminum', metalMassG: 250, metalTempC: 100, waterTempC: 20 } },
    { name: 'Lead Low c Drop', values: { mode: 'mixtures', metal: 'lead', metalMassG: 250, metalTempC: 100, waterTempC: 20 } },
    { name: '0°C Melting Plateau', values: { mode: 'heating', heatAddedKj: 220 } },
    { name: '100°C Boiling Plateau', values: { mode: 'heating', heatAddedKj: 1650 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.simTime = 0;
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.reset();
  },

  _calcEq() {
    const met = METALS[this.params.metal] || METALS.copper;
    const m1 = (Number(this.params.metalMassG) || 200) * 1e-3;
    const T1 = Number(this.params.metalTempC) || 100;
    const mw = 0.25;
    const cw = 4186;
    const Tw = Number(this.params.waterTempC) || 22;
    const Ccal = 0.08 * 385; // 80 g copper calorimeter
    const Teq = (m1 * met.c * T1 + (mw * cw + Ccal) * Tw) / (m1 * met.c + mw * cw + Ccal);
    return { met, Teq: this.params.airLoss ? Teq - 1.4 : Teq, T1, Tw };
  },

  _tempFromQ(Qkj) {
    // 1 kg ice from -20 C to 120 C: 42 kJ sensible + 334 kJ latent + 418.6 kJ sensible + 2260 kJ latent + 40 kJ steam
    if (Qkj <= 42) return { T: -20 + (Qkj / 42) * 20, phase: 'Solid Ice' };
    if (Qkj <= 376) return { T: 0, phase: 'Melting Plateau (mL_f)' };
    if (Qkj <= 794.6) return { T: ((Qkj - 376) / 418.6) * 100, phase: 'Liquid Water' };
    if (Qkj <= 3054.6) return { T: 100, phase: 'Boiling Plateau (mL_v)' };
    return { T: 100 + ((Qkj - 3054.6) / 40) * 20, phase: 'Steam' };
  },

  reset() {
    this.simTime = 0;
    const eq = this._calcEq();
    this.curT1 = eq.T1;
    this.curTw = eq.Tw;
    this.tHist = [];
    this.heatingCurve = [];
    for (let q = 0; q <= 3100; q += 40) {
      this.heatingCurve.push({ x: q, y: this._tempFromQ(q).T });
    }
    this._render2D();
  },

  step(dt) {
    const clampedDt = Math.min(dt, 0.05);
    this.simTime += clampedDt;
    const eq = this._calcEq();
    this.curT1 += (eq.Teq - this.curT1) * clampedDt * 0.9;
    this.curTw += (eq.Teq - this.curTw) * clampedDt * 0.9;
    this.tHist.push({ x: this.simTime, y: this.curTw });
    if (this.tHist.length > 180) this.tHist.shift();
    this._render2D();
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900;
    const h = this.stage.height || 540;

    if (this.params.mode === 'heating') {
      const qNow = Number(this.params.heatAddedKj) || 0;
      const st = this._tempFromQ(qNow);
      drawLivePlot(ctx, { x: 40, y: 66, w: w - 80, h: h - 110 }, {
        title: `Heating Curve (1 kg H₂O) · Q=${qNow} kJ → T=${st.T.toFixed(1)}°C (${st.phase})`,
        xLabel: 'Q (kJ)',
        yLabel: '°C',
        data: this.heatingCurve,
        xMin: 0, xMax: 3100, yMin: -25, yMax: 125,
        color: '#f97316',
      });
      this.stage.endFrame();
      return;
    }

    const eq = this._calcEq();
    // Insulated calorimeter visual
    const cx = w * 0.3, cy = h * 0.56;
    ctx.fillStyle = 'rgba(56,189,248,0.28)'; ctx.fillRect(cx - 88, cy - 42, 176, 130);
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 4; ctx.strokeRect(cx - 94, cy - 64, 188, 158);
    ctx.fillStyle = eq.met.color; ctx.fillRect(cx - 32, cy + 16, 64, 64);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(`${this.curT1.toFixed(1)}°C`, cx, cy + 52);
    ctx.fillStyle = '#38bdf8'; ctx.fillText(`Water ${this.curTw.toFixed(1)}°C`, cx, cy - 16);

    drawLivePlot(ctx, { x: w * 0.52, y: 68, w: w * 0.44, h: h - 120 }, {
      title: `Converging to T_eq = ${eq.Teq.toFixed(2)} °C`,
      xLabel: 't (s)',
      yLabel: '°C',
      data: this.tHist,
      xMin: Math.max(0, this.simTime - 10), xMax: Math.max(10, this.simTime), yMin: 10, yMax: 60,
      color: '#34d399',
    });
    this.stage.endFrame();
  },

  getTelemetry() {
    if (this.params.mode === 'heating') {
      const st = this._tempFromQ(Number(this.params.heatAddedKj) || 0);
      return { metrics: [
        { label: 'Heat Q', value: `${Number(this.params.heatAddedKj)} kJ`, color: 'text-amber-400' },
        { label: 'Temp T', value: `${st.T.toFixed(1)} °C`, color: 'text-rose-400' },
        { label: 'Phase', value: st.phase, color: 'text-cyan-400' },
        { label: 'L_f / L_v', value: '334 / 2260 kJ/kg', color: 'text-emerald-400' },
      ], charts: [] };
    }
    const eq = this._calcEq();
    return { metrics: [
      { label: 'Equilibrium T_eq', value: `${eq.Teq.toFixed(2)} °C`, color: 'text-emerald-400' },
      { label: 'Metal Temp T₁', value: `${this.curT1.toFixed(1)} °C`, color: 'text-amber-400' },
      { label: 'Water Temp T_w', value: `${this.curTw.toFixed(1)} °C`, color: 'text-sky-400' },
      { label: 'Air Loss', value: this.params.airLoss ? 'Enabled' : 'Insulated', color: this.params.airLoss ? 'text-rose-400' : 'text-emerald-400' },
    ], charts: [] };
  },

  dispose() {
    this.stage?.dispose();
  },
};
