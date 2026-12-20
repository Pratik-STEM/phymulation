import * as THREE from 'three';
import { ViewportCanvas2D, drawArrow2D } from '../core/threeHelpers.js';
import { substepLoop } from '../core/integrators.js';

const ELEMENTS = [
  'H', 'He', 'Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne',
  'Na', 'Mg', 'Al', 'Si', 'P', 'S', 'Cl', 'Ar', 'K', 'Ca',
];

export const class9AtomicModelsModule = {
  id: 'class9-atomic-models',
  title: 'Journey Inside the Atom',
  category: 'Quantum Mechanics',
  tags: ['Class 9', 'High School', 'Rutherford', 'Thomson', 'Bohr Model', 'Isotopes', 'Scattering'],
  integratorLabel: 'RK4 Coulomb Trajectory Solver',
  description:
    'Compare Thomson’s Plum-Pudding atom against Rutherford’s gold-foil nuclear α-scattering (RK4 Coulomb repulsion + live angle detector bins), or build elements Z = 1–20 in the Bohr Shell & Isotope Builder (K, L, M, N shells).',
  physicalIntuition:
    'In Thomson’s diffuse positive pudding, fast α-particles plow straight through with tiny < 1° jiggles. In Rutherford’s concentrated nucleus, almost every particle flies past empty space untouched—yet rare close passes deflect wildly and head-on shots bounce straight back at 180°!',
  derivationSummary:
    'Integrates a = (k_e · 2Z e² / m_α r³) · r via RK4 and compares against Rutherford’s analytical cot(θ/2) = bE / (k_e Z e²) and distance of closest approach r₀ = 2k_eZe²/E. Bohr builder fills shells (2, 8, 8, 2) up to Z = 20.',
  equations: [
    {
      name: 'Rutherford Coulomb Scattering & Closest Approach',
      latex: String.raw`\vec{a} = \frac{k_e (2e)(Ze)}{m_\alpha r^3}\,\vec{r}, \qquad \cot\!\left(\frac{\theta}{2}\right) = \frac{bE}{k_e Z e^2}, \qquad r_0 = \frac{2k_e Z e^2}{E}`,
      legend: [
        { symbol: 'b', meaning: 'Impact parameter offset from nuclear line-of-sight', units: 'fm' },
        { symbol: String.raw`r_0`, meaning: 'Distance of closest approach for head-on collision', units: 'fm' },
      ],
    },
    {
      name: 'Bohr Shell Capacity (2n²)',
      latex: String.raw`N_{\max}(n) = 2n^2 \quad (K=2,\; L=8,\; M=8/18,\; N=2)`,
      legend: [
        { symbol: 'Z, A', meaning: 'Atomic number (protons) & Mass number (p + n)', units: '—' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Lab Mode',
      type: 'select',
      default: 'rutherford',
      onChangeReset: true,
      options: [
        { value: 'rutherford', label: 'Mode A — Gold-Foil α-Scattering' },
        { value: 'bohr', label: 'Mode B — Bohr Shell & Isotope Builder' },
      ],
    },
    {
      key: 'atomModel',
      label: 'Scattering Model',
      type: 'select',
      default: 'rutherford',
      group: 'rutherford',
      options: [
        { value: 'rutherford', label: 'Rutherford (Dense Nucleus)' },
        { value: 'thomson', label: 'Thomson (Plum Pudding)' },
      ],
    },
    { key: 'targetZ', label: 'Target Nucleus Z', type: 'range', default: 79, min: 13, max: 79, step: 1, unit: '', group: 'rutherford' },
    { key: 'alphaEnergy', label: 'α Kinetic Energy E', type: 'range', default: 5.5, min: 2.5, max: 12.0, step: 0.5, unit: 'MeV', group: 'rutherford' },
    { key: 'impactB', label: 'Impact Parameter b', type: 'range', default: 0.45, min: -2.5, max: 2.5, step: 0.05, unit: 'u', group: 'rutherford' },
    { key: 'showEquipot', label: 'Show Equipotential Rings', type: 'toggle', default: true, group: 'rutherford' },
    { key: 'protons', label: 'Protons (Z)', type: 'range', default: 6, min: 1, max: 20, step: 1, unit: '', group: 'bohr' },
    { key: 'neutrons', label: 'Neutrons (N)', type: 'range', default: 6, min: 0, max: 24, step: 1, unit: '', group: 'bohr' },
    { key: 'electrons', label: 'Electrons (e⁻)', type: 'range', default: 6, min: 0, max: 20, step: 1, unit: '', group: 'bohr' },
    {
      key: 'fireAction',
      label: 'Fire α-Particle',
      type: 'action',
      buttonLabel: 'Fire α Shot',
      onAction(mod) {
        if (typeof mod.fireShot === 'function') mod.fireShot();
      },
    },
  ],
  presets: [
    { name: 'Head-On 180° Backscatter', values: { mode: 'rutherford', atomModel: 'rutherford', targetZ: 79, impactB: 0.0, alphaEnergy: 5.5 } },
    { name: 'Thomson Plum Pudding', values: { mode: 'rutherford', atomModel: 'thomson', targetZ: 79, impactB: 0.35 } },
    { name: 'Carbon-14 Isotope', values: { mode: 'bohr', protons: 6, neutrons: 8, electrons: 6 } },
    { name: 'Sodium Ion (Na⁺)', values: { mode: 'bohr', protons: 11, neutrons: 12, electrons: 10 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.simTime = 0;
    this.stage = new ViewportCanvas2D({ interactive: true });
    this.stage.on('pointerdown', (e) => {
      if (this.params.mode === 'rutherford') {
        const h = this.stage.height || 540;
        const b = ((h / 2 - this.stage.localPos(e).y) / 60);
        this.params.impactB = Number(Math.max(-2.5, Math.min(2.5, b)).toFixed(2));
        this.fireShot(this.params.impactB);
      }
    });
    this.reset();
  },

  _keStrength() {
    const Z = Number(this.params.targetZ) || 79;
    return 0.065 * Z;
  },

  fireShot(bVal) {
    const b = bVal !== undefined ? bVal : Number(this.params.impactB) || 0;
    const E = Number(this.params.alphaEnergy) || 5.5;
    const v0 = Math.sqrt(2 * E) * 2.2;
    this.particles.push({
      x: -7.5,
      y: b,
      vx: v0,
      vy: 0,
      trail: [{ x: -7.5, y: b }],
      counted: false,
    });
    if (this.particles.length > 18) this.particles.shift();
  },

  reset() {
    this.simTime = 0;
    this.particles = [];
    this.bins = [0, 0, 0, 0]; // 0-30, 30-90, 90-150, 150-180
    this.shotTimer = 0;
    // Seed 3 visible sample trajectories
    this.fireShot(Number(this.params.impactB) || 0.45);
    this.fireShot(-0.18);
    this.fireShot(1.3);
    this._render2D();
  },

  perturb() {
    this.fireShot((Math.random() - 0.5) * 1.4);
  },

  step(dt) {
    const clampedDt = Math.min(dt, 0.05);
    this.simTime += clampedDt;
    if (this.params.mode === 'bohr') {
      this._render2D();
      return;
    }

    this.shotTimer += clampedDt;
    if (this.shotTimer >= 0.85) {
      this.shotTimer = 0;
      this.fireShot(Number(this.params.impactB) || 0);
    }

    const kStr = this._keStrength();
    const isThomson = this.params.atomModel === 'thomson';

    substepLoop(clampedDt, 0.005, (subDt) => {
      for (const p of this.particles) {
        const accel = (x, y) => {
          const r2 = x * x + y * y;
          const r = Math.sqrt(r2 + 0.004);
          if (isThomson) {
            // Very soft diffuse positive sphere (radius ~3) → <1° jiggle
            const fac = r < 3.0 ? 0.04 : 0.0;
            return [fac * x, fac * y];
          }
          const mag = kStr / (r * r * r);
          return [mag * x, mag * y];
        };

        const [ax1, ay1] = accel(p.x, p.y);
        const k1x = p.vx, k1y = p.vy;
        const [ax2, ay2] = accel(p.x + 0.5 * subDt * k1x, p.y + 0.5 * subDt * k1y);
        const k2x = p.vx + 0.5 * subDt * ax1, k2y = p.vy + 0.5 * subDt * ay1;
        const [ax3, ay3] = accel(p.x + 0.5 * subDt * k2x, p.y + 0.5 * subDt * k2y);
        const k3x = p.vx + 0.5 * subDt * ax2, k3y = p.vy + 0.5 * subDt * ay2;
        const [ax4, ay4] = accel(p.x + subDt * k3x, p.y + subDt * k3y);
        const k4x = p.vx + subDt * ax3, k4y = p.vy + subDt * ay3;

        p.x += (subDt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
        p.y += (subDt / 6) * (k1y + 2 * k2y + 2 * k3y + k4y);
        p.vx += (subDt / 6) * (ax1 + 2 * ax2 + 2 * ax3 + ax4);
        p.vy += (subDt / 6) * (ay1 + 2 * ay2 + 2 * ay3 + ay4);

        if (!p.counted && Math.hypot(p.x, p.y) > 7.6) {
          p.counted = true;
          const deg = Math.abs((Math.atan2(p.vy, p.vx) * 180) / Math.PI);
          if (deg < 30) this.bins[0] += 1;
          else if (deg < 90) this.bins[1] += 1;
          else if (deg < 150) this.bins[2] += 1;
          else this.bins[3] += 1;
        }
      }
    });

    for (const p of this.particles) {
      p.trail.push({ x: p.x, y: p.y });
      if (p.trail.length > 90) p.trail.shift();
    }
    this.particles = this.particles.filter((p) => Math.hypot(p.x, p.y) < 10.5);
    this._render2D();
  },

  _shellFill(eCount) {
    const caps = [2, 8, 8, 2];
    let rem = Math.max(0, Math.round(eCount));
    return caps.map((c) => {
      const take = Math.min(c, rem);
      rem -= take;
      return take;
    });
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900;
    const h = this.stage.height || 540;
    if (this.params.mode === 'bohr') {
      this._renderBohr(ctx, w, h);
      this.stage.endFrame();
      return;
    }

    const cx = w * 0.54, cy = h * 0.5, scale = Math.min(w, h) / 14;
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Click anywhere vertically to fire an α-particle at that impact parameter b', 24, 26);

    // Equipotential rings
    if (this.params.showEquipot && this.params.atomModel === 'rutherford') {
      for (const r of [1, 2, 3, 4]) {
        ctx.strokeStyle = 'rgba(244,63,94,0.16)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.arc(cx, cy, r * scale, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    // Nucleus or Thomson pudding
    if (this.params.atomModel === 'thomson') {
      ctx.fillStyle = 'rgba(251, 113, 133, 0.16)';
      ctx.strokeStyle = '#fb7185';
      ctx.beginPath(); ctx.arc(cx, cy, 3 * scale, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else {
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath(); ctx.arc(cx, cy, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 9px ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.fillText(`+${this.params.targetZ}`, cx, cy + 3);
    }

    // Trails
    for (const p of this.particles) {
      if (p.trail.length >= 2) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        p.trail.forEach((pt, idx) => {
          const px = cx + pt.x * scale;
          const py = cy - pt.y * scale;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
      }
      ctx.fillStyle = '#fde047';
      ctx.beginPath(); ctx.arc(cx + p.x * scale, cy - p.y * scale, 4.5, 0, Math.PI * 2); ctx.fill();
    }

    // Detector bins
    ctx.fillStyle = 'rgba(15,23,42,0.8)';
    ctx.fillRect(24, h - 118, 198, 96);
    ctx.fillStyle = '#cbd5e1'; ctx.font = 'bold 10px ui-monospace, monospace'; ctx.textAlign = 'left';
    ctx.fillText('SCATTERING DETECTOR', 34, h - 100);
    const labels = ['0–30°', '30–90°', '90–150°', '150–180°'];
    labels.forEach((lb, i) => {
      ctx.fillStyle = i === 3 ? '#f43f5e' : '#38bdf8';
      ctx.fillText(`${lb}: ${this.bins[i]}`, 34, h - 80 + i * 16);
    });

    this.stage.endFrame();
  },

  _renderBohr(ctx, w, h) {
    const Z = Math.round(Number(this.params.protons) || 6);
    const N = Math.round(Number(this.params.neutrons) || 6);
    const E = Math.round(Number(this.params.electrons) || 6);
    const A = Z + N;
    const sym = ELEMENTS[Z - 1] || '?';
    const shells = this._shellFill(E);
    const cx = w * 0.5, cy = h * 0.5;

    ctx.fillStyle = '#f43f5e';
    ctx.beginPath(); ctx.arc(cx, cy, 28, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 13px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(`${sym}-${A}`, cx, cy + 5);

    ['K', 'L', 'M', 'N'].forEach((name, sIdx) => {
      const r = 68 + sIdx * 42;
      ctx.strokeStyle = 'rgba(148,163,184,0.28)';
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      const cnt = shells[sIdx];
      for (let i = 0; i < cnt; i++) {
        const ang = (i / Math.max(1, cnt)) * Math.PI * 2 + this.simTime * (1.2 - sIdx * 0.22);
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.arc(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r, 6, 0, Math.PI * 2); ctx.fill();
      }
    });

    const charge = Z - E;
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 15px ui-monospace, monospace';
    ctx.fillText(`${sym} (Z=${Z}, A=${A}, Charge=${charge >= 0 ? '+' : ''}${charge})  ·  Config: ${shells.filter((x) => x > 0).join(', ')}`, cx, 44);
  },

  getTelemetry() {
    if (this.params.mode === 'bohr') {
      const Z = Math.round(Number(this.params.protons) || 6);
      const N = Math.round(Number(this.params.neutrons) || 6);
      const E = Math.round(Number(this.params.electrons) || 6);
      const sym = ELEMENTS[Z - 1] || '?';
      return {
        metrics: [
          { label: 'Element', value: `${sym}-${Z + N}`, color: 'text-amber-400' },
          { label: 'Config (K,L,M,N)', value: this._shellFill(E).join(','), color: 'text-sky-400' },
          { label: 'Net Charge', value: `${Z - E >= 0 ? '+' : ''}${Z - E} e`, color: Z - E === 0 ? 'text-emerald-400' : 'text-rose-400' },
          { label: 'Mass Number A', value: `${Z + N}`, color: 'text-cyan-400' },
        ],
        charts: [],
      };
    }
    const r0 = (2 * this._keStrength()) / Math.max(0.5, Number(this.params.alphaEnergy) || 5.5);
    return {
      metrics: [
        { label: 'Model', value: this.params.atomModel === 'thomson' ? 'Thomson' : 'Rutherford', color: 'text-amber-400' },
        { label: 'Closest App. r₀', value: `${r0.toFixed(2)} u`, color: 'text-rose-400' },
        { label: 'Impact Param b', value: `${Number(this.params.impactB).toFixed(2)} u`, color: 'text-sky-400' },
        { label: 'Backscatter >90°', value: `${this.bins[2] + this.bins[3]}`, color: 'text-emerald-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
