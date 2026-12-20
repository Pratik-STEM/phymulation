import { ViewportCanvas2D } from '../core/threeHelpers.js';
import { drawLivePlot } from '../utils/livePlotter.js';

export const jeeThermoAdvancedModule = {
  id: 'jee-thermo-advanced',
  title: 'Polytropic Heat Flip & P–V↔V–T↔P–T [Main+Adv]',
  category: 'Thermodynamics & Stat Mech',
  tags: ['JEE Main', 'JEE Advanced', 'Graph Converter', 'Polytropic', 'Heat Sign Flip'],
  integratorLabel: 'Polytropic Tangent-Adiabat Solver',
  description:
    '[Main + Adv] Bi-directional thermodynamic cycle converter (P–V ↔ V–T ↔ P–T) plus the classic straight-line P = P₀ − αV process automatically finding volume V* where heat dQ flips from absorbed (C > 0) to rejected (C < 0).',
  physicalIntuition:
    'Moving down a straight line on a P–V diagram crosses an adiabat tangentially at V*: above V* the curve is flatter than the adiabat so gas absorbs heat; past V* it plunges steeper so gas rejects heat!',
  derivationSummary:
    'Computes exact heat-reversal volume V* = [(γ)/(γ+1)]·(P₀/α) for straight-line P = P₀ − αV, and polytropic molar heat capacity C = C_V + R/(1 − n).',
  equations: [
    {
      name: 'Polytropic Molar Heat & Straight-Line V*',
      latex: String.raw`C = C_V + \frac{R}{1-n}, \qquad V^* = \frac{\gamma}{\gamma + 1}\,\frac{P_0}{\alpha}`,
      legend: [
        { symbol: 'n', meaning: 'Polytropic index in PV^n = const', units: '—' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Archetype',
      type: 'select',
      default: 'straight',
      onChangeReset: true,
      options: [
        { value: 'straight', label: 'Straight-Line P=P₀−αV Heat Sign Flip' },
        { value: 'convert', label: 'Bi-Directional P–V ↔ V–T ↔ P–T Cycle' },
      ],
    },
    { key: 'gamma', label: 'Gas γ = C_p/C_v', type: 'range', default: 1.4, min: 1.33, max: 1.67, step: 0.01, unit: '' },
    { key: 'polyN', label: 'Polytropic Index n', type: 'range', default: 1.2, min: 0.0, max: 2.5, step: 0.1, unit: '' },
  ],
  presets: [
    { name: 'Monoatomic Straight Line', values: { mode: 'straight', gamma: 1.67 } },
    { name: 'Diatomic Heat Flip V*', values: { mode: 'straight', gamma: 1.4 } },
    { name: 'Cycle P–V ↔ V–T ↔ P–T', values: { mode: 'convert' } },
    { name: 'Negative Heat Cap (1<n<γ)', values: { mode: 'straight', gamma: 1.67, polyN: 1.3 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.reset();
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
    const gam = Number(this.params.gamma) || 1.4;

    if (this.params.mode === 'convert') {
      const pv = [{ x: 1, y: 2 }, { x: 1, y: 6 }, { x: 3, y: 6 }, { x: 3, y: 2 }, { x: 1, y: 2 }];
      const vt = pv.map((p) => ({ x: p.x, y: p.x * p.y }));
      const pt = pv.map((p) => ({ x: p.x * p.y, y: p.y }));
      const u = (this.simTime * 0.32) % 1;
      const seg = Math.min(3, Math.floor(u * 4));
      const f = u * 4 - seg;
      const lerpPt = (arr) => ({
        x: arr[seg].x + (arr[seg + 1].x - arr[seg].x) * f,
        y: arr[seg].y + (arr[seg + 1].y - arr[seg].y) * f,
      });
      const mPV = lerpPt(pv), mVT = lerpPt(vt), mPT = lerpPt(pt);
      const labels = ['A→B Isochoric Heating', 'B→C Isobaric Expansion', 'C→D Isochoric Cooling', 'D→A Isobaric Compression'];
      const gw = (w - 92) / 3;
      drawLivePlot(ctx, { x: 28, y: 76, w: gw, h: h - 130 }, {
        title: 'P–V Plane', xLabel: 'V', yLabel: 'P',
        data: pv, xMin: 0, xMax: 4, yMin: 0, yMax: 8, color: '#38bdf8',
        marker: { ...mPV, color: '#f43f5e' },
      });
      drawLivePlot(ctx, { x: 46 + gw, y: 76, w: gw, h: h - 130 }, {
        title: 'V–T Plane', xLabel: 'V', yLabel: 'T',
        data: vt, xMin: 0, xMax: 4, yMin: 0, yMax: 22, color: '#34d399',
        marker: { ...mVT, color: '#f43f5e' },
      });
      drawLivePlot(ctx, { x: 64 + gw * 2, y: 76, w: gw, h: h - 130 }, {
        title: 'P–T Plane', xLabel: 'T', yLabel: 'P',
        data: pt, xMin: 0, xMax: 22, yMin: 0, yMax: 8, color: '#fbbf24',
        marker: { ...mPT, color: '#f43f5e' },
      });
      ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 14px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`Synced Cycle Tracer: ${labels[seg]}  (P=${mPV.y.toFixed(1)}, V=${mPV.x.toFixed(1)}, T=${mVT.y.toFixed(1)})`, w / 2, 42);
      this.stage.endFrame();
      return;
    }

    // Animated Straight-Line P = 10 - V with Tangent Adiabat + Live Piston
    const vStar = (gam / (gam + 1)) * 10;
    const pStar = 10 - vStar;
    const u = 0.5 - 0.5 * Math.cos(this.simTime * 0.7);
    const vCur = 1.0 + u * 8.0;
    const pCur = 10 - vCur;
    const absorbing = vCur < vStar;

    const pts = [];
    const adiabat = [];
    for (let v = 0.8; v <= 9.5; v += 0.2) {
      pts.push({ x: v, y: 10 - v });
      const pa = pStar * Math.pow(vStar / v, gam);
      if (pa <= 10.5) adiabat.push({ x: v, y: pa });
    }
    const pw = w * 0.64;
    drawLivePlot(ctx, { x: 38, y: 74, w: pw, h: h - 118 }, {
      title: `P = 10 − V  ·  Tangent Adiabat at V* = ${vStar.toFixed(2)} (${absorbing ? 'dQ > 0 Absorbing' : 'dQ < 0 Rejecting'})`,
      xLabel: 'Volume V', yLabel: 'P',
      data: pts, xMin: 0, xMax: 10, yMin: 0, yMax: 10.5,
      color: absorbing ? '#34d399' : '#f43f5e',
      secondarySeries: [{ data: adiabat, color: 'rgba(56,189,248,0.75)' }],
      marker: { x: vCur, y: pCur, color: absorbing ? '#34d399' : '#f43f5e' },
    });

    // Live piston cylinder on right
    const cx = w * 0.84, cylBot = h - 78, cylTop = 108, cylW = 94;
    const gasH = (vCur / 10) * (cylBot - cylTop - 24);
    ctx.fillStyle = absorbing ? 'rgba(52,211,153,0.28)' : 'rgba(244,63,94,0.28)';
    ctx.fillRect(cx - cylW / 2, cylBot - gasH, cylW, gasH);
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - cylW / 2, cylTop); ctx.lineTo(cx - cylW / 2, cylBot); ctx.lineTo(cx + cylW / 2, cylBot); ctx.lineTo(cx + cylW / 2, cylTop); ctx.stroke();
    ctx.fillStyle = '#94a3b8'; ctx.fillRect(cx - cylW / 2 + 2, cylBot - gasH - 12, cylW - 4, 12);

    // Gas particles bouncing inside piston
    for (let i = 0; i < 16; i++) {
      const px = cx - cylW * 0.38 + ((Math.sin(this.simTime * (1.8 + i * 0.25) + i * 1.7) * 0.5 + 0.5) * cylW * 0.76);
      const py = cylBot - 6 - ((Math.cos(this.simTime * (2.1 + i * 0.2) + i * 2.3) * 0.5 + 0.5) * Math.max(8, gasH - 14));
      ctx.fillStyle = absorbing ? '#34d399' : '#fb7185';
      ctx.beginPath(); ctx.arc(px, py, 2.8, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = absorbing ? '#34d399' : '#f43f5e';
    ctx.font = 'bold 12px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(absorbing ? 'dQ > 0 (IN)' : 'dQ < 0 (OUT)', cx, cylBot + 24);
    ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 13.5px ui-monospace, monospace';
    ctx.fillText(`V = ${vCur.toFixed(2)}  ·  V* = ${vStar.toFixed(2)}  ·  Blue curve = tangent adiabat`, w / 2, 40);
    this.stage.endFrame();
  },

  getTelemetry() {
    const gam = Number(this.params.gamma) || 1.4;
    const n = Number(this.params.polyN) || 1.2;
    const Cv = 1 / (gam - 1);
    const C = Math.abs(1 - n) < 0.01 ? Infinity : Cv + 1 / (1 - n);
    return {
      metrics: [
        { label: 'Flip Vol V*', value: `${((gam / (gam + 1)) * 10).toFixed(2)}`, color: 'text-emerald-400' },
        { label: 'Polytropic C', value: Number.isFinite(C) ? `${C.toFixed(2)} R` : '∞', color: C < 0 ? 'text-rose-400' : 'text-amber-400' },
        { label: 'Gamma γ', value: `${gam.toFixed(2)}`, color: 'text-sky-400' },
        { label: 'Index n', value: `${n.toFixed(1)}`, color: 'text-cyan-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
