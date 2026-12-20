import * as THREE from 'three';
import { ViewportCanvas2D } from '../core/threeHelpers.js';
import { drawLivePlot } from '../core/livePlotter.js';

function waterDensity(T) {
  return 999.97 - 0.0085 * Math.pow(T - 4.0, 2) * (1 - 0.006 * (T - 4.0));
}

export const class9ThermalExpansionModule = {
  id: 'class9-thermal-expansion',
  title: 'Heat & Anomalous Expansion of Water',
  category: 'Thermodynamics & Stat Mech',
  tags: ['Class 9', 'ICSE', 'Thermal Expansion', 'Bimetallic Strip', 'Anomalous Water', 'Frozen Lake'],
  integratorLabel: 'Analytical Thermal Fit ρ(T)',
  description:
    'Bend a Bimetallic Strip (α₁ ≠ α₂), test a Ball-and-Ring thermal gauge, and explore the Frozen Lake Simulator demonstrating water’s anomalous density peak at 4 °C that keeps aquatic life alive beneath surface ice.',
  physicalIntuition:
    'Most metals expand uniformly when heated (ΔL = L₀αΔT), so bonding brass to steel forces the strip to bend toward the lower-α side. Water breaks the rule between 0 °C and 4 °C—it expands as it cools toward freezing, floating 0 °C ice on top while dense 4 °C liquid shelters fish below.',
  derivationSummary:
    'Computes linear thermal expansion ΔL/L₀ = αΔT, bimetallic curvature κ ∝ (α₂ − α₁)ΔT, and water’s density peak ρ(T) ≈ 999.97 − 0.0085(T − 4)² kg/m³ driving stratified lake overturning.',
  equations: [
    {
      name: 'Linear Thermal Expansion & Water Peak Density',
      latex: String.raw`\Delta L = L_0\,\alpha\,\Delta T, \qquad \rho_{\text{water}}(T) \text{ peaks at } T = 4^\circ\text{C}`,
      legend: [
        { symbol: String.raw`\alpha`, meaning: 'Coefficient of linear thermal expansion', units: 'K⁻¹' },
        { symbol: String.raw`\rho(4^\circ\text{C})`, meaning: 'Maximum density of liquid water (~1000 kg/m³)', units: 'kg/m³' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Experiment Mode',
      type: 'select',
      default: 'lake',
      options: [
        { value: 'lake', label: 'Frozen Lake (Anomalous Expansion 0–10°C)' },
        { value: 'bimetallic', label: 'Bimetallic Strip Bending (α₁ ≠ α₂)' },
        { value: 'ring', label: 'Ball-and-Ring Expansion Gauge' },
      ],
    },
    { key: 'surfaceTempC', label: 'Air / Surface Temp T', type: 'range', default: -2, min: -10, max: 12, step: 0.5, unit: '°C', group: 'lake' },
    { key: 'heatDeltaC', label: 'Temperature Change ΔT', type: 'range', default: 120, min: -60, max: 220, step: 10, unit: '°C' },
  ],
  presets: [
    { name: 'Winter Frozen Lake (-2°C)', values: { mode: 'lake', surfaceTempC: -2 } },
    { name: 'Spring Mixing (4°C Peak)', values: { mode: 'lake', surfaceTempC: 4 } },
    { name: 'Hot Brass-Steel Strip', values: { mode: 'bimetallic', heatDeltaC: 180 } },
    { name: 'Heated Ball Stuck in Ring', values: { mode: 'ring', heatDeltaC: 200 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.simTime = 0;
    this.animDelta = Number(this.params.heatDeltaC) || 120;
    this.rhoCurve = [];
    for (let t = 0; t <= 10; t += 0.25) {
      this.rhoCurve.push({ x: t, y: waterDensity(t) });
    }
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.reset();
  },

  reset() {
    this.simTime = 0;
    this.animDelta = 0;
    this._render2D();
  },

  step(dt) {
    const cDt = Math.min(dt, 0.05);
    this.simTime += cDt;
    const tgt = Number(this.params.heatDeltaC) || 0;
    this.animDelta += (tgt - this.animDelta) * Math.min(1, cDt * 4.5);
    this._render2D();
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900;
    const h = this.stage.height || 540;

    if (this.params.mode === 'bimetallic') {
      const dT = this.animDelta;
      const shimmer = Math.sin(this.simTime * 5) * (Math.abs(dT) > 20 ? 3.5 : 0.5);
      const bend = dT * 0.45 + shimmer;
      const x0 = w * 0.2, y0 = h * 0.5, len = Math.min(380, w * 0.5);

      // Flame/ice source below strip
      if (dT > 15) {
        const flH = 26 + Math.sin(this.simTime * 11) * 7;
        ctx.fillStyle = 'rgba(249,115,22,0.75)';
        ctx.beginPath(); ctx.ellipse(x0 + len * 0.48, y0 + 78, 18, flH, 0, 0, Math.PI * 2); ctx.fill();
      } else if (dT < -10) {
        ctx.fillStyle = 'rgba(56,189,248,0.65)';
        ctx.fillRect(x0 + len * 0.42, y0 + 68, 46, 22);
      }

      ctx.fillStyle = '#475569'; ctx.fillRect(x0 - 18, y0 - 32, 20, 64);
      ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 14;
      ctx.beginPath(); ctx.moveTo(x0, y0 - 7); ctx.quadraticCurveTo(x0 + len * 0.55, y0 - 7, x0 + len, y0 - 7 + bend); ctx.stroke();
      ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 14;
      ctx.beginPath(); ctx.moveTo(x0, y0 + 7); ctx.quadraticCurveTo(x0 + len * 0.55, y0 + 7, x0 + len, y0 + 7 + bend); ctx.stroke();

      ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 16px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`Brass (α=19×10⁻⁶) + Steel (α=11×10⁻⁶) · ΔT = ${Number(this.params.heatDeltaC).toFixed(0)}°C`, w / 2, 72);
      ctx.fillStyle = '#38bdf8'; ctx.font = '13px ui-monospace, monospace';
      ctx.fillText(dT >= 0 ? 'Brass expands more → strip bends DOWN toward steel' : 'Cooling shrinks brass more → bends UP', w / 2, h - 48);
      this.stage.endFrame();
      return;
    }

    if (this.params.mode === 'ring') {
      const dT = this.animDelta;
      const ringR = 56;
      const ballR = Math.max(36, 51 + dT * 0.055);
      const fits = ballR < ringR - 0.5;
      const bob = fits ? Math.sin(this.simTime * 2.6) * 28 : Math.sin(this.simTime * 9) * 1.6;
      const cx = w / 2, cy = h * 0.5;

      ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 11;
      ctx.beginPath(); ctx.arc(cx, cy, ringR, 0, Math.PI * 2); ctx.stroke();
      const bg = ctx.createRadialGradient(cx - 14, cy + bob - 14, 6, cx, cy + bob, ballR);
      bg.addColorStop(0, dT > 80 ? '#fde047' : '#fbbf24');
      bg.addColorStop(1, dT > 80 ? '#e11d48' : '#b45309');
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.arc(cx, cy + bob, ballR, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = fits ? '#34d399' : '#f43f5e';
      ctx.font = 'bold 17px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(fits ? 'PASSES THROUGH RING! (Room T / Cooled)' : 'STUCK ON RING! (Thermal Expansion Δr > Gap)', cx, 78);
      this.stage.endFrame();
      return;
    }

    // Frozen Lake with swimming fish, convection currents & live ρ(T) marker
    const tAir = Number(this.params.surfaceTempC);
    const lx = 36, ly = 60, lw = w * 0.46 - 40, lh = h - 102;
    const layers = tAir <= 0
      ? [
          { lbl: '0°C Ice Crust (Floats)', col: 'rgba(224,242,254,0.88)', txt: '#0f172a' },
          { lbl: '1°C Surface Water', col: 'rgba(125,211,252,0.55)', txt: '#f8fafc' },
          { lbl: '2°C Layer', col: 'rgba(56,189,248,0.55)', txt: '#f8fafc' },
          { lbl: '3°C Layer', col: 'rgba(14,165,233,0.6)', txt: '#f8fafc' },
          { lbl: '4°C Densest Water (Fish Safe!)', col: 'rgba(30,64,175,0.88)', txt: '#fde047' },
        ]
      : [
          { lbl: `${tAir.toFixed(1)}°C Warm Surface`, col: 'rgba(249,115,22,0.45)', txt: '#fff' },
          { lbl: 'Convection Mixing', col: 'rgba(56,189,248,0.45)', txt: '#fff' },
          { lbl: 'Convection Mixing', col: 'rgba(14,165,233,0.52)', txt: '#fff' },
          { lbl: '4°C Bottom Water', col: 'rgba(30,64,175,0.82)', txt: '#fde047' },
        ];
    const lH = lh / layers.length;
    layers.forEach((lay, i) => {
      ctx.fillStyle = lay.col;
      ctx.fillRect(lx, ly + i * lH, lw, lH);
      ctx.fillStyle = lay.txt; ctx.font = 'bold 11px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(lay.lbl, lx + lw / 2, ly + i * lH + lH / 2 + 4);
    });

    // Swimming fish inside the 4°C bottom layer!
    const fy = ly + lh - lH * 0.42 + Math.sin(this.simTime * 2.4) * 5;
    const fx = lx + 40 + ((this.simTime * 42) % Math.max(80, lw - 80));
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath(); ctx.ellipse(fx, fy, 12, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(fx - 10, fy); ctx.lineTo(fx - 19, fy - 6); ctx.lineTo(fx - 19, fy + 6); ctx.closePath(); ctx.fill();

    // Gentle snow flakes when freezing, convection dots when warm
    for (let i = 0; i < 8; i++) {
      if (tAir <= 0) {
        const sx = lx + ((i * 47 + this.simTime * 16) % lw);
        const sy = 14 + ((i * 19 + this.simTime * 24) % (ly - 14));
        ctx.fillStyle = '#e0f2fe'; ctx.beginPath(); ctx.arc(sx, sy, 2.5, 0, Math.PI * 2); ctx.fill();
      } else {
        const ang = this.simTime * 1.6 + i * 0.78;
        ctx.fillStyle = 'rgba(254,240,138,0.65)';
        ctx.beginPath(); ctx.arc(lx + lw / 2 + Math.cos(ang) * lw * 0.28, ly + lh * 0.5 + Math.sin(ang) * lh * 0.22, 3, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.strokeStyle = '#cbd5e1'; ctx.strokeRect(lx, ly, lw, lh);

    const tClamped = Math.max(0, Math.min(10, tAir));
    drawLivePlot(ctx, { x: w * 0.5, y: 60, w: w * 0.46, h: h - 102 }, {
      title: `Water Density ρ(T) — Peak at 4°C (999.97 kg/m³)`,
      xLabel: 'T (°C)',
      yLabel: 'kg/m³',
      data: this.rhoCurve,
      marker: { x: tClamped, y: waterDensity(tClamped), color: '#fde047', label: `${tClamped.toFixed(1)}°C` },
      xMin: 0, xMax: 10, yMin: 999.5, yMax: 1000.06,
      color: '#38bdf8',
      zeroLine: false,
      shadeToZero: false,
    });
    this.stage.endFrame();
  },

  getTelemetry() {
    const tAir = Number(this.params.surfaceTempC);
    const rhoSurf = waterDensity(Math.max(0, tAir));
    return {
      metrics: [
        { label: 'Surface Air T', value: `${tAir.toFixed(1)} °C`, color: tAir <= 0 ? 'text-cyan-400' : 'text-amber-400' },
        { label: 'ρ(Surface)', value: `${rhoSurf.toFixed(2)} kg/m³`, color: 'text-sky-400' },
        { label: 'Lake Bottom T', value: '4.0 °C (Peak ρ)', color: 'text-emerald-400' },
        { label: 'Ice Layer', value: tAir <= 0 ? 'Frozen Top' : 'Open Water', color: tAir <= 0 ? 'text-cyan-400' : 'text-slate-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
