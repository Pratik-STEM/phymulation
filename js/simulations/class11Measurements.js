import * as THREE from 'three';
import { ViewportCanvas2D } from '../core/threeHelpers.js';

const FORMULAS = {
  pendulum: { label: 'T = 2π√(L/g)', terms: [{ sym: 'L', exp: 0.5 }, { sym: 'g', exp: -0.5 }] },
  young: { label: 'Y = 4FL / (πd²ΔL)', terms: [{ sym: 'F', exp: 1 }, { sym: 'L', exp: 1 }, { sym: 'd', exp: -2 }, { sym: 'ΔL', exp: -1 }] },
  power: { label: 'P = a³b² / (√c·d)', terms: [{ sym: 'a', exp: 3 }, { sym: 'b', exp: 2 }, { sym: 'c', exp: -0.5 }, { sym: 'd', exp: -1 }] },
};

export const class11MeasurementsModule = {
  id: 'class11-measurements',
  title: 'Units, Measurements & Error Analysis',
  category: 'Classical Mechanics',
  tags: ['Class 11', 'Ch 1', 'Vernier Callipers', 'Screw Gauge', 'Error Propagation', 'Dimensional Analysis'],
  integratorLabel: 'Analytical Precision & Error Engine',
  description:
    'High-precision Vernier Callipers (0.01 cm) and Micrometer Screw Gauge (0.001 cm) with a 3× magnifying loupe, positive/negative zero error, and Test Me quiz mode—plus an error-propagation stacked sensitivity bar chart.',
  physicalIntuition:
    'Power exponents dramatically amplify fractional errors: in Y = 4FL/(πd²ΔL), a 1% error in diameter d contributes 2% worst-case uncertainty because d is squared. Systematic zero errors shift every reading by the exact same offset until subtracted.',
  derivationSummary:
    'Computes zero-corrected Reading = MSR + (VSR × LC) − e₀, worst-case fractional uncertainty ∑|p_i|(Δx_i/x_i), and quadrature uncertainty √(∑(p_i Δx_i/x_i)²).',
  equations: [
    {
      name: 'Instrument Reading & Error Propagation',
      latex: String.raw`\frac{\Delta Z}{Z} = |p|\frac{\Delta a}{a} + |q|\frac{\Delta b}{b}, \qquad \left(\frac{\Delta Z}{Z}\right)_{\text{rms}} = \sqrt{\left(p\frac{\Delta a}{a}\right)^2 + \left(q\frac{\Delta b}{b}\right)^2}`,
      legend: [
        { symbol: 'LC', meaning: 'Least Count (0.01 cm Vernier / 0.001 cm Screw Gauge)', units: 'cm' },
        { symbol: 'p, q', meaning: 'Exponents amplifying percentage uncertainties', units: '—' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Lab Mode',
      type: 'select',
      default: 'instrument',
      options: [
        { value: 'instrument', label: 'Mode A — Vernier & Screw Gauge + 3× Loupe' },
        { value: 'error', label: 'Mode B — Error Propagation Sandbox' },
      ],
    },
    {
      key: 'tool',
      label: 'Instrument',
      type: 'select',
      default: 'vernier',
      group: 'instrument',
      options: [
        { value: 'vernier', label: 'Vernier Callipers (LC = 0.01 cm)' },
        { value: 'screw', label: 'Screw Gauge (LC = 0.001 cm)' },
      ],
    },
    { key: 'trueValCm', label: 'True Size (cm)', type: 'range', default: 2.36, min: 0.1, max: 4.5, step: 0.01, unit: 'cm', group: 'instrument' },
    { key: 'zeroErrorCm', label: 'Zero Error e₀', type: 'range', default: 0.02, min: -0.05, max: 0.05, step: 0.01, unit: 'cm', group: 'instrument' },
    { key: 'testMe', label: 'Test Me (Hide Answer)', type: 'toggle', default: false, group: 'instrument' },
    {
      key: 'formula',
      label: 'Formula Preset',
      type: 'select',
      default: 'power',
      group: 'error',
      options: [
        { value: 'power', label: 'P = a³b² / (√c·d)' },
        { value: 'young', label: 'Y = 4FL / (πd²ΔL)' },
        { value: 'pendulum', label: 'T = 2π√(L/g)' },
      ],
    },
    { key: 'errA', label: '1st Term Error %', type: 'range', default: 1.0, min: 0, max: 5, step: 0.2, unit: '%', group: 'error' },
    { key: 'errB', label: '2nd Term Error %', type: 'range', default: 2.0, min: 0, max: 5, step: 0.2, unit: '%', group: 'error' },
    { key: 'errC', label: '3rd Term Error %', type: 'range', default: 3.0, min: 0, max: 5, step: 0.2, unit: '%', group: 'error' },
    { key: 'errD', label: '4th Term Error %', type: 'range', default: 1.5, min: 0, max: 5, step: 0.2, unit: '%', group: 'error' },
  ],
  presets: [
    { name: 'Vernier +0.02 cm Zero Error', values: { mode: 'instrument', tool: 'vernier', trueValCm: 2.36, zeroErrorCm: 0.02, testMe: false } },
    { name: 'Screw Gauge Wire (0.246 cm)', values: { mode: 'instrument', tool: 'screw', trueValCm: 0.246, zeroErrorCm: -0.002, testMe: false } },
    { name: 'Error: P = a³b²/(√c·d)', values: { mode: 'error', formula: 'power', errA: 1, errB: 2, errC: 3, errD: 1.5 } },
    { name: 'Young Modulus d² Sensitivity', values: { mode: 'error', formula: 'young', errA: 0.5, errB: 0.5, errC: 2.5, errD: 1.0 } },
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

  _errorStats() {
    const f = FORMULAS[this.params.formula] || FORMULAS.power;
    const errs = [this.params.errA, this.params.errB, this.params.errC, this.params.errD];
    const contribs = f.terms.map((t, i) => ({
      sym: t.sym,
      exp: t.exp,
      raw: Number(errs[i]) || 0,
      weighted: Math.abs(t.exp) * (Number(errs[i]) || 0),
    }));
    const worst = contribs.reduce((s, c) => s + c.weighted, 0);
    const quad = Math.sqrt(contribs.reduce((s, c) => s + c.weighted * c.weighted, 0));
    return { f, contribs, worst, quad };
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900;
    const h = this.stage.height || 540;

    if (this.params.mode === 'error') {
      const es = this._errorStats();
      ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 16px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`${es.f.label}  ·  Worst-Case = ${es.worst.toFixed(2)}%  ·  Quadrature = ${es.quad.toFixed(2)}%`, w / 2, 54);
      const bx = 90, bw = w - 180, by = h * 0.42;
      const colors = ['#38bdf8', '#34d399', '#f43f5e', '#fbbf24'];
      let cursor = bx;
      es.contribs.forEach((c, i) => {
        const segW = (c.weighted / Math.max(0.1, es.worst)) * bw;
        ctx.fillStyle = colors[i % colors.length];
        ctx.fillRect(cursor, by, segW, 56);
        if (segW > 46) {
          ctx.fillStyle = '#0f172a'; ctx.font = 'bold 11px ui-monospace, monospace';
          ctx.fillText(`${c.sym}:${c.weighted.toFixed(1)}%`, cursor + segW / 2, by + 32);
        }
        cursor += segW;
      });
      this.stage.endFrame();
      return;
    }

    const isScrew = this.params.tool === 'screw';
    const raw = Number(this.params.trueValCm) + Number(this.params.zeroErrorCm);
    const lc = isScrew ? 0.001 : 0.01;
    const msr = isScrew ? Math.floor(raw * 20) / 20 : Math.floor(raw * 10) / 10;
    const vsr = Math.round((raw - msr) / lc);
    const corrected = raw - Number(this.params.zeroErrorCm);

    ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 16px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(isScrew ? 'MICROMETER SCREW GAUGE (LC = 0.001 cm)' : 'VERNIER CALLIPERS (LC = 0.01 cm)', w / 2, 52);

    // Main Scale
    const x0 = 60, sw = w - 120, sy = h * 0.44;
    ctx.fillStyle = '#1e293b'; ctx.fillRect(x0, sy - 26, sw, 52);
    ctx.strokeStyle = '#cbd5e1';
    for (let i = 0; i <= 45; i++) {
      const mx = x0 + (i / 45) * sw;
      ctx.beginPath(); ctx.moveTo(mx, sy - 26); ctx.lineTo(mx, sy - (i % 5 === 0 ? 4 : 14)); ctx.stroke();
    }
    const px = x0 + (Math.min(4.5, raw) / 4.5) * sw;
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(px - 2, sy - 44, 4, 88);

    // 3x Magnifying Loupe
    ctx.fillStyle = 'rgba(15,23,42,0.92)'; ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(w / 2, h * 0.72, 68, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 11px ui-monospace, monospace';
    ctx.fillText('3× LOUPE', w / 2, h * 0.72 - 34);
    ctx.fillStyle = '#34d399'; ctx.font = 'bold 13px ui-monospace, monospace';
    ctx.fillText(`VSR = ${vsr}`, w / 2, h * 0.72 + 4);
    ctx.fillStyle = '#e2e8f0'; ctx.font = '12px ui-monospace, monospace';
    ctx.fillText(this.params.testMe ? 'HIDDEN (Test Me)' : `${corrected.toFixed(isScrew ? 3 : 2)} cm`, w / 2, h * 0.72 + 28);
    this.stage.endFrame();
  },

  getTelemetry() {
    if (this.params.mode === 'error') {
      const es = this._errorStats();
      return { metrics: [
        { label: 'Worst-Case %', value: `${es.worst.toFixed(2)}%`, color: 'text-rose-400' },
        { label: 'Quadrature %', value: `${es.quad.toFixed(2)}%`, color: 'text-emerald-400' },
        { label: 'Top Term', value: es.contribs.reduce((a, b) => (b.weighted > a.weighted ? b : a)).sym, color: 'text-amber-400' },
        { label: 'Formula', value: es.f.label.split(' ')[0], color: 'text-sky-400' },
      ], charts: [] };
    }
    const isScrew = this.params.tool === 'screw';
    return { metrics: [
      { label: 'True Size', value: this.params.testMe ? 'Hidden' : `${Number(this.params.trueValCm).toFixed(isScrew ? 3 : 2)} cm`, color: 'text-emerald-400' },
      { label: 'Zero Error e₀', value: `${Number(this.params.zeroErrorCm).toFixed(isScrew ? 3 : 2)} cm`, color: 'text-rose-400' },
      { label: 'Least Count', value: `${isScrew ? '0.001' : '0.01'} cm`, color: 'text-amber-400' },
      { label: 'Mode', value: this.params.testMe ? 'Quiz Active' : 'Inspect', color: 'text-sky-400' },
    ], charts: [] };
  },

  dispose() {
    this.stage?.dispose();
  },
};
