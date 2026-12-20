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
      onChangeReset: true,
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
    if (vOpen < vz) return { vOut: vOpen, izMa: 0, iInMa: (vin / (rs + rl)) * 1000, iLMa: (vOpen / rl) * 1000, pMw: 0, breakdown: false, burned: false };
    const iIn = (vin - vz) / rs;
    const iL = vz / rl;
    const iz = Math.max(0, iIn - iL);
    const pMw = iz * vz * 1000;
    return { vOut: vz, izMa: iz * 1000, iInMa: iIn * 1000, iLMa: iL * 1000, pMw, breakdown: true, burned: pMw > 500 };
  },

  reset() {
    this.simTime = 0;
    this._render2D();
  },

  step(dt) {
    this.simTime += Math.min(dt, 0.04);
    this._render2D();
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900, h = this.stage.height || 540;
    const cx = w / 2;

    if (this.params.mode === 'vernier_trick') {
      const m = Number(this.params.mMsd) || 11;
      const lc = Math.abs(1 - m / 10);
      const slide = Math.sin(this.simTime * 0.9) * 16;
      const scX = Math.max(70, (w - 140) * 0.08);
      const msStart = cx - 220;
      const msdPx = 30;
      const vsdPx = (m / 10) * msdPx;

      // Main scale
      ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2;
      ctx.fillRect(msStart - 20, h * 0.36 - 48, 480, 48); ctx.strokeRect(msStart - 20, h * 0.36 - 48, 480, 48);
      for (let i = 0; i <= 15; i++) {
        ctx.strokeStyle = '#cbd5e1'; ctx.beginPath(); ctx.moveTo(msStart + i * msdPx, h * 0.36); ctx.lineTo(msStart + i * msdPx, h * 0.36 - (i % 5 === 0 ? 28 : 16)); ctx.stroke();
        if (i % 5 === 0) { ctx.fillStyle = '#94a3b8'; ctx.font = '11px ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.fillText(`${i}`, msStart + i * msdPx, h * 0.36 - 32); }
      }
      // Sliding Vernier scale (10 divisions = M MSD)
      const vsStart = msStart + 38 + slide;
      ctx.fillStyle = 'rgba(56,189,248,0.18)'; ctx.strokeStyle = '#38bdf8';
      ctx.fillRect(vsStart - 10, h * 0.36 + 6, 10 * vsdPx + 20, 44); ctx.strokeRect(vsStart - 10, h * 0.36 + 6, 10 * vsdPx + 20, 44);
      for (let j = 0; j <= 10; j++) {
        ctx.strokeStyle = j === 0 || j === 10 ? '#fbbf24' : '#38bdf8'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(vsStart + j * vsdPx, h * 0.36 + 6); ctx.lineTo(vsStart + j * vsdPx, h * 0.36 + (j === 0 || j === 10 ? 32 : 22)); ctx.stroke();
      }
      ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 17px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`10 VSD = ${m} MSD  →  LC = |1 − ${m}/10| × MSD = ${lc.toFixed(2)} mm`, cx, h * 0.2);
      ctx.fillStyle = '#94a3b8'; ctx.font = '12.5px ui-monospace, monospace';
      ctx.fillText(m > 10 ? 'Non-standard Vernier (1 VSD > 1 MSD): reads backwards from standard!' : 'Standard Vernier geometry (1 VSD < 1 MSD)', cx, h * 0.62);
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
      const stepW = Math.min(88, (w - 150) / 8);
      const startX = 110;
      const cursorIdx = (this.simTime * 1.1) % 8;
      const curX = startX + cursorIdx * stepW;
      const ci = Math.floor(cursorIdx);

      // Moving clock cursor line
      ctx.save(); ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(curX, 92); ctx.lineTo(curX, 385); ctx.stroke(); ctx.restore();

      [['A(t)', seqA, '#38bdf8', 155], ['B(t)', seqB, '#fbbf24', 260], [`${g} Y(t)`, seqY, '#34d399', 365]].forEach(([lbl, arr, col, baseY]) => {
        ctx.fillStyle = col; ctx.font = 'bold 12px ui-monospace, monospace'; ctx.textAlign = 'left'; ctx.fillText(lbl, 28, baseY - 20);
        ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath();
        arr.forEach((v, i) => {
          const x0 = startX + i * stepW, x1 = x0 + stepW, y = v ? baseY - 46 : baseY;
          if (i === 0) ctx.moveTo(x0, y); else ctx.lineTo(x0, y);
          ctx.lineTo(x1, y);
        });
        ctx.stroke();
        const dotY = arr[ci] ? baseY - 46 : baseY;
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(curX, dotY, 4.5, 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 14.5px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`Live Logic Trace (${g}):  A = ${seqA[ci]},  B = ${seqB[ci]}  →  Y = ${seqY[ci]}`, cx, 46);
      this.stage.endFrame();
      return;
    }

    // Animated Zener Voltage Regulator Circuit with Current Dots + Overheat Glow!
    const z = this._zenerCalc();
    const lx = w * 0.2, midX = w * 0.56, rx = w * 0.80, topY = 126, botY = 330;

    ctx.strokeStyle = '#64748b'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(lx, topY); ctx.lineTo(rx, topY); ctx.lineTo(rx, botY); ctx.lineTo(lx, botY); ctx.lineTo(lx, topY);
    ctx.moveTo(midX, topY); ctx.lineTo(midX, botY);
    ctx.stroke();

    // Animated current dots in main branch, Zener branch, and Load branch
    const animDots = (x1, y1, x2, y2, spd, col, n = 4) => {
      if (spd < 0.05) return;
      for (let i = 0; i < n; i++) {
        const u = (this.simTime * spd + i / n) % 1;
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(x1 + (x2 - x1) * u, y1 + (y2 - y1) * u, 3.6, 0, Math.PI * 2); ctx.fill();
      }
    };
    animDots(lx, topY, midX, topY, Math.min(2.2, z.iInMa / 45), '#38bdf8', 5);
    animDots(midX, topY, midX, botY, z.breakdown ? Math.min(2.4, z.izMa / 35) : 0, z.burned ? '#f43f5e' : '#fbbf24', 4);
    animDots(rx, topY, rx, botY, Math.min(1.6, z.iLMa / 30), '#34d399', 4);

    // Overheat sparks when P_Z > 500 mW
    if (z.burned) {
      const glow = 0.35 + 0.3 * Math.sin(this.simTime * 18);
      ctx.fillStyle = `rgba(244,63,94,${glow})`;
      ctx.beginPath(); ctx.arc(midX, (topY + botY) / 2, 34, 0, Math.PI * 2); ctx.fill();
    }

    // Component badges
    ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2;
    ctx.fillRect((lx + midX) / 2 - 34, topY - 15, 68, 30); ctx.strokeRect((lx + midX) / 2 - 34, topY - 15, 68, 30);
    ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 11px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(`R_s=${this.params.rsOhm}Ω`, (lx + midX) / 2, topY + 4);
    ctx.fillText(`V_in=${this.params.vinV}V`, lx - 48, (topY + botY) / 2);
    ctx.fillStyle = z.burned ? '#f43f5e' : '#fbbf24';
    ctx.fillText(`Zener V_Z=${this.params.vzV}V`, midX, (topY + botY) / 2 - 22);
    ctx.fillText(`I_Z=${z.izMa.toFixed(1)} mA`, midX, (topY + botY) / 2 + 28);
    ctx.fillStyle = '#34d399';
    ctx.fillText(`R_L=200Ω`, rx + 42, (topY + botY) / 2);

    ctx.fillStyle = z.burned ? '#f43f5e' : z.breakdown ? '#34d399' : '#fbbf24';
    ctx.font = 'bold 17px ui-monospace, monospace';
    ctx.fillText(
      z.burned ? `🔥 BURNOUT ALERT! P_Z = ${z.pMw.toFixed(0)} mW > 500 mW` : z.breakdown ? `REGULATING at V_out = ${z.vOut.toFixed(2)} V (P_Z = ${z.pMw.toFixed(0)} mW)` : `Below Breakdown (V_out = ${z.vOut.toFixed(2)} V)`,
      cx, 54,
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
