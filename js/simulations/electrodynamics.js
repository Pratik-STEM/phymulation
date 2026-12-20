import * as THREE from 'three';
import { rk4Step, substepLoop } from '../core/integrators.js';
import { VectorArrow3D, Trail3D, createStudioGrid, createGlowTexture, disposeObject3D } from '../core/threeHelpers.js';

export const electrodynamicsModule = {
  id: 'electrodynamics-lorentz',
  title: 'Lorentz Force in 3D E & B Fields',
  category: 'Electrodynamics',
  integratorLabel: 'RK4 (4th-Order)',
  description:
    'Simulate the full 3D trajectory of a charged particle under simultaneous uniform Electric (E) and Magnetic (B) fields, revealing cyclotron helices, E×B cycloid drift, and magnetic pitch dynamics.',
  physicalIntuition:
    'The magnetic force q(v × B) is always perpendicular to velocity, so a pure magnetic field does zero work and preserves kinetic energy while bending motion into a helix. Adding an electric field E accelerates the particle along E and induces a guiding-center drift v_d = (E × B)/B² perpendicular to both fields.',
  derivationSummary:
    'Decomposing v into components parallel and perpendicular to B separates uniform acceleration along B from circular Larmor gyration at frequency ω_c = |q|B/m and radius r_L = m v_⊥ / (|q|B). The 6D state [x, y, z, vx, vy, vz] is advanced using 4th-order Runge-Kutta.',
  equations: [
    {
      name: 'Lorentz Force Law',
      latex: String.raw`\vec{F}_L = m\frac{d\vec{v}}{dt} = q\left(\vec{E} + \vec{v} \times \vec{B}\right)`,
      legend: [
        { symbol: String.raw`\vec{F}_L`, meaning: 'Total electromagnetic Lorentz force', units: 'N' },
        { symbol: 'q', meaning: 'Particle electric charge', units: 'C' },
        { symbol: 'm', meaning: 'Particle inertial mass', units: 'kg' },
        { symbol: String.raw`\vec{E}`, meaning: 'Electric field vector', units: 'V/m' },
        { symbol: String.raw`\vec{B}`, meaning: 'Magnetic flux density vector', units: 'T' },
      ],
    },
    {
      name: 'Larmor Radius & Cyclotron Frequency',
      latex: String.raw`r_L = \frac{m v_\perp}{|q|\,|\vec{B}|}, \qquad \omega_c = \frac{|q|\,|\vec{B}|}{m}`,
      legend: [
        { symbol: 'r_L', meaning: 'Gyration (Larmor) radius', units: 'm' },
        { symbol: String.raw`v_\perp`, meaning: 'Velocity component perpendicular to B', units: 'm/s' },
        { symbol: String.raw`\omega_c`, meaning: 'Cyclotron angular frequency', units: 'rad/s' },
      ],
    },
    {
      name: 'E × B Guiding-Center Drift',
      latex: String.raw`\vec{v}_{\text{drift}} = \frac{\vec{E} \times \vec{B}}{|\vec{B}|^2}`,
      legend: [
        { symbol: String.raw`\vec{v}_{\text{drift}}`, meaning: 'Charge-independent drift velocity', units: 'm/s' },
      ],
    },
  ],
  parameters: [
    { key: 'q', label: 'Charge q', type: 'range', min: -4.0, max: 4.0, step: 0.2, default: 1.6, unit: 'C' },
    { key: 'm', label: 'Mass m', type: 'range', min: 0.4, max: 5.0, step: 0.1, default: 1.0, unit: 'kg' },
    { key: 'Ex', label: 'Electric E_x', type: 'range', min: -5.0, max: 5.0, step: 0.2, default: 0.0, unit: 'V/m' },
    { key: 'Ey', label: 'Electric E_y', type: 'range', min: -5.0, max: 5.0, step: 0.2, default: 0.6, unit: 'V/m' },
    { key: 'Ez', label: 'Electric E_z', type: 'range', min: -5.0, max: 5.0, step: 0.2, default: 0.0, unit: 'V/m' },
    { key: 'Bx', label: 'Magnetic B_x', type: 'range', min: -4.0, max: 4.0, step: 0.2, default: 0.0, unit: 'T' },
    { key: 'By', label: 'Magnetic B_y', type: 'range', min: -4.0, max: 4.0, step: 0.2, default: 2.0, unit: 'T' },
    { key: 'Bz', label: 'Magnetic B_z', type: 'range', min: -4.0, max: 4.0, step: 0.2, default: 0.0, unit: 'T' },
    { key: 'vx0', label: 'Initial v_x0', type: 'range', min: -8.0, max: 8.0, step: 0.2, default: 4.5, unit: 'm/s', onChangeReset: true },
    { key: 'vy0', label: 'Initial v_y0', type: 'range', min: -8.0, max: 8.0, step: 0.2, default: 1.2, unit: 'm/s', onChangeReset: true },
    { key: 'vz0', label: 'Initial v_z0', type: 'range', min: -8.0, max: 8.0, step: 0.2, default: 0.0, unit: 'm/s', onChangeReset: true },
    { key: 'showEGrid', label: 'Show 3D E-Field Grid', type: 'toggle', default: true },
    { key: 'showBGrid', label: 'Show 3D B-Field Grid', type: 'toggle', default: true },
    { key: 'showVectors', label: 'Show v & F_L Vectors', type: 'toggle', default: true },
  ],
  presets: [
    {
      name: 'Pure Helical Cyclotron',
      values: { q: 1.6, m: 1.0, Ex: 0, Ey: 0, Ez: 0, Bx: 0, By: 2.2, Bz: 0, vx0: 4.8, vy0: 1.4, vz0: 0 },
    },
    {
      name: 'E × B Cycloid Drift',
      values: { q: 1.5, m: 1.0, Ex: 2.4, Ey: 0, Ez: 0, Bx: 0, By: 2.5, Bz: 0, vx0: 0, vy0: 0, vz0: 3.0 },
    },
    {
      name: 'Tilted B-Field Helix',
      values: { q: 2.0, m: 1.2, Ex: 0, Ey: 0.3, Ez: 0, Bx: 1.2, By: 1.8, Bz: 0.6, vx0: 4.0, vy0: 0.5, vz0: -2.0 },
    },
    {
      name: 'Negative Charge (−q) Reversal',
      values: { q: -1.6, m: 1.0, Ex: 0, Ey: 0.5, Ez: 0, Bx: 0, By: 2.2, Bz: 0, vx0: 4.5, vy0: 1.0, vz0: 0 },
    },
  ],
  cameraDefaults: {
    iso: { pos: [11, 8.5, 13], target: [0, 2, 0] },
    top: { pos: [0, 18, 0.01], target: [0, 0, 0] },
    front: { pos: [0, 3, 16], target: [0, 2, 0] },
    side: { pos: [16, 3, 0], target: [0, 2, 0] },
  },

  init(scene, context) {
    this.scene = scene;
    this.context = context;
    this.params = context.params;

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.grid = createStudioGrid(26, 26);
    this.root.add(this.grid);

    // Subtle wire chamber frame
    const boxGeo = new THREE.BoxGeometry(16, 12, 16);
    const edges = new THREE.EdgesGeometry(boxGeo);
    boxGeo.dispose();
    const chamber = new THREE.LineSegments(
      edges,
      new THREE.LineBasicMaterial({ color: 0x1e293b, transparent: true, opacity: 0.55 })
    );
    chamber.position.y = 4;
    this.root.add(chamber);

    // Glow texture & charged particle
    this.glowTex = createGlowTexture('rgba(255,255,255,1)', 'rgba(56,189,248,0)');
    this.particleMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xf43f5e,
      emissiveIntensity: 0.85,
      roughness: 0.2,
    });
    this.particleMesh = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 24), this.particleMat);
    this.haloMat = new THREE.SpriteMaterial({
      map: this.glowTex,
      color: 0xf43f5e,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const halo = new THREE.Sprite(this.haloMat);
    halo.scale.set(2.0, 2.0, 1);
    this.particleMesh.add(halo);
    this.root.add(this.particleMesh);

    // Trail & dynamic particle vectors
    this.trail = new Trail3D(900, 0x38bdf8, 0.95);
    this.root.add(this.trail.line);

    this.velArrow = new VectorArrow3D(0x22d3ee);
    this.forceArrow = new VectorArrow3D(0xf43f5e);
    this.root.add(this.velArrow.group, this.forceArrow.group);

    // 3D Field Grids (E-field amber, B-field emerald)
    this.eGridGroup = new THREE.Group();
    this.bGridGroup = new THREE.Group();
    this.eArrows = [];
    this.bArrows = [];
    this.eOrigins = [];
    this.bOrigins = [];

    const coords = [-5, 0, 5];
    const yCoords = [0.5, 4.0, 7.5];
    for (const x of coords) {
      for (const y of yCoords) {
        for (const z of coords) {
          const eArr = new VectorArrow3D(0xfbbf24, { shaftRadius: 0.025, headRadius: 0.075, headLength: 0.2, emissiveIntensity: 0.45 });
          this.eGridGroup.add(eArr.group);
          this.eArrows.push(eArr);
          this.eOrigins.push(new THREE.Vector3(x + 0.3, y, z + 0.3));

          const bArr = new VectorArrow3D(0x10b981, { shaftRadius: 0.025, headRadius: 0.075, headLength: 0.2, emissiveIntensity: 0.45 });
          this.bGridGroup.add(bArr.group);
          this.bArrows.push(bArr);
          this.bOrigins.push(new THREE.Vector3(x - 0.3, y, z - 0.3));
        }
      }
    }
    this.root.add(this.eGridGroup, this.bGridGroup);

    this.scratch = new Float64Array(48);
    this.reset();
  },

  reset() {
    const p = this.params;
    this.simTime = 0;
    this.state = new Float64Array([0, 2.5, -2.5, p.vx0, p.vy0, p.vz0]);
    this.trail.clear();
    this.energyHistory = [];
    this.xyHistory = [];

    this._updateFieldGrids();
    this._syncVisuals();
    this._recordTelemetry();
  },

  onParamChange() {
    this._updateFieldGrids();
    this._syncVisuals();
  },

  _updateFieldGrids() {
    const p = this.params;
    const E = new THREE.Vector3(p.Ex, p.Ey, p.Ez);
    const B = new THREE.Vector3(p.Bx, p.By, p.Bz);

    this.eGridGroup.visible = Boolean(p.showEGrid);
    this.bGridGroup.visible = Boolean(p.showBGrid);

    for (let i = 0; i < this.eArrows.length; i++) {
      this.eArrows[i].setVector(this.eOrigins[i], E, 0.35, 1.8);
      this.bArrows[i].setVector(this.bOrigins[i], B, 0.45, 1.8);
    }

    // Color particle by charge polarity
    const qColor = p.q > 0.05 ? 0xf43f5e : p.q < -0.05 ? 0x38bdf8 : 0xe2e8f0;
    this.particleMat.color.setHex(qColor);
    this.particleMat.emissive.setHex(qColor);
    this.haloMat.color.setHex(qColor);
    this.trail.setColor(qColor);
  },

  _derivs(y, _t, out) {
    const p = this.params;
    const vx = y[3], vy = y[4], vz = y[5];
    const qOverM = p.q / Math.max(0.05, p.m);

    // v x B
    const cx = vy * p.Bz - vz * p.By;
    const cy = vz * p.Bx - vx * p.Bz;
    const cz = vx * p.By - vy * p.Bx;

    out[0] = vx;
    out[1] = vy;
    out[2] = vz;
    out[3] = qOverM * (p.Ex + cx);
    out[4] = qOverM * (p.Ey + cy);
    out[5] = qOverM * (p.Ez + cz);
  },

  step(dt) {
    const clampedDt = Math.min(dt, 0.05);
    substepLoop(clampedDt, 0.002, (subDt) => {
      this.state = rk4Step(this.state, this.simTime, subDt, (y, t, out) => this._derivs(y, t, out), this.scratch);
      this.simTime += subDt;
    });

    // Softly wrap position if particle travels far beyond chamber bounds so user never loses sight
    const bound = 14;
    let wrapped = false;
    if (Math.abs(this.state[0]) > bound) { this.state[0] = -Math.sign(this.state[0]) * bound; wrapped = true; }
    if (this.state[1] > 14 || this.state[1] < -4) { this.state[1] = 2.5; wrapped = true; }
    if (Math.abs(this.state[2]) > bound) { this.state[2] = -Math.sign(this.state[2]) * bound; wrapped = true; }
    if (wrapped) this.trail.clear();

    this._syncVisuals();
    this._recordTelemetry();
  },

  _syncVisuals() {
    const p = this.params;
    const [x, y, z, vx, vy, vz] = this.state;
    this.particleMesh.position.set(x, y, z);
    this.trail.push(x, y, z);

    const showVec = Boolean(p.showVectors);
    this.velArrow.setVisible(showVec);
    this.forceArrow.setVisible(showVec);

    if (showVec) {
      const origin = this.particleMesh.position;
      this.velArrow.setVector(origin, new THREE.Vector3(vx, vy, vz), 0.35, 3.2);

      const fx = p.q * (p.Ex + (vy * p.Bz - vz * p.By));
      const fy = p.q * (p.Ey + (vz * p.Bx - vx * p.Bz));
      const fz = p.q * (p.Ez + (vx * p.By - vy * p.Bx));
      this.forceArrow.setVector(origin, new THREE.Vector3(fx, fy, fz), 0.22, 3.2);
    }
  },

  _recordTelemetry() {
    const [x, , z, vx, vy, vz] = this.state;
    const speed2 = vx * vx + vy * vy + vz * vz;
    const K = 0.5 * this.params.m * speed2;

    this.energyHistory.push([this.simTime, K]);
    if (this.energyHistory.length > 220) this.energyHistory.shift();

    this.xyHistory.push([x, z]);
    if (this.xyHistory.length > 350) this.xyHistory.shift();
  },

  getTelemetry() {
    const p = this.params;
    const [, , , vx, vy, vz] = this.state;
    const speed = Math.hypot(vx, vy, vz);
    const K = 0.5 * p.m * speed * speed;
    const Bmag = Math.hypot(p.Bx, p.By, p.Bz);
    const omegaC = (Math.abs(p.q) * Bmag) / p.m;

    let vPerp = speed;
    if (Bmag > 1e-6) {
      const vDotB = (vx * p.Bx + vy * p.By + vz * p.Bz) / Bmag;
      vPerp = Math.sqrt(Math.max(0, speed * speed - vDotB * vDotB));
    }
    const rLarmor = Math.abs(p.q) * Bmag > 1e-6 ? (p.m * vPerp) / (Math.abs(p.q) * Bmag) : Infinity;

    const exbX = p.Ey * p.Bz - p.Ez * p.By;
    const exbY = p.Ez * p.Bx - p.Ex * p.Bz;
    const exbZ = p.Ex * p.By - p.Ey * p.Bx;
    const vDrift = Bmag > 1e-6 ? Math.hypot(exbX, exbY, exbZ) / (Bmag * Bmag) : 0;

    const fx = p.q * (p.Ex + (vy * p.Bz - vz * p.By));
    const fy = p.q * (p.Ey + (vz * p.Bx - vx * p.Bz));
    const fz = p.q * (p.Ez + (vx * p.By - vy * p.Bx));
    const Fmag = Math.hypot(fx, fy, fz);

    return {
      metrics: [
        { label: 'Speed |v|', value: `${speed.toFixed(2)} m/s`, color: 'text-sky-400' },
        { label: 'Kinetic Energy K', value: `${K.toFixed(2)} J`, color: 'text-emerald-400' },
        { label: 'Lorentz Force |F_L|', value: `${Fmag.toFixed(2)} N`, color: 'text-rose-400' },
        { label: 'Larmor Radius r_L', value: Number.isFinite(rLarmor) ? `${rLarmor.toFixed(2)} m` : '∞' },
        { label: 'Cyclotron Freq ω_c', value: `${omegaC.toFixed(2)} rad/s` },
        { label: 'E×B Drift |v_d|', value: `${vDrift.toFixed(2)} m/s`, color: 'text-amber-400' },
      ],
      charts: [
        {
          title: 'Kinetic Energy K(t)',
          xLabel: 'Time t (s)',
          height: 165,
          yMin: 0,
          series: [
            { label: 'K (J)', color: '#34D399', data: this.energyHistory, fillColor: 'rgba(52, 211, 153, 0.12)', lineWidth: 2 },
          ],
        },
        {
          title: 'Top-Down Trajectory Projection (x, z)',
          xLabel: 'x (m)',
          height: 165,
          series: [
            { label: 'Orbit (x,z)', color: '#38BDF8', data: this.xyHistory, lineWidth: 1.75 },
          ],
          markers: this.xyHistory.length ? [{ x: this.xyHistory[this.xyHistory.length - 1][0], y: this.xyHistory[this.xyHistory.length - 1][1], color: '#F43F5E' }] : [],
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
