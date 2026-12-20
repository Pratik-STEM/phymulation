import * as THREE from 'three';
import { VectorArrow3D, Trail3D, createStudioGrid } from '../core/threeHelpers.js';
import { substepLoop } from '../core/integrators.js';

export const electrodynamicsFieldsInductionModule = {
  id: 'electrodynamics-fields-induction',
  title: 'Electric Fields & Faraday Induction Coil',
  category: 'Electrodynamics',
  tags: ['High School', 'AP Physics', 'Electrostatics', 'Faraday', 'Lenz'],
  integratorLabel: 'RK4 Field Flow + Faraday Flux ODE',
  description:
    'Interactive 3D electromagnetism studio exploring point-charge electric field lines & test-charge trajectories alongside a bar magnet plunging through a coil to demonstrate Faraday’s & Lenz’s laws.',
  physicalIntuition:
    'Electric field lines point radially away from positive charges and toward negative charges, pushing free positive charges along curved force paths. In Faraday induction, only changing magnetic flux induces voltage—reversing current polarity whenever the magnet reverses direction (Lenz’s law).',
  derivationSummary:
    'Mode 1 traces Coulomb E(r) = Σ k q_i r_i/|r_i|³ and integrates test-charge motion with RK4 (dt ≤ 0.002 s). Mode 2 computes dipole coil flux Φ_B(z) ∝ z / (z² + R²)^{3/2} and induced EMF E = −N dΦ_B/dt.',
  equations: [
    {
      name: "Coulomb's Law & Electrostatic Field",
      latex: String.raw`\vec{E}(\vec{r}) = \sum_i \frac{k q_i (\vec{r} - \vec{r}_i)}{|\vec{r} - \vec{r}_i|^3}, \qquad \vec{F} = q_0 \vec{E}`,
      legend: [
        { symbol: String.raw`\vec{E}`, meaning: 'Electric field vector grid (blue arrows)', units: 'N/C' },
        { symbol: 'q_1, q_2', meaning: 'Source charges (+ rose, − sky)', units: 'μC' },
      ],
    },
    {
      name: "Faraday's Law & Lenz's Opposition",
      latex: String.raw`\mathcal{E} = -N \frac{d\Phi_B}{dt}, \qquad \Phi_B(t) = \int \vec{B}\cdot d\vec{A}`,
      legend: [
        { symbol: String.raw`\mathcal{E}`, meaning: 'Induced electromotive force across coil', units: 'V' },
        { symbol: 'N', meaning: 'Number of turns in solenoid coil', units: '—' },
        { symbol: String.raw`\Phi_B`, meaning: 'Magnetic flux linking coil cross-section', units: 'Wb' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Electromagnetism Mode',
      type: 'select',
      default: 'faraday',
      onChangeReset: true,
      options: [
        { value: 'faraday', label: "Faraday's Law Magnet + Coil" },
        { value: 'efield', label: '3D Electric Field & Dipole Charges' },
      ],
    },
    { key: 'q1', label: 'Charge q₁ (Left)', type: 'range', default: 2.0, min: -4.0, max: 4.0, step: 0.5, unit: 'μC', group: 'efield', onChangeReset: true },
    { key: 'q2', label: 'Charge q₂ (Right)', type: 'range', default: -2.0, min: -4.0, max: 4.0, step: 0.5, unit: 'μC', group: 'efield', onChangeReset: true },
    { key: 'coilTurns', label: 'Coil Turns N', type: 'range', default: 8, min: 2, max: 16, step: 1, unit: '', group: 'faraday' },
    { key: 'magnetSpeed', label: 'Magnet Speed ω', type: 'range', default: 2.2, min: 0.4, max: 5.0, step: 0.2, unit: 'rad/s', group: 'faraday' },
    { key: 'magnetStrength', label: 'Magnet Strength B₀', type: 'range', default: 1.5, min: 0.5, max: 3.0, step: 0.1, unit: 'T', group: 'faraday' },
  ],
  presets: [
    { name: 'Electric Dipole (+q / −q)', values: { mode: 'efield', q1: 2.5, q2: -2.5 } },
    { name: 'Like Charge Repulsion (+ / +)', values: { mode: 'efield', q1: 2.5, q2: 2.5 } },
    { name: 'Slow Coil Dip (Low EMF)', values: { mode: 'faraday', coilTurns: 6, magnetSpeed: 1.2, magnetStrength: 1.2 } },
    { name: 'Fast High-N Surge (Lenz)', values: { mode: 'faraday', coilTurns: 14, magnetSpeed: 4.0, magnetStrength: 2.6 } },
  ],
  cameraDefaults: {
    iso: { pos: [5.5, 4.8, 8.8], target: [0, 0.5, 0] },
    top: { pos: [0, 13, 0.01], target: [0, 0, 0] },
    front: { pos: [0, 1.5, 10.5], target: [0, 0.5, 0] },
    side: { pos: [10.5, 1.5, 0], target: [0, 0.5, 0] },
  },

  init(simRoot, context) {
    this.simRoot = simRoot;
    this.params = context.params;
    this.simTime = 0;

    this.grid = createStudioGrid(20, 20);
    simRoot.add(this.grid);

    // E-field Group
    this.efieldGroup = new THREE.Group();
    simRoot.add(this.efieldGroup);

    this.charge1Mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.4, 24, 18),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 0.45 }),
    );
    this.charge1Mesh.position.set(-2.6, 0.8, 0);
    this.charge2Mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.4, 24, 18),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.45 }),
    );
    this.charge2Mesh.position.set(2.6, 0.8, 0);
    this.efieldGroup.add(this.charge1Mesh, this.charge2Mesh);

    this.testCharge = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 16, 12),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.8 }),
    );
    this.testTrail = new Trail3D(240, 0xfbbf24, 0.92);
    this.efieldGroup.add(this.testCharge, this.testTrail.line);

    this.eArrows = [];
    for (let ix = -3; ix <= 3; ix += 1.5) {
      for (let iz = -3; iz <= 3; iz += 1.5) {
        const arr = new VectorArrow3D(0x38bdf8, { shaftRadius: 0.025, headRadius: 0.075, headLength: 0.22 });
        arr.originPos = new THREE.Vector3(ix, 0.8, iz);
        this.efieldGroup.add(arr.group);
        this.eArrows.push(arr);
      }
    }

    // Faraday Coil + Magnet Group
    this.faradayGroup = new THREE.Group();
    simRoot.add(this.faradayGroup);

    // Copper coil rings
    this.coilRings = [];
    const copperMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.78, roughness: 0.25 });
    for (let i = 0; i < 16; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.065, 12, 40), copperMat);
      ring.rotation.y = Math.PI / 2;
      this.faradayGroup.add(ring);
      this.coilRings.push(ring);
    }

    // Moving Bar Magnet (North red, South blue)
    this.magnetGroup = new THREE.Group();
    const northMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 0.65, 0.65),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 }),
    );
    northMesh.position.x = 0.6;
    const southMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 0.65, 0.65),
      new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.35 }),
    );
    southMesh.position.x = -0.6;
    this.magnetGroup.add(northMesh, southMesh);
    this.magnetGroup.position.y = 0.8;
    this.faradayGroup.add(this.magnetGroup);

    // Glowing induced current arrow indicator above coil
    this.inducedArrow = new VectorArrow3D(0x34d399, { shaftRadius: 0.05, headRadius: 0.14 });
    this.faradayGroup.add(this.inducedArrow.group);

    this.fluxHistory = [];
    this.emfHistory = [];
    this.reset();
  },

  reset() {
    this.simTime = 0;
    this.fluxHistory = [];
    this.emfHistory = [];
    this.testPos = [-1.8, 0.8, 1.3];
    this.testVel = [0, 0, 0];
    this.testTrail.clear();
    this._syncVisuals();
    this._recordFaraday();
  },

  perturb() {
    if (this.params.mode === 'efield') {
      this.testTrail.clear();
      this.testPos = [-2.2 + Math.random() * 0.8, 0.8, (Math.random() > 0.5 ? 1 : -1) * (0.7 + Math.random() * 1.4)];
      this.testVel = [0, 0, 0];
    } else {
      this.simTime += 0.6;
    }
    this._syncVisuals();
  },

  _evalE(x, y, z) {
    const c1 = [-2.6, 0.8, 0];
    const c2 = [2.6, 0.8, 0];
    const calc = (c, q) => {
      const dx = x - c[0], dy = y - c[1], dz = z - c[2];
      const r2 = dx * dx + dy * dy + dz * dz + 0.18;
      const inv = (q * 3.5) / (r2 * Math.sqrt(r2));
      return [dx * inv, dy * inv, dz * inv];
    };
    const e1 = calc(c1, this.params.q1);
    const e2 = calc(c2, this.params.q2);
    return [e1[0] + e2[0], e1[1] + e2[1], e1[2] + e2[2]];
  },

  step(dt) {
    const clampedDt = Math.min(dt, 0.05);
    if (this.params.mode === 'efield') {
      substepLoop(clampedDt, 0.002, (subDt) => {
        const [ex, ey, ez] = this._evalE(this.testPos[0], this.testPos[1], this.testPos[2]);
        this.testVel[0] = (this.testVel[0] + ex * subDt) * 0.996;
        this.testVel[1] = (this.testVel[1] + ey * subDt) * 0.996;
        this.testVel[2] = (this.testVel[2] + ez * subDt) * 0.996;
        this.testPos[0] += this.testVel[0] * subDt;
        this.testPos[1] += this.testVel[1] * subDt;
        this.testPos[2] += this.testVel[2] * subDt;
        const d2 = Math.hypot(this.testPos[0] - 2.6, this.testPos[2]);
        if (d2 < 0.45 || Math.hypot(this.testPos[0], this.testPos[2]) > 8.5) {
          this.testTrail.clear();
          this.testPos = [-2.0, 0.8, (Math.random() > 0.5 ? 1 : -1) * (0.6 + Math.random() * 1.4)];
          this.testVel = [0, 0, 0];
        }
        this.simTime += subDt;
      });
      this.testTrail.push(this.testPos[0], this.testPos[1], this.testPos[2], Math.min(1, Math.hypot(...this.testVel) / 6));
    } else {
      this.simTime += clampedDt;
      this._recordFaraday();
    }
    this._syncVisuals();
  },

  _computeFaraday() {
    const p = this.params;
    const xMag = 3.2 * Math.sin(p.magnetSpeed * this.simTime);
    const vMag = 3.2 * p.magnetSpeed * Math.cos(p.magnetSpeed * this.simTime);
    const R2 = 1.55 * 1.55;
    const flux = (p.magnetStrength * R2) / Math.pow(xMag * xMag + R2, 1.5);
    const dFluxDx = (-3 * p.magnetStrength * R2 * xMag) / Math.pow(xMag * xMag + R2, 2.5);
    const emf = -p.coilTurns * dFluxDx * vMag;
    return { xMag, vMag, flux, emf };
  },

  _recordFaraday() {
    const f = this._computeFaraday();
    this.fluxHistory.push([this.simTime, f.flux]);
    this.emfHistory.push([this.simTime, f.emf]);
    if (this.fluxHistory.length > 240) {
      this.fluxHistory.shift();
      this.emfHistory.shift();
    }
  },

  _syncVisuals() {
    const p = this.params;
    const isE = p.mode === 'efield';
    this.efieldGroup.visible = isE;
    this.faradayGroup.visible = !isE;

    if (isE) {
      this.charge1Mesh.material.color.setHex(p.q1 >= 0 ? 0xf43f5e : 0x38bdf8);
      this.charge2Mesh.material.color.setHex(p.q2 >= 0 ? 0xf43f5e : 0x38bdf8);
      this.testCharge.position.set(this.testPos[0], this.testPos[1], this.testPos[2]);
      for (const arr of this.eArrows) {
        const [ex, ey, ez] = this._evalE(arr.originPos.x, arr.originPos.y, arr.originPos.z);
        arr.setVector(arr.originPos, new THREE.Vector3(ex, ey, ez), 0.36, 1.25);
      }
    } else {
      const f = this._computeFaraday();
      this.magnetGroup.position.x = f.xMag;
      const nTurns = Math.round(p.coilTurns);
      for (let i = 0; i < this.coilRings.length; i++) {
        const ring = this.coilRings[i];
        ring.visible = i < nTurns;
        if (ring.visible) {
          ring.position.set((i - (nTurns - 1) * 0.5) * 0.16, 0.8, 0);
        }
      }
      this.inducedArrow.setVector(
        new THREE.Vector3(0, 2.75, 0),
        new THREE.Vector3(0, 0, Math.sign(f.emf || 1) * Math.min(3.5, Math.abs(f.emf) * 0.2)),
        1.0,
        3.5,
      );
    }
  },

  getTelemetry() {
    const p = this.params;
    if (p.mode === 'efield') {
      const [ex, ey, ez] = this._evalE(this.testPos[0], this.testPos[1], this.testPos[2]);
      const eMag = Math.hypot(ex, ey, ez);
      const speed = Math.hypot(this.testVel[0], this.testVel[1], this.testVel[2]);
      return {
        metrics: [
          { label: 'Field Strength |E|', value: `${eMag.toFixed(2)} N/C`, color: 'text-sky-400' },
          { label: 'Test Charge Speed', value: `${speed.toFixed(2)} m/s`, color: 'text-amber-400' },
          { label: 'Net Source Charge', value: `${(p.q1 + p.q2).toFixed(1)} μC`, color: 'text-rose-400' },
          { label: 'Dipole Separation', value: `5.20 m`, color: 'text-emerald-400' },
        ],
        charts: [],
      };
    }

    const f = this._computeFaraday();
    return {
      metrics: [
        { label: 'Induced EMF E', value: `${f.emf >= 0 ? '+' : ''}${f.emf.toFixed(2)} V`, color: 'text-emerald-400' },
        { label: 'Magnetic Flux Φ_B', value: `${f.flux.toFixed(3)} Wb`, color: 'text-sky-400' },
        { label: 'Magnet Velocity v', value: `${f.vMag.toFixed(2)} m/s`, color: 'text-amber-400' },
        { label: 'Coil Turns N', value: `${Math.round(p.coilTurns)}`, color: 'text-violet-400' },
      ],
      charts: [
        {
          title: 'Faraday Flux Φ_B(t) & Induced EMF E(t)',
          xLabel: 't (s)',
          height: 170,
          series: [
            { label: 'EMF E (V)', color: '#34D399', data: this.emfHistory, lineWidth: 1.9 },
            { label: 'Flux Φ_B', color: '#38BDF8', data: this.fluxHistory, lineWidth: 1.5, dashed: true },
          ],
        },
      ],
    };
  },

  dispose() {},
};
