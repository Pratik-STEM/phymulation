import * as THREE from 'three';
import { ViewportCanvas2D, drawArrow2D } from '../core/threeHelpers.js';
import { drawLivePlot } from '../utils/livePlotter.js';

export const class12RayOpticsModule = {
  id: 'class12-ray-optics',
  title: 'Lens Maker, Prism δ–i & Telescopes',
  category: 'Optics & Waves',
  tags: ['Class 12', 'Ch 9', 'Lens Maker', 'Immersed Lens', 'Prism Minimum Deviation', 'Telescope'],
  integratorLabel: 'Analytical Refractive & Instrument Optics',
  description:
    'Immerse a glass convex lens (n = 1.50) in Air, Water (1.33), or CS₂ (1.63) to watch it flip into a diverging lens! Plot the asymmetric prism δ–i curve locating minimum deviation δ_m, or inspect Compound Microscope & Telescope magnification.',
  physicalIntuition:
    'A lens bends light only because its refractive index differs from its surroundings: submerge glass in higher-index CS₂ (1.63) and (n_lens/n_med − 1) turns negative—making a convex lens act concave!',
  derivationSummary:
    'Evaluates Lens Maker 1/f = (n₂/n₁ − 1)(1/R₁ − 1/R₂), prism minimum deviation n = sin((A + δ_m)/2)/sin(A/2), and telescope angular magnification M = f_o / f_e.',
  equations: [
    {
      name: "Lens Maker's Formula & Prism Index",
      latex: String.raw`\frac{1}{f} = \left(\frac{n_2}{n_1}-1\right)\!\left(\frac{1}{R_1}-\frac{1}{R_2}\right), \qquad n = \frac{\sin\frac{A+\delta_m}{2}}{\sin\frac{A}{2}}`,
      legend: [
        { symbol: String.raw`\delta_m`, meaning: 'Minimum angle of deviation where i = e', units: 'deg' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Lab Mode',
      type: 'select',
      default: 'lensmaker',
      options: [
        { value: 'lensmaker', label: 'Mode A — Lens Maker & Immersed Medium' },
        { value: 'prism', label: 'Mode B — Prism δ–i Minimum Deviation Curve' },
        { value: 'telescope', label: 'Mode C — Astronomical Telescope (f_o / f_e)' },
      ],
    },
    { key: 'nLens', label: 'Lens Index n_lens', type: 'range', default: 1.5, min: 1.3, max: 1.9, step: 0.02, unit: '', group: 'lensmaker' },
    { key: 'nMedium', label: 'Medium Index n_med', type: 'range', default: 1.0, min: 1.0, max: 1.7, step: 0.03, unit: '', group: 'lensmaker' },
    { key: 'apexA', label: 'Prism Apex A', type: 'range', default: 60, min: 40, max: 75, step: 1, unit: '°', group: 'prism' },
    { key: 'foCm', label: 'Objective f_o', type: 'range', default: 90, min: 30, max: 150, step: 5, unit: 'cm', group: 'telescope' },
    { key: 'feCm', label: 'Eyepiece f_e', type: 'range', default: 5, min: 2, max: 20, step: 1, unit: 'cm', group: 'telescope' },
  ],
  presets: [
    { name: 'Glass Lens in Air (f > 0)', values: { mode: 'lensmaker', nLens: 1.5, nMedium: 1.0 } },
    { name: 'Glass in CS₂ (Flips Diverging!)', values: { mode: 'lensmaker', nLens: 1.5, nMedium: 1.63 } },
    { name: '60° Prism δ_m U-Curve', values: { mode: 'prism', apexA: 60, nLens: 1.52 } },
    { name: 'High-Power Telescope (18×)', values: { mode: 'telescope', foCm: 90, feCm: 5 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.simTime = 0;
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.reset();
  },

  _focalCm() {
    const n2 = Number(this.params.nLens) || 1.5;
    const n1 = Number(this.params.nMedium) || 1.0;
    const invF = (n2 / n1 - 1) * (1 / 20 - 1 / -20);
    return Math.abs(invF) < 1e-4 ? Infinity : 1 / invF;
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

    if (this.params.mode === 'prism') {
      const A = ((Number(this.params.apexA) || 60) * Math.PI) / 180;
      const n = Number(this.params.nLens) || 1.52;
      const pts = [];
      let dMin = 999;
      let iAtMin = 48;
      for (let iDeg = 28; iDeg <= 80; iDeg += 1) {
        const i = (iDeg * Math.PI) / 180;
        const r1 = Math.asin(Math.min(1, Math.sin(i) / n));
        const r2 = A - r1;
        const sinE = n * Math.sin(r2);
        if (Math.abs(sinE) > 1) continue;
        const e = Math.asin(sinE);
        const delDeg = ((i + e - A) * 180) / Math.PI;
        pts.push({ x: iDeg, y: delDeg });
        if (delDeg < dMin) { dMin = delDeg; iAtMin = iDeg; }
      }
      // Animated sweeping incident angle dot tracing the U-curve
      const activePt = pts.length ? pts[Math.floor((this.simTime * 10) % pts.length)] : { x: iAtMin, y: dMin };
      drawLivePlot(ctx, { x: w * 0.36, y: 60, w: w * 0.6, h: h - 108 }, {
        title: `Prism δ–i Curve · Minimum Deviation δ_m = ${dMin.toFixed(1)}° (at i = e ≈ ${iAtMin}°)`,
        xLabel: 'i (°)',
        yLabel: 'δ (°)',
        data: pts,
        marker: { x: activePt.x, y: activePt.y, color: '#fde047', label: `δ=${activePt.y.toFixed(1)}°` },
        xMin: 25,
        xMax: 85,
        yMin: 25,
        yMax: 75,
        color: '#fbbf24',
      });

      // Live rotating prism ray diagram on left
      const px = w * 0.17;
      const py = h * 0.56;
      const s = 92;
      ctx.strokeStyle = '#38bdf8';
      ctx.fillStyle = 'rgba(56,189,248,0.14)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px, py - s * 0.85);
      ctx.lineTo(px - s * 0.72, py + s * 0.52);
      ctx.lineTo(px + s * 0.72, py + s * 0.52);
      ctx.closePath(); ctx.fill(); ctx.stroke();

      const iRad = (activePt.x * Math.PI) / 180;
      const delRad = (activePt.y * Math.PI) / 180;
      const inX = px - s * 0.32, inY = py - s * 0.08;
      const outX = px + s * 0.32, outY = py - s * 0.02 + Math.abs(activePt.x - iAtMin) * 0.4;
      ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(inX - Math.cos(iRad - 0.65) * 90, inY + Math.sin(iRad - 0.65) * 90);
      ctx.lineTo(inX, inY);
      ctx.lineTo(outX, outY);
      ctx.lineTo(outX + Math.cos(delRad - 0.5) * 90, outY + Math.sin(delRad - 0.5) * 90);
      ctx.stroke();
      ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 11px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`i = ${activePt.x}° · A = ${Math.round(Number(this.params.apexA) || 60)}°`, px, h - 38);
      this.stage.endFrame();
      return;
    }

    if (this.params.mode === 'telescope') {
      const fo = Number(this.params.foCm) || 90;
      const fe = Number(this.params.feCm) || 5;
      const M = fo / fe;
      const cy = h * 0.52;
      const xObj = w * 0.24;
      const xEye = w * 0.76;
      const xFoc = xObj + ((xEye - xObj) * fo) / (fo + fe);

      // Telescope tube outline
      ctx.fillStyle = 'rgba(30,41,59,0.55)';
      ctx.strokeStyle = 'rgba(148,163,184,0.35)';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.roundRect(xObj - 10, cy - 82, xEye - xObj + 20, 164, 12); ctx.fill(); ctx.stroke();

      // Principal axis
      ctx.strokeStyle = 'rgba(148,163,184,0.28)'; ctx.setLineDash([5, 5]);
      ctx.beginPath(); ctx.moveTo(40, cy); ctx.lineTo(w - 40, cy); ctx.stroke(); ctx.setLineDash([]);

      // Objective & Eyepiece lenses
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(xObj, cy, 10, 74, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#34d399';
      ctx.beginPath(); ctx.ellipse(xEye, cy, 7, 44, 0, 0, Math.PI * 2); ctx.stroke();

      // Parallel incoming rays from distant star → intermediate focus F → magnified parallel exit beam
      const shift = Math.sin(this.simTime * 1.4) * 6;
      const rays = [
        [44, cy - 52 + shift, xObj, cy - 52 + shift, xFoc, cy + 12, xEye, cy + 36, w - 44, cy + 36 + Math.min(54, M * 2.2)],
        [44, cy + shift, xObj, cy + shift, xFoc, cy + 12, xEye, cy + 18, w - 44, cy + 18 + Math.min(54, M * 2.2)],
        [44, cy + 52 + shift, xObj, cy + 52 + shift, xFoc, cy + 12, xEye, cy, w - 44, cy + Math.min(54, M * 2.2)],
      ];
      const pulse = (this.simTime * 0.55) % 1;
      for (const pts of rays) {
        ctx.strokeStyle = 'rgba(251,191,36,0.72)'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(pts[0], pts[1]);
        ctx.lineTo(pts[2], pts[3]);
        ctx.lineTo(pts[4], pts[5]);
        ctx.lineTo(pts[6], pts[7]);
        ctx.lineTo(pts[8], pts[9]);
        ctx.stroke();
        // Traveling photon dot along ray
        const seg = Math.floor(pulse * 4);
        const f = pulse * 4 - seg;
        const px = pts[seg * 2] + (pts[seg * 2 + 2] - pts[seg * 2]) * f;
        const py = pts[seg * 2 + 1] + (pts[seg * 2 + 3] - pts[seg * 2 + 1]) * f;
        ctx.fillStyle = '#fef08a';
        ctx.beginPath(); ctx.arc(px, py, 3.6, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath(); ctx.arc(xFoc, cy + 12, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 11px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`Objective f_o=${fo}cm`, xObj, cy + 102);
      ctx.fillStyle = '#34d399';
      ctx.fillText(`Eyepiece f_e=${fe}cm`, xEye, cy + 102);
      ctx.fillStyle = '#fbbf24';
      ctx.fillText('F_o = F_e', xFoc, cy - 12);

      ctx.fillStyle = '#34d399'; ctx.font = 'bold 17px ui-monospace, monospace';
      ctx.fillText(`Astronomical Telescope · M = f_o / f_e = ${M.toFixed(1)}× · Tube L = ${fo + fe} cm`, w / 2, 44);
      this.stage.endFrame();
      return;
    }

    // Mode A: Immersed Lens Maker with live photon pulses
    const f = this._focalCm();
    const isDiv = f < 0;
    const isFlat = !Number.isFinite(f);
    const n2 = Number(this.params.nLens) || 1.5;
    const n1 = Number(this.params.nMedium) || 1.0;
    const cx = w / 2;
    const cy = h * 0.52;

    // Surrounding medium tint scaling with n_med
    ctx.fillStyle = n1 > 1.05 ? `rgba(56,189,248,${Math.min(0.28, (n1 - 1) * 0.36)})` : 'rgba(15,23,42,0.22)';
    ctx.fillRect(0, 0, w, h);

    // Optical axis
    ctx.strokeStyle = 'rgba(148,163,184,0.28)'; ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.moveTo(40, cy); ctx.lineTo(w - 40, cy); ctx.stroke(); ctx.setLineDash([]);

    // Convex glass lens
    const lGrad = ctx.createRadialGradient(cx, cy, 8, cx, cy, 110);
    lGrad.addColorStop(0, 'rgba(125,211,252,0.45)');
    lGrad.addColorStop(1, 'rgba(56,189,248,0.16)');
    ctx.fillStyle = lGrad;
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.ellipse(cx, cy, 22, 118, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Animated rays + traveling light pulses
    const fPx = isFlat ? 5000 : Math.max(95, Math.min(340, Math.abs(f) * 6.5));
    const endX = w - 60;
    const rayCol = isFlat ? '#94a3b8' : isDiv ? '#f43f5e' : '#34d399';
    const pulse = (this.simTime * 0.65) % 1;
    for (const dy of [-80, -40, 0, 40, 80]) {
      const slope = isFlat ? 0 : isDiv ? dy / fPx : -dy / fPx;
      const endY = cy + dy + slope * (endX - cx);
      ctx.strokeStyle = rayCol; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(60, cy + dy); ctx.lineTo(cx, cy + dy); ctx.lineTo(endX, endY); ctx.stroke();

      // Virtual backward extension if diverging
      if (isDiv && dy !== 0) {
        ctx.save();
        ctx.strokeStyle = 'rgba(244,63,94,0.45)';
        ctx.setLineDash([5, 4]);
        ctx.beginPath(); ctx.moveTo(cx, cy + dy); ctx.lineTo(cx - fPx, cy); ctx.stroke();
        ctx.restore();
      }
      // Traveling photon dot
      const px = pulse < 0.45 ? 60 + (pulse / 0.45) * (cx - 60) : cx + ((pulse - 0.45) / 0.55) * (endX - cx);
      const py = pulse < 0.45 ? cy + dy : cy + dy + slope * (px - cx);
      ctx.fillStyle = '#fef08a';
      ctx.beginPath(); ctx.arc(px, py, 3.8, 0, Math.PI * 2); ctx.fill();
    }

    if (!isFlat) {
      const fx = isDiv ? cx - fPx : cx + fPx;
      ctx.fillStyle = rayCol;
      ctx.beginPath(); ctx.arc(fx, cy, 5, 0, Math.PI * 2); ctx.fill();
      ctx.font = 'bold 11px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(isDiv ? 'F (Virtual)' : 'F (Real)', fx, cy + 18);
    }

    ctx.fillStyle = rayCol;
    ctx.font = 'bold 16px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      `n_lens = ${n2.toFixed(2)} in n_med = ${n1.toFixed(2)} · f = ${Number.isFinite(f) ? f.toFixed(1) + ' cm' : '∞ (Invisible!)'} · ${isFlat ? 'NO BENDING' : isDiv ? 'DIVERGING!' : 'CONVERGING'}`,
      cx, 44,
    );
    this.stage.endFrame();
  },

  getTelemetry() {
    const f = this._focalCm();
    return {
      metrics: [
        { label: 'Focal Length f', value: Number.isFinite(f) ? `${f.toFixed(1)} cm` : '∞', color: f < 0 ? 'text-rose-400' : 'text-emerald-400' },
        { label: 'Behavior', value: f < 0 ? 'Diverging' : 'Converging', color: f < 0 ? 'text-rose-400' : 'text-sky-400' },
        { label: 'Telescope M', value: `${((Number(this.params.foCm) || 90) / Math.max(1, Number(this.params.feCm) || 5)).toFixed(1)}×`, color: 'text-amber-400' },
        { label: 'n₂ / n₁', value: `${((Number(this.params.nLens) || 1.5) / Math.max(0.5, Number(this.params.nMedium) || 1)).toFixed(2)}`, color: 'text-cyan-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
