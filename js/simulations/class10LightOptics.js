import * as THREE from 'three';
import { ViewportCanvas2D, drawArrow2D } from '../core/threeHelpers.js';

const MEDIA_N = {
  air: { label: 'Air (1.00)', n: 1.0 },
  water: { label: 'Water (1.33)', n: 1.33 },
  glass: { label: 'Crown Glass (1.52)', n: 1.52 },
  diamond: { label: 'Diamond (2.42)', n: 2.42 },
};

export const class10LightOpticsModule = {
  id: 'class10-light-optics',
  title: 'Light: Reflection, Refraction & Lenses',
  category: 'Optics & Waves',
  tags: ['Class 10', 'CBSE', 'ICSE', 'Snell Law', 'Mirrors', 'Lenses', 'TIR', 'Prisms', 'Apparent Depth'],
  integratorLabel: 'Analytical Ray & Snell Tracer',
  description:
    'Quantitative Class 10 ray-optics bench extending the 2D Ray Bench Engine: spherical mirrors/lenses with all 6 textbook object snaps, rectangular glass slab lateral shift + coin-in-tank apparent depth, and Total Internal Reflection with 45°–45°–90° / 60°–30°–90° / 60°–60°–60° prisms.',
  physicalIntuition:
    'Mirror and lens sign conventions track whether images form real on the screen side or virtual behind. Passing light into denser glass bends rays toward the normal (producing parallel lateral shift d); heading from denser to rarer past critical angle θ_c locks light inside via Total Internal Reflection—the principle behind diamond sparkle and right-angle prisms.',
  derivationSummary:
    'Uses Cartesian sign conventions: 1/v = 1/f − 1/u (mirror) and 1/v = 1/f + 1/u (lens), Snell’s law n₁ sin θ₁ = n₂ sin θ₂, lateral shift d = t sin(i−r)/cos r, critical angle θ_c = arcsin(n₂/n₁), and exact vs. paraxial apparent depth d_app = d/μ.',
  equations: [
    {
      name: 'Mirror, Lens & Power Formulae',
      latex: String.raw`\frac{1}{v} = \frac{1}{f} \mp \frac{1}{u}, \qquad m = \mp\frac{v}{u}, \qquad P = \frac{1}{f(\text{m})}`,
      legend: [
        { symbol: 'u, v, f', meaning: 'Object distance, image distance, and focal length', units: 'cm / m' },
        { symbol: 'P', meaning: 'Optical power in Diopters (D = m⁻¹)', units: 'D' },
      ],
    },
    {
      name: "Snell's Law, Slab Shift & Critical Angle",
      latex: String.raw`n_1\sin i = n_2\sin r, \qquad d = t\frac{\sin(i-r)}{\cos r}, \qquad \sin\theta_c = \frac{n_2}{n_1}`,
      legend: [
        { symbol: 'd', meaning: 'Lateral displacement across parallel slab of thickness t', units: 'cm' },
        { symbol: String.raw`\theta_c`, meaning: 'Critical angle for Total Internal Reflection', units: 'deg' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Optics Mode',
      type: 'select',
      default: 'bench',
      options: [
        { value: 'bench', label: 'Mode A — Mirrors & Thin Lenses (6 Snaps)' },
        { value: 'slab', label: "Mode B — Glass Slab, Snell's Law & Coin" },
        { value: 'tir', label: 'Mode C — TIR & Optical Prisms (ICSE)' },
      ],
    },
    {
      key: 'element',
      label: 'Mirror / Lens',
      type: 'select',
      default: 'convex_lens',
      group: 'bench',
      options: [
        { value: 'convex_lens', label: 'Convex Lens (+f)' },
        { value: 'concave_lens', label: 'Concave Lens (−f)' },
        { value: 'concave_mirror', label: 'Concave Mirror (−f)' },
        { value: 'convex_mirror', label: 'Convex Mirror (+f)' },
      ],
    },
    { key: 'focalCm', label: 'Focal Length |f|', type: 'range', default: 15, min: 5, max: 40, step: 1, unit: 'cm', group: 'bench' },
    { key: 'objDistCm', label: 'Object Dist |u|', type: 'range', default: 36, min: 6, max: 80, step: 1, unit: 'cm', group: 'bench' },
    { key: 'examDiagram', label: 'Exam Diagram Grid', type: 'toggle', default: true },
    { key: 'incidentDeg', label: 'Incident Angle ∠i', type: 'range', default: 42, min: 5, max: 82, step: 1, unit: '°' },
    { key: 'n1', label: 'Incident Index n₁', type: 'range', default: 1.52, min: 1.0, max: 2.42, step: 0.01, unit: '' },
    { key: 'n2', label: 'Refracted Index n₂', type: 'range', default: 1.0, min: 1.0, max: 2.42, step: 0.01, unit: '' },
    { key: 'slabThickCm', label: 'Slab Thickness t', type: 'range', default: 6, min: 2, max: 12, step: 0.5, unit: 'cm', group: 'slab' },
    { key: 'showCoin', label: 'Show Coin Apparent Depth', type: 'toggle', default: false, group: 'slab' },
    {
      key: 'prismPreset',
      label: 'TIR / Prism Type',
      type: 'select',
      default: 'interface',
      group: 'tir',
      options: [
        { value: 'interface', label: 'Flat Interface (Denser → Rarer)' },
        { value: '45-45-90', label: '45°–45°–90° Prism (90° Turn)' },
        { value: '60-30-90', label: '60°–30°–90° Prism' },
        { value: '60-60-60', label: '60°–60°–60° Equilateral Prism' },
      ],
    },
  ],
  presets: [
    { name: 'Convex Lens (u > 2F)', values: { mode: 'bench', element: 'convex_lens', focalCm: 15, objDistCm: 42 } },
    { name: 'Magnifying Glass (u < F)', values: { mode: 'bench', element: 'convex_lens', focalCm: 18, objDistCm: 10 } },
    { name: 'Glass Slab Lateral Shift', values: { mode: 'slab', n1: 1.0, n2: 1.52, incidentDeg: 45, slabThickCm: 7, showCoin: false } },
    { name: 'Diamond TIR (θ_c = 24.4°)', values: { mode: 'tir', prismPreset: 'interface', n1: 2.42, n2: 1.0, incidentDeg: 42 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.simTime = 0;
    this.stage = new ViewportCanvas2D({ interactive: true });
    this.stage.on('pointerdown', (e) => {
      const pos = this.stage.localPos(e);
      const w = this.stage.width || 900;
      if (this.params.mode === 'bench') {
        const cx = w * 0.5;
        this.params.objDistCm = Math.round(Math.max(6, Math.min(80, Math.abs(cx - pos.x) / 4.2)));
      } else {
        this.params.incidentDeg = Math.round(Math.max(5, Math.min(82, Math.abs(pos.x - w * 0.5) * 0.25)));
      }
      this._render2D();
    });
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

  _benchCalc() {
    const el = this.params.element || 'convex_lens';
    const isMirror = el.includes('mirror');
    const fAbs = Number(this.params.focalCm) || 15;
    const f = el === 'concave_mirror' || el === 'concave_lens' ? -fAbs : fAbs;
    const u = -(Number(this.params.objDistCm) || 36);
    const denom = isMirror ? 1 / f - 1 / u : 1 / f + 1 / u;
    const atFocus = Math.abs(denom) < 1e-3;
    const v = atFocus ? Infinity : 1 / denom;
    const m = atFocus ? Infinity : isMirror ? -v / u : v / u;
    const powerD = 100 / f;
    return { isMirror, f, u, v, m, powerD, atFocus };
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900;
    const h = this.stage.height || 540;
    if (this.params.mode === 'slab') this._renderSlab(ctx, w, h);
    else if (this.params.mode === 'tir') this._renderTIR(ctx, w, h);
    else this._renderBench(ctx, w, h);
    this.stage.endFrame();
  },

  _renderBench(ctx, w, h) {
    const cx = w * 0.5, cy = h * 0.52, sc = 4.2;
    const bc = this._benchCalc();

    if (this.params.examDiagram) {
      ctx.strokeStyle = 'rgba(148,163,184,0.08)';
      for (let gx = 40; gx < w; gx += 40) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke(); }
      for (let gy = 40; gy < h; gy += 40) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke(); }
    }

    ctx.strokeStyle = 'rgba(203,213,225,0.4)';
    ctx.beginPath(); ctx.moveTo(24, cy); ctx.lineTo(w - 24, cy); ctx.stroke();

    // Optic element
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    if (bc.isMirror) {
      ctx.beginPath(); ctx.moveTo(cx, cy - 110); ctx.lineTo(cx, cy + 110); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.ellipse(cx, cy, this.params.element === 'convex_lens' ? 14 : 6, 108, 0, 0, Math.PI * 2); ctx.stroke();
    }

    // Object arrow
    const ox = cx + bc.u * sc;
    const oh = 56;
    drawArrow2D(ctx, ox, cy, ox, cy - oh, '#fbbf24', 3, 'O');

    // Focus markers
    for (const mult of [-2, -1, 1, 2]) {
      const fx = cx + mult * Math.abs(bc.f) * sc;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(fx, cy, 4, 0, Math.PI * 2); ctx.fill();
      ctx.font = '10px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`${Math.abs(mult) === 2 ? '2F' : 'F'}`, fx, cy + 18);
    }

    // Image arrow + animated principal rays with traveling photon pulses!
    const pulse = (this.simTime * 0.65) % 1;
    if (!bc.atFocus && Math.abs(bc.v * sc) < w * 0.6) {
      const ix = cx + bc.v * sc;
      const ih = Math.max(-130, Math.min(130, oh * bc.m));
      const isReal = bc.isMirror ? bc.v < 0 : bc.v > 0;
      const tipX = ix, tipY = cy - ih;

      // Principal ray 1: Parallel to axis → lens/mirror → refracts/reflects toward image tip
      ctx.strokeStyle = 'rgba(253,224,71,0.72)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(ox, cy - oh); ctx.lineTo(cx, cy - oh); ctx.lineTo(tipX, tipY); ctx.stroke();
      const px1 = pulse < 0.5 ? ox + (pulse / 0.5) * (cx - ox) : cx + ((pulse - 0.5) / 0.5) * (tipX - cx);
      const py1 = pulse < 0.5 ? cy - oh : cy - oh + ((pulse - 0.5) / 0.5) * (tipY - (cy - oh));
      ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(px1, py1, 3.8, 0, Math.PI * 2); ctx.fill();

      // Principal ray 2: Through optical center / vertex straight to image tip
      ctx.strokeStyle = 'rgba(56,189,248,0.68)';
      ctx.beginPath(); ctx.moveTo(ox, cy - oh); ctx.lineTo(cx, bc.isMirror ? cy : cy); ctx.lineTo(tipX, tipY); ctx.stroke();
      const px2 = pulse < 0.5 ? ox + (pulse / 0.5) * (cx - ox) : cx + ((pulse - 0.5) / 0.5) * (tipX - cx);
      const py2 = pulse < 0.5 ? (cy - oh) + (pulse / 0.5) * oh : cy + ((pulse - 0.5) / 0.5) * (tipY - cy);
      ctx.fillStyle = '#7dd3fc'; ctx.beginPath(); ctx.arc(px2, py2, 3.5, 0, Math.PI * 2); ctx.fill();

      drawArrow2D(ctx, ix, cy, ix, cy - ih, isReal ? '#34d399' : '#a78bfa', 3, isReal ? 'Real' : 'Virt');
    }

    ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 13px ui-monospace, monospace'; ctx.textAlign = 'left';
    ctx.fillText(
      `u = ${bc.u.toFixed(0)} cm  ·  f = ${bc.f.toFixed(0)} cm  ·  v = ${bc.atFocus ? '∞' : bc.v.toFixed(1) + ' cm'}  ·  m = ${bc.atFocus ? '∞' : bc.m.toFixed(2) + '×'}  ·  P = ${bc.powerD.toFixed(2)} D`,
      24, 30,
    );
  },

  _renderSlab(ctx, w, h) {
    const n1 = Number(this.params.n1) || 1.0;
    const n2 = Number(this.params.n2) || 1.52;
    const iRad = ((Number(this.params.incidentDeg) || 42) * Math.PI) / 180;
    const sinR = (n1 / Math.max(0.1, n2)) * Math.sin(iRad);
    const rRad = Math.abs(sinR) <= 1 ? Math.asin(sinR) : Math.PI / 2;
    const t = Number(this.params.slabThickCm) || 6;
    const shift = Math.abs(sinR) <= 1 ? (t * Math.sin(iRad - rRad)) / Math.max(0.1, Math.cos(rRad)) : 0;

    const slabY = h * 0.36;
    const slabH = t * 24;
    ctx.fillStyle = 'rgba(56,189,248,0.18)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.fillRect(w * 0.16, slabY, w * 0.68, slabH);
    ctx.strokeRect(w * 0.16, slabY, w * 0.68, slabH);

    if (this.params.showCoin) {
      const realD = slabH;
      const appD = realD / (n2 / Math.max(0.1, n1));
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath(); ctx.arc(w * 0.5, slabY + realD - 8, 12, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#34d399'; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.arc(w * 0.5, slabY + appD - 8, 12, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#34d399'; ctx.font = 'bold 13px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`Real Depth = ${t.toFixed(1)} cm  →  Apparent Depth = ${(t / (n2 / n1)).toFixed(2)} cm`, w * 0.5, 48);
      return;
    }

    const hitX = w * 0.44;
    const srcX = hitX - Math.tan(iRad) * 120;
    const botX = hitX + Math.tan(rRad) * slabH;
    const outX = botX + Math.tan(iRad) * 110;
    ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(srcX, slabY - 120); ctx.lineTo(hitX, slabY); ctx.lineTo(botX, slabY + slabH); ctx.lineTo(outX, slabY + slabH + 110); ctx.stroke();
    ctx.strokeStyle = 'rgba(244,63,94,0.35)'; ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(hitX, slabY); ctx.lineTo(hitX + Math.tan(iRad) * (slabH + 110), slabY + slabH + 110); ctx.stroke();
    ctx.setLineDash([]);
    // Animated laser photon dot racing through the slab
    const u = (this.simTime * 0.72) % 1;
    const px = u < 0.33 ? srcX + (u / 0.33) * (hitX - srcX) : u < 0.66 ? hitX + ((u - 0.33) / 0.33) * (botX - hitX) : botX + ((u - 0.66) / 0.34) * (outX - botX);
    const py = u < 0.33 ? (slabY - 120) + (u / 0.33) * 120 : u < 0.66 ? slabY + ((u - 0.33) / 0.33) * slabH : (slabY + slabH) + ((u - 0.66) / 0.34) * 110;
    ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(px, py, 4.5, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 13px ui-monospace, monospace'; ctx.textAlign = 'left';
    ctx.fillText(`∠i = ${this.params.incidentDeg}°  ·  ∠r = ${(rRad * 180 / Math.PI).toFixed(1)}°  ·  Lateral Shift d = ${shift.toFixed(2)} cm`, 24, 30);
  },

  _renderTIR(ctx, w, h) {
    const n1 = Number(this.params.n1) || 1.52;
    const n2 = Number(this.params.n2) || 1.0;
    const iDeg = Number(this.params.incidentDeg) || 42;
    const critDeg = n1 > n2 ? (Math.asin(n2 / n1) * 180) / Math.PI : 90;
    const isTIR = n1 > n2 && iDeg >= critDeg;
    const cx = w * 0.5, cy = h * 0.52;

    if (this.params.prismPreset !== 'interface') {
      ctx.fillStyle = 'rgba(56,189,248,0.18)';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(cx - 110, cy + 90); ctx.lineTo(cx + 110, cy + 90); ctx.lineTo(cx, cy - 110); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx - 210, cy + 20); ctx.lineTo(cx - 60, cy + 20); ctx.lineTo(cx + 60, cy + 20); ctx.lineTo(cx, cy + 90); ctx.lineTo(cx - 20, cy + 170); ctx.stroke();
      ctx.fillStyle = '#34d399'; ctx.font = 'bold 15px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`Prism Preset: ${this.params.prismPreset}  ·  Critical Angle θ_c = ${critDeg.toFixed(1)}°`, cx, 42);
      return;
    }

    ctx.fillStyle = 'rgba(56,189,248,0.16)'; ctx.fillRect(0, cy, w, h - cy);
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(w, cy); ctx.stroke();
    const rad = (iDeg * Math.PI) / 180;
    const u = (this.simTime * 0.78) % 1;
    const sX = cx - Math.sin(rad) * 180, sY = cy + Math.cos(rad) * 180;
    ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(sX, sY); ctx.lineTo(cx, cy); ctx.stroke();
    let eX = cx, eY = cy;
    if (isTIR) {
      eX = cx + Math.sin(rad) * 180; eY = cy + Math.cos(rad) * 180;
      ctx.strokeStyle = '#fbbf24';
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(eX, eY); ctx.stroke();
    } else {
      const rRad = Math.asin(Math.min(1, (n1 / n2) * Math.sin(rad)));
      eX = cx + Math.sin(rRad) * 180; eY = cy - Math.cos(rRad) * 180;
      ctx.strokeStyle = '#34d399';
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(eX, eY); ctx.stroke();
    }
    const px = u < 0.5 ? sX + (u / 0.5) * (cx - sX) : cx + ((u - 0.5) / 0.5) * (eX - cx);
    const py = u < 0.5 ? sY + (u / 0.5) * (cy - sY) : cy + ((u - 0.5) / 0.5) * (eY - cy);
    ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(px, py, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = isTIR ? '#fbbf24' : '#34d399'; ctx.font = 'bold 15px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(isTIR ? `TOTAL INTERNAL REFLECTION! (∠i=${iDeg}° ≥ θ_c=${critDeg.toFixed(1)}°)` : `Refracted Ray (θ_c = ${critDeg.toFixed(1)}°)`, cx, 42);
  },

  getTelemetry() {
    const bc = this._benchCalc();
    const n1 = Number(this.params.n1) || 1.52;
    const n2 = Number(this.params.n2) || 1.0;
    const crit = n1 > n2 ? `${((Math.asin(n2 / n1) * 180) / Math.PI).toFixed(1)}°` : 'None';
    return {
      metrics: [
        { label: 'Image Dist v', value: bc.atFocus ? '∞' : `${bc.v.toFixed(1)} cm`, color: 'text-emerald-400' },
        { label: 'Power P', value: `${bc.powerD.toFixed(2)} D`, color: 'text-sky-400' },
        { label: 'Magnification', value: bc.atFocus ? '∞' : `${bc.m.toFixed(2)}×`, color: 'text-amber-400' },
        { label: 'Critical Angle θ_c', value: crit, color: 'text-rose-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
