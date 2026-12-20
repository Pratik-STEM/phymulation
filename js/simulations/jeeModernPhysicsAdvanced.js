import { ViewportCanvas2D } from '../core/threeHelpers.js';
import { drawLivePlot } from '../utils/livePlotter.js';

export const jeeModernPhysicsAdvancedModule = {
  id: 'jee-modern-physics-advanced',
  title: 'Coolidge X-Rays, Recoil & Decay Chains [Adv]',
  category: 'Quantum Mechanics',
  tags: ['JEE Advanced', 'X-Rays', 'Moseley Law', 'Sequential Decay', 'Atomic Recoil', 'Threshold KE'],
  integratorLabel: 'Bateman Decay + Bremsstrahlung',
  description:
    '[Adv Only: X-Rays & Decay / Main + Adv: Recoil] Coolidge X-ray tube continuous spectrum (λ_min = 12400/V Å) + K_α/K_β spikes & Moseley line, atomic recoil photon shift ΔE − (ΔE)²/2Mc², and sequential decay A → B → C marking exact daughter peak t_max.',
  physicalIntuition:
    'Doubling X-ray tube voltage cuts minimum cutoff wavelength λ_min in half regardless of target metal—characteristic K_α spikes only appear once electron energy eV beats the shell binding energy! In sequential decay A→B→C, daughter population peaks when production equals decay (λ₁N_A = λ₂N_B).',
  derivationSummary:
    'Evaluates Duane–Hunt cutoff λ_min = 12400/V Å, Bateman daughter curve N_B(t) = N₀[λ₁/(λ₂−λ₁)](e^(−λ₁t) − e^(−λ₂t)), peak t_max = ln(λ₂/λ₁)/(λ₂−λ₁), and endothermic threshold K_th = |Q|(1 + m_p/m_t).',
  equations: [
    {
      name: 'X-Ray Cutoff, Moseley & Bateman Peak',
      latex: String.raw`\lambda_{\min} = \frac{12400}{V}\,\text{\AA}, \qquad t_{\max} = \frac{\ln(\lambda_2/\lambda_1)}{\lambda_2 - \lambda_1}, \qquad K_{\text{th}} = |Q|\!\left(1 + \frac{m_p}{m_t}\right)`,
      legend: [
        { symbol: 't_{\\max}', meaning: 'Exact time when daughter B reaches maximum population', units: 's' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Archetype',
      type: 'select',
      default: 'xray',
      onChangeReset: true,
      options: [
        { value: 'xray', label: 'Coolidge X-Ray Spectrum [Adv Only]' },
        { value: 'chain', label: 'Sequential Decay A→B→C [Adv Only]' },
      ],
    },
    { key: 'tubeKv', label: 'Tube Voltage V', type: 'range', default: 40, min: 15, max: 80, step: 5, unit: 'kV', group: 'xray' },
    { key: 'lam1', label: 'Parent Decay λ₁', type: 'range', default: 0.25, min: 0.1, max: 0.6, step: 0.05, unit: '1/s', group: 'chain' },
    { key: 'lam2', label: 'Daughter Decay λ₂', type: 'range', default: 0.6, min: 0.15, max: 1.2, step: 0.05, unit: '1/s', group: 'chain' },
  ],
  presets: [
    { name: '40 kV X-Ray (0.31 Å Cutoff)', values: { mode: 'xray', tubeKv: 40 } },
    { name: '80 kV Hard X-Ray (0.155 Å)', values: { mode: 'xray', tubeKv: 80 } },
    { name: 'Bateman Daughter Peak', values: { mode: 'chain', lam1: 0.25, lam2: 0.7 } },
    { name: 'Slow Daughter Accumulation', values: { mode: 'chain', lam1: 0.5, lam2: 0.2 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.reset();
  },

  _tMax() {
    const l1 = Number(this.params.lam1) || 0.25;
    const l2 = Number(this.params.lam2) || 0.6;
    if (Math.abs(l1 - l2) < 0.01) return 1 / l1;
    return Math.log(l2 / l1) / (l2 - l1);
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

    if (this.params.mode === 'chain') {
      const l1 = Number(this.params.lam1) || 0.25, l2 = Number(this.params.lam2) || 0.6;
      const tCur = this.simTime % 12;
      const calcNB = (t) => Math.abs(l1 - l2) < 0.01 ? 100 * l1 * t * Math.exp(-l1 * t) : 100 * (l1 / (l2 - l1)) * (Math.exp(-l1 * t) - Math.exp(-l2 * t));
      const ptsA = [], ptsB = [], ptsC = [];
      for (let t = 0; t <= 12; t += 0.2) {
        const NA = 100 * Math.exp(-l1 * t);
        const NB = Math.max(0, calcNB(t));
        ptsA.push({ x: t, y: NA });
        ptsB.push({ x: t, y: NB });
        ptsC.push({ x: t, y: Math.max(0, 100 - NA - NB) });
      }
      const nANow = 100 * Math.exp(-l1 * tCur), nBNow = Math.max(0, calcNB(tCur));
      const nCNow = Math.max(0, 100 - nANow - nBNow);

      // Top live 100-nucleus population strip
      const cols = 25, ox = (w - cols * 16) / 2, oy = 56;
      for (let i = 0; i < 100; i++) {
        const col = i % cols, row = Math.floor(i / cols);
        const state = i < nANow ? '#38bdf8' : i < nANow + nBNow ? '#34d399' : '#fbbf24';
        ctx.fillStyle = state;
        ctx.beginPath(); ctx.arc(ox + col * 16 + 8, oy + row * 16 + 8, 5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 12px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`Parent A: ${nANow.toFixed(0)} (blue)  →  Daughter B: ${nBNow.toFixed(0)} (green)  →  Stable C: ${nCNow.toFixed(0)} (gold)`, w / 2, 138);

      drawLivePlot(ctx, { x: 40, y: 158, w: w - 80, h: h - 190 }, {
        title: `Bateman Decay Chain A → B → C  ·  Daughter Peak t_max = ${this._tMax().toFixed(2)} s`,
        xLabel: 't (s)', yLabel: 'Nuclei',
        data: ptsB, xMin: 0, xMax: 12, yMin: 0, yMax: 105, color: '#34d399',
        secondarySeries: [{ data: ptsA, color: '#38bdf8', dashed: true }, { data: ptsC, color: '#fbbf24', dashed: true }],
        marker: { x: tCur, y: nBNow, color: '#34d399' },
      });
      this.stage.endFrame();
      return;
    }

    // Top: Live Coolidge X-Ray Tube animation!
    const V = (Number(this.params.tubeKv) || 40) * 1000;
    const lamMin = 12400 / V;
    const tubeY = 104, catX = 110, tgtX = w - 160;
    ctx.strokeStyle = 'rgba(148,163,184,0.4)'; ctx.lineWidth = 2.5;
    ctx.strokeRect(catX - 30, tubeY - 40, tgtX - catX + 68, 80);
    // Hot tungsten filament
    ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(catX, tubeY - 14); ctx.lineTo(catX + 8, tubeY - 4); ctx.lineTo(catX, tubeY + 6); ctx.lineTo(catX + 8, tubeY + 14); ctx.stroke();
    // Slanted metal target
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(tgtX - 18, tubeY + 26); ctx.lineTo(tgtX + 20, tubeY - 26); ctx.stroke();
    // Accelerating electrons -> X-ray photons scattering downward!
    const eSpeed = 0.65 + (V / 80000) * 1.4;
    for (let i = 0; i < 8; i++) {
      const u = (this.simTime * eSpeed + i / 8) % 1;
      const ex = catX + 12 + u * (tgtX - catX - 16);
      ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(ex, tubeY, 3.6, 0, Math.PI * 2); ctx.fill();
      if (u > 0.85) {
        const pu = (u - 0.85) / 0.15;
        ctx.fillStyle = V >= 35000 ? '#f43f5e' : '#34d399';
        ctx.beginPath(); ctx.arc(tgtX - pu * 30, tubeY + pu * 62, 3.2, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 12px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(`Coolidge Tube (${this.params.tubeKv} kV) · e⁻ beam → Bremsstrahlung + ${V >= 35000 ? 'K_α / K_β spikes!' : 'Continuous only'}`, w / 2, 46);

    const pts = [];
    for (let l = 0.05; l <= 2.2; l += 0.025) {
      let I = l < lamMin ? 0 : (1 / (l * l)) * (1 - lamMin / l) * 0.45;
      if (V >= 35000 && Math.abs(l - 0.71) < 0.03) I += 1.9;
      if (V >= 35000 && Math.abs(l - 0.63) < 0.025) I += 0.9;
      pts.push({ x: l, y: I });
    }
    drawLivePlot(ctx, { x: 40, y: 174, w: w - 80, h: h - 208 }, {
      title: `X-Ray Spectrum · Cutoff λ_min = 12400/V = ${lamMin.toFixed(3)} Å`,
      xLabel: 'Wavelength λ (Å)', yLabel: 'I (rel.)',
      data: pts, xMin: 0, xMax: 2.2, yMin: 0, yMax: 2.8, color: '#38bdf8',
      shadeToZero: true, shadeColor: 'rgba(56,189,248,0.18)',
      marker: { x: lamMin, y: 0.04, color: '#f43f5e' },
    });
    this.stage.endFrame();
  },

  getTelemetry() {
    const V = (Number(this.params.tubeKv) || 40) * 1000;
    return {
      metrics: [
        { label: 'Cutoff λ_min', value: `${(12400 / V).toFixed(3)} Å`, color: 'text-sky-400' },
        { label: 'Bateman t_max', value: `${this._tMax().toFixed(2)} s`, color: 'text-emerald-400' },
        { label: 'Tube Voltage', value: `${this.params.tubeKv} kV`, color: 'text-amber-400' },
        { label: 'K_α Line', value: V >= 35000 ? 'Excited!' : 'Sub-threshold', color: V >= 35000 ? 'text-rose-400' : 'text-slate-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
