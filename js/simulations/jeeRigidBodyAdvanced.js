import { ViewportCanvas2D, drawArrow2D } from '../core/threeHelpers.js';

export const jeeRigidBodyAdvancedModule = {
  id: 'jee-rigid-body-advanced',
  title: 'Toppling, Pure Rolling & Percussion [Adv Heavy]',
  category: 'Classical Mechanics',
  tags: ['JEE Advanced', 'Toppling', 'Slipping', 'Center of Percussion', 'Impulse'],
  integratorLabel: 'Rigid-Body Impulse Criterion Solver',
  description:
    '[Main + Adv | Adv Heavy] Slipping vs. Toppling block pushing criterion (h > b/2μ_s), horizontal impulse height h = I/mR for instant zero-friction pure rolling, and hinged-rod bullet impact at Center of Percussion y = 2L/3.',
  physicalIntuition:
    'Pushing high on a box shifts the normal reaction line forward until it hits the front corner, causing toppling before slipping whenever h > b/2μ_s. Struck at the exact Center of Percussion (2L/3 down a uniform rod), the hinge feels zero horizontal jerk!',
  derivationSummary:
    'Compares F_topple = mgb/(2h) vs F_slip = μ_s mg, instant rolling height h = I/(mR) = βR, and hinge impulse J_h = J(1 − 3y/2L).',
  equations: [
    {
      name: 'Toppling vs. Slipping & Center of Percussion',
      latex: String.raw`F_{\text{top}} = \frac{mgb}{2h}, \qquad h_{\text{roll}} = \frac{I}{mR}, \qquad y_{\text{perc}} = \frac{2}{3}L`,
      legend: [
        { symbol: 'J_h', meaning: 'Horizontal hinge impulse vanishing at y = 2L/3', units: 'N·s' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Archetype',
      type: 'select',
      default: 'topple',
      onChangeReset: true,
      options: [
        { value: 'topple', label: 'Slipping vs. Toppling Lab' },
        { value: 'percussion', label: 'Hinged Rod Center of Percussion' },
        { value: 'impulse_roll', label: 'Instant Pure Rolling Height (I/mR)' },
      ],
    },
    { key: 'pushHeight', label: 'Push Height h/H', type: 'range', default: 0.72, min: 0.1, max: 1.0, step: 0.02, unit: '', onChangeReset: true },
    { key: 'muS', label: 'Static Friction μ_s', type: 'range', default: 0.45, min: 0.1, max: 0.9, step: 0.05, unit: '', group: 'topple', onChangeReset: true },
    { key: 'hitRatio', label: 'Impact Pos y/L', type: 'range', default: 0.67, min: 0.1, max: 1.0, step: 0.01, unit: '', group: 'percussion', onChangeReset: true },
    { key: 'betaShape', label: 'Shape β = I/mR²', type: 'range', default: 0.4, min: 0.4, max: 1.0, step: 0.1, unit: '', group: 'impulse_roll', onChangeReset: true },
  ],
  presets: [
    { name: 'Topples Before Slipping!', values: { mode: 'topple', pushHeight: 0.88, muS: 0.65 } },
    { name: 'Slips Safely Flat', values: { mode: 'topple', pushHeight: 0.25, muS: 0.35 } },
    { name: 'Sweet Spot y = 2L/3 (J_h=0)', values: { mode: 'percussion', hitRatio: 0.67 } },
    { name: 'Sphere Sweet Spot (0.4 R)', values: { mode: 'impulse_roll', betaShape: 0.4, pushHeight: 0.4 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.reset();
  },

  reset() {
    this.simTime = 0;
    this.phase = 0;
    this.boxX = 0; this.boxAngle = 0; this.boxW = 0;
    this.rodTheta = 0; this.rodOmega = 0; this.bulletHit = false;
    this.rollX = 0; this.rollAngle = 0; this.rollV = 0; this.rollW = 0;
    this._render2D();
  },

  step(dt) {
    const cDt = Math.min(dt, 0.04);
    this.simTime += cDt;
    this.phase += cDt;

    if (this.params.mode === 'topple') {
      const b = 120, H = 200;
      const hPx = Number(this.params.pushHeight) * H;
      const mu = Number(this.params.muS) || 0.45;
      const toppleFirst = (b / 2) / Math.max(10, hPx) < mu;
      if (this.phase > 0.6 && this.phase < 3.4) {
        if (toppleFirst) {
          this.boxW += 2.2 * cDt;
          this.boxAngle = Math.min(Math.PI / 2, this.boxAngle + this.boxW * cDt);
        } else {
          this.boxX += 92 * cDt;
        }
      }
      if (this.phase > 3.9) { this.phase = 0; this.boxX = 0; this.boxAngle = 0; this.boxW = 0; }
    } else if (this.params.mode === 'percussion') {
      if (this.phase > 0.85 && !this.bulletHit) {
        this.bulletHit = true;
        this.rodOmega = 2.6 * (Number(this.params.hitRatio) || 0.67);
      }
      if (this.bulletHit) {
        this.rodOmega += -3.6 * Math.sin(this.rodTheta) * cDt - 0.65 * this.rodOmega * cDt;
        this.rodTheta += this.rodOmega * cDt;
      }
      if (this.phase > 4.2) { this.phase = 0; this.rodTheta = 0; this.rodOmega = 0; this.bulletHit = false; }
    } else {
      const beta = Number(this.params.betaShape) || 0.4;
      const hRatio = (Number(this.params.pushHeight) - 0.5) * 2; // map to [-1, 1] relative to center
      const R = 1;
      if (this.phase > 0.65 && this.rollV === 0) {
        this.rollV = 2.2;
        this.rollW = Math.max(-4, Math.min(6, (hRatio / beta) * 2.2));
      }
      if (this.phase > 0.65) {
        const slip = this.rollV - this.rollW * R;
        const fDir = Math.abs(slip) > 0.04 ? -Math.sign(slip) : 0;
        const aFric = fDir * 0.9;
        this.rollV += aFric * cDt;
        this.rollW -= (aFric / beta) * cDt;
        this.rollX += this.rollV * cDt;
        this.rollAngle += this.rollW * cDt;
      }
      if (this.phase > 4.5 || this.rollX > 7.5) { this.phase = 0; this.rollX = 0; this.rollAngle = 0; this.rollV = 0; this.rollW = 0; }
    }

    this._render2D();
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900, h = this.stage.height || 540;
    const cx = w / 2, cy = h * 0.58;

    if (this.params.mode === 'percussion') {
      const yR = Number(this.params.hitRatio) || 0.67;
      const Jhinge = 1 - 1.5 * yR;
      const isSweet = Math.abs(Jhinge) < 0.05;
      const rodH = Math.min(260, h * 0.56), topY = h * 0.22;
      const hy = topY + yR * rodH;

      // Hinge mount + recoil flash if nonzero J_h
      const jerkX = this.bulletHit && this.phase < 1.25 ? -Jhinge * 12 * Math.sin((this.phase - 0.85) * 24) : 0;
      ctx.fillStyle = isSweet ? '#34d399' : '#f43f5e';
      ctx.beginPath(); ctx.arc(cx + jerkX, topY, 9, 0, Math.PI * 2); ctx.fill();

      // Swinging rod
      ctx.save(); ctx.translate(cx + jerkX, topY); ctx.rotate(-this.rodTheta);
      ctx.fillStyle = '#334155'; ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2;
      ctx.fillRect(-7, 0, 14, rodH); ctx.strokeRect(-7, 0, 14, rodH);
      // Mark sweet spot 2L/3
      ctx.fillStyle = '#34d399';
      ctx.beginPath(); ctx.arc(0, (2 / 3) * rodH, 5, 0, Math.PI * 2); ctx.fill();
      // Target point marker
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath(); ctx.arc(0, yR * rodH, 6, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // Flying bullet before impact
      if (!this.bulletHit) {
        const bx = cx - 190 + (this.phase / 0.85) * 182;
        ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(bx, hy, 6, 0, Math.PI * 2); ctx.fill();
        drawArrow2D(ctx, bx - 38, hy, bx - 8, hy, '#fbbf24', 2.4, 'J');
      } else if (this.phase < 1.6) {
        drawArrow2D(ctx, cx, topY, cx - Jhinge * 100, topY, isSweet ? '#34d399' : '#f43f5e', 3, `J_h=${Jhinge.toFixed(2)}J`);
      }

      ctx.fillStyle = isSweet ? '#34d399' : '#e2e8f0';
      ctx.font = 'bold 15px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(isSweet ? 'CENTER OF PERCUSSION (y = 2L/3) — ZERO HINGE IMPULSE!' : `Hinge Impulse J_h = ${Jhinge.toFixed(2)} J (Green dot = 2L/3 sweet spot)`, cx, 46);
      this.stage.endFrame();
      return;
    }

    if (this.params.mode === 'impulse_roll') {
      const beta = Number(this.params.betaShape) || 0.4;
      const R = 54;
      const floorY = h * 0.72;
      const startX = 110;
      const px = startX + this.rollX * 68;
      const py = floorY - R;
      const hRel = (Number(this.params.pushHeight) - 0.5) * 2;
      const sweet = Math.abs(hRel - beta) < 0.08;

      ctx.strokeStyle = '#334155'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(40, floorY); ctx.lineTo(w - 40, floorY); ctx.stroke();

      // Draw sweet spot dashed line
      ctx.save(); ctx.setLineDash([5, 5]); ctx.strokeStyle = 'rgba(52,211,153,0.45)';
      ctx.beginPath(); ctx.moveTo(60, py - beta * R); ctx.lineTo(w - 60, py - beta * R); ctx.stroke();
      ctx.restore();

      // Rolling body with spoke
      ctx.save(); ctx.translate(px, py); ctx.rotate(this.rollAngle);
      ctx.fillStyle = sweet ? 'rgba(52,211,153,0.2)' : 'rgba(56,189,248,0.2)';
      ctx.strokeStyle = sweet ? '#34d399' : '#38bdf8'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(R, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -R); ctx.strokeStyle = '#fbbf24'; ctx.stroke();
      ctx.restore();

      if (this.phase < 0.65) {
        const hitY = py - hRel * R;
        drawArrow2D(ctx, px - 90, hitY, px - R - 4, hitY, '#fbbf24', 3.2, `J (h=${hRel.toFixed(2)}R)`);
      }

      const slip = this.rollV - this.rollW;
      ctx.fillStyle = sweet ? '#34d399' : Math.abs(slip) > 0.12 ? '#f43f5e' : '#38bdf8';
      ctx.font = 'bold 14px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(sweet ? `INSTANT PURE ROLLING at h = βR = ${beta.toFixed(2)}R (Zero Friction Impulse!)` : `Slipping Speed v − ωR = ${slip.toFixed(2)} m/s · Green line = βR (${beta.toFixed(2)}R)`, cx, 46);
      this.stage.endFrame();
      return;
    }

    // Animated Slipping vs Toppling
    const b = 104, H = 180;
    const hPx = Number(this.params.pushHeight) * H;
    const mu = Number(this.params.muS) || 0.45;
    const toppleFirst = (b / 2) / Math.max(10, hPx) < mu;
    const floorY = h * 0.78;
    const basePivotX = cx - 40 + this.boxX;

    ctx.strokeStyle = '#475569'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(40, floorY); ctx.lineTo(w - 40, floorY); ctx.stroke();

    ctx.save();
    ctx.translate(basePivotX + b / 2, floorY);
    ctx.rotate(this.boxAngle);
    ctx.fillStyle = toppleFirst ? 'rgba(244,63,94,0.28)' : 'rgba(56,189,248,0.28)';
    ctx.strokeStyle = toppleFirst ? '#f43f5e' : '#38bdf8'; ctx.lineWidth = 2.6;
    ctx.fillRect(-b, -H, b, H); ctx.strokeRect(-b, -H, b, H);
    drawArrow2D(ctx, -b - 82, -hPx, -b - 2, -hPx, '#fbbf24', 3.2, 'F');
    // Shifting Normal Reaction arrow
    const nShift = Math.min(b / 2, mu * hPx * 0.9);
    drawArrow2D(ctx, -b / 2 + nShift, 4, -b / 2 + nShift, -54, '#34d399', 2.8, 'N');
    ctx.restore();

    ctx.fillStyle = toppleFirst ? '#f43f5e' : '#34d399';
    ctx.font = 'bold 15px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(toppleFirst ? 'TOPPLES FIRST! (h > b / 2μ_s) — N hits front corner' : 'SLIPS FIRST! (h ≤ b / 2μ_s) — Slides flat cleanly', cx, 46);
    this.stage.endFrame();
  },

  getTelemetry() {
    const mu = Number(this.params.muS) || 0.45;
    const topFirst = (0.5 * 104) / Math.max(10, Number(this.params.pushHeight) * 180) < mu;
    return {
      metrics: [
        { label: 'Criterion', value: topFirst ? 'TOPPLES' : 'SLIPS', color: topFirst ? 'text-rose-400' : 'text-emerald-400' },
        { label: 'Hinge Impulse', value: `${(1 - 1.5 * Number(this.params.hitRatio)).toFixed(2)} J`, color: 'text-amber-400' },
        { label: 'Sweet Spot h', value: `${Number(this.params.betaShape).toFixed(2)} R`, color: 'text-sky-400' },
        { label: 'Static μ_s', value: `${mu.toFixed(2)}`, color: 'text-cyan-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
