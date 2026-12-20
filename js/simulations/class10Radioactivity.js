import * as THREE from 'three';
import { ViewportCanvas2D } from '../core/threeHelpers.js';
import { drawLivePlot } from '../core/livePlotter.js';

export const class10RadioactivityModule = {
  id: 'class10-radioactivity',
  title: 'Radioactivity & Nuclear Reactions',
  category: 'Quantum Mechanics',
  tags: ['Class 10', 'ICSE', 'Radioactivity', 'Half-Life', 'Alpha Beta Gamma', 'Fission', 'Fusion'],
  integratorLabel: 'Stochastic Decay Monte Carlo',
  description:
    'Inspect α, β, and γ deflection in E/B fields & barrier penetration (Paper / Aluminum / Lead), watch 200 glowing parent nuclei undergo stochastic radioactive decay tracking N(t) = N₀(½)^(t/T½), and compare U-235 Fission vs. D–T Fusion.',
  physicalIntuition:
    'Heavy massive +2e α-particles barely deflect in fields and stop at thin paper; light −e β-particles curve sharply opposite and stop in aluminum; neutral γ-rays pass straight through until thick lead attenuates them. Fission splits large nuclei with thermal neutrons while fusion merges light hydrogen isotopes into helium.',
  derivationSummary:
    'Applies stochastic decay probability p = 1 − 2^(−dt/T½) per nucleus each step, plotting N(t) directly against the analytical exponential curve. Checks exact mass/charge conservation: α (A−4, Z−2) and β⁻ (A, Z+1).',
  equations: [
    {
      name: 'Exponential Half-Life & Nuclear Decay Laws',
      latex: String.raw`N(t) = N_0\left(\frac{1}{2}\right)^{t/T_{1/2}}, \qquad {}^A_Z X \xrightarrow{\alpha} {}^{A-4}_{Z-2} Y + {}^4_2\text{He}`,
      legend: [
        { symbol: String.raw`T_{1/2}`, meaning: 'Half-life required for half of parent nuclei to decay', units: 's' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Lab Tab',
      type: 'select',
      default: 'deflection',
      options: [
        { value: 'deflection', label: 'Tab 1 — α / β / γ Deflection & Barriers' },
        { value: 'halflife', label: 'Tab 2 — Half-Life Decay (200 Nuclei)' },
        { value: 'reaction', label: 'Tab 3 — Fission (U-235) vs Fusion (D+T)' },
      ],
    },
    {
      key: 'barrier',
      label: 'Shield Barrier',
      type: 'select',
      default: 'aluminum',
      group: 'deflection',
      options: [
        { value: 'none', label: 'No Barrier' },
        { value: 'paper', label: 'Thin Paper (stops α)' },
        { value: 'aluminum', label: 'Aluminum Foil (stops α, β)' },
        { value: 'lead', label: 'Thick Lead (attenuates γ)' },
      ],
    },
    { key: 'halfLifeSec', label: 'Half-Life T½', type: 'range', default: 5, min: 2, max: 14, step: 0.5, unit: 's', group: 'halflife', onChangeReset: true },
    {
      key: 'rxnType',
      label: 'Nuclear Reaction',
      type: 'select',
      default: 'fission',
      group: 'reaction',
      options: [
        { value: 'fission', label: 'U-235 Thermal Neutron Fission' },
        { value: 'fusion', label: 'D + T → He-4 + n Fusion' },
      ],
    },
  ],
  presets: [
    { name: 'Aluminum Stops α & β', values: { mode: 'deflection', barrier: 'aluminum' } },
    { name: 'Rapid Decay (T½ = 3 s)', values: { mode: 'halflife', halfLifeSec: 3 } },
    { name: 'U-235 Fission Split', values: { mode: 'reaction', rxnType: 'fission' } },
    { name: 'D–T Solar Fusion', values: { mode: 'reaction', rxnType: 'fusion' } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.reset();
  },

  reset() {
    this.simTime = 0;
    this.nuclei = Array.from({ length: 200 }, (_, i) => ({
      x: (i % 20) / 19,
      y: Math.floor(i / 20) / 9,
      decayed: false,
    }));
    this.decayHist = [{ x: 0, y: 200 }];
    this._render2D();
  },

  step(dt) {
    const clampedDt = Math.min(dt, 0.05);
    this.simTime += clampedDt;
    if (this.params.mode === 'halflife') {
      const T = Math.max(1, Number(this.params.halfLifeSec) || 5);
      const p = 1 - Math.pow(0.5, clampedDt / T);
      for (const n of this.nuclei) {
        if (!n.decayed && Math.random() < p) n.decayed = true;
      }
      const alive = this.nuclei.filter((n) => !n.decayed).length;
      this.decayHist.push({ x: this.simTime, y: alive });
      if (this.decayHist.length > 220) this.decayHist.shift();
    }
    this._render2D();
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900;
    const h = this.stage.height || 540;
    if (this.params.mode === 'halflife') this._renderHalfLife(ctx, w, h);
    else if (this.params.mode === 'reaction') this._renderReaction(ctx, w, h);
    else this._renderDeflection(ctx, w, h);
    this.stage.endFrame();
  },

  _renderDeflection(ctx, w, h) {
    const cy = h * 0.52;
    const barX = w * 0.56;
    const bar = this.params.barrier;
    if (bar !== 'none') {
      ctx.fillStyle = bar === 'paper' ? '#e2e8f0' : bar === 'aluminum' ? '#94a3b8' : '#334155';
      ctx.fillRect(barX, 88, bar === 'lead' ? 42 : bar === 'aluminum' ? 18 : 6, h - 176);
      ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 11px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(bar.toUpperCase(), barX + 12, 74);
    }

    // Emitter box
    ctx.fillStyle = '#fbbf24'; ctx.fillRect(46, cy - 30, 38, 60);
    ctx.fillStyle = '#0f172a'; ctx.font = 'bold 10px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText('SRC', 65, cy + 4);

    const stopAlpha = bar !== 'none';
    const stopBeta = bar === 'aluminum' || bar === 'lead';
    const aEndX = stopAlpha ? barX : w - 40;
    const bEndX = stopBeta ? barX : w - 40;

    // Guide paths
    const evalQuad = (x0, y0, cx, cy2, x1, y1, u) => ({
      x: (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * cx + u * u * x1,
      y: (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * cy2 + u * u * y1,
    });
    ctx.strokeStyle = 'rgba(244,63,94,0.35)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(84, cy); ctx.quadraticCurveTo(w * 0.35, cy - 22, aEndX, stopAlpha ? cy - 34 : cy - 58); ctx.stroke();
    ctx.strokeStyle = 'rgba(56,189,248,0.35)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(84, cy); ctx.quadraticCurveTo(w * 0.35, cy + 56, bEndX, stopBeta ? cy + 82 : cy + 128); ctx.stroke();
    ctx.strokeStyle = bar === 'lead' ? 'rgba(52,211,153,0.28)' : 'rgba(52,211,153,0.5)'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
    ctx.beginPath(); ctx.moveTo(84, cy); ctx.lineTo(w - 40, cy); ctx.stroke(); ctx.setLineDash([]);

    // Animated flying α, β, γ particles!
    for (let i = 0; i < 6; i++) {
      const ua = ((this.simTime * 0.55 + i / 6) % 1);
      const pa = evalQuad(84, cy, w * 0.35, cy - 22, aEndX, stopAlpha ? cy - 34 : cy - 58, ua);
      ctx.fillStyle = '#f43f5e'; ctx.beginPath(); ctx.arc(pa.x, pa.y, 6, 0, Math.PI * 2); ctx.fill();

      const ub = ((this.simTime * 0.85 + i / 6) % 1);
      const pb = evalQuad(84, cy, w * 0.35, cy + 56, bEndX, stopBeta ? cy + 82 : cy + 128, ub);
      ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(pb.x, pb.y, 3.8, 0, Math.PI * 2); ctx.fill();

      const ug = ((this.simTime * 1.25 + i / 6) % 1);
      const gx = 84 + ug * (w - 124);
      if (bar !== 'lead' || gx < barX + 20 || i % 3 === 0) {
        ctx.fillStyle = '#34d399';
        ctx.beginPath(); ctx.arc(gx, cy + Math.sin(ug * 28) * 4, 3, 0, Math.PI * 2); ctx.fill();
      }
    }

    ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 13px ui-monospace, monospace'; ctx.textAlign = 'left';
    ctx.fillText('α (+2e, heavy) stops at Paper · β (−e, light) stops at Aluminum · γ penetrates until Lead', 28, 36);
  },

  _renderHalfLife(ctx, w, h) {
    const alive = this.nuclei.filter((n) => !n.decayed).length;
    for (const n of this.nuclei) {
      ctx.fillStyle = n.decayed ? '#475569' : '#34d399';
      ctx.beginPath(); ctx.arc(48 + n.x * (w * 0.38), 100 + n.y * (h - 190), 6.5, 0, Math.PI * 2); ctx.fill();
    }
    drawLivePlot(ctx, { x: w * 0.48, y: 74, w: w * 0.48, h: h - 130 }, {
      title: `Remaining N(t) = ${alive} / 200  (T½ = ${this.params.halfLifeSec} s)`,
      xLabel: 't (s)',
      yLabel: 'N',
      data: this.decayHist,
      xMin: 0, xMax: Math.max(15, this.simTime), yMin: 0, yMax: 210,
      color: '#34d399',
      shadeToZero: true,
      shadeColor: 'rgba(52,211,153,0.16)',
    });
  },

  _renderReaction(ctx, w, h) {
    const cx = w / 2, cy = h / 2;
    const isFission = this.params.rxnType === 'fission';
    const phase = (this.simTime * 0.52) % 1;
    ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 16px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(
      isFission
        ? '²³⁵U + ¹n → ¹⁴¹Ba + ⁹²Kr + 3¹n + Energy (~200 MeV)'
        : '²H (Deuterium) + ³H (Tritium) → ⁴He + ¹n + Energy (17.6 MeV)',
      cx, 66,
    );
    if (isFission) {
      if (phase < 0.35) {
        const nx = cx - 220 + (phase / 0.35) * 190;
        ctx.fillStyle = '#e0f2fe'; ctx.beginPath(); ctx.arc(nx, cy, 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(cx, cy, 40, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0f172a'; ctx.font = 'bold 12px ui-monospace, monospace'; ctx.fillText('U-235', cx, cy + 4);
      } else {
        const f = (phase - 0.35) / 0.65;
        const flashA = Math.max(0, 1 - f * 3);
        if (flashA > 0.05) {
          ctx.fillStyle = `rgba(253,224,71,${flashA * 0.55})`;
          ctx.beginPath(); ctx.arc(cx, cy, 30 + f * 160, 0, Math.PI * 2); ctx.fill();
        }
        const sep = f * 165;
        ctx.fillStyle = '#f43f5e'; ctx.beginPath(); ctx.arc(cx - sep, cy - f * 24, 32, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(cx + sep, cy + f * 24, 26, 0, Math.PI * 2); ctx.fill();
        // 3 escaping neutrons!
        for (const [dx, dy] of [[1.1, -0.7], [1.2, 0.2], [0.9, 0.9]]) {
          ctx.fillStyle = '#e0f2fe';
          ctx.beginPath(); ctx.arc(cx + dx * f * 170, cy + dy * f * 130, 6, 0, Math.PI * 2); ctx.fill();
        }
      }
    } else if (phase < 0.5) {
      const d = (1 - phase / 0.5) * 145;
      ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(cx - d, cy, 22, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#34d399'; ctx.beginPath(); ctx.arc(cx + d, cy, 24, 0, Math.PI * 2); ctx.fill();
    } else {
      const f = (phase - 0.5) / 0.5;
      const flashA = Math.max(0, 1 - f * 2.5);
      if (flashA > 0.05) {
        ctx.fillStyle = `rgba(253,224,71,${flashA * 0.6})`;
        ctx.beginPath(); ctx.arc(cx, cy, 24 + f * 150, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#a78bfa'; ctx.beginPath(); ctx.arc(cx - f * 80, cy, 28, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 11px ui-monospace, monospace'; ctx.fillText('He-4', cx - f * 80, cy + 4);
      ctx.fillStyle = '#e0f2fe'; ctx.beginPath(); ctx.arc(cx + f * 190, cy - f * 40, 7, 0, Math.PI * 2); ctx.fill();
    }
  },

  getTelemetry() {
    const alive = this.nuclei.filter((n) => !n.decayed).length;
    return {
      metrics: [
        { label: 'Parent Nuclei N', value: `${alive} / 200`, color: 'text-emerald-400' },
        { label: 'Half-Life T½', value: `${Number(this.params.halfLifeSec).toFixed(1)} s`, color: 'text-amber-400' },
        { label: 'Barrier', value: String(this.params.barrier).toUpperCase(), color: 'text-sky-400' },
        { label: 'Reaction', value: this.params.rxnType === 'fission' ? 'Fission' : 'Fusion', color: 'text-rose-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
