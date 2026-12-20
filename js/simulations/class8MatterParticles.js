import { ViewportCanvas2D } from '../core/threeHelpers.js';

const SUBSTANCES = {
  water: { label: 'Water-Like (Strong H-Bond)', eps: 1.65, sigma: 24, meltC: 0, boilC: 100 },
  wax: { label: 'Paraffin Wax', eps: 2.35, sigma: 25, meltC: 45, boilC: 135 },
  neon: { label: 'Neon-Like Atomic Gas', eps: 0.55, sigma: 22, meltC: -12, boilC: 25 },
};

export const class8MatterParticlesModule = {
  id: 'class8-matter-particles',
  title: 'Particulate Nature of Matter',
  category: 'Thermodynamics & Stat Mech',
  tags: ['Class 8', 'High School', 'States of Matter', 'Phase Change', 'Diffusion', 'Lennard-Jones'],
  integratorLabel: 'Velocity Verlet + O(N) Lennard-Jones',
  description:
    'Interactive particle chamber simulating solids, liquids, gases, phase transitions, compression with a movable piston, and ink/dye diffusion via Velocity Verlet and a truncated Lennard-Jones potential.',
  physicalIntuition:
    'All matter is made of tiny particles with attractive/repulsive forces and empty space between them. At low temperature particles lock into a vibrating crystal solid; heating unlocks sliding liquid motion and finally escapes attraction into a compressible gas—speeding up dye diffusion.',
  derivationSummary:
    'Evaluates pairwise Lennard-Jones forces F(r) = 24ε(2σ¹²/r¹³ − σ⁶/r⁷) over an O(N) spatial hash grid with gravity, Velocity Verlet steps, and a gentle Berendsen thermostat toward target temperature T.',
  equations: [
    {
      name: 'Lennard-Jones Interparticle Potential & Force',
      latex: String.raw`U(r) = 4\varepsilon\!\left[\left(\frac{\sigma}{r}\right)^{12} - \left(\frac{\sigma}{r}\right)^6\right], \qquad F(r) = 24\varepsilon\!\left(\frac{2\sigma^{12}}{r^{13}} - \frac{\sigma^6}{r^7}\right)`,
      legend: [
        { symbol: String.raw`\varepsilon`, meaning: 'Interparticle attraction depth (cohesion)', units: 'rel.' },
        { symbol: String.raw`\sigma`, meaning: 'Effective particle diameter scale', units: 'px' },
        { symbol: 'T', meaning: 'Mean kinetic temperature controlling phase state', units: '°C' },
      ],
    },
  ],
  parameters: [
    { key: 'tempC', label: 'Temperature T', type: 'range', default: -5, min: -20, max: 150, step: 2, unit: '°C' },
    {
      key: 'substance',
      label: 'Substance Model',
      type: 'select',
      default: 'water',
      onChangeReset: true,
      options: [
        { value: 'water', label: 'Water Model (Melt 0°C / Boil 100°C)' },
        { value: 'wax', label: 'Wax Model (Melt 45°C / Boil 135°C)' },
        { value: 'neon', label: 'Neon Model (Low Cohesion)' },
      ],
    },
    { key: 'pistonFrac', label: 'Piston Compression Height', type: 'range', default: 0.86, min: 0.35, max: 0.95, step: 0.02, unit: '' },
  ],
  presets: [
    { name: 'Vibrating Solid Crystal (-12°C)', values: { substance: 'water', tempC: -12, pistonFrac: 0.86 } },
    { name: 'Flowing Liquid Pool (36°C)', values: { substance: 'water', tempC: 36, pistonFrac: 0.86 } },
    { name: 'Hot Gas Expansion (130°C)', values: { substance: 'water', tempC: 130, pistonFrac: 0.86 } },
    { name: 'Compressed Gas Piston', values: { substance: 'neon', tempC: 90, pistonFrac: 0.42 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.simTime = 0;
    this.stage = new ViewportCanvas2D({ interactive: true });
    this.draggingPiston = false;
    this.stage.on('pointerdown', (e) => {
      this.draggingPiston = true;
      this._updatePiston(this.stage.localPos(e).y);
    });
    this.stage.on('pointermove', (e) => {
      if (this.draggingPiston) this._updatePiston(this.stage.localPos(e).y);
    });
    const end = () => (this.draggingPiston = false);
    this.stage.on('pointerup', end);
    this.stage.on('pointerleave', end);

    this.tempHeatHistory = [];
    this.reset();
  },

  _updatePiston(py) {
    const h = this.stage.height || 560;
    const topLim = h * 0.12;
    const botLim = h * 0.84;
    const openFrac = Math.max(0.35, Math.min(0.95, (botLim - py) / (botLim - topLim)));
    this.params.pistonFrac = Number(openFrac.toFixed(2));
    this._render2D();
  },

  renderCustomControls(container, helpers) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className =
      'w-full py-2 px-3 rounded-lg bg-[#4f7ef7]/20 hover:bg-[#4f7ef7]/35 border border-[#4f7ef7]/45 text-xs font-medium text-white transition-colors';
    btn.textContent = 'Release Dye Drop (30 Tracer Particles)';
    btn.addEventListener('click', () => {
      this.releaseDyeDrop();
      helpers?.refreshTelemetry?.();
    });
    container.appendChild(btn);
  },

  releaseDyeDrop() {
    let tagged = 0;
    // Tag 30 central particles as contrasting dye tracers
    const sorted = this.particles
      .map((pt, idx) => ({ idx, d: Math.hypot(pt.x - 0.5, pt.y - 0.65) }))
      .sort((a, b) => a.d - b.d);
    for (const s of sorted) {
      if (tagged >= 30) break;
      this.particles[s.idx].isDye = true;
      tagged++;
    }
    this._render2D();
  },

  reset() {
    this.simTime = 0;
    this.tempHeatHistory = [];
    this.particles = [];
    const cols = 16;
    const rows = 10;
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        this.particles.push({
          x: 0.24 + (i / (cols - 1)) * 0.52 + (j % 2) * 0.015,
          y: 0.54 + (j / (rows - 1)) * 0.28,
          vx: (Math.random() - 0.5) * 0.05,
          vy: (Math.random() - 0.5) * 0.05,
          ax: 0,
          ay: 0,
          isDye: false,
        });
      }
    }
    this._render2D();
  },

  perturb() {
    this.releaseDyeDrop();
  },

  _getTargetSpeedScale() {
    // Map -20..150 °C cleanly to kinetic speed factor
    return 0.03 + Math.max(0, (this.params.tempC + 25) / 175) * 0.38;
  },

  _computeForces() {
    const sub = SUBSTANCES[this.params.substance] || SUBSTANCES.water;
    const boxW = 360;
    const boxH = 360;
    const sigma = sub.sigma / boxW;
    const cutoff = 2.1 * sigma;
    const cutoff2 = cutoff * cutoff;
    const eps = sub.eps * 0.00018;

    const n = this.particles.length;
    for (let i = 0; i < n; i++) {
      this.particles[i].ax = 0;
      this.particles[i].ay = 0.28; // Gentle gravity settling solids/liquids
    }

    // Spatial hash grid O(N) neighbor lookup
    const cellSize = cutoff;
    const grid = new Map();
    for (let i = 0; i < n; i++) {
      const gx = Math.floor(this.particles[i].x / cellSize);
      const gy = Math.floor(this.particles[i].y / cellSize);
      const key = `${gx},${gy}`;
      if (!grid.has(key)) grid.set(key, []);
      grid.get(key).push(i);
    }

    let neighborDistSum = 0;
    let pairCount = 0;

    for (let i = 0; i < n; i++) {
      const pi = this.particles[i];
      const gx = Math.floor(pi.x / cellSize);
      const gy = Math.floor(pi.y / cellSize);
      for (let ox = -1; ox <= 1; ox++) {
        for (let oy = -1; oy <= 1; oy++) {
          const list = grid.get(`${gx + ox},${gy + oy}`);
          if (!list) continue;
          for (const j of list) {
            if (j <= i) continue;
            const pj = this.particles[j];
            const dx = pj.x - pi.x;
            const dy = pj.y - pi.y;
            const r2 = dx * dx + dy * dy;
            if (r2 >= cutoff2 || r2 < 1e-7) continue;
            const r = Math.sqrt(r2);
            neighborDistSum += r;
            pairCount++;

            const sr = Math.min(1.35, sigma / r);
            const sr6 = sr ** 6;
            const fMag = Math.max(-0.08, Math.min(0.18, (24 * eps * (2 * sr6 * sr6 - sr6)) / r));
            const fx = (fMag * dx) / r;
            const fy = (fMag * dy) / r;
            pi.ax -= fx * 280;
            pi.ay -= fy * 280;
            pj.ax += fx * 280;
            pj.ay += fy * 280;
          }
        }
      }
    }
    this.avgSpacing = pairCount > 0 ? neighborDistSum / pairCount : cutoff;
  },

  step(dt) {
    const clampedDt = Math.min(dt, 0.04);
    const subDt = clampedDt * 0.5;
    const minX = 0.16, maxX = 0.84;
    const maxY = 0.86;
    const minY = Math.max(0.12, maxY - this.params.pistonFrac * 0.74);

    for (let s = 0; s < 2; s++) {
      this._computeForces();
      const targetSpeed = this._getTargetSpeedScale();
      let sumV2 = 0;

      for (const pt of this.particles) {
        pt.vx += pt.ax * subDt;
        pt.vy += pt.ay * subDt;
        pt.x += pt.vx * subDt;
        pt.y += pt.vy * subDt;

        if (pt.x < minX) { pt.x = minX; pt.vx = Math.abs(pt.vx) * 0.92; }
        if (pt.x > maxX) { pt.x = maxX; pt.vx = -Math.abs(pt.vx) * 0.92; }
        if (pt.y < minY) { pt.y = minY; pt.vy = Math.abs(pt.vy) * 0.92; }
        if (pt.y > maxY) { pt.y = maxY; pt.vy = -Math.abs(pt.vy) * 0.92; }
        sumV2 += pt.vx * pt.vx + pt.vy * pt.vy;
      }

      // Gentle Berendsen thermostat scaling velocities gradually toward target T
      const vRms = Math.sqrt(sumV2 / Math.max(1, this.particles.length));
      if (vRms > 1e-5) {
        const lambda = Math.max(0.92, Math.min(1.08, 1 + 0.12 * (targetSpeed / vRms - 1)));
        for (const pt of this.particles) {
          pt.vx *= lambda;
          pt.vy *= lambda;
        }
      }
      this.simTime += subDt;
    }

    this.tempHeatHistory.push([this.simTime, this.params.tempC]);
    if (this.tempHeatHistory.length > 200) this.tempHeatHistory.shift();
    this._render2D();
  },

  _getPhaseLabel() {
    const sub = SUBSTANCES[this.params.substance] || SUBSTANCES.water;
    const T = this.params.tempC;
    if (T < sub.meltC - 3) return { state: 'Solid (Crystal)', col: '#38bdf8' };
    if (T <= sub.meltC + 5) return { state: 'Melting', col: '#22d3ee' };
    if (T < sub.boilC - 5) return { state: 'Liquid', col: '#34d399' };
    if (T <= sub.boilC + 6) return { state: 'Boiling', col: '#fbbf24' };
    return { state: 'Gas', col: '#f43f5e' };
  },

  _render2D() {
    const ctx = this.stage.beginFrame('#03050a');
    if (!ctx) return;
    const w = this.stage.width;
    const h = this.stage.height;

    const minX = w * 0.15, maxX = w * 0.85;
    const maxY = h * 0.86;
    const pistonY = Math.max(h * 0.11, maxY - this.params.pistonFrac * h * 0.74);

    // Glass container walls
    ctx.strokeStyle = 'rgba(255,255,255,0.32)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(minX, h * 0.1, maxX - minX, maxY - h * 0.1);

    // Movable Piston Plate
    ctx.fillStyle = '#475569';
    ctx.fillRect(minX + 2, pistonY - 12, maxX - minX - 4, 12);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(w * 0.5 - 8, h * 0.04, 16, pistonY - h * 0.04 - 12);

    // Thermal Base Pad (Ice blue <-> Flame orange)
    const heatNorm = Math.max(0, Math.min(1, (this.params.tempC + 20) / 170));
    ctx.fillStyle = heatNorm > 0.5 ? `rgba(249,115,22,${0.35 + heatNorm * 0.55})` : `rgba(56,189,248,${0.7 - heatNorm * 0.4})`;
    ctx.fillRect(minX, maxY + 4, maxX - minX, 14);

    // Render 160 particles (warmer color with KE, bright magenta/gold for dye tracers)
    for (const pt of this.particles) {
      const px = pt.x * w;
      const py = pt.y * h;
      const keNorm = Math.min(1, Math.hypot(pt.vx, pt.vy) / 0.4);
      ctx.fillStyle = pt.isDye
        ? '#f472b6'
        : keNorm > 0.6
          ? '#fb7185'
          : keNorm > 0.3
            ? '#fbbf24'
            : '#38bdf8';
      ctx.beginPath();
      ctx.arc(px, py, pt.isDye ? 6.5 : 5.5, 0, Math.PI * 2);
      ctx.fill();
    }

    const phase = this._getPhaseLabel();
    ctx.textAlign = 'left';
    ctx.fillStyle = phase.col;
    ctx.font = '700 13px "IBM Plex Mono", monospace';
    ctx.fillText(`Phase: ${phase.state} · T = ${this.params.tempC} °C`, 20, 30);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 11px "IBM Plex Mono", monospace';
    ctx.fillText('Drag piston up/down · Pink particles show dye diffusion', 20, 50);

    this.stage.endFrame();
  },

  getTelemetry() {
    const phase = this._getPhaseLabel();
    const dyeCount = this.particles.filter((p) => p.isDye).length;
    return {
      metrics: [
        { label: 'Phase State', value: phase.state, color: 'text-sky-400' },
        { label: 'Temperature T', value: `${this.params.tempC} °C`, color: 'text-amber-400' },
        { label: 'Mean Spacing', value: `${((this.avgSpacing || 0.05) * 100).toFixed(1)} u`, color: 'text-emerald-400' },
        { label: 'Active Dye Tracers', value: `${dyeCount}`, color: 'text-pink-400' },
      ],
      charts: [
        {
          title: 'Temperature Profile T(t)',
          xLabel: 't (s)',
          height: 165,
          series: [{ label: 'Temp (°C)', color: '#F97316', data: this.tempHeatHistory, lineWidth: 2 }],
        },
      ],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
