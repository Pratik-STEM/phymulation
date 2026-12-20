import * as THREE from 'three';
import { ViewportCanvas2D } from '../core/threeHelpers.js';
import { drawLivePlot } from '../utils/livePlotter.js';

const ROD_K = {
  copper: { label: 'Copper', k: 400 },
  aluminum: { label: 'Aluminum', k: 237 },
  iron: { label: 'Iron', k: 80 },
  glass: { label: 'Glass', k: 1.0 },
};

function blackbodyColor(T) {
  const t = Math.max(0, Math.min(1, (T - 1000) / 11000));
  if (t < 0.25) return '#ef4444';
  if (t < 0.5) return '#f59e0b';
  if (t < 0.75) return '#fef08a';
  return '#93c5fd';
}

function heatColor(tC) {
  const u = Math.max(0, Math.min(1, (tC - 20) / 80));
  const r = Math.round(56 + u * 194);
  const g = Math.round(130 - u * 45 + Math.sin(u * Math.PI) * 55);
  const b = Math.round(240 - u * 210);
  return `rgb(${r},${g},${b})`;
}

export const class11ThermalPropertiesModule = {
  id: 'class11-thermal-properties',
  title: 'Thermal Conduction & Blackbody Radiation',
  category: 'Thermodynamics & Stat Mech',
  tags: ['Class 11', 'Ch 10', 'Heat Conduction', 'Planck Spectrum', 'Wien Law', 'Stefan T4', 'Newton Cooling'],
  integratorLabel: '80-Node 1D Heat PDE + Planck',
  description:
    'Solve the 1D heat diffusion PDE across an 80-node composite rod (Copper/Aluminum/Iron/Glass), tune Blackbody temperature 1000–12000 K to watch Planck radiance, Wien peak λ_max, and Stefan T⁴ glow, or plot Newton’s Cooling curve.',
  physicalIntuition:
    'In steady-state series heat conduction, heat flux stays equal across both rods so the poorer conductor carries the much steeper temperature drop. Heating a blackbody pushes its peak wavelength λ_max shorter (red → yellow → blue-white) while skyrocketing total power as T⁴.',
  derivationSummary:
    'Integrates T_i^(n+1) = T_i^n + (αΔt/Δx²)(T_{i+1} − 2T_i + T_{i−1}) over 80 nodes. Evaluates Planck B(λ,T) = (2hc²/λ⁵)/(exp(hc/λk_BT) − 1), Wien λ_max = 2.898×10⁻³/T, and Newton T(t) = T_env + (T₀−T_env)e^(−kt).',
  equations: [
    {
      name: '1D Heat Equation, Wien Peak & Stefan–Boltzmann',
      latex: String.raw`\frac{\partial T}{\partial t} = \alpha\frac{\partial^2 T}{\partial x^2}, \qquad \lambda_{\max} = \frac{2.898\times 10^{-3}}{T}, \qquad P = \varepsilon\sigma A T^4`,
      legend: [
        { symbol: 'T_J', meaning: 'Steady-state junction temperature between rod 1 and rod 2', units: '°C' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Lab Mode',
      type: 'select',
      default: 'blackbody',
      options: [
        { value: 'blackbody', label: 'Mode B — Blackbody Planck Spectrum' },
        { value: 'conduction', label: 'Mode A — 80-Node Composite Rod PDE' },
        { value: 'cooling', label: "Mode C — Newton's Law of Cooling" },
      ],
    },
    { key: 'tempK', label: 'Blackbody Temp T', type: 'range', default: 5800, min: 1000, max: 12000, step: 100, unit: 'K', group: 'blackbody' },
    { key: 'rod1', label: 'Left Rod Material', type: 'select', default: 'copper', group: 'conduction', onChangeReset: true, options: Object.entries(ROD_K).map(([v, o]) => ({ value: v, label: o.label })) },
    { key: 'rod2', label: 'Right Rod Material', type: 'select', default: 'iron', group: 'conduction', onChangeReset: true, options: Object.entries(ROD_K).map(([v, o]) => ({ value: v, label: o.label })) },
    { key: 'coolK', label: 'Cooling Constant k', type: 'range', default: 0.08, min: 0.02, max: 0.25, step: 0.01, unit: '1/s', group: 'cooling' },
  ],
  presets: [
    { name: 'Sun Photosphere (5800 K)', values: { mode: 'blackbody', tempK: 5800 } },
    { name: 'Blue Supergiant (11000 K)', values: { mode: 'blackbody', tempK: 11000 } },
    { name: 'Copper–Iron Junction PDE', values: { mode: 'conduction', rod1: 'copper', rod2: 'iron' } },
    { name: 'Rapid Coffee Cooling', values: { mode: 'cooling', coolK: 0.14 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.reset();
  },

  reset() {
    this.simTime = 0;
    this.N = 80;
    this.T = Array.from({ length: this.N }, (_, i) => (i === 0 ? 100 : 20));
    this.T[this.N - 1] = 20;
    this._render2D();
  },

  step(dt) {
    this.simTime += Math.min(dt, 0.05);
    if (this.params.mode === 'conduction') {
      const k1 = (ROD_K[this.params.rod1] || ROD_K.copper).k;
      const k2 = (ROD_K[this.params.rod2] || ROD_K.iron).k;
      for (let sub = 0; sub < 8; sub++) {
        const next = this.T.slice();
        for (let i = 1; i < this.N - 1; i++) {
          const alpha = i < 40 ? 0.36 * (k1 / 400) : 0.36 * (k2 / 400);
          next[i] = this.T[i] + Math.max(0.02, alpha) * (this.T[i + 1] - 2 * this.T[i] + this.T[i - 1]);
        }
        next[0] = 100;
        next[this.N - 1] = 20;
        this.T = next;
      }
    }
    this._render2D();
  },

  _planck(nm, T) {
    const lam = nm * 1e-9;
    const h = 6.626e-34, c = 3e8, kB = 1.38e-23;
    const expArg = Math.min(40, (h * c) / (lam * kB * T));
    return (2 * h * c * c) / (Math.pow(lam, 5) * (Math.exp(expArg) - 1));
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900;
    const h = this.stage.height || 540;

    if (this.params.mode === 'conduction') {
      const m1 = ROD_K[this.params.rod1] || ROD_K.copper;
      const m2 = ROD_K[this.params.rod2] || ROD_K.iron;
      const TjSteady = (m1.k * 100 + m2.k * 20) / (m1.k + m2.k);

      // Animated composite metal rod heatmap strip at top
      const rx = 56, rw = w - 112, ry = 54, rh = 38;
      for (let i = 0; i < this.N; i++) {
        ctx.fillStyle = heatColor(this.T[i]);
        ctx.fillRect(rx + (i / this.N) * rw, ry, rw / this.N + 1, rh);
      }
      ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1.5; ctx.strokeRect(rx, ry, rw, rh);
      ctx.strokeStyle = '#fef08a'; ctx.beginPath(); ctx.moveTo(rx + rw / 2, ry - 4); ctx.lineTo(rx + rw / 2, ry + rh + 4); ctx.stroke();
      // Traveling heat flux dots moving left → right
      for (let i = 0; i < 6; i++) {
        const u = ((this.simTime * 0.32 + i / 6) % 1);
        ctx.fillStyle = 'rgba(254,240,138,0.85)';
        ctx.beginPath(); ctx.arc(rx + u * rw, ry + rh / 2 + Math.sin(u * 20 + this.simTime * 6) * 4, 3.2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 11px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`100°C`, rx - 22, ry + 23);
      ctx.fillText(`20°C`, rx + rw + 22, ry + 23);
      ctx.fillText(`${m1.label} (k=${m1.k})`, rx + rw * 0.25, ry - 8);
      ctx.fillText(`${m2.label} (k=${m2.k})`, rx + rw * 0.75, ry - 8);

      const pts = this.T.map((val, i) => ({ x: i, y: val }));
      drawLivePlot(ctx, { x: 36, y: 112, w: w - 72, h: h - 150 }, {
        title: `80-Node Heat PDE · Current T_J = ${this.T[40].toFixed(1)}°C (Steady: ${TjSteady.toFixed(1)}°C)`,
        xLabel: 'Grid Node i',
        yLabel: '°C',
        data: pts,
        marker: { x: 40, y: this.T[40], color: '#fde047', label: `T_J` },
        xMin: 0,
        xMax: 79,
        yMin: 10,
        yMax: 105,
        color: '#f97316',
        shadeToZero: true,
        shadeColor: 'rgba(249,115,22,0.16)',
      });
      this.stage.endFrame();
      return;
    }

    if (this.params.mode === 'cooling') {
      const k = Number(this.params.coolK) || 0.08;
      const pts = [];
      for (let t = 0; t <= 40; t += 0.8) pts.push({ x: t, y: 24 + 76 * Math.exp(-k * t) });
      const tCur = (this.simTime * 3.5) % 40;
      const tempCur = 24 + 76 * Math.exp(-k * tCur);

      // Animated cooling mug / thermometer on left
      const mx = w * 0.14, my = h * 0.56;
      ctx.fillStyle = '#1e293b'; ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(mx - 36, my - 46, 72, 92, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = heatColor(tempCur);
      ctx.beginPath(); ctx.roundRect(mx - 30, my - 34, 60, 74, 5); ctx.fill();
      // Rising steam curls proportional to (T - 24)
      const steamAlpha = Math.max(0, (tempCur - 26) / 76);
      ctx.strokeStyle = `rgba(226,232,240,${steamAlpha * 0.55})`; ctx.lineWidth = 2;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        for (let s = 0; s <= 12; s++) {
          const sy = my - 46 - s * 4.5;
          const sx = mx + i * 16 + Math.sin(this.simTime * 4 + s * 0.6 + i) * 6;
          if (s === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
      }
      ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 12px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`${tempCur.toFixed(1)} °C`, mx, my + 66);

      drawLivePlot(ctx, { x: w * 0.28, y: 60, w: w * 0.68, h: h - 106 }, {
        title: `Newton's Cooling Curve (T_env=24°C, k=${k.toFixed(2)} s⁻¹)`,
        xLabel: 't (s)',
        yLabel: '°C',
        data: pts,
        marker: { x: tCur, y: tempCur, color: '#fde047', label: `${tempCur.toFixed(0)}°C` },
        xMin: 0,
        xMax: 40,
        yMin: 20,
        yMax: 105,
        color: '#38bdf8',
      });
      this.stage.endFrame();
      return;
    }

    // Blackbody Planck spectrum with pulsing star corona + Wien λ_max marker
    const T = Number(this.params.tempK) || 5800;
    const pts = [];
    let maxB = 1e-10;
    for (let nm = 150; nm <= 2200; nm += 22) {
      const B = this._planck(nm, T);
      if (B > maxB) maxB = B;
      pts.push({ x: nm, y: B });
    }
    const lamMaxNm = 2.898e6 / T;
    const starCol = blackbodyColor(T);
    const sx = w - 88, sy = 132;
    const pulseR = 46 + Math.sin(this.simTime * 3.5) * 6;
    const sg = ctx.createRadialGradient(sx, sy, 8, sx, sy, pulseR);
    sg.addColorStop(0, starCol);
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sx, sy, pulseR, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = starCol; ctx.beginPath(); ctx.arc(sx, sy, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 11px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(`${T} K`, sx, sy + 52);

    // Radiated thermal photon ripples
    for (let i = 0; i < 3; i++) {
      const u = ((this.simTime * 0.5 + i / 3) % 1);
      ctx.strokeStyle = starCol;
      ctx.globalAlpha = (1 - u) * 0.45;
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(sx, sy, 26 + u * 34, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;

    drawLivePlot(ctx, { x: 36, y: 60, w: w - 200, h: h - 106 }, {
      title: `Planck Spectrum B(λ, ${T} K) · Wien λ_max = ${lamMaxNm.toFixed(0)} nm`,
      xLabel: 'λ (nm)',
      yLabel: 'rel.',
      data: pts.map((p) => ({ x: p.x, y: p.y / maxB })),
      marker: { x: Math.min(2180, Math.max(160, lamMaxNm)), y: 1.0, color: '#fde047', label: `λ_max` },
      xMin: 150,
      xMax: 2200,
      yMin: 0,
      yMax: 1.15,
      color: starCol,
      shadeToZero: true,
      shadeColor: 'rgba(251,191,36,0.16)',
    });
    this.stage.endFrame();
  },

  getTelemetry() {
    const T = Number(this.params.tempK) || 5800;
    const lamMaxNm = 2.898e6 / T;
    const fluxMw = (5.67e-8 * Math.pow(T, 4)) / 1e6;
    return {
      metrics: [
        { label: 'Wien λ_max', value: `${lamMaxNm.toFixed(0)} nm`, color: 'text-amber-400' },
        { label: 'Stefan σT⁴', value: `${fluxMw.toFixed(1)} MW/m²`, color: 'text-rose-400' },
        { label: 'Blackbody T', value: `${T} K`, color: 'text-sky-400' },
        { label: 'Junction Node', value: `${this.T[40].toFixed(1)} °C`, color: 'text-emerald-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
