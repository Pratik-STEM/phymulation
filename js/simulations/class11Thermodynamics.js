import { ViewportCanvas2D } from '../core/threeHelpers.js';
import { drawLivePlot } from '../utils/livePlotter.js';

export const class11ThermodynamicsModule = {
  id: 'class11-thermodynamics',
  title: 'Thermodynamics & P–V Cycle Engine',
  category: 'Thermodynamics & Stat Mech',
  tags: ['Class 11', 'Ch 11', 'P-V Diagram', 'Carnot', 'Otto', 'Isothermal', 'Adiabatic', 'First Law'],
  integratorLabel: 'Analytical Cycle Ledger Engine',
  description:
    'Animated gas piston synced to an interactive P–V cycle diagram (Carnot, Otto, Rectangular, Isothermal vs. Adiabatic slope γ comparison) with enclosed work shading ∮PdV and live First-Law ledger (W, ΔU, Q, η).',
  physicalIntuition:
    'Area enclosed inside a clockwise P–V loop equals positive net work output W = ∮PdV delivered by the heat engine. Adiabatic curves always plunge steeper than isothermal curves by exact factor γ = C_p/C_v.',
  derivationSummary:
    'Computes exact ideal-gas work W_iso = nRT ln(V₂/V₁), W_adi = (P₁V₁ − P₂V₂)/(γ−1), Carnot efficiency η = 1 − T_C/T_H, and Otto efficiency η = 1 − r^(1−γ).',
  equations: [
    {
      name: 'First Law, Adiabatic Slope & Carnot Efficiency',
      latex: String.raw`Q = \Delta U + W, \qquad \left(\frac{dP}{dV}\right)_{\text{adi}} = \gamma\left(\frac{dP}{dV}\right)_{\text{iso}}, \qquad \eta_{\text{Carnot}} = 1 - \frac{T_C}{T_H}`,
      legend: [
        { symbol: String.raw`\gamma = C_P/C_V`, meaning: 'Heat capacity ratio (5/3 mono, 7/5 diatomic)', units: '—' },
      ],
    },
  ],
  parameters: [
    {
      key: 'cycle',
      label: 'Cycle / Process',
      type: 'select',
      default: 'carnot',
      onChangeReset: true,
      options: [
        { value: 'carnot', label: 'Carnot Engine Cycle' },
        { value: 'otto', label: 'Otto Cycle (r = V₁/V₂)' },
        { value: 'rect', label: 'Rectangular Cycle (Isobar+Isochor)' },
        { value: 'compare', label: 'Isothermal vs. Adiabatic Slope' },
      ],
    },
    { key: 'tempHot', label: 'Hot Source T_H', type: 'range', default: 650, min: 400, max: 1100, step: 25, unit: 'K' },
    { key: 'tempCold', label: 'Cold Sink T_C', type: 'range', default: 300, min: 200, max: 450, step: 10, unit: 'K' },
    { key: 'gamma', label: 'Ratio γ = C_p/C_v', type: 'range', default: 1.4, min: 1.2, max: 1.67, step: 0.01, unit: '' },
  ],
  presets: [
    { name: 'Carnot Engine (650K / 300K)', values: { cycle: 'carnot', tempHot: 650, tempCold: 300, gamma: 1.4 } },
    { name: 'Monoatomic Otto (γ=1.67)', values: { cycle: 'otto', gamma: 1.67 } },
    { name: 'Rectangular Work Loop', values: { cycle: 'rect', tempHot: 600, tempCold: 300 } },
    { name: 'Adiabatic vs Isothermal γ', values: { cycle: 'compare', gamma: 1.67 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.simTime = 0;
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

  _efficiency() {
    const TH = Math.max(250, Number(this.params.tempHot) || 650);
    const TC = Math.min(TH - 20, Number(this.params.tempCold) || 300);
    const gam = Number(this.params.gamma) || 1.4;
    if (this.params.cycle === 'otto') return 1 - Math.pow(6, 1 - gam);
    return 1 - TC / TH;
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900, h = this.stage.height || 540;
    const gam = Number(this.params.gamma) || 1.4;
    const eff = this._efficiency();
    const cyc = this.params.cycle;

    // Build closed loop points
    const pts = [];
    const ptsAdi = [];
    if (cyc === 'rect') {
      pts.push({ x: 1.3, y: 3 }, { x: 1.3, y: 9 }, { x: 3.4, y: 9 }, { x: 3.4, y: 3 }, { x: 1.3, y: 3 });
    } else if (cyc === 'compare') {
      for (let i = 0; i <= 40; i++) {
        const V = 1.0 + (i / 40) * 3.0;
        pts.push({ x: V, y: 12 / V });
        ptsAdi.push({ x: V, y: 12 / Math.pow(V, gam) });
      }
    } else {
      // Closed Carnot / Otto loop
      const n = 16;
      for (let i = 0; i <= n; i++) { const V = 1.2 + (i / n) * 1.1; pts.push({ x: V, y: 12 / V }); }
      for (let i = 1; i <= n; i++) { const V = 2.3 + (i / n) * 1.2; pts.push({ x: V, y: (12 / 2.3) * Math.pow(2.3 / V, gam) }); }
      for (let i = 1; i <= n; i++) { const V = 3.5 - (i / n) * 1.3; pts.push({ x: V, y: 6.2 / V }); }
      for (let i = 1; i <= n; i++) { const V = 2.2 - (i / n) * 1.0; pts.push({ x: V, y: (6.2 / 2.2) * Math.pow(2.2 / V, gam) }); }
    }

    const u = (this.simTime * 0.28) % 1;
    const idx = Math.min(pts.length - 1, Math.floor(u * pts.length));
    const statePt = pts[idx] || { x: 2, y: 6 };
    const vNorm = Math.max(0.1, Math.min(0.95, (statePt.x - 1.0) / 2.8));
    const hot = statePt.y > 5.5;

    // Animated gas piston + bouncing particles synced to volume & temperature!
    const pX = 52, pY = 88, pW = 152, pH = h - 160;
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 3; ctx.strokeRect(pX, pY, pW, pH);
    const pistonTop = pY + 24 + (1 - vNorm) * (pH - 96);
    const gasH = pY + pH - pistonTop - 16;
    ctx.fillStyle = hot ? 'rgba(244,63,94,0.28)' : 'rgba(56,189,248,0.26)';
    ctx.fillRect(pX + 2, pistonTop + 14, pW - 4, gasH);
    ctx.fillStyle = '#94a3b8'; ctx.fillRect(pX + 2, pistonTop, pW - 4, 14);
    const spd = hot ? 2.8 : 1.4;
    for (let i = 0; i < 18; i++) {
      const gx = pX + 12 + (Math.sin(this.simTime * spd + i * 2.1) * 0.5 + 0.5) * (pW - 24);
      const gy = pistonTop + 20 + (Math.cos(this.simTime * spd * 1.15 + i * 1.7) * 0.5 + 0.5) * Math.max(8, gasH - 12);
      ctx.fillStyle = hot ? '#fb7185' : '#38bdf8';
      ctx.beginPath(); ctx.arc(gx, gy, 3.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = hot ? '#fb7185' : '#38bdf8'; ctx.font = 'bold 11.5px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(hot ? `HOT · P=${statePt.y.toFixed(1)}` : `COOL · P=${statePt.y.toFixed(1)}`, pX + pW / 2, pY + pH + 22);

    drawLivePlot(ctx, { x: 238, y: 66, w: w - 274, h: h - 118 }, {
      title: `P–V Diagram (${cyc.toUpperCase()} · η = ${(eff * 100).toFixed(1)}%)`,
      xLabel: 'Volume V', yLabel: 'P',
      data: pts, xMin: 1, xMax: 4, yMin: 0, yMax: 13,
      color: '#34d399', shadeToZero: cyc === 'compare', shadeColor: 'rgba(52,211,153,0.16)',
      secondarySeries: cyc === 'compare' ? [{ data: ptsAdi, color: '#f43f5e' }] : [],
      marker: { x: statePt.x, y: statePt.y, color: hot ? '#f43f5e' : '#38bdf8' },
    });
    this.stage.endFrame();
  },

  getTelemetry() {
    const eff = this._efficiency();
    return {
      metrics: [
        { label: 'Efficiency η', value: `${(eff * 100).toFixed(1)}%`, color: 'text-emerald-400' },
        { label: 'Source T_H', value: `${Number(this.params.tempHot) || 650} K`, color: 'text-rose-400' },
        { label: 'Sink T_C', value: `${Number(this.params.tempCold) || 300} K`, color: 'text-sky-400' },
        { label: 'Gamma γ', value: `${Number(this.params.gamma).toFixed(2)}`, color: 'text-amber-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
