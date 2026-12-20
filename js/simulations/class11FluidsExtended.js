import * as THREE from 'three';
import { ViewportCanvas2D, drawArrow2D } from '../core/threeHelpers.js';
import { rk4Step } from '../utils/rk4Solver.js';
import { drawLivePlot } from '../utils/livePlotter.js';

export const class11FluidsExtendedModule = {
  id: 'class11-fluids-extended',
  title: "Stokes' Viscosity, Bubbles & Capillarity",
  category: 'Fluid Mechanics',
  tags: ['Class 11', 'Ch 9', 'Stokes Law', 'Terminal Velocity', 'Soap Bubble', 'Capillarity', 'Jurin'],
  integratorLabel: 'RK4 Stokes Drag + Capillarity',
  description:
    'Three missing Class 11 fluid labs complementing our CFD suite: (A) Stokes’ Law terminal velocity column in Glycerin/Castor Oil/Water, (B) unequal Soap Bubble excess-pressure paradox (ΔP = 4T/r), and (C) Jurin’s Law capillary rise vs. mercury depression.',
  physicalIntuition:
    'Viscous drag 6πηrv grows with speed until it balances net submerged weight, flattening v(t) at terminal velocity v_T. Counterintuitively, opening a valve between two soap bubbles deflates the SMALLER bubble because excess pressure 4T/r rises as radius shrinks!',
  derivationSummary:
    'Integrates m dv/dt = (ρ − σ)Vg − 6πηrv via rk4Step(), computes Jurin rise h = 2T cos θ / (ρgr), and solves bubble inflation driven by ΔP₁ − ΔP₂ = 4T(1/r₁ − 1/r₂).',
  equations: [
    {
      name: "Stokes' Terminal Velocity, Bubbles & Capillarity",
      latex: String.raw`v_T = \frac{2r^2(\rho-\sigma)g}{9\eta}, \qquad \Delta P = \frac{4T}{r}, \qquad h = \frac{2T\cos\theta}{\rho g r}`,
      legend: [
        { symbol: String.raw`\eta, T`, meaning: 'Fluid dynamic viscosity & surface tension', units: 'Pa·s, N/m' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Sub-Lab Mode',
      type: 'select',
      default: 'stokes',
      onChangeReset: true,
      options: [
        { value: 'stokes', label: "A — Stokes' Law Terminal Velocity" },
        { value: 'bubbles', label: 'B — Soap Bubble Excess Pressure Paradox' },
        { value: 'capillary', label: 'C — Capillary Rise & Contact Angle' },
      ],
    },
    { key: 'sphereRadMm', label: 'Sphere Radius r', type: 'range', default: 4.0, min: 1.5, max: 8.0, step: 0.5, unit: 'mm', group: 'stokes', onChangeReset: true },
    { key: 'viscosity', label: 'Viscosity η', type: 'range', default: 0.9, min: 0.1, max: 2.0, step: 0.1, unit: 'Pa·s', group: 'stokes', onChangeReset: true },
    { key: 'valveOpen', label: 'Open Stopcock Valve!', type: 'toggle', default: false, group: 'bubbles' },
    { key: 'contactDeg', label: 'Contact Angle θ (0°=H₂O,135°=Hg)', type: 'range', default: 0, min: 0, max: 140, step: 5, unit: '°', group: 'capillary' },
    { key: 'tubeRadMm', label: 'Capillary Radius r', type: 'range', default: 0.8, min: 0.3, max: 2.5, step: 0.1, unit: 'mm', group: 'capillary' },
  ],
  presets: [
    { name: 'Steel in Thick Glycerin', values: { mode: 'stokes', sphereRadMm: 4.0, viscosity: 1.2 } },
    { name: 'Smaller Bubble Inflates Big!', values: { mode: 'bubbles', valveOpen: true } },
    { name: 'Water Capillary Rise (0°)', values: { mode: 'capillary', contactDeg: 0, tubeRadMm: 0.6 } },
    { name: 'Mercury Depression (135°)', values: { mode: 'capillary', contactDeg: 135, tubeRadMm: 0.8 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.reset();
  },

  _vTerm() {
    const r = (Number(this.params.sphereRadMm) || 4) * 1e-3;
    const eta = Math.max(0.05, Number(this.params.viscosity) || 0.9);
    return (2 * r * r * (7870 - 1260) * 9.81) / (9 * eta);
  },

  reset() {
    this.simTime = 0;
    this.v = 0;
    this.y = 0;
    this.vHist = [];
    this.b1 = 38;
    this.b2 = 72;
    this.capCol = 0;
    this._render2D();
  },

  step(dt) {
    const cDt = Math.min(dt, 0.05);
    this.simTime += cDt;
    if (this.params.mode === 'stokes') {
      const r = (Number(this.params.sphereRadMm) || 4) * 1e-3;
      const eta = Math.max(0.05, Number(this.params.viscosity) || 0.9);
      const V = (4 / 3) * Math.PI * r * r * r;
      const m = 7870 * V;
      const next = rk4Step([this.v], this.simTime, cDt, (s) => [((7870 - 1260) * V * 9.81 - 6 * Math.PI * eta * r * s[0]) / m]);
      this.v = next[0];
      this.y = (this.y + Math.max(25, this.v * 520) * cDt) % 300;
      this.vHist.push({ x: this.simTime, y: this.v });
      if (this.vHist.length > 220) this.vHist.shift();
    } else if (this.params.mode === 'bubbles') {
      if (this.params.valveOpen && this.b1 > 10) {
        const dp = (1 / Math.max(10, this.b1)) - (1 / Math.max(10, this.b2));
        this.b1 = Math.max(8, this.b1 - cDt * (16 + dp * 600));
        this.b2 = Math.min(112, this.b2 + cDt * (9 + dp * 350));
      } else if (!this.params.valveOpen && this.b1 < 38) {
        this.b1 = 38; this.b2 = 72;
      }
    } else if (this.params.mode === 'capillary') {
      const thRad = ((Number(this.params.contactDeg) || 0) * Math.PI) / 180;
      const r = (Number(this.params.tubeRadMm) || 0.8) * 1e-3;
      const isHg = thRad > Math.PI / 2;
      const hMm = ((2 * (isHg ? 0.48 : 0.073) * Math.cos(thRad)) / ((isHg ? 13600 : 1000) * 9.81 * r)) * 1000;
      const target = Math.max(-68, Math.min(180, hMm * 4.5));
      this.capCol += (target - this.capCol) * Math.min(1, cDt * 6);
    }
    this._render2D();
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900;
    const h = this.stage.height || 540;

    if (this.params.mode === 'bubbles') {
      const cy = h * 0.54;
      const x1 = w * 0.34;
      const x2 = w * 0.66;
      const wobble1 = Math.sin(this.simTime * 3.5) * 1.6;
      const wobble2 = Math.cos(this.simTime * 2.8) * 1.6;

      // Connecting glass pipe + stopcock valve
      ctx.fillStyle = '#1e293b'; ctx.fillRect(x1, cy - 8, x2 - x1, 16);
      ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2; ctx.strokeRect(x1, cy - 8, x2 - x1, 16);

      // Animated airflow dots rushing from smaller bubble → larger bubble
      if (this.params.valveOpen && this.b1 > 10) {
        for (let i = 0; i < 6; i++) {
          const u = ((this.simTime * 1.3 + i / 6) % 1);
          ctx.fillStyle = '#fde047';
          ctx.beginPath(); ctx.arc(x1 + u * (x2 - x1), cy, 4, 0, Math.PI * 2); ctx.fill();
        }
      }

      // Iridescent soap bubbles
      const drawBubble = (bx, rad, label) => {
        const bg = ctx.createRadialGradient(bx - rad * 0.3, cy - rad * 0.3, rad * 0.1, bx, cy, rad);
        bg.addColorStop(0, 'rgba(224,242,254,0.38)');
        bg.addColorStop(0.75, 'rgba(56,189,248,0.18)');
        bg.addColorStop(1, 'rgba(167,139,250,0.48)');
        ctx.fillStyle = bg; ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(bx, cy, rad, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 11px ui-monospace, monospace'; ctx.textAlign = 'center';
        ctx.fillText(label, bx, cy + rad + 22);
      };
      drawBubble(x1, this.b1 + wobble1, `r₁=${this.b1.toFixed(0)} · ΔP∝${(400 / this.b1).toFixed(1)}`);
      drawBubble(x2, this.b2 + wobble2, `r₂=${this.b2.toFixed(0)} · ΔP∝${(400 / this.b2).toFixed(1)}`);

      // Stopcock handle
      ctx.fillStyle = this.params.valveOpen ? '#34d399' : '#f43f5e';
      ctx.fillRect(w / 2 - (this.params.valveOpen ? 16 : 6), cy - (this.params.valveOpen ? 6 : 22), this.params.valveOpen ? 32 : 12, this.params.valveOpen ? 12 : 44);

      ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 14px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(
        this.params.valveOpen ? 'VALVE OPEN: Higher ΔP = 4T/r inside smaller bubble pumps air RIGHT!' : 'VALVE CLOSED — Predict which bubble shrinks when opened!',
        w / 2, 52,
      );
      this.stage.endFrame();
      return;
    }

    if (this.params.mode === 'capillary') {
      const thRad = ((Number(this.params.contactDeg) || 0) * Math.PI) / 180;
      const r = (Number(this.params.tubeRadMm) || 0.8) * 1e-3;
      const isHg = thRad > Math.PI / 2;
      const hMm = ((2 * (isHg ? 0.48 : 0.073) * Math.cos(thRad)) / ((isHg ? 13600 : 1000) * 9.81 * r)) * 1000;
      const baseY = h * 0.64;
      const wave = Math.sin(this.simTime * 3) * 1.5;

      // Reservoir fluid
      ctx.fillStyle = isHg ? 'rgba(203,213,225,0.45)' : 'rgba(56,189,248,0.34)';
      ctx.fillRect(w * 0.22, baseY, w * 0.56, h * 0.24);
      const tubeW = 24 + r * 14000;
      const tx = w / 2 - tubeW / 2;
      const colTop = baseY - this.capCol + wave;

      // Fluid column inside glass capillary with realistic curved meniscus
      ctx.fillStyle = isHg ? 'rgba(203,213,225,0.68)' : 'rgba(56,189,248,0.58)';
      ctx.beginPath();
      ctx.moveTo(tx + 2, baseY + 60);
      ctx.lineTo(tx + 2, colTop);
      ctx.quadraticCurveTo(w / 2, colTop + (isHg ? -10 : 10), tx + tubeW - 2, colTop);
      ctx.lineTo(tx + tubeW - 2, baseY + 60);
      ctx.closePath();
      ctx.fill();

      // Capillary glass walls
      ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(tx, baseY - 205); ctx.lineTo(tx, baseY + 65);
      ctx.moveTo(tx + tubeW, baseY - 205); ctx.lineTo(tx + tubeW, baseY + 65);
      ctx.stroke();

      drawArrow2D(ctx, tx + tubeW + 32, baseY, tx + tubeW + 32, colTop, '#34d399', 2.4, `h=${hMm.toFixed(0)}mm`);
      ctx.fillStyle = '#34d399'; ctx.font = 'bold 15px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`Jurin Height h = ${hMm.toFixed(1)} mm (${isHg ? 'Convex Depression' : 'Concave Rise'} · θ=${Math.round((thRad * 180) / Math.PI)}°)`, w / 2, 50);
      this.stage.endFrame();
      return;
    }

    // Mode A: Stokes viscous column with live drag & gravity arrows + terminal velocity curve
    const vT = this._vTerm();
    const colX = 84, colW = 136, colY = 58, colH = h - 108;
    const fg = ctx.createLinearGradient(colX, colY, colX, colY + colH);
    fg.addColorStop(0, 'rgba(250,204,21,0.18)'); fg.addColorStop(1, 'rgba(217,119,6,0.28)');
    ctx.fillStyle = fg; ctx.fillRect(colX, colY, colW, colH);
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2; ctx.strokeRect(colX, colY, colW, colH);

    // Rising subtle viscous streamlines
    ctx.strokeStyle = 'rgba(254,240,138,0.16)';
    for (let i = 1; i <= 3; i++) {
      const lx = colX + (colW * i) / 4;
      ctx.beginPath(); ctx.moveTo(lx, colY + 10); ctx.lineTo(lx, colY + colH - 10); ctx.stroke();
    }

    const by = colY + 26 + (this.y / 300) * (colH - 52);
    const bx = colX + colW / 2;
    const rad = 10 + (Number(this.params.sphereRadMm) || 4) * 1.4;
    ctx.fillStyle = '#94a3b8'; ctx.beginPath(); ctx.arc(bx, by, rad, 0, Math.PI * 2); ctx.fill();
    drawArrow2D(ctx, bx, by + rad, bx, Math.min(colY + colH - 6, by + rad + 42), '#f43f5e', 2.4, 'W−F_b');
    const dragLen = Math.min(42, (this.v / Math.max(0.01, vT)) * 42);
    if (dragLen > 4) drawArrow2D(ctx, bx, by - rad, bx, Math.max(colY + 6, by - rad - dragLen), '#38bdf8', 2.4, '6πηrv');

    drawLivePlot(ctx, { x: 256, y: 58, w: w - 292, h: h - 108 }, {
      title: `Velocity v(t) → v_T = ${vT.toFixed(3)} m/s`,
      xLabel: 't (s)',
      yLabel: 'm/s',
      data: this.vHist,
      secondarySeries: [{ data: [{ x: Math.max(0, this.simTime - 4), y: vT }, { x: Math.max(4, this.simTime), y: vT }], color: 'rgba(251,191,36,0.5)', lineWidth: 1.5, dashed: true }],
      marker: { x: this.simTime, y: this.v, color: '#fde047' },
      xMin: Math.max(0, this.simTime - 4),
      xMax: Math.max(4, this.simTime),
      yMin: 0,
      yMax: Math.max(0.1, vT * 1.25),
      color: '#34d399',
    });
    this.stage.endFrame();
  },

  getTelemetry() {
    return {
      metrics: [
        { label: 'Terminal v_T', value: `${this._vTerm().toFixed(3)} m/s`, color: 'text-emerald-400' },
        { label: 'Current v', value: `${this.v.toFixed(3)} m/s`, color: 'text-sky-400' },
        { label: 'Bubble r₁/r₂', value: `${this.b1.toFixed(0)} / ${this.b2.toFixed(0)}`, color: 'text-amber-400' },
        { label: 'Mode', value: String(this.params.mode).toUpperCase(), color: 'text-cyan-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
