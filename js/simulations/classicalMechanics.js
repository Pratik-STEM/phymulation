import * as THREE from 'three';
import { rk4Step, substepLoop } from '../core/integrators.js';
import { VectorArrow3D, Trail3D, createStudioGrid, createGlowTexture, disposeObject3D } from '../core/threeHelpers.js';

export const classicalMechanicsModule = {
  id: 'classical-mechanics',
  title: 'Double Pendulum & Quadratic Drag',
  category: 'Classical Mechanics',
  tags: ['Classic Experiments'],
  integratorLabel: 'RK4 (4th-Order)',
  interactionHint: 'Click pendulum bob for an impulse kick (or click in projectile mode to relaunch)',
  description:
    'Explore deterministic chaos in a coupled 3D Double Pendulum and nonlinear dissipation in 3D Projectile Motion with quadratic air resistance, complete with live energy conservation diagnostics.',
  physicalIntuition:
    'In a conservative double pendulum, total mechanical energy E = T + V remains strictly invariant, yet neighboring trajectories diverge exponentially (positive Lyapunov exponent). In quadratic drag, air resistance scales as v², breaking parabolic symmetry and monotonically dissipating mechanical energy into heat.',
  derivationSummary:
    'For the double pendulum, applying the Euler-Lagrange equations to L = T - V yields two coupled nonlinear second-order ODEs integrated via 4th-order Runge-Kutta (Δt_sub ≤ 2 ms). For the projectile, Newton’s second law includes both gravity and the quadratic velocity-dependent drag force F_d = -½ρ C_d A |v|v.',
  equations: [
    {
      name: 'Double Pendulum Lagrangian',
      latex: String.raw`\mathcal{L} = \frac{1}{2}(m_1+m_2)L_1^2\dot{\theta}_1^2 + \frac{1}{2}m_2 L_2^2\dot{\theta}_2^2 + m_2 L_1 L_2 \dot{\theta}_1\dot{\theta}_2\cos(\theta_1-\theta_2) - V(\theta_1,\theta_2)`,
      legend: [
        { symbol: String.raw`\theta_1, \theta_2`, meaning: 'Angular displacements from vertical', units: 'rad' },
        { symbol: String.raw`m_1, m_2`, meaning: 'Bob masses', units: 'kg' },
        { symbol: String.raw`L_1, L_2`, meaning: 'Rigid rod lengths', units: 'm' },
        { symbol: String.raw`\mathcal{L}`, meaning: 'System Lagrangian (T - V)', units: 'J' },
      ],
    },
    {
      name: 'Quadratic Air Drag Equation',
      latex: String.raw`m\frac{d\vec{v}}{dt} = m\vec{g} - \frac{1}{2}\rho C_d A |\vec{v}|\vec{v}`,
      legend: [
        { symbol: String.raw`\vec{v}`, meaning: 'Projectile 3D velocity vector', units: 'm/s' },
        { symbol: String.raw`\rho`, meaning: 'Fluid (air) mass density', units: 'kg/m³' },
        { symbol: String.raw`C_d`, meaning: 'Dimensionless drag coefficient', units: '—' },
        { symbol: String.raw`A`, meaning: 'Cross-sectional frontal area', units: 'm²' },
      ],
    },
    {
      name: 'Mechanical Energy Conservation',
      latex: String.raw`E_{\text{tot}} = T + V = \text{const} \quad (\text{when } c = 0,\; \rho = 0)`,
      legend: [
        { symbol: 'T', meaning: 'Total kinetic energy', units: 'J' },
        { symbol: 'V', meaning: 'Gravitational potential energy', units: 'J' },
        { symbol: String.raw`E_{\text{tot}}`, meaning: 'Total mechanical energy', units: 'J' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Experiment Mode',
      type: 'select',
      default: 'pendulum',
      options: [
        { value: 'pendulum', label: 'Double Pendulum (Chaos)' },
        { value: 'projectile', label: 'Projectile + Quadratic Drag' },
      ],
      onChangeReset: true,
    },
    // Pendulum parameters
    { key: 'm1', label: 'Mass m₁', type: 'range', min: 0.5, max: 5.0, step: 0.1, default: 2.0, unit: 'kg', group: 'pendulum' },
    { key: 'm2', label: 'Mass m₂', type: 'range', min: 0.5, max: 5.0, step: 0.1, default: 1.5, unit: 'kg', group: 'pendulum' },
    { key: 'L1', label: 'Length L₁', type: 'range', min: 1.0, max: 4.0, step: 0.1, default: 2.6, unit: 'm', group: 'pendulum' },
    { key: 'L2', label: 'Length L₂', type: 'range', min: 1.0, max: 4.0, step: 0.1, default: 2.4, unit: 'm', group: 'pendulum' },
    { key: 'theta1Deg', label: 'Initial θ₁', type: 'range', min: -175, max: 175, step: 1, default: 120, unit: '°', group: 'pendulum', onChangeReset: true },
    { key: 'theta2Deg', label: 'Initial θ₂', type: 'range', min: -175, max: 175, step: 1, default: -25, unit: '°', group: 'pendulum', onChangeReset: true },
    { key: 'damping', label: 'Joint Damping c', type: 'range', min: 0, max: 0.4, step: 0.01, default: 0.0, unit: 'N·m·s', group: 'pendulum' },
    { key: 'showChaosTwin', label: 'Chaos Twin (Δθ = 0.001 rad)', type: 'toggle', default: true, group: 'pendulum', onChangeReset: true },

    // Projectile parameters
    { key: 'v0', label: 'Launch Speed v₀', type: 'range', min: 5, max: 45, step: 0.5, default: 24, unit: 'm/s', group: 'projectile', onChangeReset: true },
    { key: 'elevDeg', label: 'Launch Elevation α', type: 'range', min: 5, max: 85, step: 1, default: 45, unit: '°', group: 'projectile', onChangeReset: true },
    { key: 'azimDeg', label: 'Azimuth Angle φ', type: 'range', min: -45, max: 45, step: 1, default: 12, unit: '°', group: 'projectile', onChangeReset: true },
    { key: 'projMass', label: 'Projectile Mass m', type: 'range', min: 0.1, max: 10.0, step: 0.1, default: 1.0, unit: 'kg', group: 'projectile', onChangeReset: true },
    { key: 'rho', label: 'Air Density ρ', type: 'range', min: 0, max: 2.5, step: 0.05, default: 1.225, unit: 'kg/m³', group: 'projectile', onChangeReset: true },
    { key: 'cd', label: 'Drag Coeff C_d', type: 'range', min: 0.05, max: 1.5, step: 0.05, default: 0.47, unit: '', group: 'projectile', onChangeReset: true },
    { key: 'area', label: 'Cross Section A', type: 'range', min: 0.005, max: 0.15, step: 0.005, default: 0.03, unit: 'm²', group: 'projectile', onChangeReset: true },
    { key: 'showVacuumRef', label: 'Vacuum Reference Path', type: 'toggle', default: true, group: 'projectile' },

    // Shared
    { key: 'g', label: 'Gravity g', type: 'range', min: 1.6, max: 20.0, step: 0.1, default: 9.81, unit: 'm/s²' },
    { key: 'showTrails', label: 'Show Motion Trails', type: 'toggle', default: true },
    { key: 'showVectors', label: 'Show v & a Vectors', type: 'toggle', default: true },
  ],
  presets: [
    {
      name: 'Chaotic High-Energy Swing',
      values: { mode: 'pendulum', m1: 2.0, m2: 1.5, L1: 2.6, L2: 2.4, theta1Deg: 135, theta2Deg: -30, damping: 0, showChaosTwin: true, g: 9.81 },
    },
    {
      name: 'Small-Angle Quasi-Periodic',
      values: { mode: 'pendulum', m1: 2.0, m2: 2.0, L1: 2.5, L2: 2.5, theta1Deg: 18, theta2Deg: 12, damping: 0, showChaosTwin: false, g: 9.81 },
    },
    {
      name: '45° Drag vs Vacuum',
      values: { mode: 'projectile', v0: 25, elevDeg: 45, azimDeg: 10, projMass: 0.8, rho: 1.225, cd: 0.47, area: 0.04, showVacuumRef: true, g: 9.81 },
    },
    {
      name: 'Heavy Cannonball (Low Drag)',
      values: { mode: 'projectile', v0: 28, elevDeg: 40, azimDeg: 0, projMass: 8.0, rho: 1.225, cd: 0.47, area: 0.02, showVacuumRef: true, g: 9.81 },
    },
  ],
  cameraDefaults: {
    iso: { pos: [7.5, 4.5, 11.5], target: [0, 1.0, 0] },
    top: { pos: [0, 16, 0.01], target: [0, 0, 0] },
    front: { pos: [0, 2.0, 13.5], target: [0, 1.0, 0] },
    side: { pos: [13.5, 2.0, 0], target: [0, 1.0, 0] },
  },

  init(scene, context) {
    this.scene = scene;
    this.context = context;
    this.params = context.params;

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.grid = createStudioGrid(30, 30);
    this.root.add(this.grid);

    this.glowTex = createGlowTexture('rgba(255,255,255,1)', 'rgba(56,189,248,0)');

    // Pendulum 3D assembly
    this.pendGroup = new THREE.Group();
    this.root.add(this.pendGroup);
    this.pivotY = 5.6;

    const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.3 });
    const pivotMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.5, 16), frameMat);
    pivotMesh.rotation.x = Math.PI / 2;
    pivotMesh.position.set(0, this.pivotY, 0);
    this.pendGroup.add(pivotMesh);

    const standPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, this.pivotY, 12), frameMat);
    standPost.position.set(0, this.pivotY * 0.5, -0.35);
    this.pendGroup.add(standPost);

    const armMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.25 });
    const rodGeo = new THREE.CylinderGeometry(0.045, 0.045, 1, 12);
    rodGeo.translate(0, -0.5, 0);
    this.rod1 = new THREE.Mesh(rodGeo, armMat);
    this.rod2 = new THREE.Mesh(rodGeo, armMat);
    this.pendGroup.add(this.rod1, this.rod2);

    this.bob1 = new THREE.Mesh(
      new THREE.SphereGeometry(1, 24, 24),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.55, roughness: 0.2, metalness: 0.3 })
    );
    this.bob2 = new THREE.Mesh(
      new THREE.SphereGeometry(1, 24, 24),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 0.7, roughness: 0.2, metalness: 0.3 })
    );
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color: 0xf43f5e, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    halo.scale.set(2.4, 2.4, 1);
    this.bob2.add(halo);
    this.pendGroup.add(this.bob1, this.bob2);

    // Chaos twin (translucent cyan/violet ghost)
    const twinMat = new THREE.MeshStandardMaterial({ color: 0xa78bfa, emissive: 0x7c3aed, emissiveIntensity: 0.4, transparent: true, opacity: 0.45 });
    this.twinRod1 = new THREE.Mesh(rodGeo, twinMat);
    this.twinRod2 = new THREE.Mesh(rodGeo, twinMat);
    this.twinBob1 = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 16), twinMat);
    this.twinBob2 = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 16), twinMat);
    this.pendGroup.add(this.twinRod1, this.twinRod2, this.twinBob1, this.twinBob2);

    // Projectile 3D assembly
    this.projGroup = new THREE.Group();
    this.root.add(this.projGroup);

    this.projSphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 24, 24),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.8, roughness: 0.2 })
    );
    const projHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color: 0x38bdf8, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    projHalo.scale.set(1.6, 1.6, 1);
    this.projSphere.add(projHalo);

    this.vacSphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 16, 16),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.42 })
    );
    this.projGroup.add(this.projSphere, this.vacSphere);

    // Vector arrows (shared across both modes)
    this.velArrow = new VectorArrow3D(0x22d3ee);
    this.accArrow = new VectorArrow3D(0xf59e0b);
    this.root.add(this.velArrow.group, this.accArrow.group);

    // Trails
    this.trailMain = new Trail3D(550, 0xf43f5e, 0.92);
    this.trailAux = new Trail3D(350, 0x38bdf8, 0.45);
    this.trailTwin = new Trail3D(550, 0xa78bfa, 0.45);
    this.root.add(this.trailMain.line, this.trailAux.line, this.trailTwin.line);

    this.scratch = new Float64Array(48);
    this.reset();
  },

  reset() {
    this.simTime = 0;
    this.energyHistory = [];
    this.phaseHistory = [];
    this.projPathHistory = [];
    this.trailMain.clear();
    this.trailAux.clear();
    this.trailTwin.clear();

    const p = this.params;
    const isPendulum = p.mode === 'pendulum';
    this.pendGroup.visible = isPendulum;
    this.projGroup.visible = !isPendulum;

    if (isPendulum) {
      const th1 = (p.theta1Deg * Math.PI) / 180;
      const th2 = (p.theta2Deg * Math.PI) / 180;
      this.pendState = new Float64Array([th1, th2, 0, 0]);
      this.twinState = new Float64Array([th1, th2 + 0.001, 0, 0]);

      const e = this._computePendulumEnergy(this.pendState);
      this.initialEnergy = e.E;
      this.trailMain.setColor(0xf43f5e);
      this.trailAux.setColor(0x38bdf8);
      this._syncPendulumVisuals();
    } else {
      const elev = (p.elevDeg * Math.PI) / 180;
      const azim = (p.azimDeg * Math.PI) / 180;
      const vx = p.v0 * Math.cos(elev) * Math.cos(azim);
      const vy = p.v0 * Math.sin(elev);
      const vz = p.v0 * Math.cos(elev) * Math.sin(azim);

      // Start at (-12, 0.05, 0) so the trajectory spans cleanly across the studio grid
      this.projOriginX = -12;
      this.projState = new Float64Array([this.projOriginX, 0.05, 0, vx, vy, vz]);
      this.vacState = new Float64Array([this.projOriginX, 0.05, 0, vx, vy, vz]);
      this.projLanded = false;
      this.vacLanded = false;
      this.maxHeight = 0.05;
      this.vacMaxHeight = 0.05;

      const e = this._computeProjEnergy(this.projState);
      this.initialEnergy = e.E;
      this.trailMain.setColor(0x38bdf8);
      this.trailAux.setColor(0x94a3b8);
      this._syncProjectileVisuals();
    }

    this._recordTelemetry();
  },

  onParamChange(key) {
    if (key === 'mode') {
      if (this.params.mode === 'pendulum') {
        this.context.applyCameraPreset({ pos: [7.5, 4.5, 11.5], target: [0, 1.0, 0] });
      } else {
        this.context.applyCameraPreset({ pos: [0, 10, 26], target: [0, 3.5, 0] });
      }
    }
    this._syncVisibility();
  },

  onCanvasClick(raycaster) {
    if (this.params.mode === 'pendulum') {
      const hits = raycaster.intersectObjects([this.bob1, this.bob2], false);
      if (hits.length > 0) {
        if (hits[0].object === this.bob1) this.pendState[2] += 1.6;
        else this.pendState[3] += 2.2;
      } else {
        this.pendState[3] += 1.5;
      }
    } else {
      this.reset();
    }
  },

  _syncVisibility() {
    const p = this.params;
    const showTrails = Boolean(p.showTrails);
    this.trailMain.line.visible = showTrails;
    this.trailAux.line.visible = showTrails && (p.mode === 'pendulum' || p.showVacuumRef);
    this.trailTwin.line.visible = showTrails && p.mode === 'pendulum' && Boolean(p.showChaosTwin);

    const showVec = Boolean(p.showVectors);
    this.velArrow.setVisible(showVec);
    this.accArrow.setVisible(showVec);
  },

  _pendulumDerivs(y, _t, out) {
    const p = this.params;
    const m1 = p.m1;
    const m2 = p.m2;
    const L1 = p.L1;
    const L2 = p.L2;
    const g = p.g;
    const c = p.damping;

    const th1 = y[0], th2 = y[1], w1 = y[2], w2 = y[3];
    const delta = th1 - th2;
    const sinD = Math.sin(delta);
    const cosD = Math.cos(delta);
    const denomBase = 2 * m1 + m2 - m2 * Math.cos(2 * delta);

    const num1 =
      -g * (2 * m1 + m2) * Math.sin(th1) -
      m2 * g * Math.sin(th1 - 2 * th2) -
      2 * sinD * m2 * (w2 * w2 * L2 + w1 * w1 * L1 * cosD);
    const alpha1 = num1 / (L1 * denomBase) - (c * w1) / (m1 * L1 * L1);

    const num2 =
      2 * sinD * (w1 * w1 * L1 * (m1 + m2) + g * (m1 + m2) * Math.cos(th1) + w2 * w2 * L2 * m2 * cosD);
    const alpha2 = num2 / (L2 * denomBase) - (c * w2) / (m2 * L2 * L2);

    out[0] = w1;
    out[1] = w2;
    out[2] = alpha1;
    out[3] = alpha2;
  },

  _projectileDerivs(y, _t, out, withDrag = true) {
    const p = this.params;
    const vx = y[3], vy = y[4], vz = y[5];
    const speed = Math.hypot(vx, vy, vz);
    const dragFactor = withDrag ? (0.5 * p.rho * p.cd * p.area * speed) / p.projMass : 0;

    out[0] = vx;
    out[1] = vy;
    out[2] = vz;
    out[3] = -dragFactor * vx;
    out[4] = -p.g - dragFactor * vy;
    out[5] = -dragFactor * vz;
  },

  _computePendulumEnergy(state) {
    const { m1, m2, L1, L2, g } = this.params;
    const [th1, th2, w1, w2] = state;
    const T =
      0.5 * m1 * (L1 * w1) ** 2 +
      0.5 * m2 * ((L1 * w1) ** 2 + (L2 * w2) ** 2 + 2 * L1 * L2 * w1 * w2 * Math.cos(th1 - th2));
    const V = m1 * g * L1 * (1 - Math.cos(th1)) + m2 * g * (L1 * (1 - Math.cos(th1)) + L2 * (1 - Math.cos(th2)));
    return { T, V, E: T + V };
  },

  _computeProjEnergy(state) {
    const { projMass: m, g } = this.params;
    const speed2 = state[3] ** 2 + state[4] ** 2 + state[5] ** 2;
    const T = 0.5 * m * speed2;
    const V = m * g * Math.max(0, state[1]);
    return { T, V, E: T + V };
  },

  step(dt) {
    const p = this.params;
    const clampedDt = Math.min(dt, 0.05);

    if (p.mode === 'pendulum') {
      substepLoop(clampedDt, 0.002, (subDt) => {
        this.pendState = rk4Step(this.pendState, this.simTime, subDt, (y, t, out) => this._pendulumDerivs(y, t, out), this.scratch);
        if (p.showChaosTwin) {
          this.twinState = rk4Step(this.twinState, this.simTime, subDt, (y, t, out) => this._pendulumDerivs(y, t, out), this.scratch);
        }
        this.simTime += subDt;
      });
      this._syncPendulumVisuals();
    } else {
      if (!this.projLanded || (p.showVacuumRef && !this.vacLanded)) {
        substepLoop(clampedDt, 0.004, (subDt) => {
          if (!this.projLanded) {
            const next = rk4Step(this.projState, this.simTime, subDt, (y, t, out) => this._projectileDerivs(y, t, out, true), this.scratch);
            if (next[1] <= 0 && this.projState[1] > 0) {
              const frac = this.projState[1] / (this.projState[1] - next[1]);
              for (let i = 0; i < 6; i++) next[i] = this.projState[i] + frac * (next[i] - this.projState[i]);
              next[1] = 0;
              this.projLanded = true;
            }
            this.projState = next;
            this.maxHeight = Math.max(this.maxHeight, this.projState[1]);
          }
          if (p.showVacuumRef && !this.vacLanded) {
            const nextV = rk4Step(this.vacState, this.simTime, subDt, (y, t, out) => this._projectileDerivs(y, t, out, false), this.scratch);
            if (nextV[1] <= 0 && this.vacState[1] > 0) {
              const frac = this.vacState[1] / (this.vacState[1] - nextV[1]);
              for (let i = 0; i < 6; i++) nextV[i] = this.vacState[i] + frac * (nextV[i] - this.vacState[i]);
              nextV[1] = 0;
              this.vacLanded = true;
            }
            this.vacState = nextV;
            this.vacMaxHeight = Math.max(this.vacMaxHeight, this.vacState[1]);
          }
          this.simTime += subDt;
        });
      }
      this._syncProjectileVisuals();
    }

    this._recordTelemetry();
  },

  _syncPendulumVisuals() {
    const p = this.params;
    const [th1, th2, w1, w2] = this.pendState;
    const x1 = p.L1 * Math.sin(th1);
    const y1 = this.pivotY - p.L1 * Math.cos(th1);
    const x2 = x1 + p.L2 * Math.sin(th2);
    const y2 = y1 - p.L2 * Math.cos(th2);

    this.rod1.position.set(0, this.pivotY, 0);
    this.rod1.rotation.z = th1;
    this.rod1.scale.set(1, p.L1, 1);

    this.rod2.position.set(x1, y1, 0);
    this.rod2.rotation.z = th2;
    this.rod2.scale.set(1, p.L2, 1);

    const r1 = 0.18 + 0.05 * p.m1;
    const r2 = 0.18 + 0.05 * p.m2;
    this.bob1.scale.setScalar(r1);
    this.bob2.scale.setScalar(r2);
    this.bob1.position.set(x1, y1, 0);
    this.bob2.position.set(x2, y2, 0);

    // Twin pendulum
    const showTwin = Boolean(p.showChaosTwin);
    this.twinRod1.visible = showTwin;
    this.twinRod2.visible = showTwin;
    this.twinBob1.visible = showTwin;
    this.twinBob2.visible = showTwin;

    if (showTwin) {
      const [t1, t2] = this.twinState;
      const tx1 = p.L1 * Math.sin(t1);
      const ty1 = this.pivotY - p.L1 * Math.cos(t1);
      const tx2 = tx1 + p.L2 * Math.sin(t2);
      const ty2 = ty1 - p.L2 * Math.cos(t2);

      this.twinRod1.position.set(0, this.pivotY, 0.12);
      this.twinRod1.rotation.z = t1;
      this.twinRod1.scale.set(1, p.L1, 1);
      this.twinRod2.position.set(tx1, ty1, 0.12);
      this.twinRod2.rotation.z = t2;
      this.twinRod2.scale.set(1, p.L2, 1);
      this.twinBob1.scale.setScalar(r1 * 0.85);
      this.twinBob2.scale.setScalar(r2 * 0.85);
      this.twinBob1.position.set(tx1, ty1, 0.12);
      this.twinBob2.position.set(tx2, ty2, 0.12);
      this.trailTwin.push(tx2, ty2, 0.12);
    }

    this.trailMain.push(x2, y2, 0);
    this.trailAux.push(x1, y1, 0);

    // Bob 2 velocity and acceleration vectors
    const deriv = new Float64Array(4);
    this._pendulumDerivs(this.pendState, this.simTime, deriv);
    const a1 = deriv[2], a2 = deriv[3];

    const vx2 = p.L1 * w1 * Math.cos(th1) + p.L2 * w2 * Math.cos(th2);
    const vy2 = p.L1 * w1 * Math.sin(th1) + p.L2 * w2 * Math.sin(th2);
    const ax2 =
      p.L1 * (a1 * Math.cos(th1) - w1 * w1 * Math.sin(th1)) +
      p.L2 * (a2 * Math.cos(th2) - w2 * w2 * Math.sin(th2));
    const ay2 =
      p.L1 * (a1 * Math.sin(th1) + w1 * w1 * Math.cos(th1)) +
      p.L2 * (a2 * Math.sin(th2) + w2 * w2 * Math.cos(th2));

    const origin = new THREE.Vector3(x2, y2, 0);
    this.velArrow.setVector(origin, new THREE.Vector3(vx2, vy2, 0), 0.25, 3.8);
    this.accArrow.setVector(origin, new THREE.Vector3(ax2, ay2, 0), 0.08, 3.8);
    this._syncVisibility();
  },

  _syncProjectileVisuals() {
    const p = this.params;
    const s = this.projState;
    const wx = (s[0] - this.projOriginX) * 0.4 - 9;
    const wy = s[1] * 0.4 + 0.2;
    const wz = s[2] * 0.4;

    this.projSphere.position.set(wx, wy, wz);
    this.trailMain.push(wx, wy, wz);

    this.vacSphere.visible = Boolean(p.showVacuumRef);
    if (p.showVacuumRef) {
      const vx = (this.vacState[0] - this.projOriginX) * 0.4 - 9;
      const vy = this.vacState[1] * 0.4 + 0.2;
      const vz = this.vacState[2] * 0.4;
      this.vacSphere.position.set(vx, vy, vz);
      this.trailAux.push(vx, vy, vz);
    }

    const deriv = new Float64Array(6);
    this._projectileDerivs(s, this.simTime, deriv, true);
    const origin = new THREE.Vector3(wx, wy, wz);
    this.velArrow.setVector(origin, new THREE.Vector3(s[3], s[4], s[5]), 0.14, 4.0);
    this.accArrow.setVector(origin, new THREE.Vector3(deriv[3], deriv[4], deriv[5]), 0.2, 4.0);
    this._syncVisibility();
  },

  _recordTelemetry() {
    const maxHist = 220;
    if (this.params.mode === 'pendulum') {
      const e = this._computePendulumEnergy(this.pendState);
      this.energyHistory.push({ t: this.simTime, T: e.T, V: e.V, E: e.E });
      if (this.energyHistory.length > maxHist) this.energyHistory.shift();

      const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
      this.phaseHistory.push([wrap(this.pendState[1]), this.pendState[3]]);
      if (this.phaseHistory.length > 300) this.phaseHistory.shift();
    } else {
      const e = this._computeProjEnergy(this.projState);
      this.energyHistory.push({ t: this.simTime, T: e.T, V: e.V, E: e.E });
      if (this.energyHistory.length > maxHist) this.energyHistory.shift();

      const range = Math.hypot(this.projState[0] - this.projOriginX, this.projState[2]);
      this.projPathHistory.push([range, this.projState[1]]);
      if (this.projPathHistory.length > 300) this.projPathHistory.shift();
    }
  },

  getTelemetry() {
    const p = this.params;
    if (p.mode === 'pendulum') {
      const e = this._computePendulumEnergy(this.pendState);
      const driftPct = this.initialEnergy > 1e-6 ? ((e.E - this.initialEnergy) / this.initialEnergy) * 100 : 0;
      const lyapSep = p.showChaosTwin
        ? Math.hypot(this.pendState[0] - this.twinState[0], this.pendState[1] - this.twinState[1])
        : 0;

      return {
        metrics: [
          { label: 'Kinetic Energy T', value: `${e.T.toFixed(2)} J`, color: 'text-sky-400' },
          { label: 'Potential Energy V', value: `${e.V.toFixed(2)} J`, color: 'text-amber-400' },
          { label: 'Total Energy E', value: `${e.E.toFixed(3)} J`, color: 'text-emerald-400' },
          { label: 'Energy Drift ΔE/E₀', value: `${driftPct >= 0 ? '+' : ''}${driftPct.toFixed(4)} %`, color: Math.abs(driftPct) < 0.05 ? 'text-emerald-400' : 'text-rose-400' },
          { label: 'θ₂ / ω₂', value: `${((this.pendState[1] * 180) / Math.PI).toFixed(1)}° / ${this.pendState[3].toFixed(2)} rad/s` },
          { label: 'Twin Divergence |Δθ|', value: p.showChaosTwin ? `${lyapSep.toFixed(4)} rad` : 'Off' },
        ],
        charts: [
          {
            title: 'Energy Conservation vs Time',
            xLabel: 'Time t (s)',
            height: 170,
            series: [
              { label: 'Total E', color: '#34D399', data: this.energyHistory.map((d) => [d.t, d.E]), lineWidth: 2 },
              { label: 'Kinetic T', color: '#38BDF8', data: this.energyHistory.map((d) => [d.t, d.T]) },
              { label: 'Potential V', color: '#FBBF24', data: this.energyHistory.map((d) => [d.t, d.V]) },
            ],
          },
          {
            title: 'Phase Space Portrait (θ₂, ω₂)',
            xLabel: 'θ₂ (rad)',
            height: 165,
            xMin: -Math.PI,
            xMax: Math.PI,
            series: [
              { label: 'Trajectory', color: '#F43F5E', data: this.phaseHistory },
            ],
            markers: this.phaseHistory.length ? [{ x: this.phaseHistory[this.phaseHistory.length - 1][0], y: this.phaseHistory[this.phaseHistory.length - 1][1], color: '#38BDF8' }] : [],
          },
        ],
      };
    }

    // Projectile mode telemetry
    const e = this._computeProjEnergy(this.projState);
    const speed = Math.hypot(this.projState[3], this.projState[4], this.projState[5]);
    const range = Math.hypot(this.projState[0] - this.projOriginX, this.projState[2]);
    const vacRange = Math.hypot(this.vacState[0] - this.projOriginX, this.vacState[2]);
    const lost = Math.max(0, this.initialEnergy - e.E);

    return {
      metrics: [
        { label: 'Current Speed |v|', value: `${speed.toFixed(2)} m/s`, color: 'text-sky-400' },
        { label: 'Horizontal Range', value: `${range.toFixed(2)} m`, color: 'text-emerald-400' },
        { label: 'Peak Altitude y_max', value: `${this.maxHeight.toFixed(2)} m`, color: 'text-amber-400' },
        { label: 'Vacuum Range', value: p.showVacuumRef ? `${vacRange.toFixed(2)} m` : 'Off' },
        { label: 'Mechanical Energy E', value: `${e.E.toFixed(1)} J` },
        { label: 'Drag Loss W_drag', value: `${lost.toFixed(1)} J`, color: 'text-rose-400' },
      ],
      charts: [
        {
          title: 'Energy Dissipation vs Time',
          xLabel: 'Time t (s)',
          height: 168,
          series: [
            { label: 'Total E', color: '#34D399', data: this.energyHistory.map((d) => [d.t, d.E]), lineWidth: 2 },
            { label: 'Kinetic T', color: '#38BDF8', data: this.energyHistory.map((d) => [d.t, d.T]) },
            { label: 'Potential V', color: '#FBBF24', data: this.energyHistory.map((d) => [d.t, d.V]) },
          ],
        },
        {
          title: 'Altitude y vs Horizontal Range',
          xLabel: 'Range r (m)',
          height: 160,
          yMin: 0,
          series: [
            { label: 'With Drag', color: '#38BDF8', data: this.projPathHistory, lineWidth: 2 },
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
