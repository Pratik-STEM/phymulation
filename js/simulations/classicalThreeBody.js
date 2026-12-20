import * as THREE from 'three';
import { rk4Step, substepLoop } from '../core/integrators.js';
import { VectorArrow3D, Trail3D, createStudioGrid, createGlowTexture, disposeObject3D } from '../core/threeHelpers.js';

export const classicalThreeBodyModule = {
  id: 'classical-three-body-lagrange',
  title: 'Three-Body Problem & Lagrange Points',
  category: 'Classical Mechanics',
  integratorLabel: 'RK4 N-Body + Virial Check',
  interactionHint: 'Click a body to give it a small orbital perturbation',
  description:
    'UG/PG Celestial & Many-Body Mechanics: simulate the exact 3D gravitational Three-Body Problem across the Chenciner-Montgomery Figure-8 choreography, equilateral L₄ Trojan stability, and chaotic binary-slingshot encounters while monitoring total energy, angular momentum, and the Virial Theorem.',
  physicalIntuition:
    'Unlike the integrable two-body Kepler problem, the general three-body system lacks enough analytic integrals of motion and generically exhibits deterministic chaos. Special periodic solutions (like the Figure-8 choreography) and equilateral Lagrange points L₄/L₅ exist where gravitational and centrifugal accelerations balance.',
  derivationSummary:
    'We integrate the 18D phase vector [r₁, r₂, r₃, v₁, v₂, v₃] with 4th-order Runge-Kutta (Δt_sub ≤ 2 ms) and verify conservation of E = T + V, L = ∑ r_i × p_i, and the Virial relation ⟨2T + V⟩ = 0.',
  equations: [
    {
      name: 'N-Body Gravitational Equations',
      latex: String.raw`m_i \frac{d^2 \vec{r}_i}{dt^2} = \sum_{j \neq i} \frac{G m_i m_j (\vec{r}_j - \vec{r}_i)}{|\vec{r}_j - \vec{r}_i|^3}`,
      legend: [
        { symbol: String.raw`\vec{r}_i, m_i`, meaning: 'Position & mass of body i ∈ {1,2,3}', units: 'm, kg' },
        { symbol: 'G', meaning: 'Gravitational constant (scaled units)', units: 'm³/(kg·s²)' },
      ],
    },
    {
      name: 'Virial Theorem & Conservation Laws',
      latex: String.raw`E = T + V = \text{const}, \qquad \vec{L} = \sum_{i=1}^3 \vec{r}_i \times \vec{p}_i, \qquad \langle 2T + V \rangle = 0`,
      legend: [
        { symbol: 'T, V', meaning: 'Total kinetic & gravitational potential energy', units: 'J' },
        { symbol: '2T + V', meaning: 'Instantaneous Clausius virial residual', units: 'J' },
      ],
    },
  ],
  parameters: [
    {
      key: 'scenario',
      label: '3-Body Configuration',
      type: 'select',
      default: 'figure8',
      options: [
        { value: 'figure8', label: 'Figure-8 Choreography (Periodic)' },
        { value: 'lagrange_l4', label: 'Lagrange L₄ Equilateral Trojan' },
        { value: 'hierarchical_3d', label: '3D Inclined Hierarchical Triple' },
        { value: 'chaotic', label: 'Chaotic Asymmetric Encounter' },
      ],
      onChangeReset: true,
    },
    { key: 'G', label: 'Gravitational G', type: 'range', min: 0.5, max: 3.0, step: 0.1, default: 1.0, unit: '', onChangeReset: true },
    { key: 'softening', label: 'Softening ε', type: 'range', min: 0.02, max: 0.35, step: 0.02, default: 0.08, unit: 'u' },
    { key: 'showVectors', label: 'Show Velocity Vectors', type: 'toggle', default: true },
    { key: 'showTrails', label: 'Show Orbital Trails', type: 'toggle', default: true },
  ],
  presets: [
    { name: 'Figure-8 Choreography', values: { scenario: 'figure8', G: 1.0, softening: 0.05 } },
    { name: 'Lagrange L₄ Trojan Orbit', values: { scenario: 'lagrange_l4', G: 1.0, softening: 0.08 } },
    { name: '3D Inclined Triple System', values: { scenario: 'hierarchical_3d', G: 1.0, softening: 0.1 } },
    { name: 'Chaotic Binary Slingshot', values: { scenario: 'chaotic', G: 1.0, softening: 0.12 } },
  ],
  cameraDefaults: {
    iso: { pos: [0, 9.5, 11.5], target: [0, 0, 0] },
    top: { pos: [0, 16, 0.01], target: [0, 0, 0] },
    front: { pos: [0, 2.5, 14], target: [0, 0, 0] },
    side: { pos: [14, 2.5, 0], target: [0, 0, 0] },
  },

  init(scene, context) {
    this.scene = scene;
    this.context = context;
    this.params = context.params;

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.grid = createStudioGrid(22, 22);
    this.grid.position.y = -1.5;
    this.root.add(this.grid);

    this.glowTex = createGlowTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0)');
    const colors = [0x38bdf8, 0xf43f5e, 0xfbbf24];

    this.bodies = [];
    this.trails = [];
    this.velArrows = [];

    for (let i = 0; i < 3; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: colors[i],
        emissive: colors[i],
        emissiveIntensity: 0.85,
        roughness: 0.2,
      });
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 22, 22), mat);
      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.glowTex,
          color: colors[i],
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      halo.scale.set(3.2, 3.2, 1);
      mesh.add(halo);
      this.root.add(mesh);
      this.bodies.push(mesh);

      const trail = new Trail3D(900, colors[i], 0.9);
      this.root.add(trail.line);
      this.trails.push(trail);

      const arr = new VectorArrow3D(colors[i], { shaftRadius: 0.03, headRadius: 0.09, headLength: 0.24 });
      this.root.add(arr.group);
      this.velArrows.push(arr);
    }

    this.scratch = new Float64Array(120);
    this.reset();
  },

  reset() {
    const p = this.params;
    this.simTime = 0;
    const sc = p.scenario;
    const gScale = Math.sqrt(p.G);

    // State layout: [x0,y0,z0, x1,y1,z1, x2,y2,z2, vx0,vy0,vz0, vx1,vy1,vz1, vx2,vy2,vz2]
    if (sc === 'figure8') {
      // Exact Chenciner-Montgomery Figure-8 scaled by 3.2x in space
      const L = 3.2;
      const vS = gScale / Math.sqrt(L);
      this.masses = [1.0, 1.0, 1.0];
      const x1 = 0.97000436 * L;
      const z1 = -0.24308753 * L;
      const vx3 = 0.93240737 * vS;
      const vz3 = 0.86473146 * vS;
      this.state = new Float64Array([
        x1, 0, z1,
        -x1, 0, -z1,
        0, 0, 0,
        -0.5 * vx3, 0, -0.5 * vz3,
        -0.5 * vx3, 0, -0.5 * vz3,
        vx3, 0, vz3,
      ]);
    } else if (sc === 'lagrange_l4') {
      // Heavy primary m0=18, secondary m1=1.2, trojan m2=0.05 at 60 deg equilateral triangle
      const M0 = 18.0, M1 = 1.2, M2 = 0.05;
      const Mtot = M0 + M1 + M2;
      this.masses = [M0, M1, M2];
      const D = 5.2;
      const r0 = [-D * (M1 / Mtot), 0, 0];
      const r1 = [D * (M0 / Mtot), 0, 0];
      // Equilateral 60° point above secondary-primary vector
      const r2 = [r0[0] + D * 0.5, 0, D * Math.sqrt(3) * 0.5];
      // Shift to exact CM
      const cmx = (M0 * r0[0] + M1 * r1[0] + M2 * r2[0]) / Mtot;
      const cmz = (M0 * r0[2] + M1 * r1[2] + M2 * r2[2]) / Mtot;
      r0[0] -= cmx; r0[2] -= cmz;
      r1[0] -= cmx; r1[2] -= cmz;
      r2[0] -= cmx; r2[2] -= cmz;

      const omega = Math.sqrt((p.G * Mtot) / (D * D * D));
      // Rigid rotation around +Y: v = (-omega*z, 0, omega*x) -> wait: (-omega*z, 0, omega*x) rotates CCW in XZ
      this.state = new Float64Array([
        r0[0], 0, r0[2],
        r1[0], 0, r1[2],
        r2[0], 0, r2[2],
        -omega * r0[2], 0, omega * r0[0],
        -omega * r1[2], 0, omega * r1[0],
        -omega * r2[2] * 0.99, 0.08, omega * r2[0] * 1.01, // tiny tadpole perturbation!
      ]);
    } else if (sc === 'hierarchical_3d') {
      this.masses = [8.0, 5.0, 0.6];
      const dBin = 2.0;
      const vBin = Math.sqrt((p.G * (8 + 5)) / (2 * dBin)) * 0.72;
      this.state = new Float64Array([
        -0.8, 0, 0,
        1.28, 0, 0,
        0, 3.6, 5.2,
        0, 0, -vBin * 0.65,
        0, 0, vBin * 1.04,
        1.45 * gScale, -0.35 * gScale, 0,
      ]);
    } else {
      // Chaotic encounter
      this.masses = [3.0, 2.2, 1.5];
      this.state = new Float64Array([
        -2.2, 0.2, -1.2,
        2.4, -0.2, 0.4,
        0.2, 0.4, 2.5,
        0.5 * gScale, 0.1, 0.85 * gScale,
        -0.75 * gScale, -0.1, -0.6 * gScale,
        0.25 * gScale, 0, -0.65 * gScale,
      ]);
    }

    // Scale visual sphere radii by mass^(1/3)
    for (let i = 0; i < 3; i++) {
      this.bodies[i].scale.setScalar(0.16 + 0.12 * Math.cbrt(this.masses[i]));
      this.trails[i].clear();
    }

    this.energyHistory = [];
    this._syncVisuals();
    this._recordTelemetry();
  },

  onCanvasClick(raycaster) {
    const hits = raycaster.intersectObjects(this.bodies, false);
    if (hits.length > 0) {
      const idx = this.bodies.indexOf(hits[0].object);
      if (idx >= 0) {
        this.state[9 + idx * 3 + 1] += 0.35;
        this.state[9 + idx * 3] += 0.25;
      }
    }
  },

  _derivs(y, _t, out) {
    const G = this.params.G;
    const eps2 = this.params.softening * this.params.softening;

    for (let i = 0; i < 3; i++) {
      const rOff = i * 3;
      const vOff = 9 + i * 3;
      out[rOff] = y[vOff];
      out[rOff + 1] = y[vOff + 1];
      out[rOff + 2] = y[vOff + 2];

      let ax = 0, ay = 0, az = 0;
      for (let j = 0; j < 3; j++) {
        if (i === j) continue;
        const jOff = j * 3;
        const dx = y[jOff] - y[rOff];
        const dy = y[jOff + 1] - y[rOff + 1];
        const dz = y[jOff + 2] - y[rOff + 2];
        const dist2 = dx * dx + dy * dy + dz * dz + eps2;
        const invDist3 = (G * this.masses[j]) / (dist2 * Math.sqrt(dist2));
        ax += dx * invDist3;
        ay += dy * invDist3;
        az += dz * invDist3;
      }
      out[vOff] = ax;
      out[vOff + 1] = ay;
      out[vOff + 2] = az;
    }
  },

  step(dt) {
    const clampedDt = Math.min(dt, 0.05);
    substepLoop(clampedDt, 0.002, (subDt) => {
      this.state = rk4Step(this.state, this.simTime, subDt, (y, t, out) => this._derivs(y, t, out), this.scratch);
      this.simTime += subDt;
    });
    this._syncVisuals();
    this._recordTelemetry();
  },

  _syncVisuals() {
    const p = this.params;
    for (let i = 0; i < 3; i++) {
      const rOff = i * 3;
      const vOff = 9 + i * 3;
      const x = this.state[rOff], y = this.state[rOff + 1], z = this.state[rOff + 2];
      this.bodies[i].position.set(x, y, z);

      this.trails[i].line.visible = Boolean(p.showTrails);
      if (p.showTrails) {
        this.trails[i].push(x, y, z);
      }

      this.velArrows[i].setVisible(Boolean(p.showVectors));
      if (p.showVectors) {
        this.velArrows[i].setVector(
          this.bodies[i].position,
          new THREE.Vector3(this.state[vOff], this.state[vOff + 1], this.state[vOff + 2]),
          0.95,
          3.0
        );
      }
    }
  },

  _computeInvariants() {
    const G = this.params.G;
    const eps2 = this.params.softening * this.params.softening;
    let T = 0, V = 0;
    let Lx = 0, Ly = 0, Lz = 0;

    for (let i = 0; i < 3; i++) {
      const rOff = i * 3;
      const vOff = 9 + i * 3;
      const m = this.masses[i];
      const rx = this.state[rOff], ry = this.state[rOff + 1], rz = this.state[rOff + 2];
      const vx = this.state[vOff], vy = this.state[vOff + 1], vz = this.state[vOff + 2];
      T += 0.5 * m * (vx * vx + vy * vy + vz * vz);
      Lx += m * (ry * vz - rz * vy);
      Ly += m * (rz * vx - rx * vz);
      Lz += m * (rx * vy - ry * vx);

      for (let j = i + 1; j < 3; j++) {
        const jOff = j * 3;
        const dx = this.state[jOff] - rx;
        const dy = this.state[jOff + 1] - ry;
        const dz = this.state[jOff + 2] - rz;
        V -= (G * m * this.masses[j]) / Math.sqrt(dx * dx + dy * dy + dz * dz + eps2);
      }
    }

    return { T, V, E: T + V, virial: 2 * T + V, L: Math.hypot(Lx, Ly, Lz) };
  },

  _recordTelemetry() {
    const inv = this._computeInvariants();
    this.energyHistory.push({ t: this.simTime, T: inv.T, V: inv.V, E: inv.E, virial: inv.virial });
    if (this.energyHistory.length > 220) this.energyHistory.shift();
  },

  getTelemetry() {
    const inv = this._computeInvariants();
    return {
      metrics: [
        { label: 'Total Energy E', value: `${inv.E.toFixed(3)} J`, color: 'text-emerald-400' },
        { label: 'Kinetic Energy T', value: `${inv.T.toFixed(3)} J`, color: 'text-sky-400' },
        { label: 'Potential Energy V', value: `${inv.V.toFixed(3)} J`, color: 'text-amber-400' },
        { label: 'Virial (2T + V)', value: `${inv.virial.toFixed(3)} J`, color: 'text-rose-400' },
        { label: 'Angular Mom. |L|', value: `${inv.L.toFixed(3)}` },
        { label: 'Masses (m₁,m₂,m₃)', value: `${this.masses.join(', ')}` },
      ],
      charts: [
        {
          title: 'Energy & Virial Residual (2T + V)',
          xLabel: 'Time t (s)',
          height: 175,
          series: [
            { label: 'Total E', color: '#34D399', data: this.energyHistory.map((d) => [d.t, d.E]), lineWidth: 2 },
            { label: 'Kinetic T', color: '#38BDF8', data: this.energyHistory.map((d) => [d.t, d.T]), lineWidth: 1.5 },
            { label: 'Virial 2T+V', color: '#F43F5E', data: this.energyHistory.map((d) => [d.t, d.virial]), lineWidth: 1.5 },
          ],
        },
      ],
    };
  },

  dispose() {
    if (this.root) {
      this.scene.remove(this.root);
      disposeObject3D(this.root);
    }
  },
};
