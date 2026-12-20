import * as THREE from 'three';
import { ViewportCanvas2D } from '../core/threeHelpers.js';

export const class8SoundLabModule = {
  id: 'class8-sound-lab',
  title: 'Sound: Pitch & Loudness',
  category: 'Optics & Waves',
  tags: ['Class 8', 'High School', 'Sound', 'Pitch', 'Loudness', 'Web Audio', 'Oscilloscope'],
  integratorLabel: 'Harmonic Wave + Web Audio API',
  description:
    'Pluck a virtual guitar string or strike a drum membrane while watching a live oscilloscope, longitudinal air-compression dot tube, and decibel meter—with optional real-time Web Audio API synthesis (muted by default).',
  physicalIntuition:
    'Pitch depends strictly on vibration frequency f (Hz): higher f squeezes crests closer on the oscilloscope and sounds sharper. Loudness depends on vibration amplitude A (measured in decibels dB): larger swings move air particles farther during each compression and rarefaction.',
  derivationSummary:
    'Models string transverse deflection y(x,t) = A·exp(−γt)·sin(πx/L)·cos(2πft), drum radial mode J₀-like envelope cos(πr/2R), and longitudinal air displacements s(x,t) = s₀·A·sin(kx − ωt). Real audio maps frequency directly to OscillatorNode.frequency and amplitude to GainNode.gain.',
  equations: [
    {
      name: 'Traveling Longitudinal Sound Wave',
      latex: String.raw`s(x, t) = A \sin(k x - \omega t), \qquad v = f\lambda \approx 343\text{ m/s}`,
      legend: [
        { symbol: 'f', meaning: 'Vibration frequency controlling perceived pitch', units: 'Hz' },
        { symbol: 'A', meaning: 'Maximum displacement controlling loudness', units: 'arb.' },
        { symbol: String.raw`\lambda = v/f`, meaning: 'Distance between consecutive compressions', units: 'm' },
      ],
    },
    {
      name: 'Decibel Sound Level (Mapped)',
      latex: String.raw`L_{\text{dB}} = 20 \log_{10}\!\left(\frac{A}{A_{\text{ref}}}\right)`,
      legend: [
        { symbol: String.raw`L_{\text{dB}}`, meaning: 'Relative sound intensity / loudness level', units: 'dB' },
      ],
    },
  ],
  parameters: [
    {
      key: 'instrument',
      label: 'Sound Source',
      type: 'select',
      default: 'string',
      options: [
        { value: 'string', label: 'Pluckable Guitar String' },
        { value: 'drum', label: 'Vibrating Drum Membrane' },
      ],
    },
    {
      key: 'waveform',
      label: 'Timbre / Waveform',
      type: 'select',
      default: 'triangle',
      options: [
        { value: 'sine', label: 'Pure Sine (Tuning Fork)' },
        { value: 'triangle', label: 'Triangle (Soft String)' },
        { value: 'sawtooth', label: 'Sawtooth (Bright Bowed)' },
        { value: 'square', label: 'Square (Buzzer)' },
      ],
    },
    { key: 'frequencyHz', label: 'Frequency f (Pitch)', type: 'range', default: 262, min: 110, max: 880, step: 2, unit: 'Hz' },
    { key: 'amplitude', label: 'Amplitude A (Loudness)', type: 'range', default: 0.65, min: 0.05, max: 1.0, step: 0.05, unit: '' },
    { key: 'audioEnabled', label: 'Play Web Audio Tone (Unmute)', type: 'toggle', default: false },
    {
      key: 'pluckAction',
      label: 'Excite Vibration',
      type: 'action',
      buttonLabel: 'Pluck / Strike',
      onAction(mod) {
        if (typeof mod.pluck === 'function') mod.pluck();
      },
    },
  ],
  presets: [
    { name: 'Middle C Guitar (262 Hz)', values: { instrument: 'string', waveform: 'triangle', frequencyHz: 262, amplitude: 0.65 } },
    { name: 'High Pitch Whistle (740 Hz)', values: { instrument: 'string', waveform: 'sine', frequencyHz: 740, amplitude: 0.55 } },
    { name: 'Deep Loud Drum (120 Hz)', values: { instrument: 'drum', waveform: 'sine', frequencyHz: 120, amplitude: 0.95 } },
    { name: 'Soft Whisper Wave', values: { instrument: 'string', waveform: 'sine', frequencyHz: 330, amplitude: 0.15 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.simTime = 0;
    this.pluckEnv = 1.0;
    this.audioCtx = null;
    this.osc = null;
    this.gainNode = null;
    this.lastAudioOn = false;

    this.dots = [];
    for (let i = 0; i < 120; i++) {
      this.dots.push({
        baseX: i / 119,
        rowOffset: ((i * 37) % 100) / 100 - 0.5,
      });
    }

    this.stage = new ViewportCanvas2D({ interactive: true });
    this.stage.on('pointerdown', () => {
      this.pluck();
    });

    this.waveHistory = [];
    this.reset();
  },

  _ensureAudio() {
    if (this.audioCtx) return true;
    const AudioCtor = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AudioCtor) return false;
    try {
      this.audioCtx = new AudioCtor();
      this.osc = this.audioCtx.createOscillator();
      this.gainNode = this.audioCtx.createGain();
      this.gainNode.gain.value = 0;
      this.osc.type = this.params.waveform || 'triangle';
      this.osc.frequency.value = Number(this.params.frequencyHz) || 262;
      this.osc.connect(this.gainNode);
      this.gainNode.connect(this.audioCtx.destination);
      this.osc.start();
      return true;
    } catch {
      this.audioCtx = null;
      return false;
    }
  },

  _syncAudio() {
    const enabled = Boolean(this.params.audioEnabled);
    if (!enabled) {
      if (this.gainNode && this.audioCtx) {
        this.gainNode.gain.setTargetAtTime(0, this.audioCtx.currentTime, 0.03);
      }
      this.lastAudioOn = false;
      return;
    }
    if (!this._ensureAudio()) return;
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume?.();
    }
    const f = Math.max(80, Math.min(1200, Number(this.params.frequencyHz) || 262));
    const amp = Math.max(0, Math.min(1, Number(this.params.amplitude) || 0.5));
    const targetGain = amp * 0.18 * Math.max(0.25, this.pluckEnv);
    this.osc.type = this.params.waveform || 'triangle';
    this.osc.frequency.setTargetAtTime(f, this.audioCtx.currentTime, 0.02);
    this.gainNode.gain.setTargetAtTime(targetGain, this.audioCtx.currentTime, 0.03);
    this.lastAudioOn = true;
  },

  pluck() {
    this.pluckEnv = 1.0;
    this._syncAudio();
    this._render2D();
  },

  reset() {
    this.simTime = 0;
    this.pluckEnv = 0.9;
    this.waveHistory = [];
    this._syncAudio();
    this._render2D();
  },

  perturb() {
    this.pluck();
  },

  _evalSample(phase) {
    const wf = this.params.waveform || 'triangle';
    const u = ((phase / (Math.PI * 2)) % 1 + 1) % 1;
    if (wf === 'square') return u < 0.5 ? 1 : -1;
    if (wf === 'sawtooth') return 2 * u - 1;
    if (wf === 'triangle') return 1 - 4 * Math.abs(u - 0.5);
    return Math.sin(phase);
  },

  _decibels() {
    const a = Math.max(0.02, Number(this.params.amplitude) || 0.5);
    return Math.max(20, Math.min(100, 88 + 20 * Math.log10(a)));
  },

  step(dt) {
    const clampedDt = Math.min(dt, 0.05);
    this.simTime += clampedDt;
    // Gently keep motion visible (continuous drive floor 0.45 when audio is on or visual demo)
    this.pluckEnv = Math.max(0.42, this.pluckEnv * Math.pow(0.84, clampedDt));
    this._syncAudio();

    const f = Number(this.params.frequencyHz) || 262;
    const amp = Number(this.params.amplitude) || 0.65;
    const visualOmega = (f / 110) * 9.0;
    this.waveHistory.push({ x: this.simTime, y: amp * this._evalSample(this.simTime * visualOmega) });
    if (this.waveHistory.length > 220) this.waveHistory.shift();

    this._render2D();
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;

    const w = this.stage.width || 900;
    const h = this.stage.height || 540;
    const f = Number(this.params.frequencyHz) || 262;
    const amp = Number(this.params.amplitude) || 0.65;
    const visualOmega = (f / 110) * 8.5;
    const db = this._decibels();
    const wavelengthM = 343 / Math.max(1, f);

    // Header hint
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(
      `Click anywhere to pluck/strike · Audio: ${this.params.audioEnabled ? 'ON (Web Audio)' : 'Muted (enable toggle in Controls)'}`,
      24,
      26,
    );

    // Panel 1: Guitar String or Vibrating Drum (Top Left)
    const p1x = 24, p1y = 44, p1w = w * 0.48 - 30, p1h = h * 0.42;
    this._drawPanel(ctx, p1x, p1y, p1w, p1h, this.params.instrument === 'drum' ? 'VIBRATING DRUM' : 'PLUCKABLE STRING');
    const c1y = p1y + p1h * 0.56;
    if (this.params.instrument === 'drum') {
      const cx = p1x + p1w / 2;
      const baseR = Math.min(p1w, p1h) * 0.31;
      const vib = Math.sin(this.simTime * visualOmega) * amp * this.pluckEnv * 14;
      for (let ring = 4; ring >= 1; ring--) {
        const rr = baseR * (ring / 4) + vib * (ring / 4) * 0.45;
        ctx.strokeStyle = ring === 4 ? '#f59e0b' : 'rgba(56,189,248,0.45)';
        ctx.lineWidth = ring === 4 ? 4 : 1.8;
        ctx.beginPath();
        ctx.ellipse(cx, c1y, Math.max(8, rr * 1.25), Math.max(6, rr * 0.62), 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(cx, c1y + vib * 0.6, 5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const sx0 = p1x + 26, sx1 = p1x + p1w - 26;
      const vib = Math.sin(this.simTime * visualOmega) * amp * this.pluckEnv * (p1h * 0.28);
      // Bridges
      ctx.fillStyle = '#d97706';
      ctx.fillRect(sx0 - 6, c1y - 18, 8, 36);
      ctx.fillRect(sx1 - 2, c1y - 18, 8, 36);
      // Ghost envelope
      ctx.strokeStyle = 'rgba(56,189,248,0.2)';
      ctx.lineWidth = 1.5;
      for (const sgn of [-1, 1]) {
        ctx.beginPath();
        for (let i = 0; i <= 50; i++) {
          const u = i / 50;
          const x = sx0 + u * (sx1 - sx0);
          const y = c1y + sgn * amp * this.pluckEnv * (p1h * 0.28) * Math.sin(u * Math.PI);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      // Active vibrating string
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      for (let i = 0; i <= 60; i++) {
        const u = i / 60;
        const x = sx0 + u * (sx1 - sx0);
        const y = c1y + vib * Math.sin(u * Math.PI);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Panel 2: Live Oscilloscope (Top Right)
    const p2x = w * 0.48 + 6, p2y = 44, p2w = w * 0.52 - 30, p2h = h * 0.42;
    this._drawPanel(ctx, p2x, p2y, p2w, p2h, `OSCILLOSCOPE · ${f.toFixed(0)} Hz · λ = ${wavelengthM.toFixed(2)} m`);
    const ocy = p2y + p2h * 0.55;
    ctx.strokeStyle = 'rgba(148,163,184,0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(p2x + 14, ocy);
    ctx.lineTo(p2x + p2w - 14, ocy);
    ctx.stroke();
    const cycles = 1.2 + ((f - 110) / 770) * 6.5;
    const waveAmp = amp * (p2h * 0.3);
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i <= 140; i++) {
      const u = i / 140;
      const x = p2x + 16 + u * (p2w - 32);
      const y = ocy - waveAmp * this._evalSample(u * cycles * Math.PI * 2 - this.simTime * visualOmega);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Panel 3: Longitudinal Air-Dot Tube (Bottom Left)
    const p3x = 24, p3y = p1y + p1h + 16, p3w = w - 210, p3h = h - (p1y + p1h + 38);
    this._drawPanel(ctx, p3x, p3y, p3w, p3h, 'LONGITUDINAL AIR TUBE (C = Compression · R = Rarefaction)');
    const tx0 = p3x + 28, tx1 = p3x + p3w - 28;
    const k = (2 * Math.PI * (1.2 + ((f - 110) / 770) * 3.8)) / (tx1 - tx0);
    ctx.strokeStyle = 'rgba(203,213,225,0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(tx0 - 8, p3y + 38, tx1 - tx0 + 16, p3h - 54);
    for (const d of this.dots) {
      const bx = tx0 + d.baseX * (tx1 - tx0);
      const phase = k * (bx - tx0) - this.simTime * visualOmega;
      const disp = Math.sin(phase) * amp * 16;
      const px = Math.max(tx0 - 4, Math.min(tx1 + 4, bx + disp));
      const py = p3y + 46 + (d.rowOffset + 0.5) * Math.max(20, p3h - 70);
      const compression = Math.cos(phase);
      ctx.fillStyle = compression > 0.35 ? '#fb7185' : compression < -0.35 ? '#60a5fa' : '#cbd5e1';
      ctx.beginPath();
      ctx.arc(px, py, compression > 0.35 ? 3.5 : 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Panel 4: Decibel Meter (Bottom Right)
    const p4x = p3x + p3w + 14, p4y = p3y, p4w = w - p4x - 24, p4h = p3h;
    this._drawPanel(ctx, p4x, p4y, p4w, p4h, 'DECIBEL METER');
    const barW = Math.min(48, p4w * 0.42);
    const barH = Math.max(40, p4h - 76);
    const bx = p4x + (p4w - barW) / 2;
    const by = p4y + 40;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(bx, by, barW, barH);
    const frac = Math.max(0.05, Math.min(1, (db - 20) / 80));
    const fh = barH * frac;
    ctx.fillStyle = db > 80 ? '#f43f5e' : db > 62 ? '#f59e0b' : '#34d399';
    ctx.fillRect(bx, by + barH - fh, barW, fh);
    ctx.strokeStyle = 'rgba(203,213,225,0.35)';
    ctx.strokeRect(bx, by, barW, barH);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 14px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${db.toFixed(0)} dB`, p4x + p4w / 2, p4y + p4h - 14);

    this.stage.endFrame();
  },

  _drawPanel(ctx, x, y, w, h, title) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.strokeStyle = 'rgba(148,163,184,0.22)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 10px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(title, x + 12, y + 18);
  },

  getTelemetry() {
    const f = Number(this.params.frequencyHz) || 262;
    const amp = Number(this.params.amplitude) || 0.65;
    const db = this._decibels();
    const wavelengthM = 343 / Math.max(1, f);
    return {
      metrics: [
        { label: 'Frequency f (Pitch)', value: `${f.toFixed(0)} Hz`, color: 'text-sky-400' },
        { label: 'Loudness Level', value: `${db.toFixed(0)} dB`, color: db > 80 ? 'text-rose-400' : 'text-emerald-400' },
        { label: 'Wavelength λ', value: `${wavelengthM.toFixed(2)} m`, color: 'text-amber-400' },
        { label: 'Audio Output', value: this.params.audioEnabled ? 'Playing' : 'Muted', color: this.params.audioEnabled ? 'text-emerald-400' : 'text-slate-400' },
      ],
      charts: [
        {
          title: 'Oscilloscope Waveform y(t)',
          xLabel: 't (s)',
          height: 155,
          series: [{ label: 'Displacement', color: '#34d399', data: this.waveHistory, lineWidth: 2 }],
        },
      ],
    };
  },

  dispose() {
    try {
      if (this.osc) this.osc.stop();
      if (this.audioCtx) this.audioCtx.close?.();
    } catch {
      // Ignore audio cleanup errors on headless environments
    }
    this.osc = null;
    this.gainNode = null;
    this.audioCtx = null;
    this.stage?.dispose();
  },
};
