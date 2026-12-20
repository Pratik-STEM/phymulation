/**
 * High-DPI Canvas 2D Scientific Plotting Engine
 * Renders live telemetry curves, phase portraits, histograms + theoretical overlays.
 */

export class Chart2D {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  /**
   * Render a scientific chart spec returned by module.getTelemetry().charts[i].
   * @param {object} spec
   * @param {object} [options]
   */
  render(spec, options = {}) {
    if (!spec || !this.canvas || !this.ctx) return;

    const logScale = Boolean(options.logScale ?? spec.logScale);

    const rect = this.canvas.getBoundingClientRect();
    const cssW = Math.max(220, rect.width || 320);
    const cssH = spec.height || 175;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const targetW = Math.round(cssW * dpr);
    const targetH = Math.round(cssH * dpr);
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
      this.canvas.style.height = `${cssH}px`;
    }

    const ctx = this.ctx;
    ctx.save();
    ctx.scale(dpr, dpr);

    // Background
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, cssW, cssH);

    const pad = { top: 26, right: 14, bottom: 28, left: 48 };
    const plotW = Math.max(40, cssW - pad.left - pad.right);
    const plotH = Math.max(40, cssH - pad.top - pad.bottom);

    const seriesList = spec.series || [];

    // Inspect magnitudes for safe linear & universal log scaling
    let xMin = spec.xMin ?? Infinity;
    let xMax = spec.xMax ?? -Infinity;
    let yMin = spec.yMin ?? Infinity;
    let yMax = spec.yMax ?? -Infinity;
    let hasNegative = false;
    let minPosMag = Infinity;
    let maxAbsMag = 0;

    const inspectVal = (py) => {
      if (!Number.isFinite(py)) return;
      if (py < 0) hasNegative = true;
      const mag = Math.abs(py);
      if (mag > 1e-12 && mag < minPosMag) minPosMag = mag;
      if (mag > maxAbsMag) maxAbsMag = mag;
    };

    for (const s of seriesList) {
      const pts = s.data || [];
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const px = Array.isArray(p) ? p[0] : p.x;
        const py = Array.isArray(p) ? p[1] : p.y;
        if (!Number.isFinite(px) || !Number.isFinite(py)) continue;
        if (spec.xMin === undefined && px < xMin) xMin = px;
        if (spec.xMax === undefined && px > xMax) xMax = px;
        if (spec.yMin === undefined && py < yMin) yMin = py;
        if (spec.yMax === undefined && py > yMax) yMax = py;
        inspectVal(py);
      }
    }

    if (spec.histogram && Array.isArray(spec.histogram.bins)) {
      const h = spec.histogram;
      if (spec.xMin === undefined) xMin = Math.min(xMin, h.minX ?? 0);
      if (spec.xMax === undefined) xMax = Math.max(xMax, h.maxX ?? 1);
      for (const b of h.bins) {
        if (spec.yMin === undefined && 0 < yMin) yMin = 0;
        if (spec.yMax === undefined && b > yMax) yMax = b;
        inspectVal(b);
      }
    }

    // Title (+ LOG |y| tag if logarithmic mode active)
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '600 11px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const titleStr = logScale ? `${spec.title || 'Telemetry'} (${hasNegative ? 'log |y|' : 'log y'})` : (spec.title || 'Telemetry');
    ctx.fillText(titleStr, 10, 7);

    if (!Number.isFinite(xMin) || !Number.isFinite(xMax) || xMin === xMax) {
      xMin = 0;
      xMax = 1;
    }

    let logMinExp = -3;
    let logMaxExp = 1;
    if (logScale) {
      const hiMag = Math.max(maxAbsMag, Number.isFinite(yMax) ? Math.abs(yMax) : 0, 1e-6);
      const loMag = Number.isFinite(minPosMag) ? Math.max(minPosMag, hiMag * 1e-4) : hiMag * 1e-3;
      logMaxExp = Math.ceil(Math.log10(hiMag) + 0.05);
      logMinExp = Math.min(logMaxExp - 1, Math.floor(Math.log10(Math.max(loMag, 1e-9))));
      if (logMaxExp - logMinExp > 6) logMinExp = logMaxExp - 6;
    } else {
      if (!Number.isFinite(yMin) || !Number.isFinite(yMax)) {
        yMin = 0;
        yMax = 1;
      }
      if (Math.abs(yMax - yMin) < 1e-9) {
        const padVal = Math.max(0.5, Math.abs(yMax) * 0.2);
        yMin -= padVal;
        yMax += padVal;
      } else if (spec.yMin === undefined || spec.yMax === undefined) {
        const span = yMax - yMin;
        if (spec.yMin === undefined) yMin -= span * 0.08;
        if (spec.yMax === undefined) yMax += span * 0.1;
      }
    }

    const mapX = (x) => pad.left + ((x - xMin) / (xMax - xMin)) * plotW;
    const mapY = (y) => {
      if (!logScale) {
        return pad.top + plotH - ((y - yMin) / (yMax - yMin)) * plotH;
      }
      const floorVal = Math.pow(10, logMinExp);
      const mag = Math.max(hasNegative ? Math.abs(y) : y, floorVal);
      const exp = Math.log10(mag);
      const clampedT = Math.max(0, Math.min(1, (exp - logMinExp) / (logMaxExp - logMinExp)));
      return pad.top + plotH - clampedT * plotH;
    };

    // Gridlines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
    ctx.lineWidth = 1;
    const xTicks = 4;

    ctx.font = '10px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#71717A';

    if (logScale) {
      const spanExp = Math.max(1, logMaxExp - logMinExp);
      const stepExp = spanExp > 4 ? Math.ceil(spanExp / 4) : 1;
      for (let e = logMinExp; e <= logMaxExp; e += stepExp) {
        const t = 1 - (e - logMinExp) / spanExp;
        const py = pad.top + t * plotH;
        ctx.beginPath();
        ctx.moveTo(pad.left, py);
        ctx.lineTo(pad.left + plotW, py);
        ctx.stroke();

        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(formatLogTick(e), pad.left - 5, py);
      }
    } else {
      const yTicks = 4;
      for (let i = 0; i <= yTicks; i++) {
        const t = i / yTicks;
        const val = yMin + (1 - t) * (yMax - yMin);
        const py = pad.top + t * plotH;
        ctx.beginPath();
        ctx.moveTo(pad.left, py);
        ctx.lineTo(pad.left + plotW, py);
        ctx.stroke();

        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(formatAxisNum(val), pad.left - 5, py);
      }
    }

    for (let i = 0; i <= xTicks; i++) {
      const t = i / xTicks;
      const val = xMin + t * (xMax - xMin);
      const px = pad.left + t * plotW;
      ctx.beginPath();
      ctx.moveTo(px, pad.top);
      ctx.lineTo(px, pad.top + plotH);
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(formatAxisNum(val), px, pad.top + plotH + 4);
    }

    // Zero line if linear inside y-range
    if (!logScale && yMin < 0 && yMax > 0) {
      const zeroY = mapY(0);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.beginPath();
      ctx.moveTo(pad.left, zeroY);
      ctx.lineTo(pad.left + plotW, zeroY);
      ctx.stroke();
    }

    // Clip to plot area
    ctx.save();
    ctx.beginPath();
    ctx.rect(pad.left, pad.top, plotW, plotH);
    ctx.clip();

    // Optional Histogram Bars
    if (spec.histogram && Array.isArray(spec.histogram.bins) && spec.histogram.bins.length > 0) {
      const { bins, minX, maxX, color = 'rgba(56, 189, 248, 0.42)', borderColor = 'rgba(56, 189, 248, 0.85)' } = spec.histogram;
      const binW = (maxX - minX) / bins.length;
      const baseY = logScale ? pad.top + plotH : mapY(Math.max(yMin, 0));

      for (let i = 0; i < bins.length; i++) {
        const bx0 = mapX(minX + i * binW);
        const bx1 = mapX(minX + (i + 1) * binW);
        const by = mapY(bins[i]);
        const h = Math.max(0, baseY - by);
        ctx.fillStyle = color;
        ctx.fillRect(bx0 + 1, by, Math.max(1, bx1 - bx0 - 2), h);
        ctx.strokeStyle = borderColor;
        ctx.lineWidth = 0.8;
        ctx.strokeRect(bx0 + 1, by, Math.max(1, bx1 - bx0 - 2), h);
      }
    }

    // Plot Line Series
    for (const s of seriesList) {
      const pts = s.data || [];
      if (pts.length < 2) continue;

      ctx.save();
      ctx.strokeStyle = s.color || '#38BDF8';
      ctx.lineWidth = s.lineWidth || 1.75;
      if (s.dashed) ctx.setLineDash([5, 4]);

      ctx.beginPath();
      let started = false;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const px = mapX(Array.isArray(p) ? p[0] : p.x);
        const py = mapY(Array.isArray(p) ? p[1] : p.y);
        if (!Number.isFinite(px) || !Number.isFinite(py)) continue;
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.stroke();

      // Optional fill under curve (linear only cleanly)
      if (!logScale && s.fillColor && started) {
        const last = pts[pts.length - 1];
        const first = pts[0];
        const lastX = mapX(Array.isArray(last) ? last[0] : last.x);
        const firstX = mapX(Array.isArray(first) ? first[0] : first.x);
        const zeroY = mapY(Math.max(yMin, 0));
        ctx.lineTo(lastX, zeroY);
        ctx.lineTo(firstX, zeroY);
        ctx.closePath();
        ctx.fillStyle = s.fillColor;
        ctx.fill();
      }
      ctx.restore();
    }

    // Optional Highlight Marker(s)
    if (Array.isArray(spec.markers)) {
      for (const m of spec.markers) {
        const mx = mapX(m.x);
        const my = mapY(m.y);
        if (!Number.isFinite(mx) || !Number.isFinite(my)) continue;
        ctx.fillStyle = m.color || '#F43F5E';
        ctx.beginPath();
        ctx.arc(mx, my, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#070B14';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    ctx.restore(); // end clip

    // Plot border
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1;
    ctx.strokeRect(pad.left, pad.top, plotW, plotH);

    // Axis Labels
    if (spec.xLabel) {
      ctx.fillStyle = '#94A3B8';
      ctx.font = '10px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText(spec.xLabel, pad.left + plotW, cssH - 2);
    }

    ctx.restore();
  }
}

function formatLogTick(exp) {
  if (exp === 0) return '1';
  if (exp === 1) return '10';
  if (exp === 2) return '100';
  if (exp === -1) return '0.1';
  if (exp === -2) return '0.01';
  return `1e${exp}`;
}

function formatAxisNum(val) {
  const abs = Math.abs(val);
  if (abs === 0) return '0';
  if (abs >= 1000 || abs < 0.01) return val.toExponential(1);
  if (abs >= 100) return val.toFixed(0);
  if (abs >= 10) return val.toFixed(1);
  return val.toFixed(2);
}
