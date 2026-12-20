import { ViewportCanvas2D, drawArrow2D } from '../core/threeHelpers.js';

export const jeeFluidsSolidsAdvancedModule = {
  id: 'jee-fluids-solids-advanced',
  title: 'Non-Inertial Fluids & Self-Weight Rod [Main+Adv]',
  category: 'Fluid Mechanics',
  tags: ['JEE Main', 'JEE Advanced', 'Accelerating Tank', 'Paraboloid', 'Thermal Stress', 'Searle'],
  integratorLabel: 'Analytical Non-Inertial Hydrostatics',
  description:
    '[Main + Adv] Horizontally accelerating fluid tank (tan θ = a/g), rotating beaker paraboloid z(r) = z₀ + ω²r²/2g, self-weight elongation ΔL = ρgL²/(2Y), and clamped thermal stress YαΔT.',
  physicalIntuition:
    'In a frame accelerating rightward at a, effective gravity tilts backward by tan θ = a/g—so free liquid surfaces tilt perpendicular to g_eff while submerged helium balloons lean FORWARD! Spinning a bucket forms an exact parabola.',
  derivationSummary:
    'Evaluates tilted surface tan θ = a/g, paraboloid height rise Δz = ω²R²/(2g), self-weight stretch ΔL = ρgL²/(2Y), and thermal stress σ = YαΔT.',
  equations: [
    {
      name: 'Non-Inertial Surface Tilt & Paraboloid',
      latex: String.raw`\tan\theta = \frac{a}{g}, \qquad z(r) = z_0 + \frac{\omega^2 r^2}{2g}, \qquad \Delta L_{\text{self}} = \frac{\rho g L^2}{2Y}`,
      legend: [
        { symbol: 'g_{\\text{eff}}', meaning: 'Effective gravity √(g² + a²) in tank frame', units: 'm/s²' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Archetype',
      type: 'select',
      default: 'paraboloid',
      onChangeReset: true,
      options: [
        { value: 'paraboloid', label: 'Rotating Liquid Paraboloid z(r)' },
        { value: 'accel_tank', label: 'Accelerating Tank (tan θ = a/g)' },
        { value: 'selfweight', label: 'Self-Weight Rod & Thermal Stress' },
      ],
    },
    { key: 'omegaRad', label: 'Spin Speed ω', type: 'range', default: 5.5, min: 0.5, max: 11.0, step: 0.5, unit: 'rad/s', group: 'paraboloid' },
    { key: 'tankAccel', label: 'Tank Accel a', type: 'range', default: 4.5, min: -9.0, max: 9.0, step: 0.5, unit: 'm/s²', group: 'accel_tank' },
    { key: 'rodLenM', label: 'Rod Length L', type: 'range', default: 4.0, min: 1.0, max: 10.0, step: 0.5, unit: 'm', group: 'selfweight' },
    { key: 'deltaTC', label: 'Heating ΔT', type: 'range', default: 80, min: 0, max: 200, step: 10, unit: '°C', group: 'selfweight' },
  ],
  presets: [
    { name: 'Fast Vortex Paraboloid', values: { mode: 'paraboloid', omegaRad: 9.0 } },
    { name: '45° Tilt (a = g)', values: { mode: 'accel_tank', tankAccel: 9.0 } },
    { name: 'Clamped Thermal Stress', values: { mode: 'selfweight', deltaTC: 160 } },
    { name: 'Long Heavy Cable', values: { mode: 'selfweight', rodLenM: 9.0, deltaTC: 0 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.reset();
  },

  reset() {
    this.simTime = 0;
    this.spinAngle = 0;
    this._render2D();
  },

  step(dt) {
    const cDt = Math.min(dt, 0.04);
    this.simTime += cDt;
    this.spinAngle += (Number(this.params.omegaRad) || 5.5) * cDt;
    this._render2D();
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900, h = this.stage.height || 540;
    const cx = w / 2, cy = h * 0.56;

    if (this.params.mode === 'selfweight') {
      const L = Number(this.params.rodLenM) || 4;
      const dT = Number(this.params.deltaTC) || 80;
      const selfMm = ((7870 * 9.81 * L * L) / (2 * 2e11)) * 1000;
      const thermMpa = (2e11 * 12e-6 * dT) / 1e6;
      const heatFrac = Math.min(1, dT / 200);
      const pulse = 1 + 0.08 * Math.sin(this.simTime * 5);

      // Left: Hanging heavy rod with stress gradient
      const rx = w * 0.30, rodTop = 105, rodH = 140 + L * 16 + selfMm * 40 * pulse;
      ctx.strokeStyle = '#64748b'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(rx - 50, rodTop); ctx.lineTo(rx + 50, rodTop); ctx.stroke();
      const sGrad = ctx.createLinearGradient(0, rodTop, 0, rodTop + rodH);
      sGrad.addColorStop(0, '#f43f5e'); sGrad.addColorStop(1, '#38bdf8');
      ctx.fillStyle = sGrad; ctx.fillRect(rx - 18, rodTop, 36, rodH);
      ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 12px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`Self-Weight ΔL`, rx, rodTop + rodH + 22);
      ctx.fillStyle = '#38bdf8'; ctx.fillText(`${selfMm.toFixed(4)} mm`, rx, rodTop + rodH + 40);

      // Right: Clamped heated rod between rigid walls
      const tx = w * 0.68, ty = h * 0.52, tw = 190;
      ctx.fillStyle = '#475569'; ctx.fillRect(tx - tw / 2 - 16, ty - 50, 16, 100); ctx.fillRect(tx + tw / 2, ty - 50, 16, 100);
      const rCol = Math.round(56 + heatFrac * 192), gCol = Math.round(189 - heatFrac * 125), bCol = Math.round(248 - heatFrac * 190);
      ctx.fillStyle = `rgb(${rCol},${gCol},${bCol})`;
      ctx.fillRect(tx - tw / 2, ty - 14 - heatFrac * 3, tw, 28 + heatFrac * 6);
      drawArrow2D(ctx, tx - tw / 2 + 24, ty - 42, tx - tw / 2 - 2, ty - 42, '#fbbf24', 2.4);
      drawArrow2D(ctx, tx + tw / 2 - 24, ty - 42, tx + tw / 2 + 2, ty - 42, '#fbbf24', 2.4);
      ctx.fillStyle = '#f43f5e'; ctx.font = 'bold 12px ui-monospace, monospace';
      ctx.fillText(`Clamped Thermal Stress`, tx, ty + 70);
      ctx.fillText(`σ = YαΔT = ${thermMpa.toFixed(1)} MPa`, tx, ty + 88);

      ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 14px ui-monospace, monospace';
      ctx.fillText('Self-Weight Strain Gradient & Clamped Thermal Stress', cx, 42);
      this.stage.endFrame();
      return;
    }

    if (this.params.mode === 'accel_tank') {
      const a = Number(this.params.tankAccel) || 0;
      const tilt = Math.atan(a / 9.81);
      const tw = 290, th = 165;
      const bounce = Math.sin(this.simTime * 10) * Math.min(2, Math.abs(a) * 0.25);

      ctx.save(); ctx.translate(cx, cy + bounce);
      // Liquid clipped to tank
      ctx.beginPath(); ctx.rect(-tw / 2, -th / 2, tw, th); ctx.clip();
      ctx.fillStyle = 'rgba(56,189,248,0.34)';
      ctx.beginPath();
      ctx.moveTo(-tw / 2, th / 2); ctx.lineTo(tw / 2, th / 2);
      ctx.lineTo(tw / 2, -Math.tan(tilt) * (tw / 2)); ctx.lineTo(-tw / 2, Math.tan(tilt) * (tw / 2));
      ctx.closePath(); ctx.fill();

      // Tethered helium balloon leans FORWARD (in direction of a!)
      const bLen = 78;
      const bx = Math.sin(tilt) * bLen, by = th / 2 - Math.cos(tilt) * bLen;
      ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(0, th / 2); ctx.lineTo(bx, by); ctx.stroke();
      ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(bx, by, 14, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // Tank walls + moving road ticks underneath
      ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 3; ctx.strokeRect(cx - tw / 2, cy - th / 2 + bounce, tw, th);
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath(); ctx.arc(cx - 95, cy + th / 2 + 12 + bounce, 12, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 95, cy + th / 2 + 12 + bounce, 12, 0, Math.PI * 2); ctx.fill();

      // Scrolling road dashes indicating tank motion
      const roadY = cy + th / 2 + 26;
      const drift = (this.simTime * a * 26) % 48;
      ctx.strokeStyle = '#334155'; ctx.lineWidth = 2;
      for (let x = -48; x < w + 48; x += 48) {
        ctx.beginPath(); ctx.moveTo(x - drift, roadY); ctx.lineTo(x - drift + 22, roadY); ctx.stroke();
      }
      if (Math.abs(a) > 0.2) drawArrow2D(ctx, cx - 40, cy - th / 2 - 22, cx - 40 + a * 12, cy - th / 2 - 22, '#34d399', 3, `a=${a.toFixed(1)}`);

      ctx.fillStyle = '#34d399'; ctx.font = 'bold 14.5px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`Surface Tilt θ = atan(a/g) = ${((tilt * 180) / Math.PI).toFixed(1)}° · Balloon tilts FORWARD`, cx, 42);
      this.stage.endFrame();
      return;
    }

    // Animated Rotating Paraboloid Beaker
    const om = Number(this.params.omegaRad) || 5.5;
    const bw = 270, bh = 210, topY = cy - bh / 2, botY = cy + bh / 2;
    const maxRise = Math.min(bh * 0.72, (om * om * 0.125) / (2 * 9.81) * 1800);
    const midY = botY - 96;

    // Spin axis
    ctx.save(); ctx.setLineDash([5, 5]); ctx.strokeStyle = 'rgba(251,191,36,0.45)';
    ctx.beginPath(); ctx.moveTo(cx, topY - 28); ctx.lineTo(cx, botY + 26); ctx.stroke(); ctx.restore();

    // Liquid parabola fill
    ctx.save(); ctx.beginPath(); ctx.rect(cx - bw / 2, topY, bw, bh); ctx.clip();
    ctx.fillStyle = 'rgba(56,189,248,0.34)';
    ctx.beginPath(); ctx.moveTo(cx - bw / 2, botY);
    for (let i = -30; i <= 30; i++) {
      const u = i / 30;
      ctx.lineTo(cx + u * (bw / 2), midY + (0.5 - u * u) * maxRise);
    }
    ctx.lineTo(cx + bw / 2, botY); ctx.closePath(); ctx.fill();

    // Glowing meniscus curve
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3; ctx.beginPath();
    for (let i = -30; i <= 30; i++) {
      const u = i / 30;
      const px = cx + u * (bw / 2), py = midY + (0.5 - u * u) * maxRise;
      if (i === -30) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Swirling fluid particles riding inside the spinning beaker
    for (let k = 0; k < 24; k++) {
      const rr = ((k % 6) + 1) / 6;
      const ang = this.spinAngle + k * 0.85;
      const px = cx + Math.cos(ang) * rr * (bw * 0.44);
      const yBase = midY + (0.5 - rr * rr) * maxRise;
      const py = yBase + 16 + ((k * 17) % 58);
      if (py < botY - 8) {
        ctx.fillStyle = `rgba(186,230,253,${0.4 + 0.45 * Math.sin(ang)})`;
        ctx.beginPath(); ctx.arc(px, py, 3, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();

    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - bw / 2, topY); ctx.lineTo(cx - bw / 2, botY); ctx.lineTo(cx + bw / 2, botY); ctx.lineTo(cx + bw / 2, topY); ctx.stroke();

    ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 14.5px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(`Rotating Paraboloid z(r) = ω²r² / 2g  ·  ω = ${om.toFixed(1)} rad/s`, cx, 42);
    this.stage.endFrame();
  },

  getTelemetry() {
    const om = Number(this.params.omegaRad) || 5.5;
    const tiltDeg = (Math.atan((Number(this.params.tankAccel) || 0) / 9.81) * 180) / Math.PI;
    const rise = (om * om * 0.35 * 0.35) / (2 * 9.81);
    return {
      metrics: [
        { label: 'Paraboloid Rise', value: `${(rise * 100).toFixed(1)} cm`, color: 'text-sky-400' },
        { label: 'Tilt atan(a/g)', value: `${tiltDeg.toFixed(1)}°`, color: 'text-emerald-400' },
        { label: 'Thermal YαΔT', value: `${((2e11 * 12e-6 * Number(this.params.deltaTC)) / 1e6).toFixed(1)} MPa`, color: 'text-rose-400' },
        { label: 'Spin ω', value: `${om.toFixed(1)} rad/s`, color: 'text-amber-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
