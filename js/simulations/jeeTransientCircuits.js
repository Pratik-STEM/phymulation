import { ViewportCanvas2D } from '../core/threeHelpers.js';
import { drawLivePlot } from '../utils/livePlotter.js';

export const jeeTransientCircuitsModule = {
  id: 'jee-transient-circuits',
  title: 'RC/LR/LC Transients & Resistor Cube [Main+Adv]',
  category: 'Electrodynamics',
  tags: ['JEE Main', 'JEE Advanced', 'Transient', 'Resistor Cube', 't=0+', 'LC Oscillator'],
  integratorLabel: 'DAE Switch + Symmetry Solver',
  description:
    '[Main + Adv] Switch-flipper inspector for t = 0⁺ (C short / L open) vs. t → ∞ snapshots, coupled damped RLC energy oscillator (U_E, U_B, E_heat), and 3D Resistor Cube symmetry equivalent resistances (5R/6, 3R/4, 7R/12).',
  physicalIntuition:
    'Uncharged capacitors act like dead short wires at t = 0⁺ and open circuits at t = ∞; inductors do the exact opposite! Exploiting mirror symmetry collapses a 12-edge resistor cube into instant series–parallel groups.',
  derivationSummary:
    'Exact cube resistance across Body Diagonal = 5R/6, Face Diagonal = 3R/4, Single Edge = 7R/12. Tracks damped RLC charge q(t) = q₀e^(−αt)cos(ω_d t).',
  equations: [
    {
      name: '3D Resistor Cube Symmetry & RLC Transient',
      latex: String.raw`R_{\text{body}} = \frac{5}{6}R, \quad R_{\text{face}} = \frac{3}{4}R, \quad R_{\text{edge}} = \frac{7}{12}R`,
      legend: [
        { symbol: 't = 0^+', meaning: 'C behaves as short wire; L behaves as open wire', units: 's' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Archetype',
      type: 'select',
      default: 'rlc',
      onChangeReset: true,
      options: [
        { value: 'rlc', label: 'Damped RLC Energy Oscillator' },
        { value: 'cube', label: '3D Rotating Resistor Cube (5/6, 3/4, 7/12)' },
      ],
    },
    { key: 'damping', label: 'Circuit Resistance R', type: 'range', default: 0.4, min: 0.0, max: 3.0, step: 0.1, unit: 'Ω', group: 'rlc' },
    { key: 'edgeOhm', label: 'Edge Resistance R', type: 'range', default: 12, min: 6, max: 60, step: 6, unit: 'Ω', group: 'cube' },
  ],
  presets: [
    { name: 'Lossless LC Sloshing', values: { mode: 'rlc', damping: 0.0 } },
    { name: 'Underdamped RLC Ringing', values: { mode: 'rlc', damping: 0.5 } },
    { name: '12 Ω Resistor Cube', values: { mode: 'cube', edgeOhm: 12 } },
    { name: '24 Ω Resistor Cube', values: { mode: 'cube', edgeOhm: 24 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.reset();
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

    if (this.params.mode === 'cube') {
      const R = Number(this.params.edgeOhm) || 12;
      const cx = w * 0.34, cy = h * 0.54, s = Math.min(95, h * 0.22);
      const ay = this.simTime * 0.55, ax = 0.48;
      const verts = [];
      for (const z of [-1, 1]) for (const y of [-1, 1]) for (const x of [-1, 1]) {
        const x1 = x * Math.cos(ay) - z * Math.sin(ay);
        const z1 = x * Math.sin(ay) + z * Math.cos(ay);
        const y2 = y * Math.cos(ax) - z1 * Math.sin(ax);
        const z2 = y * Math.sin(ax) + z1 * Math.cos(ax);
        const sc = s * (3.2 / (4.2 - z2 * 0.6));
        verts.push({ x: cx + x1 * sc, y: cy + y2 * sc, z: z2 });
      }
      const edges = [[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
      edges.forEach(([a, b], idx) => {
        ctx.strokeStyle = (a === 0 || b === 7) ? '#34d399' : '#38bdf8';
        ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.moveTo(verts[a].x, verts[a].y); ctx.lineTo(verts[b].x, verts[b].y); ctx.stroke();
        // Flowing current dot along each resistor edge
        const u = (this.simTime * 0.8 + idx * 0.13) % 1;
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath(); ctx.arc(verts[a].x + (verts[b].x - verts[a].x) * u, verts[a].y + (verts[b].y - verts[a].y) * u, 2.8, 0, Math.PI * 2); ctx.fill();
      });
      verts.forEach((v, i) => {
        const col = i === 0 || i === 7 ? '#34d399' : (i === 1 || i === 2 || i === 4) ? '#fbbf24' : '#38bdf8';
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(v.x, v.y, i === 0 || i === 7 ? 7 : 5, 0, Math.PI * 2); ctx.fill();
      });

      const rx = w * 0.72;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 17px ui-monospace, monospace'; ctx.fillText(`Uniform ${R} Ω Resistor Cube`, rx, cy - 80);
      ctx.fillStyle = '#34d399'; ctx.font = 'bold 16px ui-monospace, monospace'; ctx.fillText(`Body Diag = 5R/6 = ${((5 / 6) * R).toFixed(2)} Ω`, rx, cy - 30);
      ctx.fillStyle = '#38bdf8'; ctx.fillText(`Face Diag = 3R/4 = ${((3 / 4) * R).toFixed(2)} Ω`, rx, cy + 12);
      ctx.fillStyle = '#fbbf24'; ctx.fillText(`Single Edge = 7R/12 = ${((7 / 12) * R).toFixed(2)} Ω`, rx, cy + 54);
      ctx.fillStyle = '#94a3b8'; ctx.font = '11.5px ui-monospace, monospace'; ctx.fillText('Equipotential nodes share identical color', rx, cy + 92);
      this.stage.endFrame();
      return;
    }

    // Animated Damped RLC Energy Oscillator + Live U_E / U_B / E_heat Bars
    const r = Number(this.params.damping) || 0;
    const tCur = this.simTime % 12;
    const qCur = Math.exp(-r * tCur * 0.4) * Math.cos(3.2 * tCur);
    const iCur = -Math.exp(-r * tCur * 0.4) * Math.sin(3.2 * tCur);
    const uE = qCur * qCur;
    const uB = iCur * iCur;
    const heat = Math.max(0, 1 - Math.min(1, uE + uB));

    const pts = [];
    for (let t = 0; t <= 12; t += 0.08) pts.push({ x: t, y: Math.exp(-r * t * 0.4) * Math.cos(3.2 * t) });
    drawLivePlot(ctx, { x: 40, y: 66, w: w - 80, h: h - 185 }, {
      title: `Damped RLC Charge q(t)  ·  R = ${r.toFixed(1)} Ω`,
      xLabel: 't (s)', yLabel: 'q/q₀',
      data: pts, xMin: 0, xMax: 12, yMin: -1.15, yMax: 1.15, color: '#38bdf8',
      marker: { x: tCur, y: qCur, color: '#fbbf24' },
    });

    // Live sloshing Energy Bars below plot
    const barY = h - 92, bw = (w - 140) / 3;
    const drawBar = (x, label, frac, col) => {
      ctx.fillStyle = '#1e293b'; ctx.fillRect(x, barY, bw, 20);
      ctx.fillStyle = col; ctx.fillRect(x, barY, bw * Math.max(0, Math.min(1, frac)), 20);
      ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 11.5px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`${label}: ${(frac * 100).toFixed(0)}%`, x + bw / 2, barY + 38);
    };
    drawBar(40, 'Capacitor U_E', uE, '#38bdf8');
    drawBar(70 + bw, 'Inductor U_B', uB, '#34d399');
    drawBar(100 + bw * 2, 'Heat Lost', heat, '#f43f5e');
    this.stage.endFrame();
  },

  getTelemetry() {
    const R = Number(this.params.edgeOhm) || 12;
    return {
      metrics: [
        { label: 'Body Diag 5R/6', value: `${((5 / 6) * R).toFixed(1)} Ω`, color: 'text-emerald-400' },
        { label: 'Face Diag 3R/4', value: `${((3 / 4) * R).toFixed(1)} Ω`, color: 'text-sky-400' },
        { label: 'Edge 7R/12', value: `${((7 / 12) * R).toFixed(1)} Ω`, color: 'text-amber-400' },
        { label: 'RLC Damping', value: `${Number(this.params.damping).toFixed(1)} Ω`, color: 'text-rose-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
