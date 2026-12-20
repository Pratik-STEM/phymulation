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
    this.simTime = 0;
    this.displayRaw = Number(this.params.trueValCm) + Number(this.params.zeroErrorCm);
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.reset();
  },

  reset() {
    this.simTime = 0;
    this.displayRaw = Math.max(0.05, Number(this.params.trueValCm) + Number(this.params.zeroErrorCm));
    this._render2D();
  },

  step(dt) {
    const cDt = Math.min(dt, 0.05);
    this.simTime += cDt;
    const targetRaw = Math.max(0.05, Number(this.params.trueValCm) + Number(this.params.zeroErrorCm));
    // Smoothly glide jaws/thimble toward target reading
    this.displayRaw += (targetRaw - this.displayRaw) * Math.min(1, cDt * 7);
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
      ctx.fillText(`${es.f.label} · Worst-Case = ${es.worst.toFixed(2)}% · RMS = ${es.quad.toFixed(2)}%`, w / 2, 48);

      const bx = 76, bw = w - 152, by = h * 0.25;
      const colors = ['#38bdf8', '#34d399', '#f43f5e', '#fbbf24'];
      const pulse = 1 + Math.sin(this.simTime * 3) * 0.015;
      let cursor = bx;

      ctx.fillStyle = '#94a3b8'; ctx.font = '11px ui-monospace, monospace'; ctx.textAlign = 'left';
      ctx.fillText('Stacked Worst-Case Sensitivity Breakdown:', bx, by - 10);
      es.contribs.forEach((c, i) => {
        const segW = (c.weighted / Math.max(0.1, es.worst)) * bw;
        ctx.fillStyle = colors[i % colors.length];
        ctx.beginPath(); ctx.roundRect(cursor + 1, by, Math.max(2, segW - 2), 46, 5); ctx.fill();
        if (segW > 52) {
          ctx.fillStyle = '#0f172a'; ctx.font = 'bold 11px ui-monospace, monospace'; ctx.textAlign = 'center';
          ctx.fillText(`${c.sym}: ${c.weighted.toFixed(1)}%`, cursor + segW / 2, by + 27);
        }
        cursor += segW;
      });

      // Live Monte-Carlo uncertainty distribution strip
      const gy = h * 0.56, gh = h * 0.26;
      ctx.fillStyle = 'rgba(15,23,42,0.72)'; ctx.strokeStyle = 'rgba(148,163,184,0.22)';
      ctx.beginPath(); ctx.roundRect(bx, gy, bw, gh, 8); ctx.fill(); ctx.stroke();
      const maxX = Math.max(10, es.worst * 1.4);
      const midX = bx + bw / 2;
      const sigmaPx = (es.quad / maxX) * (bw / 2);
      const worstPx = (es.worst / maxX) * (bw / 2);
      ctx.strokeStyle = '#34d399'; ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i <= 100; i++) {
        const u = i / 100;
        const px = bx + u * bw;
        const dx = (px - midX) / Math.max(8, sigmaPx);
        const py = gy + gh - 18 - Math.exp(-0.5 * dx * dx) * (gh - 42) * pulse;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      // Worst-case bracket lines
      ctx.strokeStyle = '#f43f5e'; ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(midX - worstPx, gy + 18); ctx.lineTo(midX - worstPx, gy + gh - 14);
      ctx.moveTo(midX + worstPx, gy + 18); ctx.lineTo(midX + worstPx, gy + gh - 14);
      ctx.stroke(); ctx.setLineDash([]);
      // Animated sample probe dots jittering inside RMS envelope
      for (let i = 0; i < 6; i++) {
        const off = Math.sin(this.simTime * (1.7 + i * 0.45) + i * 2.1) * sigmaPx * 1.3;
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.arc(midX + off, gy + gh - 14, 3.2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#cbd5e1'; ctx.font = '10px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`Green: RMS ±${es.quad.toFixed(2)}%   ·   Red Dashed: Worst-Case ±${es.worst.toFixed(2)}%`, midX, gy + gh + 16);
      this.stage.endFrame();
      return;
    }

    const isScrew = this.params.tool === 'screw';
    const raw = Number(this.params.trueValCm) + Number(this.params.zeroErrorCm);
    const animRaw = this.displayRaw;
    const lc = isScrew ? 0.001 : 0.01;
    const msr = isScrew ? Math.floor(raw * 20) / 20 : Math.floor(raw * 10) / 10;
    const vsr = Math.max(0, Math.round((raw - msr) / lc));
    const corrected = raw - Number(this.params.zeroErrorCm);

    ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 15px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(isScrew ? 'MICROMETER SCREW GAUGE (LC = 0.001 cm)' : 'VERNIER CALLIPERS (LC = 0.01 cm)', w / 2, 42);

    const x0 = 64, sw = w - 128, sy = h * 0.34;
    const maxScale = isScrew ? 2.5 : 4.5;
    const px = x0 + (Math.min(maxScale, Math.max(0, animRaw)) / maxScale) * sw;

    // Metallic Main Scale Beam
    const beamG = ctx.createLinearGradient(0, sy - 26, 0, sy + 26);
    beamG.addColorStop(0, '#334155'); beamG.addColorStop(0.5, '#1e293b'); beamG.addColorStop(1, '#0f172a');
    ctx.fillStyle = beamG; ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(x0, sy - 26, sw, 52, 4); ctx.fill(); ctx.stroke();

    // Main scale ticks
    const numTicks = isScrew ? 50 : 45;
    ctx.strokeStyle = '#cbd5e1'; ctx.fillStyle = '#94a3b8'; ctx.font = '10px ui-monospace, monospace'; ctx.textAlign = 'center';
    for (let i = 0; i <= numTicks; i++) {
      const mx = x0 + (i / numTicks) * sw;
      const major = i % (isScrew ? 10 : 10) === 0;
      const half = i % 5 === 0;
      ctx.lineWidth = major ? 1.8 : 1;
      ctx.beginPath(); ctx.moveTo(mx, sy - 26); ctx.lineTo(mx, sy - (major ? 2 : half ? 9 : 16)); ctx.stroke();
      if (major) ctx.fillText(isScrew ? (i * 0.5).toFixed(0) : (i / 10).toFixed(0), mx, sy + 16);
    }

    // Fixed jaw + clamped spherical/wire specimen + sliding jaw
    ctx.fillStyle = '#475569';
    ctx.beginPath(); ctx.roundRect(x0 - 16, sy - 26, 18, 126, 3); ctx.fill();
    const objR = Math.max(6, (px - x0) / 2);
    const og = ctx.createRadialGradient(x0 + objR - objR * 0.25, sy + 64 - objR * 0.25, 2, x0 + objR, sy + 64, Math.max(12, objR));
    og.addColorStop(0, '#fde047'); og.addColorStop(0.65, '#d97706'); og.addColorStop(1, '#78350f');
    ctx.fillStyle = og;
    ctx.beginPath(); ctx.arc(x0 + objR, sy + 64, Math.min(34, objR), 0, Math.PI * 2); ctx.fill();

    // Sliding Vernier / Thimble carriage
    ctx.fillStyle = 'rgba(56,189,248,0.22)'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(px, sy - 34, isScrew ? 88 : 112, 68, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#64748b'; ctx.fillRect(px, sy + 26, 12, 74);

    // 3x Magnifying Loupe showing coinciding divisions
    const lx = w / 2, ly = h * 0.74, lr = Math.min(82, h * 0.16);
    ctx.save();
    ctx.fillStyle = '#0b1220'; ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(lx, ly, lr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(lx, ly, lr - 3, 0, Math.PI * 2); ctx.clip();

    const sweep = Math.sin(this.simTime * 2.5) * 0.5;
    if (!isScrew) {
      // Top main scale ticks vs bottom 10 Vernier ticks; coinciding index highlighted!
      for (let i = 0; i <= 10; i++) {
        const tx = lx - lr * 0.72 + (i / 10) * lr * 1.44;
        const match = i === (vsr % 11);
        ctx.strokeStyle = match ? '#34d399' : '#cbd5e1';
        ctx.lineWidth = match ? 2.6 : 1.2;
        ctx.beginPath(); ctx.moveTo(tx, ly - 24); ctx.lineTo(tx, ly - 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(tx + (i - vsr) * 1.2 + sweep * 0.4, ly + 2); ctx.lineTo(tx + (i - vsr) * 1.2 + sweep * 0.4, ly + 22); ctx.stroke();
      }
    } else {
      // Rotating circular thimble drum ticks
      const drumOffset = ((vsr + sweep * 0.3) % 50) * 8;
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(lx - lr, ly); ctx.lineTo(lx + lr, ly); ctx.stroke();
      for (let i = -4; i <= 4; i++) {
        const tick = (vsr + i + 50) % 50;
        const ty = ly + i * 14;
        ctx.strokeStyle = i === 0 ? '#34d399' : '#94a3b8';
        ctx.lineWidth = i === 0 ? 2.6 : 1.2;
        ctx.beginPath(); ctx.moveTo(lx + 4, ty); ctx.lineTo(lx + (tick % 5 === 0 ? 32 : 20), ty); ctx.stroke();
        if (tick % 5 === 0) {
          ctx.fillStyle = i === 0 ? '#34d399' : '#cbd5e1';
          ctx.font = 'bold 10px ui-monospace, monospace'; ctx.textAlign = 'left';
          ctx.fillText(String(tick), lx + 36, ty + 3);
        }
      }
      ctx.fillStyle = '#94a3b8'; ctx.font = '9px ui-monospace, monospace'; ctx.textAlign = 'right';
      ctx.fillText(`ref ${drumOffset.toFixed(0)}`, lx - 8, ly - 8);
    }
    ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 10px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText('3× LOUPE', lx, ly - lr + 18);
    ctx.fillStyle = '#34d399'; ctx.font = 'bold 11px ui-monospace, monospace';
    ctx.fillText(`Coinciding VSR = ${vsr}`, lx, ly + lr - 26);
    ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 12px ui-monospace, monospace';
    ctx.fillText(this.params.testMe ? 'HIDDEN (Test Me)' : `${corrected.toFixed(isScrew ? 3 : 2)} cm`, lx, ly + lr - 10);
    ctx.restore();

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
