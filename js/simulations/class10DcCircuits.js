import * as THREE from 'three';
import { ViewportCanvas2D, drawArrow2D } from '../core/threeHelpers.js';
import { drawLivePlot } from '../core/livePlotter.js';
import { solveMNA } from '../utils/circuitSolver.js';

const WIRE_MATERIALS = {
  copper: { label: 'Copper', rho: 1.68e-8, color: '#d97706' },
  nichrome: { label: 'Nichrome', rho: 1.1e-6, color: '#94a3b8' },
  tungsten: { label: 'Tungsten', rho: 5.6e-8, color: '#cbd5e1' },
  constantan: { label: 'Constantan', rho: 4.9e-7, color: '#a78bfa' },
};

const APPLIANCES = [
  { key: 'led', label: 'LED Bulb (12 W)', watts: 12 },
  { key: 'fan', label: 'Ceiling Fan (75 W)', watts: 75 },
  { key: 'fridge', label: 'Fridge (200 W)', watts: 200 },
  { key: 'ac', label: 'AC Unit (1500 W)', watts: 1500 },
  { key: 'heater', label: 'Room Heater (2000 W)', watts: 2000 },
];

export const class10DcCircuitsModule = {
  id: 'class10-dc-circuits',
  title: 'DC Electricity, Circuits & Heating',
  category: 'Electrodynamics',
  tags: ['Class 10', 'CBSE', 'ICSE', 'Ohms Law', 'MNA Solver', 'Resistivity', 'kWh Bill', 'Ring Main'],
  integratorLabel: 'MNA Matrix Solver (Ax = z)',
  description:
    'Solve series/parallel DC circuits with our Modified Nodal Analysis matrix solver (internal resistance r, electron drift vs. conventional arrows, meter-placement warnings), explore R = ρL/A and V–I curves, and test domestic 220 V appliances with MCB/Fuse trip and monthly kWh billing.',
  physicalIntuition:
    'Voltage pushes charge through circuit resistance like pressure pushes water through pipes: parallel branches divide current while sharing full supply voltage. Domestic wiring connects appliances in parallel at 220 V so switching on a heater never dims your LED—until total current exceeds the MCB/Fuse rating!',
  derivationSummary:
    'Assembles conductance matrix G and voltage constraints Ax = z with 10⁻¹² S leak protection and R < 0.01 Ω short-circuit trip. Computes wire resistance R = ρ(T)L/A, power P = VI = I²R = V²/R, and monthly energy E_kWh = (∑P_i / 1000)·t_hours.',
  equations: [
    {
      name: "Ohm's Law, Resistivity & Power",
      latex: String.raw`V = I(R + r), \qquad R = \rho\frac{L}{A}, \qquad P = VI = I^2 R = \frac{V^2}{R}`,
      legend: [
        { symbol: 'r', meaning: 'Battery internal resistance (ICSE)', units: 'Ω' },
        { symbol: String.raw`\rho`, meaning: 'Material resistivity', units: 'Ω·m' },
      ],
    },
    {
      name: 'Domestic Energy Billing',
      latex: String.raw`E_{\text{kWh}} = \frac{\sum P_i}{1000} \cdot t_{\text{hours}}, \qquad I_{\text{total}} = \frac{\sum P_i}{220\text{ V}}`,
      legend: [
        { symbol: 'MCB', meaning: 'Trips automatically when I_total exceeds 5 A / 15 A limit', units: 'A' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Workbench Mode',
      type: 'select',
      default: 'circuit',
      options: [
        { value: 'circuit', label: "Mode A — Ohm's Law Circuit Workbench" },
        { value: 'resistivity', label: 'Mode B — Wire R = ρL/A & V–I Curve' },
        { value: 'home', label: 'Mode C — 220 V Home Appliances & MCB' },
      ],
    },
    { key: 'voltageV', label: 'Supply EMF V', type: 'range', default: 12, min: 1.5, max: 24, step: 0.5, unit: 'V', group: 'circuit' },
    { key: 'r1Ohm', label: 'Resistor R₁', type: 'range', default: 6, min: 1, max: 40, step: 1, unit: 'Ω', group: 'circuit' },
    { key: 'r2Ohm', label: 'Resistor R₂', type: 'range', default: 12, min: 1, max: 40, step: 1, unit: 'Ω', group: 'circuit' },
    { key: 'rInternal', label: 'Internal Resist r', type: 'range', default: 0.5, min: 0, max: 5, step: 0.5, unit: 'Ω', group: 'circuit' },
    {
      key: 'topology',
      label: 'Network Topology',
      type: 'select',
      default: 'parallel',
      group: 'circuit',
      options: [
        { value: 'series', label: 'Series (R₁ + R₂)' },
        { value: 'parallel', label: 'Parallel (R₁ ∥ R₂)' },
      ],
    },
    { key: 'showElectrons', label: 'Show Electron Drift (−→+)', type: 'toggle', default: true, group: 'circuit' },
    {
      key: 'wireMat',
      label: 'Wire Material',
      type: 'select',
      default: 'nichrome',
      group: 'resistivity',
      options: [
        { value: 'copper', label: 'Copper' },
        { value: 'nichrome', label: 'Nichrome (Ohmic)' },
        { value: 'tungsten', label: 'Tungsten (Non-Ohmic Bulb)' },
        { value: 'constantan', label: 'Constantan' },
      ],
    },
    { key: 'wireLenM', label: 'Wire Length L', type: 'range', default: 2.0, min: 0.5, max: 6.0, step: 0.5, unit: 'm', group: 'resistivity' },
    { key: 'wireRadMm', label: 'Wire Radius', type: 'range', default: 0.5, min: 0.2, max: 1.5, step: 0.05, unit: 'mm', group: 'resistivity' },
    { key: 'mcbRating', label: 'MCB / Fuse Rating', type: 'range', default: 15, min: 5, max: 20, step: 5, unit: 'A', group: 'home' },
    { key: 'acOn', label: 'AC Unit (1500 W)', type: 'toggle', default: true, group: 'home' },
    { key: 'heaterOn', label: 'Heater (2000 W)', type: 'toggle', default: false, group: 'home' },
    { key: 'fridgeOn', label: 'Fridge (200 W)', type: 'toggle', default: true, group: 'home' },
  ],
  presets: [
    { name: 'Parallel Load Sharing', values: { mode: 'circuit', topology: 'parallel', voltageV: 12, r1Ohm: 6, r2Ohm: 12 } },
    { name: 'Series Voltage Divider', values: { mode: 'circuit', topology: 'series', voltageV: 12, r1Ohm: 4, r2Ohm: 8 } },
    { name: 'Tungsten Non-Ohmic V–I', values: { mode: 'resistivity', wireMat: 'tungsten', wireLenM: 2.0 } },
    { name: 'Overload Trips 15A MCB!', values: { mode: 'home', mcbRating: 15, acOn: true, heaterOn: true, fridgeOn: true } },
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

  _solveCircuit() {
    const V = Number(this.params.voltageV) || 12;
    const R1 = Math.max(0.5, Number(this.params.r1Ohm) || 6);
    const R2 = Math.max(0.5, Number(this.params.r2Ohm) || 12);
    const r = Math.max(0, Number(this.params.rInternal) || 0);
    if (this.params.topology === 'series') {
      const mna = solveMNA(2, [{ a: 1, b: 2, R: R1 }, { a: 2, b: 0, R: R2 }], [{ pos: 1, neg: 0, V, rInternal: r }]);
      const I = Math.abs(mna.sourceCurrents[0]);
      return { V, I, I1: I, I2: I, P: V * I, short: mna.shortCircuit, Req: R1 + R2 };
    }
    const mna = solveMNA(1, [{ a: 1, b: 0, R: R1 }, { a: 1, b: 0, R: R2 }], [{ pos: 1, neg: 0, V, rInternal: r }]);
    const vNode = mna.voltages[1];
    const I1 = vNode / R1;
    const I2 = vNode / R2;
    return { V, I: I1 + I2, I1, I2, P: vNode * (I1 + I2), short: mna.shortCircuit, Req: (R1 * R2) / (R1 + R2) };
  },

  _homeStats() {
    const totalW =
      12 + 75 +
      (this.params.fridgeOn ? 200 : 0) +
      (this.params.acOn ? 1500 : 0) +
      (this.params.heaterOn ? 2000 : 0);
    const I = totalW / 220;
    const tripped = I > Number(this.params.mcbRating);
    const monthKwh = (totalW / 1000) * 6 * 30;
    return { totalW, I, tripped, monthKwh };
  },

  _wireR() {
    const m = WIRE_MATERIALS[this.params.wireMat] || WIRE_MATERIALS.nichrome;
    const L = Number(this.params.wireLenM) || 2;
    const rad = (Number(this.params.wireRadMm) || 0.5) * 1e-3;
    return (m.rho * L) / (Math.PI * rad * rad);
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900;
    const h = this.stage.height || 540;
    if (this.params.mode === 'resistivity') this._renderResistivity(ctx, w, h);
    else if (this.params.mode === 'home') this._renderHome(ctx, w, h);
    else this._renderCircuit(ctx, w, h);
    this.stage.endFrame();
  },

  _renderCircuit(ctx, w, h) {
    const st = this._solveCircuit();
    const x0 = 150, x1 = w - 150, y0 = 110, y1 = h - 100;
    ctx.strokeStyle = '#64748b'; ctx.lineWidth = 4;
    ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);

    // Battery on left edge
    ctx.fillStyle = '#060911'; ctx.fillRect(x0 - 24, (y0 + y1) / 2 - 26, 48, 52);
    ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x0 - 22, (y0 + y1) / 2 - 12); ctx.lineTo(x0 + 22, (y0 + y1) / 2 - 12); ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x0 - 12, (y0 + y1) / 2 + 12); ctx.lineTo(x0 + 12, (y0 + y1) / 2 + 12); ctx.stroke();

    // Animated drift dots proportional to current
    if (this.params.showElectrons) {
      const nDots = 18;
      const spd = Math.min(3.0, 0.25 + st.I * 0.22);
      for (let i = 0; i < nDots; i++) {
        const u = ((i / nDots) + this.simTime * spd * 0.14) % 1;
        const px = x0 + u * (x1 - x0);
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.arc(px, y0, 4.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(x1 - u * (x1 - x0), y1, 4.2, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Glowing load resistor badge
    const mx = (x0 + x1) / 2;
    ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 2.5;
    ctx.fillRect(mx - 58, y0 - 22, 116, 44); ctx.strokeRect(mx - 58, y0 - 22, 116, 44);
    ctx.fillStyle = '#fde047'; ctx.font = 'bold 12px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(`R_eq = ${st.Req.toFixed(2)} Ω`, mx, y0 + 4);

    ctx.fillStyle = '#34d399'; ctx.font = 'bold 15px ui-monospace, monospace';
    ctx.fillText(`${this.params.topology.toUpperCase()}  ·  I = ${st.I.toFixed(2)} A  ·  I₁ = ${st.I1.toFixed(2)} A  ·  I₂ = ${st.I2.toFixed(2)} A  ·  P = ${st.P.toFixed(1)} W`, w / 2, 54);
  },

  _renderResistivity(ctx, w, h) {
    const R = this._wireR();
    const isNonOhmic = this.params.wireMat === 'tungsten';
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const V = (i / 40) * 12;
      const I = isNonOhmic ? (V / Math.max(0.05, R)) / (1 + 0.08 * V) : V / Math.max(0.05, R);
      pts.push({ x: V, y: I });
    }
    const maxI = Math.max(1, pts[pts.length - 1].y * 1.15);
    const vProbe = (this.simTime * 2.2) % 12;
    const iProbe = isNonOhmic ? (vProbe / Math.max(0.05, R)) / (1 + 0.08 * vProbe) : vProbe / Math.max(0.05, R);

    // Animated wire cylinder preview scaling with L and radius + glowing current drift dots
    const wx = w * 0.5;
    const wireLenPx = Math.min(340, 80 + (Number(this.params.wireLenM) || 2) * 44);
    const wireHPx = Math.max(8, (Number(this.params.wireRadMm) || 0.5) * 18);
    ctx.fillStyle = (WIRE_MATERIALS[this.params.wireMat] || WIRE_MATERIALS.nichrome).color;
    ctx.beginPath(); ctx.roundRect(wx - wireLenPx / 2, 68 - wireHPx / 2, wireLenPx, wireHPx, wireHPx / 2); ctx.fill();
    for (let i = 0; i < 8; i++) {
      const u = ((i / 8 + this.simTime * (0.2 + iProbe * 0.08)) % 1);
      ctx.fillStyle = '#fef08a';
      ctx.beginPath(); ctx.arc(wx - wireLenPx / 2 + u * wireLenPx, 68, 3, 0, Math.PI * 2); ctx.fill();
    }
    drawLivePlot(ctx, { x: 40, y: 120, w: w - 80, h: h - 160 }, {
      title: `V–I Curve (${this.params.wireMat.toUpperCase()} · R = ${R.toFixed(2)} Ω · ${isNonOhmic ? 'Non-Ohmic Curved' : 'Ohmic Linear'})`,
      xLabel: 'Voltage V (V)',
      yLabel: 'I (A)',
      data: pts,
      marker: { x: vProbe, y: iProbe, color: '#fde047', label: `${iProbe.toFixed(2)}A` },
      xMin: 0, xMax: 12, yMin: 0, yMax: maxI,
      color: isNonOhmic ? '#fbbf24' : '#34d399',
      shadeToZero: true,
      shadeColor: isNonOhmic ? 'rgba(251,191,36,0.14)' : 'rgba(52,211,153,0.14)',
    });
  },

  _renderHome(ctx, w, h) {
    const hs = this._homeStats();
    const limit = Number(this.params.mcbRating) || 15;
    const loadFrac = Math.min(1.25, hs.I / Math.max(1, limit));
    const pulse = 0.65 + Math.sin(this.simTime * 8) * 0.35;
    ctx.fillStyle = hs.tripped ? `rgba(244,63,94,${pulse})` : '#34d399';
    ctx.font = 'bold 18px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(
      hs.tripped
        ? `MCB TRIPPED! (${hs.I.toFixed(1)} A > ${limit} A Limit)`
        : `Supply OK: ${hs.totalW} W · I = ${hs.I.toFixed(2)} A · Est. ${hs.monthKwh.toFixed(0)} kWh/month`,
      w / 2, 58,
    );

    // Live animated load meter bar vs MCB trip threshold
    const bx = w / 2 - 210, bw = 420;
    ctx.fillStyle = 'rgba(15,23,42,0.85)'; ctx.beginPath(); ctx.roundRect(bx, 88, bw, 28, 8); ctx.fill();
    ctx.fillStyle = hs.tripped ? '#f43f5e' : loadFrac > 0.78 ? '#fbbf24' : '#34d399';
    ctx.beginPath(); ctx.roundRect(bx + 2, 90, Math.min(bw - 4, Math.max(8, (bw - 4) * (loadFrac / 1.25))), 24, 6); ctx.fill();
    const tripX = bx + (1 / 1.25) * bw;
    ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(tripX, 82); ctx.lineTo(tripX, 122); ctx.stroke();
    ctx.fillStyle = '#fde047'; ctx.font = 'bold 10px ui-monospace, monospace';
    ctx.fillText(`${limit}A TRIP`, tripX, 136);

    // 3-pin plug color code legend (ICSE Ring Main) with live AC pulse dots
    const lx = w / 2 - 210, ly = h * 0.42;
    ctx.fillStyle = 'rgba(15,23,42,0.8)'; ctx.beginPath(); ctx.roundRect(lx, ly, 420, 148, 10); ctx.fill();
    for (const [i, lbl, col] of [
      [0, 'LIVE (Brown / Red) — 220 V AC', '#d97706'],
      [1, 'NEUTRAL (Blue / Black) — Return Path', '#38bdf8'],
      [2, 'EARTH (Green / Yellow) — Safety Ground', '#34d399'],
    ]) {
      ctx.fillStyle = col; ctx.fillRect(lx + 24, ly + 26 + i * 38, 22, 16);
      ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 12px ui-monospace, monospace'; ctx.textAlign = 'left';
      ctx.fillText(lbl, lx + 60, ly + 39 + i * 38);
      if (i === 0 && !hs.tripped) {
        const px = lx + 350 + Math.sin(this.simTime * 10) * 30;
        ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(px, ly + 34, 4, 0, Math.PI * 2); ctx.fill();
      }
    }
  },

  getTelemetry() {
    if (this.params.mode === 'home') {
      const hs = this._homeStats();
      return { metrics: [
        { label: 'Total Load', value: `${hs.totalW} W`, color: 'text-amber-400' },
        { label: 'Line Current', value: `${hs.I.toFixed(2)} A`, color: hs.tripped ? 'text-rose-400' : 'text-sky-400' },
        { label: 'MCB Status', value: hs.tripped ? 'TRIPPED!' : 'Closed OK', color: hs.tripped ? 'text-rose-400' : 'text-emerald-400' },
        { label: 'Monthly Bill', value: `${hs.monthKwh.toFixed(0)} kWh`, color: 'text-cyan-400' },
      ], charts: [] };
    }
    const st = this._solveCircuit();
    return { metrics: [
      { label: 'Total Current I', value: `${st.I.toFixed(2)} A`, color: 'text-sky-400' },
      { label: 'Eq. Resistance', value: `${st.Req.toFixed(2)} Ω`, color: 'text-amber-400' },
      { label: 'Power P = VI', value: `${st.P.toFixed(1)} W`, color: 'text-emerald-400' },
      { label: 'Wire R = ρL/A', value: `${this._wireR().toFixed(2)} Ω`, color: 'text-cyan-400' },
    ], charts: [] };
  },

  dispose() {
    this.stage?.dispose();
  },
};
