import * as THREE from 'three';
import { ViewportCanvas2D } from '../core/threeHelpers.js';

export const jeeMainElectronicsLabsModule = {
  id: 'jee-main-electronics-labs',
  title: 'Zener Regulator, Timing Gates & Tricks [Main]',
  category: 'Electrodynamics',
  tags: ['JEE Main Only', 'Zener Diode', 'Timing Waveform', 'Non-Standard Vernier', 'End Correction'],
  integratorLabel: 'Zener Breakdown + Digital Waveform',
  description:
    '[Main Only: Electronics | Main + Adv: Practicals] Zener Voltage Regulator (breakdown onset & P_Z,max burnout warning), Logic Gate digital timing waveforms A(t)/B(t)→Y(t), and tricky non-standard Vernier scales (10 VSD = 11 MSD).',
  physicalIntuition:
    'A reverse-biased Zener diode clamps load voltage rock-steady at V_Z once V_in exceeds breakdown—excess input current dumps through the Zener branch until I_Z V_Z surpasses P_Z,max! Non-standard Verniers replace 9 MSD with 11 MSD to test true LC definition.',
  derivationSummary:
    'Solves I_in = (V_in − V_Z)/R_s, I_L = V_Z/R_L, I_Z = I_in − I_L, burnout flag I_Z V_Z > P_Z,max. Non-standard LC = |1 − M/N| × MSD.',
  equations: [
    {
      name: 'Zener Regulation & General Vernier LC',
      latex: String.raw`I_Z = \frac{V_{\text{in}}-V_Z}{R_s} - \frac{V_Z}{R_L}, \qquad \text{LC} = \left|1 - \frac{M}{N}\right|\text{MSD}`,
      legend: [
        { symbol: 'P_{Z,\\max}', meaning: 'Maximum Zener power dissipation before burnout', units: 'mW' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Archetype',
      type: 'select',
      default: 'zener',
      options: [
        { value: 'zener', label: 'Zener Voltage Regulator [Main Only]' },
        { value: 'timing', label: 'Logic Timing Waveforms [Main Only]' },
        { value: 'vernier_trick', label: 'Non-Standard Vernier (N VSD = M MSD)' },
      ],
    },
    { key: 'vinV', label: 'Input V_in', type: 'range', default: 14, min: 3, max: 24, step: 0.5, unit: 'V', group: 'zener' },
    { key: 'vzV', label: 'Zener V_Z', type: 'range', default: 6, min: 3, max: 12, step: 0.5, unit: 'V', group: 'zener' },
    { key: 'rsOhm', label: 'Series R_s', type: 'range', default: 100, min: 40, max: 400, step: 20, unit: 'Ω', group: 'zener' },
    { key: 'gateType', label: 'Logic Gate', type: 'select', default: 'NAND', group: 'timing', options: ['AND', 'OR', 'NAND', 'NOR'].map((g) => ({ value: g, label: g })) },
    { key: 'mMsd', label: 'M MSD (=10 VSD)', type: 'range', default: 11, min: 8, max: 12, step: 1, unit: '', group: 'vernier_trick' },
  ],
  presets: [
    { name: 'Regulated at 6.0 V OK', values: { mode: 'zener', vinV: 12, vzV: 6, rsOhm: 120 } },
    { name: 'Zener Burnout Warning!', values: { mode: 'zener', vinV: 22, vzV: 6, rsOhm: 60 } },
    { name: 'NAND Timing Diagram', values: { mode: 'timing', gateType: 'NAND' } },
    { name: '10 VSD = 11 MSD Puzzle', values: { mode: 'vernier_trick', mMsd: 11 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.reset();
  },

  _zenerCalc() {
    const vin = Number(this.params.vinV) || 14;
    const vz = Number(this.params.vzV) || 6;
    const rs = Math.max(10, Number(this.params.rsOhm) || 100);
    const rl = 200;
    const vOpen = (vin * rl) / (rs + rl);
    if (vOpen < vz) return { vOut: vOpen, izMa: 0, pMw: 0, breakdown: false, burned: false };
    const iIn = (vin - vz) / rs;
    const iL = vz / rl;
    const iz = Math.max(0, iIn - iL);
    const pMw = iz * vz * 1000;
    return { vOut: vz, izMa: iz * 1000, pMw, breakdown: true, burned: pMw > 500 };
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

    if (this.params.mode === 'vernier_trick') {
      const m = Number(this.params.mMsd) || 11;
      const lc = Math.abs(1 - m / 10);
      ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 20px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`10 VSD = ${m} MSD  →  LC = |1 − ${m}/10| × MSD = ${lc.toFixed(2)} mm`, w / 2, h * 0.48);
      this.stage.endFrame();
      return;
    }

    if (this.params.mode === 'timing') {
      const seqA = [0, 0, 1, 1, 0, 1, 0, 1];
      const seqB = [0, 1, 0, 1, 0, 0, 1, 1];
      const g = this.params.gateType;
      const seqY = seqA.map((a, i) => {
        const b = seqB[i];
        if (g === 'AND') return a & b;
        if (g === 'OR') return a | b;
        if (g === 'NAND') return (a & b) ? 0 : 1;
        return (a | b) ? 0 : 1;
      });
      [['A(t)', seqA, '#38bdf8', 140], ['B(t)', seqB, '#fbbf24', 250], [`${g} Y(t)`, seqY, '#34d399', 360]].forEach(([lbl, arr, col, baseY]) => {
        ctx.fillStyle = col; ctx.font = 'bold 12px ui-monospace, monospace'; ctx.textAlign = 'left'; ctx.fillText(lbl, 28, baseY - 24);
        ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath();
        arr.forEach((v, i) => {
          const x0 = 110 + i * 86, x1 = x0 + 86, y = v ? baseY - 46 : baseY;
          if (i === 0) ctx.moveTo(x0, y); else ctx.lineTo(x0, y);
          ctx.lineTo(x1, y);
        });
        ctx.stroke();
      });
      this.stage.endFrame();
      return;
    }

    const z = this._zenerCalc();
    ctx.fillStyle = z.burned ? '#f43f5e' : z.breakdown ? '#34d399' : '#fbbf24';
    ctx.font = 'bold 20px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(
      z.burned ? `BURNOUT ALERT! P_Z = ${z.pMw.toFixed(0)} mW > 500 mW` : z.breakdown ? `REGULATING at V_out = ${z.vOut.toFixed(2)} V (I_Z = ${z.izMa.toFixed(1)} mA)` : `Below Breakdown (V_out = ${z.vOut.toFixed(2)} V)`,
      w / 2, h * 0.48,
    );
    this.stage.endFrame();
  },

  getTelemetry() {
    const z = this._zenerCalc();
    return {
      metrics: [
        { label: 'Output V_out', value: `${z.vOut.toFixed(2)} V`, color: 'text-emerald-400' },
        { label: 'Zener I_Z', value: `${z.izMa.toFixed(1)} mA`, color: 'text-sky-400' },
        { label: 'Power P_Z', value: `${z.pMw.toFixed(0)} mW`, color: z.burned ? 'text-rose-400' : 'text-amber-400' },
        { label: 'Zener Status', value: z.burned ? 'BURNOUT!' : z.breakdown ? 'Regulating' : 'Off', color: z.burned ? 'text-rose-400' : 'text-emerald-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
