import { ViewportCanvas2D } from '../core/threeHelpers.js';
import { drawLivePlot } from '../utils/livePlotter.js';
import { wavelengthToRgb } from '../utils/intensityShader.js';

const METALS = {
  cesium: { label: 'Cesium (2.14 eV)', phi: 2.14 },
  sodium: { label: 'Sodium (2.75 eV)', phi: 2.75 },
  zinc: { label: 'Zinc (4.30 eV)', phi: 4.30 },
  copper: { label: 'Copper (4.70 eV)', phi: 4.70 },
};

export const class12PhotoelectricModule = {
  id: 'class12-photoelectric',
  title: 'Photoelectric Effect & de Broglie',
  category: 'Quantum Mechanics',
  tags: ['Class 12', 'Ch 11', 'Photoelectric', 'Einstein', 'Stopping Potential', 'de Broglie'],
  integratorLabel: 'Einstein Quantum Emission Solver',
  description:
    'Lenard–Einstein quartz chamber with selectable cathodes (Cs, Na, Zn, Cu), wavelength λ (150–750 nm), collector voltage V, live K_max = hc/λ − φ₀ vs. ν plot, and de Broglie matter-wave calculator λ_e ≈ 12.27/√V Å.',
  physicalIntuition:
    'Even blindingly bright red light ejects zero electrons from zinc if each photon carries energy hc/λ below the work function φ₀. Crossing threshold frequency releases electrons immediately, and stopping potential V₀ grows linearly with frequency—independent of intensity.',
  derivationSummary:
    'Evaluates photon energy E = 1240/λ(nm) eV, K_max = max(0, E − φ₀), stopping potential V₀ = K_max/e, and electron de Broglie wavelength λ = 12.27/√V Å.',
  equations: [
    {
      name: "Einstein's Photoelectric & de Broglie Equations",
      latex: String.raw`K_{\max} = h\nu - \phi_0 = eV_0, \qquad \lambda_e = \frac{h}{\sqrt{2mqV}} \approx \frac{12.27}{\sqrt{V}}\,\text{\AA}`,
      legend: [
        { symbol: String.raw`\phi_0, V_0`, meaning: 'Metal work function & stopping potential', units: 'eV, V' },
      ],
    },
  ],
  parameters: [
    {
      key: 'metal',
      label: 'Cathode Metal',
      type: 'select',
      default: 'cesium',
      options: Object.entries(METALS).map(([v, m]) => ({ value: v, label: m.label })),
    },
    { key: 'lambdaNm', label: 'Light Wavelength λ', type: 'range', default: 360, min: 150, max: 750, step: 10, unit: 'nm' },
    { key: 'intensityPct', label: 'Light Intensity', type: 'range', default: 75, min: 10, max: 100, step: 5, unit: '%' },
    { key: 'accelV', label: 'de Broglie Accel V', type: 'range', default: 100, min: 10, max: 1000, step: 10, unit: 'V' },
  ],
  presets: [
    { name: 'UV on Cesium (High K_max)', values: { metal: 'cesium', lambdaNm: 260, intensityPct: 80 } },
    { name: 'Red Light Below Threshold', values: { metal: 'zinc', lambdaNm: 650, intensityPct: 100 } },
    { name: 'Sodium Visible Emission', values: { metal: 'sodium', lambdaNm: 400, intensityPct: 70 } },
    { name: '100 V Electron (1.23 Å)', values: { metal: 'cesium', lambdaNm: 360, accelV: 100 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.reset();
  },

  _calc() {
    const met = METALS[this.params.metal] || METALS.cesium;
    const lam = Number(this.params.lambdaNm) || 360;
    const E = 1240 / lam;
    const Kmax = Math.max(0, E - met.phi);
    const lamDbA = 12.27 / Math.sqrt(Math.max(1, Number(this.params.accelV) || 100));
    return { met, lam, E, Kmax, emitted: E >= met.phi, lamDbA };
  },

  reset() {
    this.simTime = 0;
    this._render2D();
  },

  step(dt) {
    this.simTime += Math.min(dt, 0.04);
    this._render2D();
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900, h = this.stage.height || 540;
    const st = this._calc();
    const [r, g, b] = wavelengthToRgb(Math.max(380, Math.min(750, st.lam)));
    const photCol = `rgb(${r},${g},${b})`;

    // Top: Live Lenard–Einstein Quartz Tube with Photon Rain & Ejected Electrons!
    const catX = 115, anX = w - 115, ty = 120;
    ctx.strokeStyle = 'rgba(148,163,184,0.35)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(catX - 26, ty - 48, anX - catX + 52, 96, 26); ctx.stroke();
    ctx.fillStyle = '#64748b'; ctx.fillRect(catX - 8, ty - 34, 14, 68);
    ctx.fillStyle = '#94a3b8'; ctx.fillRect(anX - 6, ty - 34, 12, 68);

    // Incoming photons scaled by intensity
    const nPhot = Math.max(2, Math.round((Number(this.params.intensityPct) || 75) / 16));
    for (let i = 0; i < nPhot; i++) {
      const u = (this.simTime * 0.9 + i / nPhot) % 1;
      const px = catX + 95 - u * 95;
      const py = ty - 68 + u * (54 + (i % 3) * 14);
      ctx.fillStyle = photCol;
      ctx.beginPath(); ctx.arc(px, py, 3.8, 0, Math.PI * 2); ctx.fill();
    }

    // Ejected photoelectrons flying across chamber when E >= phi0!
    if (st.emitted) {
      const spd = 0.55 + st.Kmax * 0.25;
      for (let i = 0; i < nPhot; i++) {
        const u = (this.simTime * spd + i / nPhot) % 1;
        const ex = catX + 10 + u * (anX - catX - 22);
        const ey = ty - 18 + (i % 3) * 18 + Math.sin(u * 6 + i) * 4;
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.arc(ex, ey, 4, 0, Math.PI * 2); ctx.fill();
      }
    }

    ctx.fillStyle = st.emitted ? '#34d399' : '#f43f5e';
    ctx.font = 'bold 14.5px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(
      st.emitted
        ? `EMITTING! Photon ${st.E.toFixed(2)} eV ≥ φ₀ (${st.met.phi} eV) → K_max = ${st.Kmax.toFixed(2)} eV`
        : `ZERO EMISSION! Photon ${st.E.toFixed(2)} eV < φ₀ (${st.met.phi} eV) even at ${this.params.intensityPct}% intensity`,
      w / 2, 38,
    );

    const pts = [];
    for (let l = 150; l <= 750; l += 20) pts.push({ x: 1240 / l, y: Math.max(0, 1240 / l - st.met.phi) });
    drawLivePlot(ctx, { x: 40, y: 186, w: w - 80, h: h - 220 }, {
      title: `K_max vs Photon Energy hν  (de Broglie λ_e = ${st.lamDbA.toFixed(2)} Å)`,
      xLabel: 'hν (eV)', yLabel: 'eV',
      data: pts.sort((a, b) => a.x - b.x), xMin: 1.5, xMax: 8.5, yMin: 0, yMax: 6.5,
      color: photCol,
      marker: { x: st.E, y: st.Kmax, color: st.emitted ? '#34d399' : '#f43f5e' },
    });
    this.stage.endFrame();
  },

  getTelemetry() {
    const st = this._calc();
    return {
      metrics: [
        { label: 'Photon hν', value: `${st.E.toFixed(2)} eV`, color: 'text-sky-400' },
        { label: 'K_max / V₀', value: `${st.Kmax.toFixed(2)} eV`, color: st.emitted ? 'text-emerald-400' : 'text-rose-400' },
        { label: 'de Broglie λ_e', value: `${st.lamDbA.toFixed(2)} Å`, color: 'text-amber-400' },
        { label: 'Emission', value: st.emitted ? 'Active' : 'Blocked', color: st.emitted ? 'text-emerald-400' : 'text-rose-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
