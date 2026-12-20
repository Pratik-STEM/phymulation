/**
 * Shared lightweight Canvas2D mini-plotter for synchronized multi-curve physics graphs
 * (x-t, v-t, a-t, impulse F(t), T²-L, ρ(T), etc.) with optional slope tangents and area shading.
 */
export function drawLivePlot(ctx, rect, opts = {}) {
  const {
    x, y, w, h,
    title = '',
    xLabel = 't (s)',
    yLabel = '',
    data = [],
    xMin = 0,
    xMax = 10,
    yMin = -10,
    yMax = 10,
    color = '#38bdf8',
    lineWidth = 2.2,
    shadeToZero = false,
    shadeColor = 'rgba(56, 189, 248, 0.18)',
    showSlope = false,
    slopeColor = '#fbbf24',
    zeroLine = true,
    secondarySeries = [],
    marker = null,
  } = { ...rect, ...opts };

  const padL = 38;
  const padR = 12;
  const padT = 22;
  const padB = 18;
  const px = x + padL;
  const py = y + padT;
  const pw = Math.max(10, w - padL - padR);
  const ph = Math.max(10, h - padT - padB);

  const sx = (vx) => px + ((vx - xMin) / Math.max(1e-6, xMax - xMin)) * pw;
  const sy = (vy) => py + ph - ((vy - yMin) / Math.max(1e-6, yMax - yMin)) * ph;

  // Card background
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();

  // Header
  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 10px ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.fillText(title, x + 10, y + 14);
  if (yLabel) {
    ctx.fillStyle = '#64748b';
    ctx.textAlign = 'right';
    ctx.fillText(yLabel, x + w - 10, y + 14);
  }

  // Axis ticks & zero line
  ctx.font = '9px ui-monospace, monospace';
  ctx.fillStyle = '#64748b';
  ctx.textAlign = 'right';
  ctx.fillText(yMax.toFixed(0), px - 5, py + 7);
  ctx.fillText(yMin.toFixed(0), px - 5, py + ph);

  if (zeroLine && yMin <= 0 && yMax >= 0) {
    const zy = sy(0);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px, zy);
    ctx.lineTo(px + pw, zy);
    ctx.stroke();
    ctx.fillText('0', px - 5, zy + 3);
  }

  ctx.textAlign = 'right';
  ctx.fillText(xLabel, px + pw, y + h - 4);

  // Clip plot area
  ctx.beginPath();
  ctx.rect(px, py, pw, ph);
  ctx.clip();

  if (Array.isArray(secondarySeries)) {
    for (const sec of secondarySeries) {
      if (!sec?.data || sec.data.length < 2) continue;
      ctx.save();
      ctx.strokeStyle = sec.color || '#38bdf8';
      ctx.lineWidth = sec.lineWidth || 1.8;
      if (sec.dashed) ctx.setLineDash([5, 4]);
      ctx.beginPath();
      sec.data.forEach((pt, idx) => {
        const cx = sx(pt.x);
        const cy = sy(pt.y);
        if (idx === 0) ctx.moveTo(cx, cy);
        else ctx.lineTo(cx, cy);
      });
      ctx.stroke();
      ctx.restore();
    }
  }

  if (data.length >= 2) {
    if (shadeToZero) {
      const zy = sy(Math.max(yMin, Math.min(yMax, 0)));
      ctx.fillStyle = shadeColor;
      ctx.beginPath();
      ctx.moveTo(sx(data[0].x), zy);
      for (const pt of data) ctx.lineTo(sx(pt.x), sy(pt.y));
      ctx.lineTo(sx(data[data.length - 1].x), zy);
      ctx.closePath();
      ctx.fill();
    }

    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    data.forEach((pt, idx) => {
      const cx = sx(pt.x);
      const cy = sy(pt.y);
      if (idx === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    });
    ctx.stroke();

    // Latest point dot + tangent slope line (only when no explicit tracer marker is passed)
    const last = data[data.length - 1];
    if (!marker) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(sx(last.x), sy(last.y), 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    if (showSlope && data.length >= 4) {
      const prev = data[data.length - 4];
      const dx = last.x - prev.x;
      if (Math.abs(dx) > 1e-4) {
        const slope = (last.y - prev.y) / dx;
        const span = (xMax - xMin) * 0.14;
        ctx.strokeStyle = slopeColor;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(sx(last.x - span), sy(last.y - slope * span));
        ctx.lineTo(sx(last.x + span * 0.6), sy(last.y + slope * span * 0.6));
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }

  if (marker && Number.isFinite(marker.x) && Number.isFinite(marker.y)) {
    const mx = sx(marker.x);
    const my = sy(marker.y);
    const mCol = marker.color || '#fbbf24';
    ctx.fillStyle = mCol;
    ctx.globalAlpha = 0.25;
    ctx.beginPath();
    ctx.arc(mx, my, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(mx, my, 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  ctx.restore();
}

export function savitzkyGolaySmooth(arr, win = 5) {
  if (arr.length < win) return arr.slice();
  const half = Math.floor(win / 2);
  const coeffs = win === 5 ? [-3, 12, 17, 12, -3] : [1, 2, 1];
  const norm = coeffs.reduce((a, b) => a + b, 0);
  return arr.map((pt, i) => {
    if (i < half || i >= arr.length - half) return pt;
    let sum = 0;
    for (let k = -half; k <= half; k++) sum += arr[i + k].y * coeffs[k + half];
    return { x: pt.x, y: sum / norm };
  });
}
