import * as THREE from 'three';
import { rk4Step, substepLoop } from '../core/integrators.js';
import { VectorArrow3D, createStudioGrid, disposeObject3D } from '../core/threeHelpers.js';

function createSpringLine(colorHex, segments = 96) {
  const positions = new Float32Array(segments * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.LineBasicMaterial({ color: colorHex });
  const line = new THREE.Line(geo, mat);
  line.frustumCulled = false;
  return line;
}

function updateSpringGeometry(line, xStart, xEnd, coils = 10, radius = 0.24, yCenter = 0.8) {
  const posAttr = line.geometry.attributes.position;
  const count = posAttr.count;
  const lead = 0.12 * (xEnd - xStart);
  const bodyStart = xStart + lead;
  const bodyEnd = xEnd - lead;

  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    if (i === 0) {
      posAttr.setXYZ(i, xStart, yCenter, 0);
    } else if (i === count - 1) {
      posAttr.setXYZ(i, xEnd, yCenter, 0);
    } else {
      const s = (i - 1) / (count - 3);
      const x = bodyStart + s * (bodyEnd - bodyStart);
      const ang = s * coils * Math.PI * 2;
      posAttr.setXYZ(i, x, yCenter + radius * Math.sin(ang), radius * Math.cos(ang));
    }
  }
  posAttr.needsUpdate = true;
}

