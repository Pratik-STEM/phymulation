import * as THREE from 'three';
import { ViewportCanvas2D, drawArrow2D } from '../core/threeHelpers.js';

const SPECTRUM = [
  { name: 'Red', nm: 680, color: '#ef4444' },
  { name: 'Orange', nm: 610, color: '#f97316' },
  { name: 'Yellow', nm: 580, color: '#eab308' },
  { name: 'Green', nm: 530, color: '#22c55e' },
  { name: 'Blue', nm: 470, color: '#3b82f6' },
  { name: 'Indigo', nm: 435, color: '#6366f1' },
  { name: 'Violet', nm: 400, color: '#a855f7' },
];

export const class10EyeDispersionModule = {
  id: 'class10-eye-dispersion',
  title: 'Human Eye, Dispersion & Rainbow',
  category: 'Optics & Waves',
  tags: ['Class 10', 'CBSE', 'Human Eye', 'Myopia', 'Hypermetropia', 'Dispersion', 'Rainbow', 'Rayleigh'],
  integratorLabel: 'Cauchy Dispersion + Eye Ray Tracer',
  description:
    'Interactive human eye anatomy (accommodation, Myopia, Hypermetropia, Presbyopia, Cataract + spectacle diopter correction), 7-band Cauchy prism dispersion with Newton recombination & raindrop rainbow inset, and Rayleigh λ⁻⁴ blue-sky / Mie scattering.',
  physicalIntuition:
    'Ciliary muscles reshape the eye lens so images always land sharply on the retina; myopia focuses too early (fixed with concave −D lenses) and hypermetropia too late (+D lenses). Short violet wavelengths bend more inside glass (Cauchy n(λ)) and scatter 16× more strongly in air (λ⁻⁴).',
  derivationSummary:
    'Uses prescription formulas P = −1/d_far (myopia) and P = 1/0.25 − 1/d_near (hypermetropia), Cauchy dispersion n(λ) = n₀ + B/λ², deviation δ = i + e − A, and Rayleigh scattering I(λ) ∝ λ⁻⁴ transitioning smoothly toward uniform Mie white scatter.',
  equations: [
    {
      name: 'Prescription Power & Cauchy Dispersion',
      latex: String.raw`P_{\text{myop}} = -\frac{1}{d_{\text{far}}}, \qquad n(\lambda) = n_0 + \frac{B}{\lambda^2}, \qquad I(\lambda) \propto \lambda^{-4}`,
      legend: [
        { symbol: 'P', meaning: 'Corrective spectacle lens power in diopters', units: 'D' },
        { symbol: String.raw`\delta`, meaning: 'Prism angle of deviation δ = i + e − A', units: 'deg' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Lab Mode',
      type: 'select',
      default: 'eye',
      options: [
        { value: 'eye', label: 'Mode A — Adaptive Eye & Defects' },
        { value: 'dispersion', label: 'Mode B — Prism Dispersion & Rainbow' },
        { value: 'scattering', label: 'Mode C — Atmosphere & Rayleigh Scattering' },
      ],
    },
    {
      key: 'defect',
      label: 'Eye Condition',
      type: 'select',
      default: 'myopia',
      group: 'eye',
      options: [
        { value: 'normal', label: 'Normal Vision' },
        { value: 'myopia', label: 'Myopia (Nearsighted)' },
        { value: 'hyper', label: 'Hypermetropia (Farsighted)' },
        { value: 'presbyopia', label: 'Presbyopia' },
        { value: 'cataract', label: 'Cataract (Cloudy Lens)' },
      ],
    },
    { key: 'defectPointM', label: 'Far/Near Point (m)', type: 'range', default: 0.8, min: 0.3, max: 3.0, step: 0.05, unit: 'm', group: 'eye' },
    { key: 'spectaclesOn', label: 'Wear Corrective Lens', type: 'toggle', default: true, group: 'eye' },
    { key: 'cataractOpacity', label: 'Cataract Opacity', type: 'range', default: 0.0, min: 0, max: 0.85, step: 0.05, unit: '', group: 'eye' },
    { key: 'apexDeg', label: 'Prism Apex A', type: 'range', default: 60, min: 30, max: 75, step: 1, unit: '°', group: 'dispersion' },
    { key: 'newtonRecombine', label: '2-Prism Recombination', type: 'toggle', default: false, group: 'dispersion' },
    { key: 'particleSize', label: 'Scatterer Size (Rayleigh→Mie)', type: 'range', default: 0.12, min: 0.05, max: 1.0, step: 0.05, unit: '', group: 'scattering' },
    { key: 'sunsetReddening', label: 'Sunrise/Sunset (ICSE / Extra)', type: 'toggle', default: false, group: 'scattering' },
  ],
  presets: [
    { name: 'Myopia Corrected (−1.25 D)', values: { mode: 'eye', defect: 'myopia', defectPointM: 0.8, spectaclesOn: true } },
    { name: 'Hypermetropia (+2.0 D)', values: { mode: 'eye', defect: 'hyper', defectPointM: 0.5, spectaclesOn: true } },
    { name: 'White Light Prism Rainbow', values: { mode: 'dispersion', apexDeg: 60, newtonRecombine: false } },
    { name: 'Rayleigh Blue Sky Scatter', values: { mode: 'scattering', particleSize: 0.1, sunsetReddening: false } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.simTime = 0;
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.reset();
  },

  reset() {
    this.simTime = 0;
    this._render2D();
  },

  step(dt) {
    this.simTime += Math.min(dt, 0.05);
    this._render2D();
  },

  _prescriptionD() {
    const d = Math.max(0.26, Number(this.params.defectPointM) || 0.8);
    if (this.params.defect === 'myopia') return -1 / d;
    if (this.params.defect === 'hyper' || this.params.defect === 'presbyopia') return 1 / 0.25 - 1 / Math.max(0.28, d);
    return 0;
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900;
    const h = this.stage.height || 540;
    if (this.params.mode === 'dispersion') this._renderDispersion(ctx, w, h);
    else if (this.params.mode === 'scattering') this._renderScattering(ctx, w, h);
    else this._renderEye(ctx, w, h);
    this.stage.endFrame();
  },

  _renderEye(ctx, w, h) {
    const cx = w * 0.56, cy = h * 0.52, R = 108;
    const cond = this.params.defect || 'normal';
    const fixed = Boolean(this.params.spectaclesOn);
    const P = this._prescriptionD();

    // Eyeball cross-section
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(cx, cy, R * (cond === 'myopia' ? 1.12 : cond === 'hyper' ? 0.92 : 1), R, 0, 0, Math.PI * 2); ctx.stroke();
    // Retina highlight
    const retinaX = cx + R * (cond === 'myopia' ? 1.12 : cond === 'hyper' ? 0.92 : 1) - 4;
    ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(cx, cy, R - 4, -0.5, 0.5); ctx.stroke();

    // Ciliary Lens + Cataract haze
    const lensX = cx - R * 0.65;
    ctx.fillStyle = `rgba(56,189,248,${0.45 + Number(this.params.cataractOpacity) * 0.5})`;
    ctx.beginPath(); ctx.ellipse(lensX, cy, 14, 38, 0, 0, Math.PI * 2); ctx.fill();

    // Corrective spectacle lens
    if (fixed && P !== 0) {
      ctx.strokeStyle = '#34d399'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(lensX - 58, cy, P < 0 ? 5 : 10, 44, 0, 0, Math.PI * 2); ctx.stroke();
    }

    // Parallel light rays converging
    const focusX = fixed || cond === 'normal' || cond === 'cataract'
      ? retinaX
      : cond === 'myopia'
        ? retinaX - 42
        : retinaX + 46;
    ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2;
    for (const dy of [-26, 0, 26]) {
      ctx.beginPath();
      ctx.moveTo(40, cy + dy);
      ctx.lineTo(lensX, cy + dy);
      ctx.lineTo(focusX, cy);
      ctx.stroke();
    }

    ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 14px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(`Condition: ${cond.toUpperCase()}  ·  Prescription Power P = ${P >= 0 ? '+' : ''}${P.toFixed(2)} D  (${fixed ? 'CORRECTED' : 'Uncorrected'})`, w / 2, 42);
  },

  _renderDispersion(ctx, w, h) {
    const cx = w * 0.46, cy = h * 0.54;
    const A = Number(this.params.apexDeg) || 60;
    const hw = 78 + (A - 30) * 1.1;
    ctx.fillStyle = 'rgba(56,189,248,0.16)'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(cx - hw, cy + 84); ctx.lineTo(cx + hw, cy + 84); ctx.lineTo(cx, cy - 94); ctx.closePath(); ctx.fill(); ctx.stroke();

    // Incoming white beam
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(50, cy + 16); ctx.lineTo(cx - hw * 0.42, cy + 10); ctx.stroke();

    SPECTRUM.forEach((band, i) => {
      const nLam = 1.48 + (0.045 * 400 * 400) / (band.nm * band.nm);
      const devY = 14 + (nLam - 1.495) * 1850;
      ctx.strokeStyle = band.color; ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx - hw * 0.42, cy + 10);
      ctx.lineTo(cx + hw * 0.36, cy + 10 + devY * 0.25);
      ctx.lineTo(this.params.newtonRecombine ? cx + 220 : w - 40, this.params.newtonRecombine ? cy + 28 : cy + 10 + devY * 1.55);
      ctx.stroke();
    });

    ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 14px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(`Cauchy Dispersion (A=${A}°) · Violet bends most, Red bends least ${this.params.newtonRecombine ? '· Recombined White!' : ''}`, w / 2, 42);
  },

  _renderScattering(ctx, w, h) {
    const pSize = Number(this.params.particleSize) || 0.12;
    const isMie = pSize > 0.55;
    const grd = ctx.createLinearGradient(0, 0, 0, h);
    if (this.params.sunsetReddening) {
      grd.addColorStop(0, '#1e3a8a'); grd.addColorStop(0.65, '#f97316'); grd.addColorStop(1, '#ef4444');
    } else if (isMie) {
      grd.addColorStop(0, '#64748b'); grd.addColorStop(1, '#e2e8f0');
    } else {
      grd.addColorStop(0, '#0f172a'); grd.addColorStop(0.6, '#0284c7'); grd.addColorStop(1, '#7dd3fc');
    }
    ctx.fillStyle = grd; ctx.fillRect(28, 56, w - 56, h - 94);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 14px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(
      this.params.sunsetReddening
        ? 'ICSE / Extra: Longer sunset path scatters out blue → red reaches observer'
        : isMie
          ? 'Mie Regime (Large Drops/Fog): Uniform white scatter'
          : 'Rayleigh Regime (I ∝ λ⁻⁴): Short blue/violet scatters ~16× more than red!',
      w / 2, 34,
    );
  },

  getTelemetry() {
    const P = this._prescriptionD();
    return {
      metrics: [
        { label: 'Correction P', value: `${P >= 0 ? '+' : ''}${P.toFixed(2)} D`, color: 'text-emerald-400' },
        { label: 'Apex Angle A', value: `${Number(this.params.apexDeg).toFixed(0)}°`, color: 'text-sky-400' },
        { label: 'Regime', value: Number(this.params.particleSize) > 0.55 ? 'Mie (White)' : 'Rayleigh (λ⁻⁴)', color: 'text-cyan-400' },
        { label: 'Eye Mode', value: String(this.params.defect).toUpperCase(), color: 'text-amber-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
