import * as THREE from 'three';
import { ViewportCanvas2D, drawArrow2D } from '../core/threeHelpers.js';
import { drawLivePlot } from '../utils/livePlotter.js';

export const class11WavesAcousticsModule = {
  id: 'class11-waves-acoustics',
  title: 'Waves, Standing Modes & Doppler Cone',
  category: 'Optics & Waves',
  tags: ['Class 11', 'Ch 14', 'Beats', 'Sonometer', 'Organ Pipe', 'Doppler', 'Mach Cone'],
  integratorLabel: 'Harmonic Superposition + Mach Cone',
  description:
    'Explore wave superposition & Beats (visible envelope 2A cos(Δωt/2)), Sonometer string & Closed/Open Organ Pipe harmonics (odd vs. all harmonics), and a 2D Doppler Effect arena crossing Mach 1 into a shock cone (sin θ = v/v_s).',
  physicalIntuition:
    'Two closely matched notes interfere slowly into pulsing beats at rate |f₁ − f₂|. Moving a sound source compresses wavefronts ahead (higher heard pitch) and stretches them behind—breaking the sound barrier forms a crisp Mach cone!',
  derivationSummary:
    'Computes exact beat envelope y = 2A cos(πΔf t) sin(2πf_avg t), pipe eigenfrequencies f_n = nv/(4L) (closed odd n) vs nv/(2L) (open), and Doppler f′ = f (v ± v_o)/(v ∓ v_s).',
  equations: [
    {
      name: 'Beats, Organ Pipes & Doppler Effect',
      latex: String.raw`f_{\text{beat}} = |f_1 - f_2|, \qquad f' = f\,\frac{v \pm v_o}{v \mp v_s}, \qquad \sin\theta_{\text{Mach}} = \frac{v}{v_s}`,
      legend: [
        { symbol: 'M = v_s/v', meaning: 'Mach number (M > 1 creates shock cone)', units: '—' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Lab Mode',
      type: 'select',
      default: 'doppler',
      options: [
        { value: 'doppler', label: 'Mode C — 2D Doppler & Mach Cone' },
        { value: 'beats', label: 'Mode A — Interference Beats Envelope' },
        { value: 'pipe', label: 'Mode B — Sonometer / Organ Pipe Modes' },
      ],
    },
    { key: 'machRatio', label: 'Source Speed (v_s / v)', type: 'range', default: 0.65, min: 0.0, max: 1.65, step: 0.05, unit: 'M', group: 'doppler' },
    { key: 'f1', label: 'Freq f₁', type: 'range', default: 256, min: 200, max: 500, step: 2, unit: 'Hz', group: 'beats' },
    { key: 'f2', label: 'Freq f₂', type: 'range', default: 262, min: 200, max: 500, step: 2, unit: 'Hz', group: 'beats' },
    { key: 'harmonicN', label: 'Harmonic n', type: 'range', default: 3, min: 1, max: 6, step: 1, unit: '', group: 'pipe' },
    { key: 'closedPipe', label: 'Closed Pipe (Odd Only)', type: 'toggle', default: true, group: 'pipe' },
  ],
  presets: [
    { name: 'Subsonic Doppler (0.65 M)', values: { mode: 'doppler', machRatio: 0.65 } },
    { name: 'Supersonic Mach Cone (1.4 M)', values: { mode: 'doppler', machRatio: 1.4 } },
    { name: '6 Hz Acoustic Beats', values: { mode: 'beats', f1: 256, f2: 262 } },
    { name: 'Closed Pipe 3rd Harmonic', values: { mode: 'pipe', closedPipe: true, harmonicN: 3 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.reset();
  },

  reset() {
    this.simTime = 0;
    this.rings = [];
    this.emitT = 0;
    this._render2D();
  },

  step(dt) {
    const cDt = Math.min(dt, 0.05);
    this.simTime += cDt;
    if (this.params.mode === 'doppler') {
      this.emitT += cDt;
      const M = Number(this.params.machRatio) || 0.65;
      const vSound = 110;
      const sx = -260 + ((this.simTime * M * vSound) % 520);
      if (this.emitT >= 0.19) {
        this.emitT = 0;
        this.rings.push({ x: sx, t0: this.simTime });
        if (this.rings.length > 24) this.rings.shift();
      }
      // Clear wrapped ring trail cleanly
      if (this.rings.length > 1 && sx < this.rings[this.rings.length - 1].x - 100) this.rings = [];
    }
    this._render2D();
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900;
    const h = this.stage.height || 540;

    if (this.params.mode === 'beats') {
      const f1 = Number(this.params.f1) || 256;
      const f2 = Number(this.params.f2) || 262;
      const df = Math.abs(f1 - f2);
      const pts = [];
      const envHi = [];
      const envLo = [];
      const phase = this.simTime * 0.55;
      for (let t = 0; t <= 1.0; t += 0.008) {
        const tt = t + phase;
        const e = Math.cos(Math.PI * df * tt);
        pts.push({ x: t, y: Math.sin(2 * Math.PI * 24 * tt) * e });
        envHi.push({ x: t, y: Math.abs(e) });
        envLo.push({ x: t, y: -Math.abs(e) });
      }
      const curAmp = Math.abs(Math.cos(Math.PI * df * (0.5 + phase)));
      drawLivePlot(ctx, { x: 36, y: 60, w: w - 72, h: h - 120 }, {
        title: `Scrolling Acoustic Beats · f_beat = |f₁ − f₂| = ${df} Hz (Yellow dashed: Beat Envelope)`,
        xLabel: 't (s)',
        yLabel: 'y',
        data: pts,
        secondarySeries: [
          { data: envHi, color: 'rgba(251,191,36,0.7)', lineWidth: 1.5, dashed: true },
          { data: envLo, color: 'rgba(251,191,36,0.7)', lineWidth: 1.5, dashed: true },
        ],
        xMin: 0,
        xMax: 1.0,
        yMin: -1.25,
        yMax: 1.25,
        color: '#38bdf8',
      });
      // Loudness pulse bar
      const bw = w - 120;
      ctx.fillStyle = 'rgba(15,23,42,0.8)'; ctx.beginPath(); ctx.roundRect(60, h - 46, bw, 18, 9); ctx.fill();
      ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.roundRect(62, h - 44, Math.max(8, (bw - 4) * curAmp), 14, 7); ctx.fill();
      this.stage.endFrame();
      return;
    }

    if (this.params.mode === 'pipe') {
      const closed = Boolean(this.params.closedPipe);
      const n = closed ? (Math.round(Number(this.params.harmonicN) || 3) * 2 - 1) : Math.round(Number(this.params.harmonicN) || 3);
      const cy = h * 0.52, x0 = 90, x1 = w - 90;
      const pw = x1 - x0;

      // Animated longitudinal air molecules inside pipe oscillating at standing-wave nodes/antinodes
      const phaseOsc = Math.sin(this.simTime * 7.5);
      for (let row = 0; row < 5; row++) {
        for (let col = 0; col <= 32; col++) {
          const u = col / 32;
          const env = closed ? Math.sin(u * n * Math.PI * 0.5) : Math.cos(u * n * Math.PI);
          const dx = env * phaseOsc * 14;
          const py = cy - 42 + row * 21;
          ctx.fillStyle = Math.abs(env) > 0.7 ? '#34d399' : '#38bdf8';
          ctx.globalAlpha = 0.55;
          ctx.beginPath(); ctx.arc(x0 + u * pw + dx, py, 2.8, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      // Pipe walls (closed left cap if closedPipe)
      ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(x0, cy - 64); ctx.lineTo(x1, cy - 64);
      ctx.moveTo(x0, cy + 64); ctx.lineTo(x1, cy + 64);
      if (closed) { ctx.moveTo(x0, cy - 64); ctx.lineTo(x0, cy + 64); }
      ctx.stroke();

      // Standing-wave displacement envelope (both + and - ghost)
      ctx.strokeStyle = 'rgba(52,211,153,0.28)'; ctx.lineWidth = 1.6;
      for (const sgn of [-1, 1]) {
        ctx.beginPath();
        for (let i = 0; i <= 100; i++) {
          const u = i / 100;
          const env = closed ? Math.sin(u * n * Math.PI * 0.5) : Math.cos(u * n * Math.PI);
          const py = cy + sgn * env * 48;
          if (i === 0) ctx.moveTo(x0 + u * pw, py); else ctx.lineTo(x0 + u * pw, py);
        }
        ctx.stroke();
      }
      ctx.strokeStyle = '#34d399'; ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i <= 100; i++) {
        const u = i / 100;
        const env = closed ? Math.sin(u * n * Math.PI * 0.5) : Math.cos(u * n * Math.PI);
        const py = cy + env * phaseOsc * 48;
        if (i === 0) ctx.moveTo(x0 + u * pw, py); else ctx.lineTo(x0 + u * pw, py);
      }
      ctx.stroke();

      ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 15px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(closed ? `Closed Pipe · Harmonic n = ${n} (Odd Only: 1, 3, 5…)` : `Open Pipe · Harmonic n = ${n} (All: 1, 2, 3…)`, w / 2, 48);
      this.stage.endFrame();
      return;
    }

    // Mode C: 2D Doppler & explicit Mach Shock Cone rays
    const M = Number(this.params.machRatio) || 0.65;
    const vSound = 110;
    const cx = w / 2;
    const cy = h / 2;
    const curX = cx - 260 + ((this.simTime * M * vSound) % 520);

    this.rings.forEach((rg) => {
      const r = (this.simTime - rg.t0) * vSound;
      if (r <= 0 || r > w) return;
      ctx.strokeStyle = `rgba(56,189,248,${Math.max(0.08, 0.58 - r / 520)})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(cx + rg.x, cy, r, 0, Math.PI * 2); ctx.stroke();
    });

    // Mach shock cone tangent lines when M >= 1
    if (M >= 1.0) {
      const theta = Math.asin(Math.min(1, 1 / M));
      const coneLen = 420;
      ctx.strokeStyle = 'rgba(244,63,94,0.88)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(curX, cy);
      ctx.lineTo(curX - Math.cos(theta) * coneLen, cy - Math.sin(theta) * coneLen);
      ctx.moveTo(curX, cy);
      ctx.lineTo(curX - Math.cos(theta) * coneLen, cy + Math.sin(theta) * coneLen);
      ctx.stroke();
    }

    drawArrow2D(ctx, curX, cy, curX + 26 + M * 22, cy, M >= 1 ? '#f43f5e' : '#fbbf24', 2.4, 'v_s');
    ctx.fillStyle = M >= 1 ? '#f43f5e' : '#fbbf24';
    ctx.beginPath(); ctx.arc(curX, cy, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = M >= 1 ? '#f43f5e' : '#34d399';
    ctx.font = 'bold 15px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      M >= 1 ? `SUPERSONIC MACH CONE! (M = ${M.toFixed(2)}, θ = ${(Math.asin(1 / M) * 180 / Math.PI).toFixed(1)}°)` : `Subsonic Doppler (M = ${M.toFixed(2)}) · Compressed Ahead, Stretched Behind`,
      cx, 44,
    );
    this.stage.endFrame();
  },

  getTelemetry() {
    const M = Number(this.params.machRatio) || 0.65;
    const fBeat = Math.abs((Number(this.params.f1) || 256) - (Number(this.params.f2) || 262));
    return {
      metrics: [
        { label: 'Mach Number M', value: `${M.toFixed(2)}`, color: M >= 1 ? 'text-rose-400' : 'text-sky-400' },
        { label: 'Mach Angle θ', value: M >= 1 ? `${((Math.asin(1 / M) * 180) / Math.PI).toFixed(1)}°` : 'Subsonic', color: 'text-amber-400' },
        { label: 'Beat Freq', value: `${fBeat} Hz`, color: 'text-emerald-400' },
        { label: 'Mode', value: String(this.params.mode).toUpperCase(), color: 'text-cyan-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
