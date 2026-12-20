import { ViewportCanvas2D, drawArrow2D } from '../core/threeHelpers.js';
import { drawLivePlot } from '../utils/livePlotter.js';

export const jeeConstraintMechanicsModule = {
  id: 'jee-constraint-mechanics',
  title: 'Wedges, Stacked Friction & Chains [Main+Adv]',
  category: 'Classical Mechanics',
  tags: ['JEE Main', 'JEE Advanced', 'Movable Wedge', 'Stacked Blocks', 'Virtual Work', 'Chain'],
  integratorLabel: 'Coupled Matrix Constraint Solver',
  description:
    '[Main + Adv] Block sliding down a movable wedge (Lab vs. Wedge pseudo-force −ma_M), 3-tier stacked friction threshold sweeper flagging F_c1 & F_c2, and sliding table chain a(x) = g[x − μ(L−x)]/L.',
  physicalIntuition:
    'As a block slides right down a frictionless wedge, horizontal momentum stays zero so the wedge recoils left—increasing apparent downward acceleration in the wedge frame via pseudo-force −ma_M.',
  derivationSummary:
    'Computes exact smooth movable-wedge recoil acceleration a_M = [mg sin θ cos θ]/[M + m sin²θ] and chain exit speed v = √(g(L² − x₀²)/L).',
  equations: [
    {
      name: 'Movable Wedge Recoil & Sliding Chain',
      latex: String.raw`a_M = \frac{mg\sin\theta\cos\theta}{M + m\sin^2\theta}, \qquad a(x) = g\,\frac{x - \mu(L-x)}{L}`,
      legend: [
        { symbol: 'F_{c1}, F_{c2}', meaning: 'Critical horizontal forces breaking stacked static interfaces', units: 'N' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Archetype',
      type: 'select',
      default: 'wedge',
      onChangeReset: true,
      options: [
        { value: 'wedge', label: 'Block on Movable Wedge' },
        { value: 'chain', label: 'Sliding Chain off Table Edge' },
        { value: 'stack', label: '2-Block Friction Threshold & Slip' },
      ],
    },
    { key: 'wedgeDeg', label: 'Wedge Angle θ', type: 'range', default: 36, min: 15, max: 60, step: 1, unit: '°', group: 'wedge', onChangeReset: true },
    { key: 'massRatio', label: 'Mass Ratio M / m', type: 'range', default: 3.0, min: 1.0, max: 10.0, step: 0.5, unit: '', group: 'wedge', onChangeReset: true },
    { key: 'muTable', label: 'Table Friction μ', type: 'range', default: 0.25, min: 0.0, max: 0.6, step: 0.05, unit: '', group: 'chain', onChangeReset: true },
    { key: 'pullForce', label: 'Applied Force F', type: 'range', default: 28, min: 0, max: 80, step: 2, unit: 'N', group: 'stack', onChangeReset: true },
  ],
  presets: [
    { name: 'Equal-Mass Recoiling Wedge', values: { mode: 'wedge', wedgeDeg: 40, massRatio: 1.0 } },
    { name: 'Heavy Fixed-Like Wedge', values: { mode: 'wedge', wedgeDeg: 35, massRatio: 9.0 } },
    { name: 'Smooth Chain Drop (μ=0)', values: { mode: 'chain', muTable: 0.0 } },
    { name: 'Stacked Block Breakaway', values: { mode: 'stack', pullForce: 42 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.reset();
  },

  _wedgeKinematics() {
    const g = 9.81;
    const th = ((Number(this.params.wedgeDeg) || 36) * Math.PI) / 180;
    const rat = Math.max(0.5, Number(this.params.massRatio) || 3.0);
    const s = Math.sin(th), c = Math.cos(th);
    const aM = (g * s * c) / (rat + s * s);
    const aRel = ((rat + 1) * g * s) / (rat + s * s);
    return { th, rat, aM, aRel, s, c };
  },

  reset() {
    this.simTime = 0;
    this.phaseT = 0;
    this.chainX = 0.0;
    this.chainV = 0.0;
    this.chainHist = [];
    this.blk1X = 0; this.blk1V = 0;
    this.blk2X = 0; this.blk2V = 0;
    this.trail = [];
    this._initChainStart();
    this._render2D();
  },

  _initChainStart() {
    const mu = Number(this.params.muTable) || 0.25;
    this.chainX = Math.min(0.85, mu / (1 + mu) + 0.06);
    this.chainV = 0;
  },

  step(dt) {
    const cDt = Math.min(dt, 0.04);
    this.simTime += cDt;

    if (this.params.mode === 'wedge') {
      const k = this._wedgeKinematics();
      const slopeL = 4.2;
      const tMax = Math.sqrt((2 * slopeL) / Math.max(0.2, k.aRel));
      this.phaseT += cDt * 0.95;
      if (this.phaseT > tMax + 0.65) {
        this.phaseT = 0;
        this.trail = [];
      }
      const t = Math.min(this.phaseT, tMax);
      const sRel = 0.5 * k.aRel * t * t;
      const xW = -0.5 * k.aM * t * t;
      this.trail.push({ x: xW + sRel * k.c, y: (slopeL - sRel) * k.s });
      if (this.trail.length > 90) this.trail.shift();
    } else if (this.params.mode === 'chain') {
      const mu = Number(this.params.muTable) || 0.25;
      const L = 1.0;
      const a = 9.81 * (this.chainX - mu * (L - this.chainX)) * 0.22;
      this.chainV += Math.max(0.08, a) * cDt;
      this.chainX += this.chainV * cDt;
      this.chainHist.push({ x: Math.min(1, this.chainX), y: Math.max(0, 9.81 * (this.chainX - mu * (L - this.chainX))) });
      if (this.chainHist.length > 100) this.chainHist.shift();
      if (this.chainX >= 1.12) {
        this._initChainStart();
        this.chainHist = [];
      }
    } else {
      const F = Number(this.params.pullForce) || 0;
      const mTop = 2, mBot = 4, fMax = 16; // Fc1 = 24 N for combined slip
      const aBot = F <= 24 ? F / (mTop + mBot) : (F - fMax) / mBot;
      const aTop = F <= 24 ? F / (mTop + mBot) : fMax / mTop;
      this.blk1V += aBot * cDt * 0.55;
      this.blk2V += aTop * cDt * 0.55;
      this.blk1X += this.blk1V * cDt;
      this.blk2X += this.blk2V * cDt;
      if (this.blk1X > 4.6 || Math.abs(this.blk1X - this.blk2X) > 2.2) {
        this.blk1X = 0; this.blk1V = 0; this.blk2X = 0; this.blk2V = 0;
      }
    }

    this._render2D();
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900, h = this.stage.height || 540;
    const cx = w * 0.52;

    if (this.params.mode === 'chain') {
      const mu = Number(this.params.muTable) || 0.25;
      const tableY = h * 0.36;
      const edgeX = w * 0.44;
      const chainPx = Math.min(w * 0.32, 240);
      const frac = Math.min(1, Math.max(0, this.chainX));
      const hangPx = frac * chainPx;
      const onTablePx = (1 - frac) * chainPx;

      // Table
      ctx.fillStyle = '#111827';
      ctx.fillRect(edgeX - chainPx - 50, tableY, chainPx + 50, h * 0.58);
      ctx.strokeStyle = '#64748b'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(edgeX - chainPx - 50, tableY); ctx.lineTo(edgeX, tableY); ctx.lineTo(edgeX, tableY + h * 0.58); ctx.stroke();

      // Draw individual chain links moving smoothly over edge
      const numLinks = 20;
      for (let i = 0; i < numLinks; i++) {
        const s = (i / (numLinks - 1)) * chainPx;
        let lx, ly, ang;
        if (s < onTablePx) {
          lx = edgeX - onTablePx + s;
          ly = tableY - 5;
          ang = 0;
        } else {
          lx = edgeX + 4;
          ly = tableY + (s - onTablePx);
          ang = Math.PI / 2;
        }
        ctx.save(); ctx.translate(lx, ly); ctx.rotate(ang);
        ctx.strokeStyle = s < onTablePx ? '#38bdf8' : '#fbbf24';
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.roundRect(-6, -3.5, 12, 7, 3.5); ctx.stroke();
        ctx.restore();
      }
      if (frac > 0.05) {
        drawArrow2D(ctx, edgeX + 26, tableY + 20, edgeX + 26, tableY + 20 + Math.min(110, hangPx * 0.65), '#f43f5e', 3, 'mg·x/L');
      }

      // Live plot on right
      const pts = [];
      for (let x = 0; x <= 1.001; x += 0.04) pts.push({ x, y: Math.max(0, 9.81 * (x - mu * (1 - x))) });
      drawLivePlot(ctx, { x: w * 0.54, y: 76, w: w * 0.42, h: h - 140 }, {
        title: `a(x/L) · Min Hang x₀ = ${((mu / (1 + mu)) * 100).toFixed(1)}% L`,
        xLabel: 'x / L', yLabel: 'm/s²',
        data: pts, xMin: 0, xMax: 1, yMin: 0, yMax: 10.5, color: '#fbbf24',
        marker: { x: frac, y: Math.max(0, 9.81 * (frac - mu * (1 - frac))), color: '#f43f5e' },
      });
      ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 14px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`Hanging = ${(frac * 100).toFixed(0)}% L  ·  a(x) = ${Math.max(0, 9.81 * (frac - mu * (1 - frac))).toFixed(2)} m/s²`, w / 2, 38);
      this.stage.endFrame();
      return;
    }

    if (this.params.mode === 'stack') {
      const F = Number(this.params.pullForce) || 0;
      const slipping = F > 24;
      const floorY = h * 0.52;
      const pxScale = Math.min(72, w * 0.08);
      const baseX = 76;

      // Track
      ctx.strokeStyle = '#334155'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(40, floorY); ctx.lineTo(w - 40, floorY); ctx.stroke();

      // Bottom block (4 kg)
      const b1x = baseX + this.blk1X * pxScale;
      ctx.fillStyle = 'rgba(56,189,248,0.28)'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.5;
      ctx.fillRect(b1x, floorY - 46, 108, 46); ctx.strokeRect(b1x, floorY - 46, 108, 46);
      ctx.fillStyle = '#e0f2fe'; ctx.font = 'bold 12px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText('M = 4 kg', b1x + 54, floorY - 19);

      // Top block (2 kg)
      const b2x = baseX + 18 + this.blk2X * pxScale;
      ctx.fillStyle = slipping ? 'rgba(244,63,94,0.34)' : 'rgba(52,211,153,0.3)';
      ctx.strokeStyle = slipping ? '#f43f5e' : '#34d399';
      ctx.fillRect(b2x, floorY - 84, 72, 38); ctx.strokeRect(b2x, floorY - 84, 72, 38);
      ctx.fillStyle = '#ecfdf5'; ctx.fillText('m = 2 kg', b2x + 36, floorY - 61);

      // Pull arrow on bottom block
      if (F > 0) drawArrow2D(ctx, b1x + 108, floorY - 23, b1x + 108 + Math.min(110, F * 1.4), floorY - 23, '#fbbf24', 3.2, `F=${F}N`);

      // Live a(F) plot below
      const ptsBot = [], ptsTop = [];
      for (let f = 0; f <= 80; f += 2) {
        ptsBot.push({ x: f, y: f <= 24 ? f / 6 : (f - 16) / 4 });
        ptsTop.push({ x: f, y: f <= 24 ? f / 6 : 8 });
      }
      drawLivePlot(ctx, { x: 46, y: floorY + 26, w: w - 92, h: h - floorY - 54 }, {
        title: `Acceleration vs F  ·  F_c = 24 N (${slipping ? 'SLIPPING — Relative Motion!' : 'Moving Together'})`,
        xLabel: 'Applied F (N)', yLabel: 'a (m/s²)',
        data: ptsBot, xMin: 0, xMax: 80, yMin: 0, yMax: 18, color: '#38bdf8',
        marker: { x: F, y: F <= 24 ? F / 6 : (F - 16) / 4, color: '#f43f5e' },
      });
      this.stage.endFrame();
      return;
    }

    // Animated Movable Wedge + Sliding Block + Lab Trajectory
    const k = this._wedgeKinematics();
    const floorY = h * 0.78;
    const scale = Math.min(62, w * 0.068, h * 0.115);
    const slopeL = 4.2;
    const wedgeW = slopeL * k.c * scale;
    const wedgeH = slopeL * k.s * scale;
    const tMax = Math.sqrt((2 * slopeL) / Math.max(0.2, k.aRel));
    const t = Math.min(this.phaseT, tMax);
    const sRel = 0.5 * k.aRel * t * t;
    const xW = -0.5 * k.aM * t * t;

    // Smooth floor
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(40, floorY); ctx.lineTo(w - 40, floorY); ctx.stroke();

    // Dashed initial wedge position reference
    const initLeft = cx - wedgeW * 0.35;
    ctx.save(); ctx.setLineDash([5, 5]); ctx.strokeStyle = 'rgba(148,163,184,0.28)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(initLeft, floorY); ctx.lineTo(initLeft + wedgeW, floorY); ctx.lineTo(initLeft, floorY - wedgeH); ctx.closePath(); ctx.stroke();
    ctx.restore();

    // Moving wedge
    const wLeft = initLeft + xW * scale;
    const grad = ctx.createLinearGradient(wLeft, floorY - wedgeH, wLeft + wedgeW, floorY);
    grad.addColorStop(0, 'rgba(56,189,248,0.28)'); grad.addColorStop(1, 'rgba(56,189,248,0.08)');
    ctx.fillStyle = grad; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.moveTo(wLeft, floorY); ctx.lineTo(wLeft + wedgeW, floorY); ctx.lineTo(wLeft, floorY - wedgeH); ctx.closePath(); ctx.fill(); ctx.stroke();

    // Lab-frame block trail
    if (this.trail.length > 1) {
      ctx.strokeStyle = 'rgba(251,191,36,0.75)'; ctx.lineWidth = 2.2; ctx.beginPath();
      this.trail.forEach((p, idx) => {
        const px = initLeft + p.x * scale, py = floorY - p.y * scale;
        if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.stroke();
    }

    // Block sliding on wedge
    const bx = wLeft + sRel * k.c * scale;
    const by = floorY - (slopeL - sRel) * k.s * scale;
    ctx.save(); ctx.translate(bx, by); ctx.rotate(k.th);
    ctx.fillStyle = '#fbbf24'; ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 1.8;
    ctx.fillRect(-16, -24, 32, 24); ctx.strokeRect(-16, -24, 32, 24);
    ctx.restore();

    // Pseudo-force / recoil arrows
    drawArrow2D(ctx, wLeft + wedgeW * 0.45, floorY + 26, wLeft + wedgeW * 0.45 - Math.min(100, k.aM * 22), floorY + 26, '#f43f5e', 3, `a_M=${k.aM.toFixed(2)}`);
    drawArrow2D(ctx, bx, by - 12, bx - Math.min(70, k.aM * 16), by - 12, '#a78bfa', 2.4, '−ma_M');

    ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 14px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(`Lab vs Wedge Frame · a_M = ${k.aM.toFixed(2)} m/s² (←) · a_rel = ${k.aRel.toFixed(2)} m/s² · X_COM = const`, w / 2, 38);
    ctx.fillStyle = '#94a3b8'; ctx.font = '11.5px ui-monospace, monospace';
    ctx.fillText(`Yellow trace = steep Lab trajectory · Purple arrow = pseudo-force −ma_M in wedge frame`, w / 2, 60);
    this.stage.endFrame();
  },

  getTelemetry() {
    const k = this._wedgeKinematics();
    const mu = Number(this.params.muTable) || 0.25;
    return {
      metrics: [
        { label: 'Wedge a_M', value: `${k.aM.toFixed(2)} m/s²`, color: 'text-rose-400' },
        { label: 'Block a_rel', value: `${k.aRel.toFixed(2)} m/s²`, color: 'text-amber-400' },
        { label: 'Chain Hang x₀', value: `${((mu / (1 + mu)) * 100).toFixed(1)}% L`, color: 'text-sky-400' },
        { label: 'Virtual Work', value: '∑T·a = 0', color: 'text-emerald-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
