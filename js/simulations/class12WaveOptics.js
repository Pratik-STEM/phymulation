import { ViewportCanvas2D } from '../core/threeHelpers.js';
import { drawLivePlot } from '../utils/livePlotter.js';
import { wavelengthToRgb, ydseIntensity } from '../utils/intensityShader.js';

export const class12WaveOpticsModule = {
  id: 'class12-wave-optics',
  title: 'Wave Optics, YDSE & Malus Polarization',
  category: 'Optics & Waves',
  tags: ['Class 12', 'Ch 10', 'YDSE', 'Diffraction', 'Malus Law', 'Brewster Angle', 'Missing Orders'],
  integratorLabel: 'Fraunhofer Shader Kernel',
  description:
    'Realistic double-slit YDSE modulated by single-slit diffraction envelope I(θ) = I₀ cos²β (sin α/α)² revealing missing orders (d/a ∈ ℤ) with spectral RGB mapping—plus 3-Polarizer Malus’s Law (insert 45° middle polarizer between crossed filters!).',
  physicalIntuition:
    'Crossed 0° and 90° polarizers block 100% of light—yet sliding a 45° polarizer BETWEEN them restores 12.5% transmission because Malus’s law projects polarization step-by-step. In YDSE, setting d/a = 3 hides every 3rd interference bright fringe!',
  derivationSummary:
    'Evaluates exact combined interference–diffraction intensity via ydseIntensity(sin θ, λ, a, d), maps λ → RGB via wavelengthToRgb(), and computes 3-polarizer output I = I₀·½·cos²(θ₂)·cos²(90° − θ₂).',
  equations: [
    {
      name: 'Combined YDSE + Diffraction & Malus Law',
      latex: String.raw`I(\theta) = I_0\cos^2\beta\left(\frac{\sin\alpha}{\alpha}\right)^2, \qquad I = I_0\cos^2\theta`,
      legend: [
        { symbol: String.raw`\beta, \alpha`, meaning: 'πd sin θ/λ (interference) & πa sin θ/λ (diffraction)', units: 'rad' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Lab Mode',
      type: 'select',
      default: 'ydse',
      onChangeReset: true,
      options: [
        { value: 'ydse', label: 'Mode B — YDSE + Single-Slit Envelope' },
        { value: 'malus', label: 'Mode C — 3-Polarizer Malus Law (0°/θ/90°)' },
      ],
    },
    { key: 'lambdaNm', label: 'Wavelength λ', type: 'range', default: 532, min: 400, max: 700, step: 4, unit: 'nm', group: 'ydse' },
    { key: 'slitWidthUm', label: 'Slit Width a', type: 'range', default: 12, min: 4, max: 40, step: 1, unit: 'μm', group: 'ydse' },
    { key: 'slitSepUm', label: 'Slit Separation d', type: 'range', default: 36, min: 12, max: 120, step: 2, unit: 'μm', group: 'ydse' },
    { key: 'doubleSlit', label: 'Double Slit (off = Single)', type: 'toggle', default: true, group: 'ydse' },
    { key: 'midAngleDeg', label: 'Middle Polarizer θ₂', type: 'range', default: 45, min: 0, max: 90, step: 5, unit: '°', group: 'malus' },
  ],
  presets: [
    { name: 'Missing Order (d/a = 3)', values: { mode: 'ydse', lambdaNm: 532, slitWidthUm: 12, slitSepUm: 36, doubleSlit: true } },
    { name: 'Single-Slit Diffraction', values: { mode: 'ydse', doubleSlit: false, lambdaNm: 633 } },
    { name: '45° Polarizer Restores Light!', values: { mode: 'malus', midAngleDeg: 45 } },
    { name: 'Crossed Blocked (θ₂ = 0°)', values: { mode: 'malus', midAngleDeg: 0 } },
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

    if (this.params.mode === 'malus') {
      const thDeg = Number(this.params.midAngleDeg) || 0;
      const th = (thDeg * Math.PI) / 180;
      const trans = Math.pow(Math.cos(th), 2) * Math.pow(Math.sin(th), 2) * 100;
      const beamY = h * 0.56;
      const x1 = w * 0.24, x2 = w * 0.5, x3 = w * 0.76, xEnd = w * 0.90;

      // Travelling polarized EM wave segments (amplitude & angle transform across each polarizer!)
      const drawWave = (xa, xb, amp, angleRad, col) => {
        if (amp < 0.01) return;
        ctx.strokeStyle = col; ctx.lineWidth = 2.6; ctx.beginPath();
        for (let px = xa; px <= xb; px += 3) {
          const v = Math.sin((px - this.simTime * 110) * 0.085) * 48 * amp;
          const ox = px + v * Math.sin(angleRad) * 0.35;
          const oy = beamY - v * Math.cos(angleRad);
          if (px === xa) ctx.moveTo(ox, oy); else ctx.lineTo(ox, oy);
        }
        ctx.stroke();
      };
      drawWave(w * 0.08, x1, 0.85, 0, '#fbbf24');
      drawWave(x1, x2, 0.7, 0, '#38bdf8');
      drawWave(x2, x3, Math.cos(th) * 0.7, th, '#a78bfa');
      drawWave(x3, xEnd, Math.cos(th) * Math.sin(th) * 0.9, Math.PI / 2, '#34d399');

      // 3 polarizer plates
      [[x1, '0°', '#38bdf8'], [x2, `${thDeg}°`, '#a78bfa'], [x3, '90°', '#34d399']].forEach(([px, lbl, col]) => {
        ctx.fillStyle = 'rgba(15,23,42,0.8)'; ctx.strokeStyle = col; ctx.lineWidth = 3;
        ctx.fillRect(px - 8, beamY - 82, 16, 164); ctx.strokeRect(px - 8, beamY - 82, 16, 164);
        ctx.fillStyle = col; ctx.font = 'bold 12px ui-monospace, monospace'; ctx.textAlign = 'center';
        ctx.fillText(lbl, px, beamY - 94);
      });

      // Output glow spot
      ctx.fillStyle = `rgba(52,211,153,${Math.min(1, trans / 25)})`;
      ctx.beginPath(); ctx.arc(xEnd + 16, beamY, 22, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(148,163,184,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();

      ctx.fillStyle = trans > 1 ? '#34d399' : '#f43f5e';
      ctx.font = 'bold 17px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`0° → ${thDeg}° → 90°  ·  Transmitted = ${trans.toFixed(1)}% of I₁`, w / 2, 46);
      this.stage.endFrame();
      return;
    }

    // Animated YDSE: Live coherent wave arcs + glowing fringe screen + Fraunhofer plot!
    const lam = Number(this.params.lambdaNm) || 532;
    const [r, g, b] = wavelengthToRgb(lam);
    const col = `rgb(${r},${g},${b})`;
    const slitX = 95, screenY = 60, stripH = 128;
    const s1y = screenY + (this.params.doubleSlit ? 36 : stripH / 2);
    const s2y = screenY + stripH - 36;

    // Expanding coherent wave arcs
    ctx.save(); ctx.beginPath(); ctx.rect(24, screenY, w - 48, stripH); ctx.clip();
    for (let k = 0; k < 7; k++) {
      const rad = ((this.simTime * 72 + k * 34) % 240);
      ctx.strokeStyle = `rgba(${r},${g},${b},${Math.max(0, 0.45 - rad / 540)})`; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(slitX, s1y, rad, -0.75, 0.75); ctx.stroke();
      if (this.params.doubleSlit) { ctx.beginPath(); ctx.arc(slitX, s2y, rad, -0.75, 0.75); ctx.stroke(); }
    }
    ctx.restore();

    // Real glowing horizontal diffraction/interference screen strip
    const scX = 40, scW = w - 80, scY = 198, scH = 26;
    const pts = [];
    for (let i = -100; i <= 100; i++) {
      const sinT = (i / 100) * 0.08;
      const I = ydseIntensity(sinT, lam, Number(this.params.slitWidthUm), Number(this.params.slitSepUm), Boolean(this.params.doubleSlit));
      pts.push({ x: sinT * 100, y: I });
      const px = scX + ((i + 100) / 200) * scW;
      ctx.fillStyle = `rgba(${r},${g},${b},${Math.min(1, I * 1.15)})`;
      ctx.fillRect(px, scY, Math.ceil(scW / 199) + 1, scH);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.strokeRect(scX, scY, scW, scH);

    drawLivePlot(ctx, { x: 36, y: 238, w: w - 72, h: h - 270 }, {
      title: `${this.params.doubleSlit ? 'YDSE + Envelope' : 'Single-Slit'} · λ=${lam}nm · d/a=${(this.params.slitSepUm / this.params.slitWidthUm).toFixed(1)}`,
      xLabel: 'sin θ (%)', yLabel: 'I/I₀',
      data: pts, xMin: -8, xMax: 8, yMin: 0, yMax: 1.08,
      color: col, shadeToZero: true, shadeColor: `rgba(${r},${g},${b},0.22)`,
    });
    this.stage.endFrame();
  },

  getTelemetry() {
    const th = ((Number(this.params.midAngleDeg) || 0) * Math.PI) / 180;
    const trans = Math.pow(Math.cos(th), 2) * Math.pow(Math.sin(th), 2) * 100;
    return {
      metrics: [
        { label: 'Wavelength λ', value: `${this.params.lambdaNm} nm`, color: 'text-emerald-400' },
        { label: 'Ratio d/a', value: `${(this.params.slitSepUm / Math.max(1, this.params.slitWidthUm)).toFixed(2)}`, color: 'text-amber-400' },
        { label: 'Malus Trans.', value: `${trans.toFixed(1)}%`, color: 'text-sky-400' },
        { label: 'Brewster Glass', value: '56.7°', color: 'text-cyan-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
