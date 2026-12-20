import * as THREE from 'three';
import { ViewportCanvas2D, drawArrow2D } from '../core/threeHelpers.js';
import { drawLivePlot } from '../utils/livePlotter.js';

export const class12MagnetismMatterModule = {
  id: 'class12-magnetism-matter',
  title: 'Magnetism & Matter (Domains & B–H)',
  category: 'Electrodynamics',
  tags: ['Class 12', 'Ch 5', 'Dia Para Ferro', 'Domains', 'Curie Temp', 'Hysteresis B-H'],
  integratorLabel: 'Ising Domain Grid + B–H Loop',
  description:
    'Insert Bismuth (diamagnetic), Aluminum (paramagnetic), or Soft Iron (ferromagnetic) into an external field, align a 2D magnetic domain grid (watching thermal scrambling past Curie Temperature T_C), and compare narrow vs. wide B–H hysteresis loops.',
  physicalIntuition:
    'Diamagnets weakly repel magnetic field lines (χ < 0). Ferromagnets contain microscopic aligned domains that snap parallel to external H—until heating past Curie temperature T_C destroys alignment. Soft iron has tiny hysteresis area (ideal for transformer cores) while steel holds wide retentivity (permanent magnets).',
  derivationSummary:
    'Aligns 2D domain orientations probabilistically via tanh(H / (k_B T)) with Curie cutoff T_C, and traces parametric hysteresis B(H) loops for soft iron vs. permanent steel.',
  equations: [
    {
      name: 'Susceptibility, Curie Law & Dipole Period',
      latex: String.raw`\mu_r = 1 + \chi, \qquad \chi \propto \frac{1}{T} \;(\text{Curie}), \qquad T = 2\pi\sqrt{\frac{I}{mB}}`,
      legend: [
        { symbol: String.raw`\chi`, meaning: 'Magnetic susceptibility (<0 dia, >0 para, ≫1 ferro)', units: '—' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Lab Mode',
      type: 'select',
      default: 'domains',
      options: [
        { value: 'domains', label: 'Microscopic Domain Alignment & Curie T_C' },
        { value: 'hysteresis', label: 'B–H Hysteresis Loop (Iron vs Steel)' },
      ],
    },
    { key: 'extH', label: 'External Field H', type: 'range', default: 0.65, min: -1.0, max: 1.0, step: 0.05, unit: 'u', group: 'domains' },
    { key: 'tempC', label: 'Temperature T (Curie=770°C)', type: 'range', default: 120, min: 20, max: 950, step: 25, unit: '°C', group: 'domains' },
    { key: 'hardMagnet', label: 'Steel (Wide Loop, off=Soft Iron)', type: 'toggle', default: false, group: 'hysteresis' },
  ],
  presets: [
    { name: 'Aligned Ferromagnet', values: { mode: 'domains', extH: 0.85, tempC: 40 } },
    { name: 'Above Curie Temp (Disorder!)', values: { mode: 'domains', extH: 0.5, tempC: 880 } },
    { name: 'Soft Iron Transformer Core', values: { mode: 'hysteresis', hardMagnet: false } },
    { name: 'Hard Steel Permanent Magnet', values: { mode: 'hysteresis', hardMagnet: true } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.simTime = 0;
    this.seeds = Array.from({ length: 64 }, () => Math.random() * Math.PI * 2);
    this.phases = Array.from({ length: 64 }, () => Math.random() * Math.PI * 2);
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.reset();
  },

  reset() {
    this.simTime = 0;
    this._render2D();
  },

  step(dt) {
    this.simTime += Math.min(dt, 0.05);
    this._render2D();
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900;
    const h = this.stage.height || 540;

    if (this.params.mode === 'hysteresis') {
      const hard = Boolean(this.params.hardMagnet);
      const hc = hard ? 0.58 : 0.14;
      const pts = [];
      const refPts = [];
      const otherHc = hard ? 0.14 : 0.58;
      for (let i = 0; i <= 90; i++) {
        const ang = (i / 90) * Math.PI * 2;
        const H = Math.cos(ang);
        const B = Math.tanh((H - (Math.sin(ang) > 0 ? hc : -hc)) * 3.2);
        const oB = Math.tanh((H - (Math.sin(ang) > 0 ? otherHc : -otherHc)) * 3.2);
        pts.push({ x: H, y: B });
        refPts.push({ x: H, y: oB });
      }
      const traceAng = this.simTime * 1.4;
      const tH = Math.cos(traceAng);
      const tB = Math.tanh((tH - (Math.sin(traceAng) > 0 ? hc : -hc)) * 3.2);

      drawLivePlot(ctx, { x: 40, y: 60, w: w - 80, h: h - 118 }, {
        title: `B–H Hysteresis Loop (${hard ? 'Hard Steel — High Retentivity/Coercivity' : 'Soft Iron — Low Core Loss'})`,
        xLabel: 'H (arb.)',
        yLabel: 'B (T norm.)',
        data: pts,
        secondarySeries: [{ data: refPts, color: 'rgba(148,163,184,0.3)', lineWidth: 1.5, dashed: true }],
        marker: { x: tH, y: tB, color: '#fde047', label: `H=${tH.toFixed(1)}` },
        xMin: -1.1,
        xMax: 1.1,
        yMin: -1.1,
        yMax: 1.1,
        color: hard ? '#f43f5e' : '#34d399',
        shadeToZero: true,
        shadeColor: hard ? 'rgba(244,63,94,0.14)' : 'rgba(52,211,153,0.14)',
      });
      ctx.fillStyle = '#cbd5e1';
      ctx.font = 'bold 11px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        `Cycling AC field H(t) = cos(ωt) · Dashed curve shows ${hard ? 'Soft Iron' : 'Hard Steel'} for comparison`,
        w / 2, h - 26,
      );
      this.stage.endFrame();
      return;
    }

    const H = Number(this.params.extH) || 0;
    const T = Number(this.params.tempC) || 120;
    const aboveCurie = T >= 770;
    const align = aboveCurie ? 0.05 : Math.tanh(Math.abs(H) * 2.5 * (770 / Math.max(80, T)));
    const targetAng = H >= 0 ? 0 : Math.PI;
    const cols = 8, rows = 8;
    const cell = Math.min((w * 0.48) / cols, (h * 0.66) / rows);
    const gx0 = (w - cols * cell) / 2;
    const gy0 = h * 0.19;

    // External field horizontal bars behind domain lattice
    if (Math.abs(H) > 0.05) {
      ctx.strokeStyle = 'rgba(56,189,248,0.14)';
      ctx.lineWidth = 1.4;
      for (let r = 0; r <= rows; r++) {
        const y = gy0 + r * cell;
        ctx.beginPath(); ctx.moveTo(gx0 - 44, y); ctx.lineTo(gx0 + cols * cell + 44, y); ctx.stroke();
      }
      const axY = gy0 + (rows * cell) / 2;
      drawArrow2D(ctx, H > 0 ? gx0 - 66 : gx0 + cols * cell + 66, axY, H > 0 ? gx0 - 16 : gx0 + cols * cell + 16, axY, '#fbbf24', 2.8, 'H_ext');
    }

    // Domain container glow scaling with temperature
    ctx.fillStyle = aboveCurie ? 'rgba(244,63,94,0.1)' : 'rgba(15,23,42,0.72)';
    ctx.strokeStyle = aboveCurie ? 'rgba(244,63,94,0.45)' : 'rgba(56,189,248,0.32)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(gx0 - 8, gy0 - 8, cols * cell + 16, rows * cell + 16, 10); ctx.fill(); ctx.stroke();

    const jitterAmp = aboveCurie ? 1.3 : 0.08 + (T / 770) * 0.42;
    const jitterFreq = aboveCurie ? 7.5 : 2.0 + (T / 770) * 3.0;
    let sumX = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        const jit = Math.sin(this.simTime * jitterFreq + this.phases[idx]) * jitterAmp;
        const ang = this.seeds[idx] * (1 - align) + targetAng * align + jit;
        sumX += Math.cos(ang);
        const cx = gx0 + (c + 0.5) * cell;
        const cy = gy0 + (r + 0.5) * cell;
        const col = aboveCurie
          ? '#fb7185'
          : (Math.cos(ang) * Math.sign(H || 1) > 0.4 ? '#38bdf8' : '#94a3b8');
        drawArrow2D(
          ctx,
          cx - Math.cos(ang) * cell * 0.3,
          cy - Math.sin(ang) * cell * 0.3,
          cx + Math.cos(ang) * cell * 0.3,
          cy + Math.sin(ang) * cell * 0.3,
          col,
          2.2,
        );
      }
    }
    const netM = (sumX / (cols * rows)) * 100;
    ctx.fillStyle = aboveCurie ? '#f43f5e' : '#34d399';
    ctx.font = 'bold 14px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      aboveCurie
        ? `ABOVE CURIE TEMP (770°C): Thermal Energy Scrambles Spins! · Net M ≈ ${netM.toFixed(0)}%`
        : `Domain Alignment = ${(align * 100).toFixed(0)}% · Net M = ${netM.toFixed(0)}% (T = ${T}°C)`,
      w / 2, 44,
    );
    this.stage.endFrame();
  },

  getTelemetry() {
    const T = Number(this.params.tempC) || 120;
    return {
      metrics: [
        { label: 'Phase', value: T >= 770 ? 'Paramagnetic' : 'Ferromagnetic', color: T >= 770 ? 'text-rose-400' : 'text-emerald-400' },
        { label: 'Temp T', value: `${T} °C`, color: 'text-amber-400' },
        { label: 'Curie T_C', value: '770 °C', color: 'text-sky-400' },
        { label: 'Core Loop', value: this.params.hardMagnet ? 'Steel (Wide)' : 'Soft Iron', color: 'text-cyan-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
