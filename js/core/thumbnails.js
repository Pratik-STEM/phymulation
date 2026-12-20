/**
 * High-DPI Procedural Scientific Thumbnail Renderer
 * Draws a tailored, recognizable physics visual on pure black (#000000)
 * for every simulation module in the gallery.
 */

export function renderSimulationThumbnail(canvas, simId) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = 320;
  const h = 180;
  const dpr = Math.max(2, Math.min(window.devicePixelRatio || 1, 3));
  canvas.width = w * dpr;
  canvas.height = h * dpr;

  ctx.save();
  ctx.scale(dpr, dpr);

  // Pure black background + subtle minimal grid
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
  ctx.lineWidth = 1;
  for (let x = 32; x < w; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 30; y < h; y += 30) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  const drawer = THUMBNAIL_DRAWERS[simId] || drawFallback;
  drawer(ctx, w, h);

  ctx.restore();
}

function drawArrow(ctx, x1, y1, x2, y2, color, width = 1.6) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 2) return;
  const ang = Math.atan2(dy, dx);
  const head = Math.min(7, len * 0.35);

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - head * Math.cos(ang - 0.45), y2 - head * Math.sin(ang - 0.45));
  ctx.lineTo(x2 - head * Math.cos(ang + 0.45), y2 - head * Math.sin(ang + 0.45));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawGlowDot(ctx, x, y, r, color) {
  const grad = ctx.createRadialGradient(x, y, 0, x, y, r * 3);
  grad.addColorStop(0, color);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r * 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

const THUMBNAIL_DRAWERS = {
  'math-fourier-harmonics'(ctx, w, h) {
    // Stacked harmonics
    const harmonics = [1, 3, 5];
    harmonics.forEach((k, idx) => {
      ctx.strokeStyle = idx === 0 ? 'rgba(251,191,36,0.45)' : idx === 1 ? 'rgba(244,63,94,0.45)' : 'rgba(168,85,247,0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      const yBase = 44 + idx * 18;
      for (let i = 0; i <= 160; i++) {
        const s = i / 160;
        const x = 40 + s * (w - 80);
        const y = yBase - (18 / k) * Math.sin(s * Math.PI * 2 * k);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    });

    // Summed square wave with Gibbs overshoot
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i <= 200; i++) {
      const s = i / 200;
      const x = 40 + s * (w - 80);
      let sum = 0;
      for (let k = 1; k <= 13; k += 2) sum += Math.sin(s * Math.PI * 2 * k) / k;
      const y = 128 - sum * 34;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  },

  'math-complex-conformal'(ctx, w, h) {
    const cx = w / 2;
    const cy = h / 2;
    for (let i = -4; i <= 4; i++) {
      ctx.strokeStyle = 'rgba(56,189,248,0.65)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let j = 0; j <= 40; j++) {
        const x = i * 0.42;
        const y = -1.7 + (j / 40) * 3.4;
        const wx = cx + (x * x - y * y) * 26;
        const wy = cy + (2 * x * y) * 24;
        if (j === 0) ctx.moveTo(wx, wy);
        else ctx.lineTo(wx, wy);
      }
      ctx.stroke();

      ctx.strokeStyle = 'rgba(244,63,94,0.65)';
      ctx.beginPath();
      for (let j = 0; j <= 40; j++) {
        const y = i * 0.42;
        const x = -1.7 + (j / 40) * 3.4;
        const wx = cx + (x * x - y * y) * 26;
        const wy = cy + (2 * x * y) * 24;
        if (j === 0) ctx.moveTo(wx, wy);
        else ctx.lineTo(wx, wy);
      }
      ctx.stroke();
    }
    drawGlowDot(ctx, cx, cy, 3.5, '#FBBF24');
  },

  'math-vector-calculus'(ctx, w, h) {
    const cx = w / 2;
    const cy = h / 2 + 6;
    for (let gx = 45; gx <= w - 45; gx += 46) {
      for (let gy = 30; gy <= h - 25; gy += 36) {
        const dx = gx - cx;
        const dy = gy - cy;
        const r = Math.max(20, Math.hypot(dx, dy));
        const vx = (-dy / r) * 18;
        const vy = (dx / r) * 18;
        drawArrow(ctx, gx - vx * 0.4, gy - vy * 0.4, gx + vx * 0.6, gy + vy * 0.6, 'rgba(56,189,248,0.65)', 1.2);
      }
    }
    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52, 28, 0, 0, Math.PI * 2);
    ctx.stroke();
    drawArrow(ctx, cx, cy, cx, cy - 52, '#F43F5E', 2.4);
  },

  'math-special-functions'(ctx, w, h) {
    const cx = w / 2;
    const cy = h / 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.arc(cx, cy, 52, 0, Math.PI * 2);
    ctx.stroke();

    // 4-lobe spherical harmonic Y_3^2 / clover projection
    const lobes = [
      { ang: 0.45, col: 'rgba(56,189,248,0.75)' },
      { ang: Math.PI + 0.45, col: 'rgba(56,189,248,0.75)' },
      { ang: Math.PI / 2 + 0.45, col: 'rgba(244,63,94,0.75)' },
      { ang: -Math.PI / 2 + 0.45, col: 'rgba(244,63,94,0.75)' },
    ];
    lobes.forEach((l) => {
      ctx.fillStyle = l.col;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(l.ang) * 32, cy + Math.sin(l.ang) * 28, 28, 15, l.ang, 0, Math.PI * 2);
      ctx.fill();
    });
  },

  'math-dynamical-eigensystems'(ctx, w, h) {
    // Lorenz butterfly wings
    const drawWing = (color, offset) => {
      let x = 1.0 + offset, y = 1.0, z = 1.0;
      const dt = 0.009;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (let i = 0; i < 650; i++) {
        const dx = 10 * (y - x);
        const dy = x * (28 - z) - y;
        const dz = x * y - (8 / 3) * z;
        x += dx * dt; y += dy * dt; z += dz * dt;
        const px = w / 2 + x * 4.5;
        const py = h - 18 - z * 2.9;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    };
    drawWing('rgba(244,63,94,0.55)', 0.15);
    drawWing('#38BDF8', 0);
  },

  'classical-mechanics'(ctx, w, h) {
    const px = w / 2;
    const py = 36;
    const x1 = px + 44, y1 = py + 32;
    const x2 = x1 + 36, y2 = y1 + 48;

    // Chaotic trail
    ctx.strokeStyle = 'rgba(244,63,94,0.75)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i <= 60; i++) {
      const t = i / 60;
      const tx = x2 - Math.sin(t * 7) * 58 * (1 - t * 0.4);
      const ty = y2 + Math.cos(t * 5.2) * 32 - t * 24;
      if (i === 0) ctx.moveTo(tx, ty);
      else ctx.lineTo(tx, ty);
    }
    ctx.stroke();

    ctx.strokeStyle = '#A1A1AA';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    drawGlowDot(ctx, x1, y1, 5, '#38BDF8');
    drawGlowDot(ctx, x2, y2, 6, '#F43F5E');
    drawArrow(ctx, x2, y2, x2 + 26, y2 - 18, '#22D3EE', 1.8);
  },

  'classical-coupled-oscillators'(ctx, w, h) {
    const y = h / 2 + 6;
    const drawSpring = (xA, xB, col) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      const segs = 14;
      for (let i = 0; i <= segs; i++) {
        const x = xA + (i / segs) * (xB - xA);
        const yy = i === 0 || i === segs ? y : y + (i % 2 === 0 ? -9 : 9);
        if (i === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    };
    ctx.fillStyle = '#27272A';
    ctx.fillRect(28, y - 34, 8, 68);
    ctx.fillRect(w - 36, y - 34, 8, 68);

    drawSpring(36, 98, '#A1A1AA');
    drawSpring(128, 194, '#FBBF24');
    drawSpring(224, w - 36, '#A1A1AA');

    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(98, y - 16, 30, 32);
    ctx.fillStyle = '#F43F5E';
    ctx.fillRect(194, y - 16, 30, 32);
  },

  'classical-rigid-body-top'(ctx, w, h) {
    const cx = w / 2, py = 140;
    // Nutation precession curve
    ctx.strokeStyle = 'rgba(251,191,36,0.75)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i <= 90; i++) {
      const th = (i / 90) * Math.PI * 2;
      const r = 36 + 8 * Math.sin(th * 6);
      const x = cx + Math.cos(th) * r;
      const y = 52 + Math.sin(th) * (r * 0.35);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Tilted spindle + rotor
    ctx.strokeStyle = '#E4E4E7';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx, py);
    ctx.lineTo(cx + 24, 56);
    ctx.stroke();

    ctx.save();
    ctx.translate(cx + 16, 86);
    ctx.rotate(0.28);
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.ellipse(0, 0, 32, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    drawArrow(ctx, cx, py, cx, 32, '#10B981', 1.8);
  },

  'classical-coriolis-foucault'(ctx, w, h) {
    const cx = w / 2, cy = h / 2 + 10;
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 85, 42, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Foucault rosette
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i <= 260; i++) {
      const t = (i / 260) * Math.PI * 6;
      const amp = Math.cos(t * 2.15);
      const x = cx + amp * Math.cos(t * 0.32) * 76;
      const y = cy + amp * Math.sin(t * 0.32) * 35;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    drawGlowDot(ctx, cx + 48, cy - 12, 4, '#38BDF8');
  },

  'classical-central-force'(ctx, w, h) {
    const cx = w / 2 + 24, cy = h / 2;
    drawGlowDot(ctx, cx, cy, 6, '#FBBF24');

    // Hyperbolic Rutherford scattering fan
    const bs = [-46, -30, -16, -6, 6, 16, 30, 46];
    bs.forEach((b) => {
      ctx.strokeStyle = Math.abs(b) < 20 ? 'rgba(56,189,248,0.85)' : 'rgba(125,211,252,0.45)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      const deflect = (24 / (Math.abs(b) + 6)) * Math.sign(b);
      ctx.moveTo(28, cy + b);
      ctx.quadraticCurveTo(cx - 24, cy + b, cx - 20 + Math.cos(deflect) * 90, cy + b + Math.sin(deflect) * 90);
      ctx.stroke();
    });
  },

  'classical-hamiltonian-liouville'(ctx, w, h) {
    const cx = w / 2, cy = h / 2;
    // Separatrix eye
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i <= 100; i++) {
      const x = -110 + (i / 100) * 220;
      const y = 38 * Math.cos((x / 110) * Math.PI * 0.5);
      if (i === 0) ctx.moveTo(cx + x, cy - y);
      else ctx.lineTo(cx + x, cy - y);
    }
    ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i <= 100; i++) {
      const x = -110 + (i / 100) * 220;
      const y = 38 * Math.cos((x / 110) * Math.PI * 0.5);
      if (i === 0) ctx.moveTo(cx + x, cy + y);
      else ctx.lineTo(cx + x, cy + y);
    }
    ctx.stroke();

    // Sheared Liouville filament
    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx - 65, cy - 28);
    ctx.bezierCurveTo(cx - 10, cy - 42, cx + 35, cy - 10, cx + 70, cy + 16);
    ctx.stroke();
  },

  'classical-variational-brachistochrone'(ctx, w, h) {
    const x0 = 48, y0 = 36, x1 = w - 48, y1 = h - 34;
    // Straight ramp
    ctx.strokeStyle = '#71717A';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();

    // Cycloid Brachistochrone
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(x0 + 28, y1 + 14, x1, y1);
    ctx.stroke();

    drawGlowDot(ctx, x0 + 68, y0 + 78, 5, '#38BDF8');
    drawGlowDot(ctx, x0 + 72, y0 + 36, 4.5, '#A1A1AA');
  },

  'classical-three-body-lagrange'(ctx, w, h) {
    const cx = w / 2, cy = h / 2;
    ctx.strokeStyle = 'rgba(56,189,248,0.65)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const t = (i / 120) * Math.PI * 2;
      const x = cx + Math.sin(t) * 86;
      const y = cy + Math.sin(t * 2) * 38;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    drawGlowDot(ctx, cx - 55, cy - 28, 4.5, '#38BDF8');
    drawGlowDot(ctx, cx + 55, cy + 28, 4.5, '#F43F5E');
    drawGlowDot(ctx, cx, cy, 4.5, '#FBBF24');
  },

  'fluid-bernoulli-venturi'(ctx, w, h) {
    const cy = h / 2 + 24;
    // Venturi silhouette
    ctx.strokeStyle = '#71717A';
    ctx.lineWidth = 1.6;
    const drawWall = (sign) => {
      ctx.beginPath();
      for (let i = 0; i <= 80; i++) {
        const s = i / 80;
        const x = 28 + s * (w - 56);
        const u = (s - 0.5) * 2;
        const r = Math.abs(u) < 0.45 ? 32 - 18 * 0.5 * (1 + Math.cos((Math.PI * u) / 0.45)) : 32;
        const y = cy + sign * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };
    drawWall(-1);
    drawWall(1);

    // 3 piezometer columns
    const cols = [{ x: 64, hCol: 54 }, { x: w / 2, hCol: 18 }, { x: w - 64, hCol: 46 }];
    cols.forEach((c) => {
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.strokeRect(c.x - 5, cy - 86, 10, 56);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(c.x - 3, cy - 30 - c.hCol, 6, c.hCol);
    });

    // Flow particles
    for (let i = 0; i < 16; i++) {
      const px = 42 + ((i * 37) % (w - 84));
      const py = cy + ((i % 3) - 1) * 7;
      drawGlowDot(ctx, px, py, 2.2, Math.abs(px - w / 2) < 35 ? '#F43F5E' : '#38BDF8');
    }
  },

  'fluid-viscous-poiseuille'(ctx, w, h) {
    const cy = h / 2;
    ctx.strokeStyle = '#52525B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(30, cy - 46); ctx.lineTo(w - 30, cy - 46);
    ctx.moveTo(30, cy + 46); ctx.lineTo(w - 30, cy + 46);
    ctx.stroke();

    // Parabolic velocity profile vectors
    for (let dy = -38; dy <= 38; dy += 11) {
      const len = 85 * (1 - (dy / 46) ** 2);
      drawArrow(ctx, 84, cy + dy, 84 + len, cy + dy, '#38BDF8', 1.6);
    }
    ctx.strokeStyle = 'rgba(56,189,248,0.45)';
    ctx.beginPath();
    for (let dy = -46; dy <= 46; dy += 2) {
      const x = 84 + 85 * (1 - (dy / 46) ** 2);
      if (dy === -46) ctx.moveTo(x, cy + dy);
      else ctx.lineTo(x, cy + dy);
    }
    ctx.stroke();
  },

  'fluid-hydrostatics-torricelli'(ctx, w, h) {
    // Glass tank
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(56, 30, 78, 120);
    ctx.fillStyle = 'rgba(14,165,233,0.32)';
    ctx.fillRect(58, 62, 74, 86);

    // Floating block
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(82, 50, 26, 24);

    // Parabolic Torricelli jet
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(134, 108);
    ctx.quadraticCurveTo(205, 108, 250, 150);
    ctx.stroke();
  },

  'fluid-karman-vortex'(ctx, w, h) {
    const cy = h / 2;
    ctx.fillStyle = '#E4E4E7';
    ctx.beginPath();
    ctx.arc(82, cy, 18, 0, Math.PI * 2);
    ctx.fill();

    // Alternating vortices
    for (let i = 0; i < 6; i++) {
      const vx = 128 + i * 30;
      const vy = cy + (i % 2 === 0 ? -18 : 18);
      const col = i % 2 === 0 ? 'rgba(56,189,248,0.8)' : 'rgba(244,63,94,0.8)';
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(vx, vy, 11, 0.3, Math.PI * 1.8);
      ctx.stroke();
    }
  },

  'fluid-magnus-potential'(ctx, w, h) {
    const cx = w / 2, cy = h / 2;
    for (let i = -3; i <= 3; i++) {
      const y0 = cy + i * 20;
      ctx.strokeStyle = i < 0 ? 'rgba(56,189,248,0.75)' : 'rgba(161,161,170,0.45)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(30, y0);
      const deflect = i < 0 ? -24 : 18;
      ctx.quadraticCurveTo(cx, y0 + deflect, w - 30, y0);
      ctx.stroke();
    }
    ctx.fillStyle = '#27272A';
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawArrow(ctx, cx, cy, cx, cy - 52, '#10B981', 2.2);
  },

  'fluid-shallow-water'(ctx, w, h) {
    const cx = w / 2, cy = h / 2 + 8;
    for (let r = 14; r <= 72; r += 14) {
      ctx.strokeStyle = `rgba(56,189,248,${1 - r / 90})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * 1.4, r * 0.65, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(cx + 26, cy - 12, 10, 12);
  },

  'electrodynamics-lorentz'(ctx, w, h) {
    // Magnetic field arrows
    for (let x = 50; x <= w - 50; x += 55) {
      drawArrow(ctx, x, h - 28, x, 28, 'rgba(16,185,129,0.28)', 1.2);
    }
    // Helical spiral
    ctx.strokeStyle = '#F43F5E';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 140; i++) {
      const t = i / 140;
      const x = 44 + t * (w - 88) + Math.sin(t * Math.PI * 8) * 18;
      const y = h - 32 - t * 114 + Math.cos(t * Math.PI * 8) * 10;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    drawGlowDot(ctx, w - 52, 40, 5, '#F43F5E');
  },

  'quantum-hydrogen-orbitals'(ctx, w, h) {
    const cx = w / 2, cy = h / 2;
    // 3d_z2 probability cloud stipple
    for (let i = 0; i < 240; i++) {
      const th = (i * 2.39996) % (Math.PI * 2);
      const r = 12 + ((i * 19) % 48);
      const yLobe = Math.cos(th) * r * 1.15;
      const xLobe = Math.sin(th) * r * 0.55;
      if (Math.abs(Math.cos(th)) > 0.55) {
        ctx.fillStyle = 'rgba(56,189,248,0.68)';
        ctx.fillRect(cx + xLobe, cy + yLobe, 1.8, 1.8);
      } else {
        ctx.fillStyle = 'rgba(244,63,94,0.65)';
        ctx.fillRect(cx + Math.cos(th) * 48, cy + Math.sin(th) * 14, 1.8, 1.8);
      }
    }
    drawGlowDot(ctx, cx, cy, 3.5, '#FBBF24');
  },

  'optics-double-slit'(ctx, w, h) {
    const bx = 98, cy = h / 2;
    // Incident plane waves
    ctx.strokeStyle = 'rgba(74,222,128,0.45)';
    ctx.lineWidth = 1.4;
    for (let x = 28; x < bx - 6; x += 14) {
      ctx.beginPath(); ctx.moveTo(x, 34); ctx.lineTo(x, h - 34); ctx.stroke();
    }
    // Barrier with 2 slits
    ctx.fillStyle = '#52525B';
    ctx.fillRect(bx, 24, 6, 44);
    ctx.fillRect(bx, 80, 6, 20);
    ctx.fillRect(bx, 112, 6, 44);

    // Circular interference wavefronts
    [74, 106].forEach((sy) => {
      for (let r = 18; r <= 120; r += 16) {
        ctx.strokeStyle = `rgba(74,222,128,${0.55 - r / 260})`;
        ctx.beginPath();
        ctx.arc(bx + 6, sy, r, -Math.PI * 0.42, Math.PI * 0.42);
        ctx.stroke();
      }
    });

    // Detector screen fringes
    for (let y = 28; y < h - 28; y += 6) {
      const inten = Math.pow(Math.cos((y - cy) * 0.14), 2);
      ctx.fillStyle = `rgba(74,222,128,${0.12 + 0.85 * inten})`;
      ctx.fillRect(w - 38, y, 8, 5);
    }
  },

  'thermo-ideal-gas'(ctx, w, h) {
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.strokeRect(56, 26, w - 112, h - 48);
    ctx.fillStyle = 'rgba(56,189,248,0.45)';
    ctx.fillRect(58, 48, w - 116, 6);

    const cols = ['#38BDF8', '#22D3EE', '#34D399', '#FBBF24', '#F43F5E'];
    for (let i = 0; i < 28; i++) {
      const px = 70 + ((i * 53) % (w - 140));
      const py = 64 + ((i * 37) % (h - 94));
      drawGlowDot(ctx, px, py, 3.2, cols[i % cols.length]);
    }
  },

  'relativity-spacetime-geodesics'(ctx, w, h) {
    const cx = w / 2, cy = h / 2 - 8;
    // Curvature well contour ellipses
    for (let i = 1; i <= 5; i++) {
      const rx = i * 24;
      const ry = i * 10;
      const yOff = (5 - i) * 10;
      ctx.strokeStyle = i <= 2 ? 'rgba(244,63,94,0.55)' : 'rgba(56,189,248,0.38)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(cx, cy + yOff, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Rosette geodesic
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i <= 180; i++) {
      const th = (i / 180) * Math.PI * 6;
      const r = 46 + 26 * Math.cos(th * 0.85);
      const x = cx + Math.cos(th) * r * 1.15;
      const y = cy - 6 + Math.sin(th) * r * 0.45;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    drawGlowDot(ctx, cx, cy + 16, 6, '#FBBF24');
  },

  'classical-newton-collisions'(ctx, w, h) {
    const topY = 24;
    const len = 84;
    const r = 13;
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 75, topY);
    ctx.lineTo(w / 2 + 75, topY);
    ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const ax = w / 2 + (i - 2) * (r * 2);
      const ang = i === 0 ? -0.45 : 0;
      const bx = ax + len * Math.sin(ang);
      const by = topY + len * Math.cos(ang);
      ctx.strokeStyle = 'rgba(148,163,184,0.55)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(ax, topY);
      ctx.lineTo(bx, by);
      ctx.stroke();
      drawGlowDot(ctx, bx, by, r * 0.72, i === 0 ? '#38BDF8' : '#E2E8F0');
    }
  },

  'optics-lenses-mirrors'(ctx, w, h) {
    const cx = w / 2, cy = h / 2 + 8;
    ctx.strokeStyle = 'rgba(148,163,184,0.35)';
    ctx.beginPath();
    ctx.moveTo(20, cy);
    ctx.lineTo(w - 20, cy);
    ctx.stroke();
    // Convex lens silhouette
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 8, 52, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Object & Image arrows + principal rays
    drawArrow(ctx, 64, cy, 64, cy - 36, '#F59E0B', 2.2);
    drawArrow(ctx, w - 74, cy, w - 74, cy + 32, '#38BDF8', 2.2);
    ctx.strokeStyle = '#F43F5E';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(64, cy - 36); ctx.lineTo(cx, cy - 36); ctx.lineTo(w - 74, cy + 32);
    ctx.moveTo(64, cy - 36); ctx.lineTo(w - 74, cy + 32);
    ctx.stroke();
  },

  'optics-standing-waves-doppler'(ctx, w, h) {
    const cy = h / 2;
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 100; i++) {
      const u = i / 100;
      const x = 32 + u * (w - 64);
      const y = cy + 38 * Math.sin(u * Math.PI * 3);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(167,139,250,0.45)';
    ctx.beginPath();
    for (let i = 0; i <= 100; i++) {
      const u = i / 100;
      const x = 32 + u * (w - 64);
      const y = cy - 38 * Math.sin(u * Math.PI * 3);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    for (let k = 0; k <= 3; k++) {
      drawGlowDot(ctx, 32 + (k / 3) * (w - 64), cy, 4, '#34D399');
    }
  },

  'electrodynamics-fields-induction'(ctx, w, h) {
    const cx = w / 2, cy = h / 2;
    // Copper solenoid loops
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.ellipse(cx + 35 + i * 10, cy, 12, 34, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Bar magnet S/N entering coil
    ctx.fillStyle = '#3B82F6';
    ctx.fillRect(cx - 72, cy - 11, 36, 22);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(cx - 36, cy - 11, 36, 22);
    drawArrow(ctx, cx - 64, cy - 34, cx - 10, cy - 34, '#34D399', 2);
  },

  'class8-electromagnet-heating'(ctx, w, h) {
    const cx = w / 2 - 20, cy = h / 2;
    ctx.fillStyle = '#64748B';
    ctx.fillRect(cx - 56, cy - 12, 112, 24);
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 2.5;
    for (let i = -4; i <= 4; i++) {
      ctx.beginPath();
      ctx.ellipse(cx + i * 11, cy, 4, 22, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawGlowDot(ctx, cx + 82, cy, 20, '#38BDF8');
    drawArrow(ctx, cx + 70, cy + 8, cx + 94, cy - 8, '#EF4444', 2.4);
  },

  'class8-forces-friction'(ctx, w, h) {
    const gy = h * 0.68;
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(20, gy); ctx.lineTo(w - 20, gy); ctx.stroke();
    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = '#94A3B8';
    ctx.fillRect(w / 2 - 28, gy - 54, 56, 54);
    ctx.strokeRect(w / 2 - 28, gy - 54, 56, 54);
    drawArrow(ctx, w / 2 + 28, gy - 27, w / 2 + 95, gy - 27, '#38BDF8', 2.6);
    drawArrow(ctx, w / 2, gy - 4, w / 2 - 60, gy - 4, '#F59E0B', 2.4);
  },

  'class8-pressure-winds'(ctx, w, h) {
    const cx = w / 2, cy = h / 2;
    for (let r = 18; r <= 60; r += 16) {
      ctx.strokeStyle = r === 18 ? '#F43F5E' : 'rgba(56,189,248,0.45)';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 1.65);
      ctx.stroke();
    }
    drawGlowDot(ctx, cx, cy, 6, '#F43F5E');
    drawArrow(ctx, cx + 44, cy - 28, cx + 18, cy - 34, '#38BDF8', 2);
    drawArrow(ctx, cx - 44, cy + 28, cx - 18, cy + 34, '#38BDF8', 2);
  },

  'class8-matter-particles'(ctx, w, h) {
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.strokeRect(w * 0.25, 22, w * 0.5, h - 42);
    ctx.fillStyle = '#475569';
    ctx.fillRect(w * 0.25 + 2, 40, w * 0.5 - 4, 8);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 6; c++) {
        const px = w * 0.31 + c * 22 + (r % 2) * 8;
        const py = h - 44 - r * 18;
        drawGlowDot(ctx, px, py, 5, r === 1 && c === 2 ? '#F472B6' : '#38BDF8');
      }
    }
  },

  'class8-light-optics'(ctx, w, h) {
    const cx = w / 2, cy = h / 2;
    ctx.strokeStyle = 'rgba(148,163,184,0.35)';
    ctx.beginPath(); ctx.moveTo(20, cy); ctx.lineTo(w - 20, cy); ctx.stroke();
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx + 12, cy - 52); ctx.quadraticCurveTo(cx - 10, cy, cx + 12, cy + 52);
    ctx.stroke();
    drawArrow(ctx, 64, cy, 64, cy - 36, '#F59E0B', 2.4);
    ctx.strokeStyle = '#F43F5E';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(64, cy - 36); ctx.lineTo(cx, cy - 36); ctx.lineTo(cx - 48, cy); ctx.stroke();
  },

  'class8-sky-astronomy'(ctx, w, h) {
    const cx = w * 0.34, cy = h * 0.52;
    drawGlowDot(ctx, cx, cy, 18, '#FDE047');
    ctx.strokeStyle = 'rgba(56,189,248,0.3)';
    ctx.beginPath(); ctx.ellipse(cx + 30, cy, 92, 42, 0, 0, Math.PI * 2); ctx.stroke();
    const ex = cx + 104, ey = cy - 16;
    drawGlowDot(ctx, ex, ey, 9, '#2563EB');
    ctx.strokeStyle = 'rgba(148,163,184,0.45)';
    ctx.beginPath(); ctx.arc(ex, ey, 22, 0, Math.PI * 2); ctx.stroke();
    drawGlowDot(ctx, ex + 18, ey - 12, 3.5, '#E2E8F0');
  },

  'class8-density-floatation'(ctx, w, h) {
    const tx = w * 0.28, ty = 26, tw = w * 0.34, th = h - 50;
    ctx.fillStyle = 'rgba(56,189,248,0.3)';
    ctx.fillRect(tx, ty + th * 0.32, tw, th * 0.68);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx, ty + th); ctx.lineTo(tx + tw, ty + th); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(tx + tw, ty + th * 0.32); ctx.lineTo(tx + tw + 22, ty + th * 0.38); ctx.stroke();
    ctx.fillStyle = '#D97706';
    ctx.fillRect(tx + tw * 0.28, ty + th * 0.16, 36, 34);
    drawArrow(ctx, tx + tw * 0.65, ty + th * 0.45, tx + tw * 0.65, ty + th * 0.15, '#34D399', 2);
    ctx.fillStyle = 'rgba(56,189,248,0.35)';
    ctx.fillRect(tx + tw + 30, ty + th * 0.68, 42, th * 0.32);
    ctx.strokeRect(tx + tw + 30, ty + th * 0.56, 42, th * 0.44);
  },

  'class8-sound-lab'(ctx, w, h) {
    const cy = h * 0.42;
    ctx.strokeStyle = '#34D399';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let i = 0; i <= 90; i++) {
      const u = i / 90;
      const x = 22 + u * (w - 44);
      const y = cy + 28 * Math.sin(u * Math.PI * 5);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    for (let i = 0; i < 24; i++) {
      const u = i / 23;
      const comp = Math.sin(u * Math.PI * 6);
      const px = 28 + u * (w - 56) + comp * 6;
      drawGlowDot(ctx, px, h * 0.74, comp > 0.3 ? 3.5 : 2.3, comp > 0.3 ? '#FB7185' : '#60A5FA');
    }
  },

  'class8-electrostatics'(ctx, w, h) {
    const cx = w * 0.58, cy = h * 0.36;
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 40, cy + 16, 80, 74);
    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy + 44); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, cy + 44); ctx.lineTo(cx - 22, cy + 78); ctx.moveTo(cx, cy + 44); ctx.lineTo(cx + 22, cy + 78); ctx.stroke();
    ctx.fillStyle = '#BAE6FD';
    ctx.fillRect(28, cy - 10, 74, 16);
    drawGlowDot(ctx, cx - 72, cy - 2, 5, '#F43F5E');
    drawGlowDot(ctx, cx, cy, 5, '#38BDF8');
  },

  'class9-motion-graphs'(ctx, w, h) {
    ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(22, h * 0.34); ctx.lineTo(w - 22, h * 0.34); ctx.stroke();
    for (let i = 0; i < 6; i++) drawGlowDot(ctx, 36 + i * i * 6.5, h * 0.32, 3, '#FBBF24');
    ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(24, h * 0.8); ctx.quadraticCurveTo(w * 0.5, h * 0.45, w - 24, h * 0.52); ctx.stroke();
    ctx.strokeStyle = '#34D399'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(24, h * 0.62); ctx.lineTo(w - 24, h * 0.82); ctx.stroke();
  },

  'class9-forces-momentum'(ctx, w, h) {
    ctx.strokeStyle = '#64748B'; ctx.beginPath(); ctx.moveTo(20, h * 0.64); ctx.lineTo(w - 20, h * 0.64); ctx.stroke();
    ctx.fillStyle = '#38BDF8'; ctx.fillRect(w * 0.25 - 18, h * 0.64 - 28, 36, 28);
    ctx.fillStyle = '#FB7185'; ctx.fillRect(w * 0.68 - 18, h * 0.64 - 28, 36, 28);
    drawArrow(ctx, w * 0.25 + 18, h * 0.64 - 14, w * 0.44, h * 0.64 - 14, '#38BDF8', 2.4);
    drawArrow(ctx, w * 0.68 - 18, h * 0.64 - 14, w * 0.5, h * 0.64 - 14, '#FB7185', 2.4);
  },

  'class9-work-energy-machines'(ctx, w, h) {
    ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(24, 34); ctx.quadraticCurveTo(w * 0.35, h - 18, w * 0.55, h * 0.58); ctx.quadraticCurveTo(w * 0.78, h - 16, w - 24, 42); ctx.stroke();
    drawGlowDot(ctx, w * 0.35, h - 48, 7, '#FBBF24');
  },

  'class9-sound-waves'(ctx, w, h) {
    for (let i = 0; i < 24; i++) {
      const u = i / 23;
      const c = Math.sin(u * Math.PI * 5);
      drawGlowDot(ctx, 24 + u * (w - 48) + c * 6, h * 0.36, c > 0.3 ? 3.5 : 2.2, i === 8 ? '#F43F5E' : c > 0.3 ? '#FBBF24' : '#38BDF8');
    }
    ctx.strokeStyle = '#34D399'; ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i <= 80; i++) {
      const u = i / 80;
      const px = 22 + u * (w - 44);
      const py = h * 0.72 - Math.cos(u * Math.PI * 5) * 20;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  },

  'class9-atomic-models'(ctx, w, h) {
    const cx = w * 0.56, cy = h * 0.5;
    drawGlowDot(ctx, cx, cy, 8, '#F43F5E');
    ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 1.8;
    for (const dy of [-26, -10, 10, 26]) {
      ctx.beginPath(); ctx.moveTo(18, cy + dy); ctx.quadraticCurveTo(cx - 8, cy + dy * 1.1, w - 20, cy + dy * 2.1); ctx.stroke();
    }
  },

  'class9-measurements-pendulum'(ctx, w, h) {
    const px = w * 0.34, py = 24;
    ctx.strokeStyle = '#CBD5E1'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 34, py + 76); ctx.stroke();
    drawGlowDot(ctx, px + 34, py + 76, 9, '#FBBF24');
    ctx.strokeStyle = '#34D399'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(w * 0.56, h - 26); ctx.lineTo(w - 22, 28); ctx.stroke();
  },

  'class9-buoyancy-archimedes'(ctx, w, h) {
    ctx.fillStyle = 'rgba(203,213,225,0.42)';
    ctx.fillRect(w * 0.25, h * 0.44, w * 0.36, h * 0.42);
    ctx.fillStyle = '#475569';
    ctx.fillRect(w * 0.38, h * 0.36, 30, 30);
    drawArrow(ctx, w * 0.72, h * 0.65, w * 0.72, h * 0.35, '#34D399', 2.4);
  },

  'class9-thermal-expansion'(ctx, w, h) {
    ctx.fillStyle = 'rgba(224,242,254,0.85)'; ctx.fillRect(26, 34, w - 52, 18);
    ctx.fillStyle = 'rgba(56,189,248,0.45)'; ctx.fillRect(26, 52, w - 52, 30);
    ctx.fillStyle = 'rgba(30,64,175,0.82)'; ctx.fillRect(26, 82, w - 52, 36);
    ctx.strokeStyle = '#FBBF24'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(34, h - 24); ctx.quadraticCurveTo(w / 2, 46, w - 34, h - 32); ctx.stroke();
  },

  'class10-light-optics'(ctx, w, h) {
    ctx.fillStyle = 'rgba(56,189,248,0.22)'; ctx.fillRect(w * 0.25, h * 0.34, w * 0.5, h * 0.32);
    ctx.strokeStyle = '#F43F5E'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(28, 22); ctx.lineTo(w * 0.4, h * 0.34); ctx.lineTo(w * 0.55, h * 0.66); ctx.lineTo(w - 28, h - 22); ctx.stroke();
  },

  'class10-eye-dispersion'(ctx, w, h) {
    const cx = w * 0.44, cy = h * 0.54;
    ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx - 48, cy + 44); ctx.lineTo(cx + 48, cy + 44); ctx.lineTo(cx, cy - 48); ctx.closePath(); ctx.stroke();
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(16, cy + 12); ctx.lineTo(cx - 22, cy + 8); ctx.stroke();
    ['#EF4444', '#EAB308', '#22C55E', '#3B82F6', '#A855F7'].forEach((c, i) => {
      ctx.strokeStyle = c; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx + 18, cy + 8); ctx.lineTo(w - 18, cy - 16 + i * 16); ctx.stroke();
    });
  },

  'class10-dc-circuits'(ctx, w, h) {
    ctx.strokeStyle = '#64748B'; ctx.lineWidth = 2.5;
    ctx.strokeRect(42, 34, w - 84, h - 68);
    ctx.strokeStyle = '#FBBF24'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(32, h / 2 - 8); ctx.lineTo(52, h / 2 - 8); ctx.stroke();
    drawGlowDot(ctx, w * 0.5, 34, 8, '#34D399');
  },

  'class10-magnetic-effects'(ctx, w, h) {
    const cx = w / 2, cy = h / 2;
    ctx.strokeStyle = '#D97706'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx, cy, 40, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#22D3EE'; ctx.lineWidth = 1.6;
    for (const r of [18, 56, 74]) {
      ctx.beginPath(); ctx.ellipse(cx, cy, r, r * 0.4, 0, 0, Math.PI * 2); ctx.stroke();
    }
  },

  'class10-calorimetry'(ctx, w, h) {
    ctx.strokeStyle = '#F97316'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(22, h - 22); ctx.lineTo(58, h * 0.62); ctx.lineTo(106, h * 0.62); ctx.lineTo(164, h * 0.34); ctx.lineTo(w - 58, h * 0.34); ctx.lineTo(w - 22, 24); ctx.stroke();
  },

  'class10-radioactivity'(ctx, w, h) {
    const cy = h / 2;
    ctx.strokeStyle = '#F43F5E'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(24, cy); ctx.quadraticCurveTo(w * 0.5, cy - 16, w - 24, cy - 42); ctx.stroke();
    ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(24, cy); ctx.quadraticCurveTo(w * 0.5, cy + 36, w - 24, cy + 72); ctx.stroke();
    ctx.strokeStyle = '#34D399'; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(24, cy); ctx.lineTo(w - 24, cy); ctx.stroke();
    ctx.setLineDash([]);
  },

  'class11-measurements'(ctx, w, h) {
    ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2;
    ctx.strokeRect(26, h * 0.36, w - 52, 26);
    ctx.strokeStyle = '#FBBF24'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(w * 0.52, h * 0.68, 28, 0, Math.PI * 2); ctx.stroke();
  },
  'class11-kinematics-plane'(ctx, w, h) {
    ctx.strokeStyle = 'rgba(148,163,184,0.45)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(24, h - 24); ctx.quadraticCurveTo(w * 0.52, 10, w - 24, h - 24); ctx.stroke();
    ctx.strokeStyle = '#34D399'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(24, h - 24); ctx.quadraticCurveTo(w * 0.4, 24, w * 0.72, h - 24); ctx.stroke();
  },
  'class11-laws-of-motion'(ctx, w, h) {
    ctx.save(); ctx.translate(w / 2, h * 0.64); ctx.rotate(-0.34);
    ctx.strokeStyle = '#64748B'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-90, 0); ctx.lineTo(90, 0); ctx.stroke();
    ctx.fillStyle = '#38BDF8'; ctx.fillRect(-22, -26, 44, 24); ctx.restore();
  },
  'class11-work-energy-collisions'(ctx, w, h) {
    ctx.strokeStyle = '#38BDF8'; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.arc(w / 2, h / 2, 46, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    drawGlowDot(ctx, w / 2 + 28, h / 2 - 36, 7, '#FBBF24');
  },
  'class11-rotational-motion'(ctx, w, h) {
    drawGlowDot(ctx, w * 0.3, h * 0.5, 16, '#38BDF8');
    drawGlowDot(ctx, w * 0.55, h * 0.5, 14, '#34D399');
    ctx.strokeStyle = '#F43F5E'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(w * 0.78, h * 0.5, 14, 0, Math.PI * 2); ctx.stroke();
  },
  'class11-gravitation'(ctx, w, h) {
    drawGlowDot(ctx, w / 2, h / 2, 16, '#2563EB');
    ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.ellipse(w / 2 + 12, h / 2, 84, 44, 0.25, 0, Math.PI * 2); ctx.stroke();
    drawGlowDot(ctx, w / 2 + 86, h / 2 + 18, 5, '#FBBF24');
  },
  'class11-elasticity-solids'(ctx, w, h) {
    ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(28, h - 22); ctx.lineTo(w * 0.35, h * 0.36); ctx.quadraticCurveTo(w * 0.62, h * 0.26, w - 34, h * 0.44); ctx.stroke();
  },
  'class11-fluids-extended'(ctx, w, h) {
    ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(w * 0.34, h * 0.52, 22, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(w * 0.66, h * 0.52, 40, 0, Math.PI * 2); ctx.stroke();
  },
  'class11-thermal-properties'(ctx, w, h) {
    ctx.strokeStyle = '#FBBF24'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(22, h - 24); ctx.bezierCurveTo(w * 0.32, 14, w * 0.62, h * 0.45, w - 22, h - 28); ctx.stroke();
  },
  'class11-thermodynamics'(ctx, w, h) {
    ctx.fillStyle = 'rgba(52,211,153,0.22)'; ctx.strokeStyle = '#34D399'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(42, 34); ctx.quadraticCurveTo(w * 0.52, 62, w - 36, h - 42); ctx.lineTo(w - 36, h - 22); ctx.lineTo(42, h - 22); ctx.closePath(); ctx.fill(); ctx.stroke();
  },
  'class11-kinetic-theory'(ctx, w, h) {
    ctx.fillStyle = 'rgba(56,189,248,0.4)';
    [12, 32, 58, 72, 64, 44, 24, 10].forEach((bh, i) => ctx.fillRect(30 + i * 24, h - 22 - bh, 18, bh));
  },
  'class11-oscillations-shm'(ctx, w, h) {
    ctx.strokeStyle = '#34D399'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(w / 2, h / 2, 74, 38, 0, 0, Math.PI * 2); ctx.stroke();
  },
  'class11-waves-acoustics'(ctx, w, h) {
    ctx.strokeStyle = 'rgba(56,189,248,0.5)'; ctx.lineWidth = 1.6;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath(); ctx.arc(w * 0.35 + i * 16, h / 2, 12 + i * 16, 0, Math.PI * 2); ctx.stroke();
    }
    drawGlowDot(ctx, w * 0.72, h / 2, 5, '#F43F5E');
  },

  'class12-electrostatics-gauss'(ctx, w, h) {
    ctx.strokeStyle = '#22D3EE'; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.arc(w / 2, h / 2, 42, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    drawGlowDot(ctx, w / 2 + 12, h / 2, 8, '#F43F5E');
  },
  'class12-potential-capacitance'(ctx, w, h) {
    ctx.fillStyle = '#F43F5E'; ctx.fillRect(w * 0.25, h * 0.34, w * 0.5, 8);
    ctx.fillStyle = '#38BDF8'; ctx.fillRect(w * 0.25, h * 0.62, w * 0.5, 8);
    ctx.fillStyle = 'rgba(167,139,250,0.45)'; ctx.fillRect(w * 0.25, h * 0.42, w * 0.32, h * 0.2);
  },
  'class12-current-electricity'(ctx, w, h) {
    ctx.strokeStyle = '#D97706'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(26, h * 0.64); ctx.lineTo(w - 26, h * 0.64); ctx.stroke();
    drawGlowDot(ctx, w * 0.42, h * 0.54, 7, '#34D399');
  },
  'class12-magnetism-lorentz'(ctx, w, h) {
    ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let i = 0; i <= 60; i++) {
      const t = i / 60;
      const x = 36 + t * (w - 72);
      const y = h / 2 + Math.sin(t * Math.PI * 6) * 32;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  },
  'class12-magnetism-matter'(ctx, w, h) {
    ctx.strokeStyle = '#34D399'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(w / 2, h / 2, 68, 30, -0.45, 0, Math.PI * 2); ctx.stroke();
  },
  'class12-induction-lenz'(ctx, w, h) {
    ctx.strokeStyle = '#D97706'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(w / 2 + 16, h / 2, 34, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#F43F5E'; ctx.fillRect(w / 2 - 64, h / 2 - 12, 46, 24);
  },
  'class12-ac-circuits'(ctx, w, h) {
    drawArrow(ctx, w / 2, h / 2, w / 2 + 52, h / 2 - 22, '#38BDF8', 2.4);
    drawArrow(ctx, w / 2, h / 2, w / 2 + 44, h / 2 + 16, '#34D399', 2.4);
    ctx.strokeStyle = 'rgba(148,163,184,0.35)'; ctx.beginPath(); ctx.arc(w / 2, h / 2, 56, 0, Math.PI * 2); ctx.stroke();
  },
  'class12-em-waves'(ctx, w, h) {
    ctx.strokeStyle = '#F43F5E'; ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i <= 60; i++) { const u = i / 60; const x = 22 + u * (w - 44); const y = h / 2 + Math.sin(u * Math.PI * 4) * 32; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
    ctx.stroke();
    ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i <= 60; i++) { const u = i / 60; const x = 22 + u * (w - 44); const y = h / 2 + Math.sin(u * Math.PI * 4) * 14; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
    ctx.stroke();
  },
  'class12-ray-optics'(ctx, w, h) {
    ctx.strokeStyle = '#FBBF24'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(28, 32); ctx.quadraticCurveTo(w / 2, h - 18, w - 28, 36); ctx.stroke();
  },
  'class12-wave-optics'(ctx, w, h) {
    ctx.fillStyle = 'rgba(52,211,153,0.28)'; ctx.strokeStyle = '#34D399'; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 80; i++) { const u = i / 80 - 0.5; const a = u * 18; const s = a === 0 ? 1 : Math.sin(a) / a; const y = h - 24 - s * s * Math.cos(u * 46) * Math.cos(u * 46) * (h - 54); if (i === 0) ctx.moveTo(24 + (i / 80) * (w - 48), y); else ctx.lineTo(24 + (i / 80) * (w - 48), y); }
    ctx.stroke();
  },
  'class12-photoelectric'(ctx, w, h) {
    ctx.strokeStyle = '#A855F7'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(28, h - 24); ctx.lineTo(w * 0.42, h - 24); ctx.lineTo(w - 28, 28); ctx.stroke();
  },
  'class12-atoms-spectra'(ctx, w, h) {
    [22, 38, 54].forEach((r, i) => { ctx.strokeStyle = i === 1 ? '#34D399' : 'rgba(148,163,184,0.35)'; ctx.beginPath(); ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2); ctx.stroke(); });
  },
  'class12-nuclei'(ctx, w, h) {
    ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(24, h - 22); ctx.quadraticCurveTo(w * 0.34, 24, w - 24, 48); ctx.stroke();
  },
  'class12-semiconductors'(ctx, w, h) {
    ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(24, h - 30); ctx.lineTo(w * 0.65, h - 30); ctx.quadraticCurveTo(w * 0.78, h - 30, w - 28, 24); ctx.stroke();
  },

  'jee-constraint-mechanics'(ctx, w, h) {
    ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(42, h - 26); ctx.lineTo(w - 60, h - 26); ctx.lineTo(42, 36); ctx.closePath(); ctx.stroke();
    drawArrow(ctx, w * 0.55, h - 26, w * 0.35, h - 26, '#F43F5E', 2.4);
  },
  'jee-rigid-body-advanced'(ctx, w, h) {
    ctx.save(); ctx.translate(w / 2 + 24, h - 24); ctx.rotate(0.2);
    ctx.fillStyle = 'rgba(244,63,94,0.35)'; ctx.fillRect(-48, -96, 48, 96); ctx.restore();
    drawArrow(ctx, 28, h - 90, w / 2 - 22, h - 90, '#FBBF24', 2.6);
  },
  'jee-shm-gravity-advanced'(ctx, w, h) {
    ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(w / 2, h / 2, 52, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#FBBF24'; ctx.beginPath(); ctx.arc(w / 2 + 22, h / 2 - 8, 18, 0, Math.PI * 2); ctx.stroke();
  },
  'jee-fluids-solids-advanced'(ctx, w, h) {
    ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(32, 30); ctx.quadraticCurveTo(w / 2, h - 10, w - 32, 30); ctx.stroke();
  },
  'jee-thermo-advanced'(ctx, w, h) {
    ctx.strokeStyle = '#34D399'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(30, 32); ctx.lineTo(w - 30, h - 28); ctx.stroke();
    drawGlowDot(ctx, w * 0.58, h * 0.58, 6, '#FBBF24');
  },
  'jee-waves-doppler-advanced'(ctx, w, h) {
    ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(24, h * 0.72); ctx.bezierCurveTo(w * 0.48, h * 0.72, w * 0.52, h * 0.24, w - 24, h * 0.24); ctx.stroke();
  },
  'jee-electrostatics-advanced'(ctx, w, h) {
    ctx.strokeStyle = '#34D399'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(w / 2, 24); ctx.lineTo(w / 2, h - 24); ctx.stroke();
    drawGlowDot(ctx, w / 2 - 42, h / 2, 8, '#F43F5E');
    ctx.strokeStyle = '#38BDF8'; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(w / 2 + 42, h / 2, 8, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
  },
  'jee-transient-circuits'(ctx, w, h) {
    ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i <= 70; i++) { const u = i / 70; const x = 22 + u * (w - 44); const y = h / 2 + Math.exp(-u * 2.5) * Math.cos(u * 24) * 42; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
    ctx.stroke();
  },
  'jee-emf-magnetism-advanced'(ctx, w, h) {
    ctx.fillStyle = 'rgba(34,211,238,0.18)'; ctx.fillRect(w * 0.36, 20, w * 0.28, h - 40);
    ctx.strokeStyle = '#34D399'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(24, h / 2); ctx.lineTo(w * 0.36, h / 2); ctx.arc(w * 0.36, h / 2 - 28, 28, Math.PI / 2, -Math.PI / 2, true); ctx.stroke();
  },
  'jee-optics-advanced'(ctx, w, h) {
    ctx.strokeStyle = '#34D399'; ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i <= 70; i++) { const u = i / 70; const y = h - 24 - Math.pow(Math.cos((u - 0.62) * 14), 2) * (h - 54); if (i === 0) ctx.moveTo(24 + u * (w - 48), y); else ctx.lineTo(24 + u * (w - 48), y); }
    ctx.stroke();
  },
  'jee-modern-physics-advanced'(ctx, w, h) {
    ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(42, h - 22); ctx.quadraticCurveTo(w * 0.35, h - 78, w - 22, h - 26); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w * 0.45, h - 48); ctx.lineTo(w * 0.46, 22); ctx.lineTo(w * 0.48, h - 48); ctx.stroke();
  },
  'jee-main-electronics-labs'(ctx, w, h) {
    ctx.strokeStyle = '#34D399'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(24, h - 28); ctx.lineTo(w * 0.25, h - 28); ctx.lineTo(w * 0.25, 28); ctx.lineTo(w * 0.55, 28); ctx.lineTo(w * 0.55, h - 28); ctx.lineTo(w - 24, h - 28); ctx.stroke();
  },
};

function drawFallback(ctx, w, h) {
  drawGlowDot(ctx, w / 2, h / 2, 8, '#38BDF8');
}
