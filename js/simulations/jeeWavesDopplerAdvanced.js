import { ViewportCanvas2D } from '../core/threeHelpers.js';
import { drawLivePlot } from '../utils/livePlotter.js';

export const jeeWavesDopplerAdvancedModule = {
  id: 'jee-waves-doppler-advanced',
  title: 'Composite Strings, End Correction & 2D Doppler',
  category: 'Optics & Waves',
  tags: ['JEE Main', 'JEE Advanced', 'Composite String', 'End Correction', 'Oblique Doppler'],
  integratorLabel: 'Analytical Wave Impedance + Retarded Time',
  description:
    '[Main + Adv | Doppler: Adv Only] Joined-string amplitude reflection/transmission (A_r, A_t), Resonance Tube end-correction practical (e = (l₂−3l₁)/2), and 2D oblique moving-source Doppler S-curve.',
  physicalIntuition:
    'Entering a denser string (v₂ < v₁) flips the reflected wave upside down (A_r < 0). Real resonance columns push their pressure node slightly past the open rim by end correction e ≈ 0.6 r.',
  derivationSummary:
    'Computes exact junction ratios A_r = (v₂−v₁)/(v₂+v₁) and A_t = 2v₂/(v₂+v₁), resonance speed v = 2f(l₂−l₁), and oblique Doppler f_obs = fv/(v − v_s cos θ).',
  equations: [
    {
      name: 'String Junction & Resonance End Correction',
      latex: String.raw`A_r = \frac{v_2-v_1}{v_2+v_1}A_i, \qquad \lambda = 2(l_2 - l_1), \qquad e = \frac{l_2 - 3l_1}{2}`,
      legend: [
        { symbol: 'e', meaning: 'Pipe open-end correction (~0.6 r)', units: 'cm' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Archetype',
      type: 'select',
      default: 'junction',
      onChangeReset: true,
      options: [
        { value: 'junction', label: 'Composite String Junction (μ₁, μ₂)' },
        { value: 'endcorr', label: 'Resonance Tube End Correction' },
        { value: 'oblique', label: '2D Oblique Doppler S-Curve [Adv]' },
      ],
    },
    { key: 'vRatio', label: 'Speed Ratio v₂ / v₁', type: 'range', default: 0.45, min: 0.2, max: 2.5, step: 0.05, unit: '', group: 'junction', onChangeReset: true },
    { key: 'l1Cm', label: '1st Resonance l₁', type: 'range', default: 16.0, min: 10, max: 25, step: 0.5, unit: 'cm', group: 'endcorr' },
    { key: 'l2Cm', label: '2nd Resonance l₂', type: 'range', default: 50.5, min: 35, max: 75, step: 0.5, unit: 'cm', group: 'endcorr' },
    { key: 'vSource', label: 'Source Speed v_s', type: 'range', default: 60, min: 10, max: 140, step: 5, unit: 'm/s', group: 'oblique' },
  ],
  presets: [
    { name: 'Into Denser Rope (Inverted!)', values: { mode: 'junction', vRatio: 0.4 } },
    { name: 'Into Lighter Rope (Upright)', values: { mode: 'junction', vRatio: 2.1 } },
    { name: 'Lab End Correction (1.25 cm)', values: { mode: 'endcorr', l1Cm: 16, l2Cm: 50.5 } },
    { name: 'Fast Oblique Doppler Pass', values: { mode: 'oblique', vSource: 100 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.reset();
  },

  reset() {
    this.simTime = 0;
    this.pulseT = 0;
    this._render2D();
  },

  step(dt) {
    const cDt = Math.min(dt, 0.04);
    this.simTime += cDt;
    this.pulseT = (this.pulseT + cDt * 0.55) % 2.4;
    this._render2D();
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900, h = this.stage.height || 540;
    const cx = w / 2;

    if (this.params.mode === 'oblique') {
      const vs = Number(this.params.vSource) || 60;
      const u = (this.simTime * 0.22) % 1;
      const srcX = -200 + u * 400;
      const cosT = -srcX / Math.hypot(srcX, 60);
      const fNow = (440 * 343) / (343 - vs * cosT);

      // Top panel: moving source emitting expanding circular wavefronts past listener
      const sy = 135, ly = sy + 64;
      const sx = cx + srcX * Math.min(1.4, (w - 140) / 400);
      ctx.save(); ctx.beginPath(); ctx.rect(24, 58, w - 48, 175); ctx.clip();
      for (let k = 0; k < 8; k++) {
        const age = ((this.simTime * 1.4 - k * 0.22) % 1.76 + 1.76) % 1.76;
        const emitX = sx - age * vs * 0.72;
        const r = age * 92;
        ctx.strokeStyle = `rgba(56,189,248,${Math.max(0, 0.55 - age * 0.3)})`; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(emitX, sy, r, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(sx, sy, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#34d399'; ctx.beginPath(); ctx.arc(cx, ly, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#34d399'; ctx.font = 'bold 11px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText('LISTENER (d = 60 m)', cx, ly + 18);
      ctx.restore();

      const pts = [];
      for (let x = -200; x <= 200; x += 8) {
        const ct = -x / Math.hypot(x, 60);
        pts.push({ x, y: (440 * 343) / (343 - vs * ct) });
      }
      drawLivePlot(ctx, { x: 42, y: 248, w: w - 84, h: h - 282 }, {
        title: `Observed Frequency f_obs(x) = ${fNow.toFixed(1)} Hz (f₀ = 440 Hz, v_s = ${vs} m/s)`,
        xLabel: 'Source x (m)', yLabel: 'Hz',
        data: pts, xMin: -200, xMax: 200, yMin: 260, yMax: 740, color: '#38bdf8',
        marker: { x: srcX, y: fNow, color: '#fbbf24' },
      });
      ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 14px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText('2D Oblique Doppler Wavefronts & S-Curve', cx, 36);
      this.stage.endFrame();
      return;
    }

    if (this.params.mode === 'endcorr') {
      const l1 = Number(this.params.l1Cm) || 16, l2 = Number(this.params.l2Cm) || 50.5;
      const lam = 2 * (l2 - l1);
      const e = (l2 - 3 * l1) / 2;
      const vib = Math.sin(this.simTime * 14);
      const pipeTop = 108, pipeH = 310;
      const drawTube = (tx, lenCm, modeN, lbl) => {
        const waterPx = (lenCm / 65) * (pipeH - 28);
        ctx.fillStyle = 'rgba(56,189,248,0.28)'; ctx.fillRect(tx - 34, pipeTop + waterPx, 68, pipeH - waterPx);
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(tx - 34, pipeTop); ctx.lineTo(tx - 34, pipeTop + pipeH); ctx.lineTo(tx + 34, pipeTop + pipeH); ctx.lineTo(tx + 34, pipeTop); ctx.stroke();
        // Standing wave extending e above the open rim
        const ePx = Math.max(4, Math.min(24, (e / 65) * pipeH * 4));
        ctx.strokeStyle = '#34d399'; ctx.lineWidth = 2.6;
        for (const sgn of [-1, 1]) {
          ctx.beginPath();
          for (let i = 0; i <= 40; i++) {
            const f = i / 40;
            const y = (pipeTop - ePx) + f * (waterPx + ePx);
            const env = Math.cos(f * (modeN * Math.PI / 2));
            const x = tx + sgn * env * vib * 26;
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
        ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 12px ui-monospace, monospace'; ctx.textAlign = 'center';
        ctx.fillText(`${lbl} = ${lenCm.toFixed(1)} cm`, tx, pipeTop + pipeH + 24);
      };
      drawTube(w * 0.34, l1, 1, '1st Res. l₁');
      drawTube(w * 0.66, l2, 3, '2nd Res. l₂');
      ctx.fillStyle = '#34d399'; ctx.font = 'bold 15px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`λ = 2(l₂ − l₁) = ${lam.toFixed(1)} cm  ·  End Correction e = (l₂ − 3l₁)/2 = ${e.toFixed(2)} cm`, cx, 48);
      ctx.fillStyle = '#94a3b8'; ctx.font = '11.5px ui-monospace, monospace';
      ctx.fillText('Green standing wave peaks slightly above open rim (antinode offset e ≈ 0.6r)', cx, 72);
      this.stage.endFrame();
      return;
    }

    // Animated Composite String Junction (incident -> reflected + transmitted!)
    const r = Number(this.params.vRatio) || 0.45;
    const Ar = (r - 1) / (r + 1);
    const At = (2 * r) / (r + 1);
    const baseY = h * 0.56, jX = cx;
    const v1 = 180, v2 = v1 * r;
    const startX = jX - 180;
    const t = this.pulseT;
    const gauss = (d, s = 26) => Math.exp(-(d * d) / (2 * s * s));

    // Left string vs right string thickness proportional to linear density
    ctx.strokeStyle = 'rgba(148,163,184,0.35)';
    ctx.lineWidth = r < 1 ? 2 : 5;
    ctx.beginPath(); ctx.moveTo(40, baseY); ctx.lineTo(jX, baseY); ctx.stroke();
    ctx.lineWidth = r < 1 ? 6 : 2;
    ctx.beginPath(); ctx.moveTo(jX, baseY); ctx.lineTo(w - 40, baseY); ctx.stroke();

    // Junction knot
    ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(jX, baseY, 6, 0, Math.PI * 2); ctx.fill();

    // Animated composite wave curve
    const tHit = (jX - startX) / v1;
    ctx.lineWidth = 3.2; ctx.strokeStyle = '#38bdf8'; ctx.beginPath();
    for (let px = 40; px <= w - 40; px += 3) {
      let y = 0;
      if (px <= jX) {
        if (t < tHit) y = 92 * gauss(px - (startX + v1 * t));
        else y = 92 * Ar * gauss(px - (jX - v1 * (t - tHit)));
      } else if (t >= tHit) {
        y = 92 * At * gauss(px - (jX + v2 * (t - tHit)), Math.max(12, 26 * r));
      }
      if (px === 40) ctx.moveTo(px, baseY - y); else ctx.lineTo(px, baseY - y);
    }
    ctx.stroke();

    ctx.fillStyle = Ar < 0 ? '#f43f5e' : '#34d399'; ctx.font = 'bold 15px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(`v₂/v₁ = ${r.toFixed(2)}  ·  A_r = ${Ar.toFixed(2)} A_i (${Ar < 0 ? 'INVERTED π Shift!' : 'Upright'})  ·  A_t = ${At.toFixed(2)} A_i`, cx, 46);
    ctx.fillStyle = '#94a3b8'; ctx.font = '11.5px ui-monospace, monospace';
    ctx.fillText(r < 1 ? 'Light string → Heavy string (slower transmitted pulse, inverted reflection)' : 'Heavy string → Light string (faster transmitted pulse, upright reflection)', cx, 70);
    this.stage.endFrame();
  },

  getTelemetry() {
    const r = Number(this.params.vRatio) || 0.45;
    const Ar = (r - 1) / (r + 1);
    const l1 = Number(this.params.l1Cm) || 16, l2 = Number(this.params.l2Cm) || 50.5;
    return {
      metrics: [
        { label: 'Reflected A_r', value: `${Ar.toFixed(2)} A_i`, color: Ar < 0 ? 'text-rose-400' : 'text-emerald-400' },
        { label: 'Transmitted A_t', value: `${((2 * r) / (r + 1)).toFixed(2)} A_i`, color: 'text-sky-400' },
        { label: 'End Corr. e', value: `${((l2 - 3 * l1) / 2).toFixed(2)} cm`, color: 'text-amber-400' },
        { label: 'Mode', value: String(this.params.mode).toUpperCase(), color: 'text-cyan-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