export const classicalCoupledOscillatorsModule = {
  id: 'classical-coupled-oscillators',
  title: 'Coupled Oscillators & Resonance',
  category: 'Classical Mechanics',
  integratorLabel: 'RK4 (4th-Order)',
  interactionHint: 'Click either mass block to apply a velocity impulse',
  description:
    'UG/PG small-oscillations laboratory: two coupled spring-mass oscillators demonstrating normal modes (symmetric & antisymmetric), weak-coupling beat energy transfer, and driven damped resonance.',
  physicalIntuition:
    'Any linear small oscillation decomposes into orthogonal normal modes oscillating at eigenfrequencies ω₊ and ω₋. When coupling k_c ≪ k and only one mass is displaced, energy sloshes back and forth completely between the two oscillators at the beat frequency |ω₋ - ω₊|.',
  derivationSummary:
    'Diagonalizing the stiffness-mass matrix M⁻¹K gives eigenvalues ω₊² = k/m and ω₋² = (k + 2k_c)/m. The full 4D state [x₁, x₂, v₁, v₂] including damping c and harmonic drive F₀cos(ω_d t) is integrated via RK4.',
  equations: [
    {
      name: 'Coupled Equations of Motion',
      latex: String.raw`m\ddot{x}_1 = -k x_1 + k_c(x_2 - x_1) - c\dot{x}_1 + F_0\cos(\omega_d t), \qquad m\ddot{x}_2 = -k x_2 - k_c(x_2 - x_1) - c\dot{x}_2`,
      legend: [
        { symbol: 'x_1, x_2', meaning: 'Displacements from equilibrium', units: 'm' },
        { symbol: 'k, k_c', meaning: 'Wall & coupling spring constants', units: 'N/m' },
        { symbol: 'c', meaning: 'Viscous damping coefficient', units: 'N·s/m' },
        { symbol: String.raw`F_0, \omega_d`, meaning: 'Harmonic drive amplitude & frequency', units: 'N, rad/s' },
      ],
    },
    {
      name: 'Normal Mode Eigenfrequencies',
      latex: String.raw`\omega_+ = \sqrt{\frac{k}{m}}, \qquad \omega_- = \sqrt{\frac{k + 2k_c}{m}}, \qquad q_\pm = \frac{x_1 \pm x_2}{\sqrt{2}}`,
      legend: [
        { symbol: String.raw`\omega_+, \omega_-`, meaning: 'Symmetric & antisymmetric eigenfrequencies', units: 'rad/s' },
        { symbol: String.raw`q_\pm`, meaning: 'Orthogonal normal coordinates', units: 'm' },
      ],
    },
  ],
  parameters: [
    { key: 'm', label: 'Block Mass m', type: 'range', min: 0.5, max: 4.0, step: 0.1, default: 1.0, unit: 'kg' },
    { key: 'k', label: 'Wall Spring k', type: 'range', min: 2.0, max: 30.0, step: 0.5, default: 12.0, unit: 'N/m' },
    { key: 'kc', label: 'Coupling Spring k_c', type: 'range', min: 0.2, max: 20.0, step: 0.2, default: 1.6, unit: 'N/m' },
    { key: 'c', label: 'Damping c', type: 'range', min: 0.0, max: 1.5, step: 0.02, default: 0.0, unit: 'N·s/m' },
    { key: 'x10', label: 'Initial x₁(0)', type: 'range', min: -1.8, max: 1.8, step: 0.1, default: 1.4, unit: 'm', onChangeReset: true },
    { key: 'x20', label: 'Initial x₂(0)', type: 'range', min: -1.8, max: 1.8, step: 0.1, default: 0.0, unit: 'm', onChangeReset: true },
    { key: 'driveAmp', label: 'Drive Force F₀', type: 'range', min: 0.0, max: 8.0, step: 0.2, default: 0.0, unit: 'N' },
    { key: 'driveOmega', label: 'Drive Freq ω_d', type: 'range', min: 0.5, max: 8.0, step: 0.1, default: 3.5, unit: 'rad/s' },
  ],
  presets: [
    { name: 'Beat Phenomenon (Energy Transfer)', values: { m: 1.0, k: 14.0, kc: 1.2, c: 0.0, x10: 1.5, x20: 0.0, driveAmp: 0.0 } },
    { name: 'Symmetric Normal Mode (q₊)', values: { m: 1.0, k: 12.0, kc: 4.0, c: 0.0, x10: 1.3, x20: 1.3, driveAmp: 0.0 } },
    { name: 'Antisymmetric Normal Mode (q₋)', values: { m: 1.0, k: 12.0, kc: 4.0, c: 0.0, x10: 1.3, x20: -1.3, driveAmp: 0.0 } },
    { name: 'Driven Resonance (ω_d ≈ ω₊)', values: { m: 1.0, k: 12.25, kc: 2.0, c: 0.18, x10: 0.0, x20: 0.0, driveAmp: 3.2, driveOmega: 3.5 } },
  ],
  cameraDefaults: {
    iso: { pos: [0, 6.2, 11.5], target: [0, 0.8, 0] },
    top: { pos: [0, 15, 0.01], target: [0, 0, 0] },
    front: { pos: [0, 1.8, 13.5], target: [0, 0.8, 0] },
    side: { pos: [14, 2.5, 0], target: [0, 0.8, 0] },
  },

  init(scene, context) {
    this.scene = scene;
    this.context = context;
    this.params = context.params;

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.grid = createStudioGrid(22, 22);
    this.root.add(this.grid);

    // Frictionless Rail & End Walls
    this.wallX = 6.5;
    this.eqX1 = -2.2;
    this.eqX2 = 2.2;

    const wallMat = new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.6, roughness: 0.3 });
    const wallGeo = new THREE.BoxGeometry(0.25, 2.2, 2.2);
    const leftWall = new THREE.Mesh(wallGeo, wallMat);
    leftWall.position.set(-this.wallX, 1.1, 0);
    const rightWall = new THREE.Mesh(wallGeo, wallMat);
    rightWall.position.set(this.wallX, 1.1, 0);

    const rail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, this.wallX * 2, 12),
      new THREE.MeshStandardMaterial({ color: 0x52525b, metalness: 0.8, roughness: 0.2 })
    );
    rail.rotation.z = Math.PI / 2;
    rail.position.y = 0.8;
    this.root.add(leftWall, rightWall, rail);

    // Masses
    this.mass1 = new THREE.Mesh(
      new THREE.BoxGeometry(1.0, 1.0, 1.0),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.45, roughness: 0.25 })
    );
    this.mass2 = new THREE.Mesh(
      new THREE.BoxGeometry(1.0, 1.0, 1.0),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 0.45, roughness: 0.25 })
    );
    this.root.add(this.mass1, this.mass2);

    // 3 Helical Springs
    this.springL = createSpringLine(0xa1a1aa, 96);
    this.springC = createSpringLine(0xfbbf24, 96);
    this.springR = createSpringLine(0xa1a1aa, 96);
    this.root.add(this.springL, this.springC, this.springR);

    this.driveArrow = new VectorArrow3D(0x10b981);
    this.root.add(this.driveArrow.group);

    this.scratch = new Float64Array(24);
    this.reset();
  },

  reset() {
    const p = this.params;
    this.simTime = 0;
    this.state = new Float64Array([p.x10, p.x20, 0, 0]);
    this.history = [];
    this._syncVisuals();
    this._recordTelemetry();
  },

  onCanvasClick(raycaster) {
    const hits = raycaster.intersectObjects([this.mass1, this.mass2], false);
    if (hits.length > 0) {
      if (hits[0].object === this.mass1) {
        this.state[2] += 2.2;
      } else {
        this.state[3] -= 2.2;
      }
    }
  },

  _derivs(y, t, out) {
    const p = this.params;
    const x1 = y[0], x2 = y[1], v1 = y[2], v2 = y[3];
    const fDrive = p.driveAmp > 0 ? p.driveAmp * Math.cos(p.driveOmega * t) : 0;

    out[0] = v1;
    out[1] = v2;
    out[2] = (-p.k * x1 + p.kc * (x2 - x1) - p.c * v1 + fDrive) / p.m;
    out[3] = (-p.k * x2 - p.kc * (x2 - x1) - p.c * v2) / p.m;
  },

  step(dt) {
    const clampedDt = Math.min(dt, 0.05);
    substepLoop(clampedDt, 0.0025, (subDt) => {
      this.state = rk4Step(this.state, this.simTime, subDt, (y, t, out) => this._derivs(y, t, out), this.scratch);
      this.simTime += subDt;
    });
    this._syncVisuals();
    this._recordTelemetry();
  },

  _syncVisuals() {
    const p = this.params;
    const x1 = this.eqX1 + this.state[0];
    const x2 = this.eqX2 + this.state[1];

    const s = 0.75 + 0.25 * Math.sqrt(p.m);
    this.mass1.scale.setScalar(s);
    this.mass2.scale.setScalar(s);
    this.mass1.position.set(x1, 0.8, 0);
    this.mass2.position.set(x2, 0.8, 0);

    const half = 0.5 * s;
    updateSpringGeometry(this.springL, -this.wallX + 0.12, x1 - half, 9, 0.24, 0.8);
    updateSpringGeometry(this.springC, x1 + half, x2 - half, 9, 0.22, 0.8);
    updateSpringGeometry(this.springR, x2 + half, this.wallX - 0.12, 9, 0.24, 0.8);

    const fDrive = p.driveAmp > 0 ? p.driveAmp * Math.cos(p.driveOmega * this.simTime) : 0;
    this.driveArrow.setVisible(Math.abs(fDrive) > 0.05);
    if (Math.abs(fDrive) > 0.05) {
      this.driveArrow.setVector(new THREE.Vector3(x1, 1.55, 0), new THREE.Vector3(fDrive, 0, 0), 0.35, 3.0);
    }
  },

  _recordTelemetry() {
    const p = this.params;
    const [x1, x2, v1, v2] = this.state;
    const E1 = 0.5 * p.m * v1 * v1 + 0.5 * p.k * x1 * x1;
    const E2 = 0.5 * p.m * v2 * v2 + 0.5 * p.k * x2 * x2;
    this.history.push({ t: this.simTime, x1, x2, E1, E2 });
    if (this.history.length > 220) this.history.shift();
  },

  getTelemetry() {
    const p = this.params;
    const wPlus = Math.sqrt(p.k / p.m);
    const wMinus = Math.sqrt((p.k + 2 * p.kc) / p.m);
    const qPlus = (this.state[0] + this.state[1]) / Math.SQRT2;
    const qMinus = (this.state[0] - this.state[1]) / Math.SQRT2;
    const Etot =
      0.5 * p.m * (this.state[2] ** 2 + this.state[3] ** 2) +
      0.5 * p.k * (this.state[0] ** 2 + this.state[1] ** 2) +
      0.5 * p.kc * (this.state[1] - this.state[0]) ** 2;

    return {
      metrics: [
        { label: 'Symmetric ω₊', value: `${wPlus.toFixed(2)} rad/s`, color: 'text-sky-400' },
        { label: 'Antisymmetric ω₋', value: `${wMinus.toFixed(2)} rad/s`, color: 'text-rose-400' },
        { label: 'Mode q₊ / q₋', value: `${qPlus.toFixed(2)} / ${qMinus.toFixed(2)} m` },
        { label: 'Beat Freq Δω', value: `${(wMinus - wPlus).toFixed(2)} rad/s`, color: 'text-amber-400' },
        { label: 'Total Energy E', value: `${Etot.toFixed(2)} J`, color: 'text-emerald-400' },
        { label: 'Mass x₁ / x₂', value: `${this.state[0].toFixed(2)} / ${this.state[1].toFixed(2)} m` },
      ],
      charts: [
        {
          title: 'Displacements x₁(t) & x₂(t)',
          xLabel: 'Time t (s)',
          height: 155,
          series: [
            { label: 'x₁(t)', color: '#38BDF8', data: this.history.map((d) => [d.t, d.x1]), lineWidth: 2 },
            { label: 'x₂(t)', color: '#F43F5E', data: this.history.map((d) => [d.t, d.x2]), lineWidth: 2 },
          ],
        },
        {
          title: 'Modal Energy Exchange E₁(t) vs E₂(t)',
          xLabel: 'Time t (s)',
          height: 155,
          yMin: 0,
          series: [
            { label: 'E₁ (J)', color: '#38BDF8', data: this.history.map((d) => [d.t, d.E1]), lineWidth: 1.8 },
            { label: 'E₂ (J)', color: '#F43F5E', data: this.history.map((d) => [d.t, d.E2]), lineWidth: 1.8 },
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
