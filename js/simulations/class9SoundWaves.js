import * as THREE from 'three';
import { ViewportCanvas2D, drawArrow2D } from '../core/threeHelpers.js';

const MEDIA = {
  air: { label: 'Air (343 m/s)', speed: 343, color: '#38bdf8' },
  water: { label: 'Water (1480 m/s)', speed: 1480, color: '#2dd4bf' },
  steel: { label: 'Steel (5960 m/s)', speed: 5960, color: '#94a3b8' },
  vacuum: { label: 'Vacuum (0 m/s)', speed: 0, color: '#f43f5e' },
};

const WAVE_PRESETS = {
  sine: { label: 'Tuning Fork (Sine)', wf: 'sine' },
  flute: { label: 'Flute (Triangle)', wf: 'triangle' },
  violin: { label: 'Violin (Sawtooth)', wf: 'sawtooth' },
  clarinet: { label: 'Clarinet (Square)', wf: 'square' },
};

export const class9SoundWavesModule = {
  id: 'class9-sound-waves',
  title: 'Sound Waves: Characteristics & SONAR',
  category: 'Optics & Waves',
  tags: ['Class 9', 'High School', 'Sound', 'Longitudinal', 'Echo', 'SONAR', 'Web Audio', 'Timbre'],
  integratorLabel: 'Wave Equation + Web Audio API',
  description:
    'Watch 250 air molecules (with 4 highlighted red tracers) oscillate in place as compressions propagate, inspect the 90° phase-shifted pressure wave ΔP(x,t), audition instrument timbre via Web Audio (muted by default), and fire ultrasonic Echo/SONAR pulses.',
  physicalIntuition:
    'Sound needs a material medium—switch to Vacuum and propagation halts completely! Inside a medium, particles only oscillate back and forth around equilibrium while the compression wave carries energy forward. Distinct echoes require round-trip time t ≥ 0.1 s (persistence of hearing).',
  derivationSummary:
    'Displaces molecule i via x_i(t) = x₀,i + A sin(kx₀,i − ωt) and computes local pressure variation ΔP(x,t) ∝ −∂ξ/∂x = −kA cos(kx − ωt). SONAR uses round-trip range d = v·t/2, flagging t < 0.1 s as reverberation.',
  equations: [
    {
      name: 'Displacement vs. Pressure (90° Phase Shift)',
      latex: String.raw`\xi(x,t) = A\sin(kx - \omega t), \qquad \Delta P(x,t) \propto -kA\cos(kx - \omega t)`,
      legend: [
        { symbol: String.raw`v = f\lambda`, meaning: 'Speed depends on medium (Air 343, Water 1480, Steel 5960, Vacuum 0 m/s)', units: 'm/s' },
        { symbol: String.raw`\Delta P`, meaning: 'Acoustic pressure excess peaking at compressions', units: 'Pa' },
      ],
    },
    {
      name: 'Echo & SONAR Rangefinding',
      latex: String.raw`d = \frac{v \cdot t}{2}, \qquad t_{\text{echo}} \ge 0.1\text{ s}`,
      legend: [
        { symbol: 'd', meaning: 'One-way distance to cliff or seafloor target', units: 'm' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Lab Mode',
      type: 'select',
      default: 'tube',
      options: [
        { value: 'tube', label: 'Mode A — Longitudinal Tube + ΔP Wave' },
        { value: 'synth', label: 'Mode B — Pitch, Loudness & Timbre Synth' },
        { value: 'sonar', label: 'Mode C — Echo & SONAR Rangefinder' },
        { value: 'resonance', label: 'Mode D — Forced Vibration & Resonance (ICSE 10)' },
      ],
    },
    {
      key: 'medium',
      label: 'Medium',
      type: 'select',
      default: 'air',
      options: [
        { value: 'air', label: 'Air (343 m/s)' },
        { value: 'water', label: 'Water (1480 m/s)' },
        { value: 'steel', label: 'Steel (5960 m/s)' },
        { value: 'vacuum', label: 'Vacuum (0 m/s — No Sound!)' },
      ],
    },
    {
      key: 'timbre',
      label: 'Instrument Timbre',
      type: 'select',
      default: 'sine',
      options: [
        { value: 'sine', label: 'Tuning Fork (Sine)' },
        { value: 'flute', label: 'Flute (Triangle)' },
        { value: 'violin', label: 'Violin (Sawtooth)' },
        { value: 'clarinet', label: 'Clarinet (Square)' },
      ],
    },
    { key: 'frequencyHz', label: 'Frequency f', type: 'range', default: 440, min: 100, max: 1000, step: 10, unit: 'Hz' },
    { key: 'amplitude', label: 'Amplitude A', type: 'range', default: 0.7, min: 0.1, max: 1.0, step: 0.05, unit: '' },
    { key: 'targetDistM', label: 'Cliff / Seafloor Dist d', type: 'range', default: 85, min: 5, max: 350, step: 5, unit: 'm', group: 'sonar' },
    { key: 'audioEnabled', label: 'Enable Audio (Unmute)', type: 'toggle', default: false },
    {
      key: 'pingAction',
      label: 'Send Ultrasonic Ping',
      type: 'action',
      buttonLabel: 'Emit Ping',
      onAction(mod) {
        if (typeof mod.emitPing === 'function') mod.emitPing();
      },
    },
  ],
  presets: [
    { name: 'Air Compression Wave', values: { mode: 'tube', medium: 'air', frequencyHz: 440, amplitude: 0.7 } },
    { name: 'Vacuum (Zero Sound!)', values: { mode: 'tube', medium: 'vacuum', frequencyHz: 440, amplitude: 0.7 } },
    { name: 'Too Close for Echo (10m)', values: { mode: 'sonar', medium: 'air', targetDistM: 10 } },
    { name: 'Deep Ocean SONAR (240m)', values: { mode: 'sonar', medium: 'water', targetDistM: 240 } },
    { name: 'Air-Column Resonance (512 Hz)', values: { mode: 'resonance', medium: 'air', frequencyHz: 510 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.simTime = 0;
    this.audioCtx = null;
    this.osc = null;
    this.gainNode = null;
    this.molecules = [];
    for (let i = 0; i < 240; i++) {
      this.molecules.push({
        baseX: (i % 40) / 39,
        row: Math.floor(i / 40) / 5,
        tracer: i === 50 || i === 108 || i === 145 || i === 190,
      });
    }
    this.pingActive = false;
    this.pingTime = 0;
    this.stage = new ViewportCanvas2D({ interactive: true });
    this.stage.on('pointerdown', (e) => {
      if (this.params.mode === 'sonar') {
        const w = this.stage.width || 900;
        const px = this.stage.localPos(e).x;
        this.params.targetDistM = Math.round(Math.max(5, Math.min(350, ((px - 100) / Math.max(1, w - 160)) * 350)));
        this.emitPing();
      }
    });
    this.reset();
  },

  _syncAudio() {
    if (!this.params.audioEnabled || this.params.medium === 'vacuum') {
      if (this.gainNode && this.audioCtx) {
        this.gainNode.gain.setTargetAtTime(0, this.audioCtx.currentTime, 0.04);
      }
      return;
    }
    const AudioCtor = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AudioCtor) return;
    if (!this.audioCtx) {
      try {
        this.audioCtx = new AudioCtor();
        this.osc = this.audioCtx.createOscillator();
        this.gainNode = this.audioCtx.createGain();
        this.gainNode.gain.value = 0;
        this.osc.connect(this.gainNode);
        this.gainNode.connect(this.audioCtx.destination);
        this.osc.start();
      } catch {
        this.audioCtx = null;
        return;
      }
    }
    if (this.audioCtx.state === 'suspended') this.audioCtx.resume?.();
    const wp = WAVE_PRESETS[this.params.timbre] || WAVE_PRESETS.sine;
    this.osc.type = wp.wf;
    this.osc.frequency.setTargetAtTime(Number(this.params.frequencyHz) || 440, this.audioCtx.currentTime, 0.02);
    this.gainNode.gain.setTargetAtTime(Math.min(0.18, Number(this.params.amplitude) * 0.16), this.audioCtx.currentTime, 0.04);
  },

  emitPing() {
    this.pingActive = true;
    this.pingTime = 0;
    this._render2D();
  },

  reset() {
    this.simTime = 0;
    this.pingActive = true;
    this.pingTime = 0.0;
    this._syncAudio();
    this._render2D();
  },

  perturb() {
    this.emitPing();
  },

  _echoTime() {
    const med = MEDIA[this.params.medium] || MEDIA.air;
    if (med.speed <= 0) return Infinity;
    return (2 * (Number(this.params.targetDistM) || 85)) / med.speed;
  },

  step(dt) {
    const clampedDt = Math.min(dt, 0.05);
    this.simTime += clampedDt;
    this._syncAudio();
    if (this.pingActive) {
      const tEcho = this._echoTime();
      this.pingTime += clampedDt * (Number.isFinite(tEcho) ? Math.max(0.12, Math.min(0.6, tEcho * 0.6)) : 0.4);
      if (Number.isFinite(tEcho) && this.pingTime > tEcho) this.pingTime = 0;
    }
    this._render2D();
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900;
    const h = this.stage.height || 540;
    const med = MEDIA[this.params.medium] || MEDIA.air;
    const f = Number(this.params.frequencyHz) || 440;
    const amp = Number(this.params.amplitude) || 0.7;

    if (this.params.mode === 'sonar') {
      this._renderSonar(ctx, w, h, med);
      this.stage.endFrame();
      return;
    }
    if (this.params.mode === 'resonance') {
      this._renderResonance(ctx, w, h, f);
      this.stage.endFrame();
      return;
    }

    const isVacuum = med.speed === 0;
    const lambda = isVacuum ? Infinity : med.speed / f;
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(
      isVacuum
        ? 'VACUUM: Zero particles present — mechanical sound waves cannot propagate!'
        : `Medium: ${med.label} · Red tracer molecules oscillate in place while wave moves right`,
      24,
      26,
    );

    // Top Tube: 240 air molecules
    const tx0 = 42, tx1 = w - 42, ty = 58, th = h * 0.36;
    ctx.strokeStyle = 'rgba(203,213,225,0.32)';
    ctx.lineWidth = 2;
    ctx.strokeRect(tx0, ty, tx1 - tx0, th);
    const omega = (f / 200) * 6.0;
    const k = 2 * Math.PI * (2.0 + ((f - 100) / 900) * 4.5);

    if (!isVacuum) {
      for (const m of this.molecules) {
        const bx = tx0 + 16 + m.baseX * (tx1 - tx0 - 32);
        const phase = k * m.baseX - this.simTime * omega;
        const dx = Math.sin(phase) * amp * 16;
        const py = ty + 20 + m.row * (th - 40);
        const press = -Math.cos(phase);
        ctx.fillStyle = m.tracer ? '#f43f5e' : press > 0.35 ? '#fbbf24' : '#38bdf8';
        ctx.beginPath();
        ctx.arc(bx + dx, py, m.tracer ? 5.6 : 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Bottom Locked Pressure ΔP(x,t) Waveform
    const wy = ty + th + 32;
    const wh = h - wy - 28;
    const cy = wy + wh / 2;
    ctx.fillStyle = 'rgba(15,23,42,0.72)';
    ctx.strokeStyle = 'rgba(148,163,184,0.22)';
    ctx.beginPath(); ctx.roundRect(tx0, wy, tx1 - tx0, wh, 10); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(148,163,184,0.28)';
    ctx.beginPath(); ctx.moveTo(tx0, cy); ctx.lineTo(tx1, cy); ctx.stroke();

    if (!isVacuum) {
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let i = 0; i <= 160; i++) {
        const u = i / 160;
        const phase = k * u - this.simTime * omega;
        const pVal = -Math.cos(phase) * amp;
        const px = tx0 + 16 + u * (tx1 - tx0 - 32);
        const py = cy - pVal * (wh * 0.36);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Wavelength caliper
      const lamPx = (tx1 - tx0 - 32) / (k / (2 * Math.PI));
      drawArrow2D(ctx, tx0 + 40, wy + 22, tx0 + 40 + lamPx, wy + 22, '#fbbf24', 1.8, `λ = ${lambda.toFixed(2)} m`);
    }

    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 11px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`ΔP(x,t) Pressure Waveform · Timbre: ${(WAVE_PRESETS[this.params.timbre] || WAVE_PRESETS.sine).label}`, tx0 + 14, wy + wh - 10);
    this.stage.endFrame();
  },

  _renderSonar(ctx, w, h, med) {
    const d = Number(this.params.targetDistM) || 85;
    const tEcho = this._echoTime();
    const tooClose = Number.isFinite(tEcho) && tEcho < 0.1;
    const srcX = 96;
    const targetX = 110 + (d / 350) * (w - 170);
    const cy = h * 0.5;

    ctx.fillStyle = tooClose ? '#f43f5e' : '#34d399';
    ctx.font = 'bold 15px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      !Number.isFinite(tEcho)
        ? 'No Echo in Vacuum (v = 0 m/s)'
        : tooClose
          ? `t = ${(tEcho * 1000).toFixed(0)} ms < 100 ms — Too close for distinct echo (persistence of hearing)!`
          : `Distinct Echo! Round-trip t = ${tEcho.toFixed(3)} s → d = v·t/2 = ${d.toFixed(0)} m`,
      w / 2,
      62,
    );

    // Emitter & target cliff
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.roundRect(srcX - 30, cy - 26, 60, 52, 8); ctx.fill();
    ctx.fillStyle = '#0f172a'; ctx.font = 'bold 11px ui-monospace, monospace'; ctx.fillText('SONAR', srcX, cy + 4);

    ctx.fillStyle = '#64748b';
    ctx.fillRect(targetX, cy - 90, 28, 180);

    // Animated pulse ring
    if (Number.isFinite(tEcho)) {
      const half = tEcho / 2;
      const frac = this.pingTime <= half ? this.pingTime / half : 1 - (this.pingTime - half) / half;
      const px = srcX + 30 + frac * Math.max(10, targetX - srcX - 30);
      ctx.strokeStyle = this.pingTime <= half ? '#34d399' : '#fbbf24';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(px, cy, 18, -0.7, 0.7); ctx.stroke();
    }
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText('Click anywhere horizontally to move the cliff/seafloor target', w / 2, h - 28);
  },

  _renderResonance(ctx, w, h, f) {
    const f0 = 510;
    const gamma = 55;
    const gain = 1 / Math.hypot(1 - (f / f0) * (f / f0), (gamma * f) / (f0 * f0));
    const ampPx = Math.min(92, gain * 18);
    const isRes = Math.abs(f - f0) < 35;

    ctx.fillStyle = isRes ? '#34d399' : '#e2e8f0';
    ctx.font = 'bold 16px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(
      isRes
        ? `RESONANCE! Driving f = ${f} Hz matches natural f₀ = ${f0} Hz — peak amplitude!`
        : `Forced Vibration: f = ${f} Hz vs Natural f₀ = ${f0} Hz (Gain = ${gain.toFixed(2)}×)`,
      w / 2, 54,
    );

    // Driven air column + standing resonance peak
    const bx = w * 0.5 - 40, by = 110, bw = 80, bh = h - 180;
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3;
    ctx.strokeRect(bx, by, bw, bh);
    ctx.fillStyle = isRes ? 'rgba(52,211,153,0.32)' : 'rgba(56,189,248,0.16)';
    const wave = Math.sin(this.simTime * 10) * ampPx;
    ctx.beginPath();
    ctx.ellipse(w / 2, by + bh * 0.5, Math.max(12, Math.abs(wave) * 0.7 + 20), bh * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
  },

  getTelemetry() {
    const med = MEDIA[this.params.medium] || MEDIA.air;
    const f = Number(this.params.frequencyHz) || 440;
    const tEcho = this._echoTime();
    return {
      metrics: [
        { label: 'Wave Speed v', value: `${med.speed} m/s`, color: med.speed === 0 ? 'text-rose-400' : 'text-sky-400' },
        { label: 'Wavelength λ', value: med.speed === 0 ? '—' : `${(med.speed / f).toFixed(2)} m`, color: 'text-emerald-400' },
        { label: 'Echo Time t', value: Number.isFinite(tEcho) ? `${tEcho.toFixed(3)} s` : '∞', color: tEcho < 0.1 ? 'text-rose-400' : 'text-amber-400' },
        { label: 'Audio', value: this.params.audioEnabled && med.speed > 0 ? 'Playing' : 'Muted', color: this.params.audioEnabled && med.speed > 0 ? 'text-emerald-400' : 'text-slate-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    try {
      this.osc?.stop();
      this.audioCtx?.close?.();
    } catch {
      // Ignore cleanup issues on non-audio environments
    }
    this.osc = null;
    this.gainNode = null;
    this.audioCtx = null;
    this.stage?.dispose();
  },
};
