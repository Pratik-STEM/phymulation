/**
 * Extended Canvas2D scientific plotter for Class 11+ modules.
 * Supports strip charts, parametric loops (P-V, Stress-Strain), phase portraits (x, v),
 * histograms (Maxwell-Boltzmann), tangent slopes dy/dx, and shaded Riemann integrals.
 */
export { drawLivePlot, savitzkyGolaySmooth } from '../core/livePlotter.js';

export function drawHistogramOverlay(ctx, rect, opts = {}) {
  const {
    x, y, w, h,
    title = 'Distribution Histogram',
    bins = [],
    curve = [],
    xMax = 1000,
    yMax = 0.004,
    barColor = 'rgba(56, 189, 248, 0.48)',
    curveColor = '#fbbf24',
    markers = [],
  } = { ...rect, ...opts };

  const padL = 36, padR = 12, padT = 22, padB = 20;
  const px = x + padL, py = y + padT;
  const pw = Math.max(10, w - padL - padR), ph = Math.max(10, h - padT - padB);

  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.76)';
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill(); ctx.stroke();

  ctx.fillStyle = '#cbd5e1'; ctx.font = 'bold 10px ui-monospace, monospace'; ctx.textAlign = 'left';
  ctx.fillText(title, x + 10, y + 14);

  if (bins.length > 0) {
    const bw = pw / bins.length;
    ctx.fillStyle = barColor;
    bins.forEach((val, idx) => {
      const bh = Math.min(ph, (val / Math.max(1e-6, yMax)) * ph);
      ctx.fillRect(px + idx * bw + 1, py + ph - bh, Math.max(1, bw - 2), bh);
    });
  }

  if (curve.length >= 2) {
    ctx.strokeStyle = curveColor; ctx.lineWidth = 2.2;
    ctx.beginPath();
    curve.forEach((pt, idx) => {
      const cx = px + (pt.x / Math.max(1e-6, xMax)) * pw;
      const cy = py + ph - Math.min(ph, (pt.y / Math.max(1e-6, yMax)) * ph);
      if (idx === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    });
    ctx.stroke();
  }

  for (const m of markers) {
    const mx = px + (m.x / Math.max(1e-6, xMax)) * pw;
    if (mx < px || mx > px + pw) continue;
    ctx.strokeStyle = m.color || '#34d399';
    ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(mx, py); ctx.lineTo(mx, py + ph); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = m.color || '#34d399'; ctx.font = 'bold 9px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(m.label || '', mx, py + 10);
  }
  ctx.restore();
}
