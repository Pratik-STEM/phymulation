import * as THREE from 'three';
import { velocityVerletStep3D, substepLoop } from '../core/integrators.js';
import { VectorArrow3D, Trail3D, createGlowTexture, disposeObject3D } from '../core/threeHelpers.js';

const OBJECT_CATALOG = {
  star: {
    label: 'Star',
    defaultMass: 24.0,
    minMass: 4.0,
    maxMass: 70.0,
    stepMass: 1.0,
    colors: [0xfbbf24, 0xf59e0b, 0x60a5fa, 0xfb923c],
  },
  black_hole: {
    label: 'Black Hole',
    defaultMass: 40.0,
    minMass: 10.0,
    maxMass: 90.0,
    stepMass: 2.0,
    colors: [0xf43f5e],
  },
  planet: {
    label: 'Planet',
    defaultMass: 0.8,
    minMass: 0.05,
    maxMass: 10.0,
    stepMass: 0.05,
    colors: [0x38bdf8, 0x34d399, 0xfb7185, 0xa78bfa, 0x2dd4bf],
  },
  moon: {
    label: 'Natural Satellite',
    defaultMass: 0.02,
    minMass: 0.001,
    maxMass: 0.5,
    stepMass: 0.005,
    colors: [0xd4d4d8, 0xe4e4e7, 0x94a3b8],
  },
  object: {
    label: 'Custom Object',
    defaultMass: 0.005,
    minMass: 0.0001,
    maxMass: 2.0,
    stepMass: 0.005,
    colors: [0x22d3ee, 0xfacc15, 0xc084fc],
  },
};

export const relativityGeodesicsModule = {
  id: 'relativity-spacetime-geodesics',
  title: 'Spacetime Curvature & Geodesics',
  category: 'Relativity & Astrophysics',
  integratorLabel: 'N-Body Relativistic Verlet',
  interactionHint: 'Click spacetime grid to spawn/move objects or click a body to inspect & edit',
  description:
    'Interactive N-body 3D spacetime curvature sandbox: compare Newtonian Keplerian ellipses against General Relativistic Schwarzschild precession, and build custom systems by adding Stars, Planets, Natural Satellites, Black Holes, and Objects with adjustable mass and positions.',
  physicalIntuition:
    'Every massive body warps the surrounding spacetime metric proportional to its mass. Test planets, moons, and binary stars follow geodesics across the combined gravitational well; adding General Relativistic 1PN coupling curves trajectories tighter near periapsis, precessing orbits forward each revolution.',
  derivationSummary:
    'For every pair (i, j), mutual acceleration combines Newtonian attraction G m_j r_ij / r³ with the Schwarzschild post-Newtonian correction proportional to (r_s,j h_ij² / r⁵) r_ij, integrated via symplectic Velocity Verlet while dynamically updating the 3D embedding surface.',
  equations: [
    {
      name: 'Multi-Body Schwarzschild Geodesic Acceleration',
      latex: String.raw`\frac{d^2\vec{r}_i}{dt^2} = \sum_{j\neq i} \left[\frac{G m_j}{r_{ij}^3} + \frac{3 G m_j h_{ij}^2}{c^2 r_{ij}^5}\right](\vec{r}_j - \vec{r}_i)`,
      legend: [
        { symbol: 'G m_j', meaning: 'Gravitational parameter μ_j of body j', units: 'm³/s²' },
        { symbol: 'h_{ij}', meaning: 'Relative specific angular momentum |r_ij × v_ij|', units: 'm²/s' },
        { symbol: 'c', meaning: 'Speed of light', units: 'm/s' },
        { symbol: 'r_{ij}', meaning: 'Separation distance between bodies i and j', units: 'm' },
      ],
    },
    {
      name: 'Relativistic Effective Potential',
      latex: String.raw`V_{\text{eff}}(r) = -\frac{GM}{r} + \frac{h^2}{2r^2} - \frac{GM h^2}{c^2 r^3}`,
      legend: [
        { symbol: String.raw`V_{\text{eff}}`, meaning: 'Effective specific potential energy', units: 'J/kg' },
      ],
    },
    {
      name: 'Perihelion Precession & Time Dilation',
      latex: String.raw`\Delta\phi_{\text{GR}} = \frac{6\pi GM}{a(1-e^2)c^2}, \qquad \frac{d\tau}{dt} = \sqrt{1 - \frac{r_s}{r} - \frac{v^2}{c^2}}`,
      legend: [
        { symbol: String.raw`\Delta\phi_{\text{GR}}`, meaning: 'Apsidal advance per orbit', units: 'rad/orbit' },
        { symbol: 'r_s', meaning: 'Schwarzschild radius 2GM/c²', units: 'm' },
        { symbol: String.raw`d\tau/dt`, meaning: 'Proper-to-coordinate time rate', units: '—' },
      ],
    },
  ],
  parameters: [
    { key: 'mu', label: 'Primary Star Mass M₀', type: 'range', min: 10, max: 70, step: 1, default: 32, unit: 'M' },
    { key: 'relativityOn', label: 'General Relativity (1PN)', type: 'toggle', default: true },
    { key: 'relStrength', label: 'Relativistic r_s Coupling', type: 'range', min: 0.0, max: 0.65, step: 0.02, default: 0.28, unit: 'r_s' },
    { key: 'r0', label: 'Default Orbit Radius r₀', type: 'range', min: 3.0, max: 9.5, step: 0.2, default: 6.8, unit: 'u', onChangeReset: true },
    { key: 'v0Factor', label: 'Tangential Speed Ratio', type: 'range', min: 0.45, max: 1.15, step: 0.02, default: 0.68, unit: 'v_circ', onChangeReset: true },
    {
      key: 'clickMode',
      label: '3D Grid Click Action',
      type: 'select',
      default: 'spawn',
      options: [
        { value: 'spawn', label: 'Click Grid → Spawn New Object' },
        { value: 'move', label: 'Click Grid → Move Selected Body' },
        { value: 'select', label: 'Click Body → Select & Inspect' },
      ],
    },
    { key: 'showVelocity', label: 'Show Velocity Vectors', type: 'toggle', default: true },
    { key: 'showTrails', label: 'Show Geodesic Trails', type: 'toggle', default: true },
    { key: 'showGridWell', label: 'Show Curvature Funnel', type: 'toggle', default: true },
  ],
  presets: [
    { name: 'GR Rosette Precession', values: { scenario: 'single', mu: 32, relativityOn: true, relStrength: 0.30, r0: 6.8, v0Factor: 0.68 } },
    { name: 'Newtonian Closed Ellipse', values: { scenario: 'single', mu: 32, relativityOn: false, relStrength: 0.0, r0: 6.8, v0Factor: 0.68 } },
    { name: 'Planet + Natural Satellite (Moon)', values: { scenario: 'planet_moon', mu: 36, relativityOn: true, relStrength: 0.18, r0: 6.8, v0Factor: 1.0 } },
    { name: 'Binary Stars + Orbiting Planet', values: { scenario: 'binary_planet', mu: 24, relativityOn: true, relStrength: 0.22, r0: 8.2, v0Factor: 1.0 } },
    { name: 'Multi-Planet System (3 Planets)', values: { scenario: 'solar_multi', mu: 36, relativityOn: true, relStrength: 0.24, r0: 6.8, v0Factor: 0.95 } },
  ],
  cameraDefaults: {
    iso: { pos: [11, 10.5, 12.5], target: [0, -0.8, 0] },
    top: { pos: [0, 20, 0.01], target: [0, 0, 0] },
    front: { pos: [0, 4, 17], target: [0, -0.8, 0] },
    side: { pos: [17, 4, 0], target: [0, -0.8, 0] },
  },

  init(scene, context) {
    this.scene = scene;
    this.context = context;
    this.params = context.params;
    if (!this.params.scenario) this.params.scenario = 'single';

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.glowTex = createGlowTexture('rgba(255,255,255,1)', 'rgba(245,158,11,0)');
    this.orbitPlaneY = 0.6;

    // 3D Spacetime Curvature Funnel Mesh
    this.wellSegs = 80;
    this.wellGeo = new THREE.PlaneGeometry(26, 26, this.wellSegs, this.wellSegs);
    this.wellGeo.rotateX(-Math.PI / 2);
    const wCount = this.wellGeo.attributes.position.count;
    this.wellColors = new Float32Array(wCount * 3);
    this.wellGeo.setAttribute('color', new THREE.BufferAttribute(this.wellColors, 3));

    this.wellSurface = new THREE.Mesh(
      this.wellGeo,
      new THREE.MeshBasicMaterial({
        vertexColors: true,
        wireframe: true,
        transparent: true,
        opacity: 0.44,
      })
    );
    this.root.add(this.wellSurface);

    // Clickable orbital plane (for spawning/moving bodies at exact (x, z))
    this.clickPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(26, 26),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.clickPlane.rotation.x = -Math.PI / 2;
    this.clickPlane.position.y = this.orbitPlaneY;
    this.root.add(this.clickPlane);

    // Perihelion markers pool (for primary tracked body)
    this.periMarkers = new THREE.Group();
    this.root.add(this.periMarkers);

    // Builder draft state for adding new objects
    this.builder = {
      kind: 'planet',
      mass: OBJECT_CATALOG.planet.defaultMass,
      x: 5.0,
      z: 0.0,
      vx: 0.0,
      vz: 2.5,
      autoOrbit: true,
      speedRatio: 1.0,
    };

    this.bodies = [];
    this._nextBodyId = 1;
    this._typeCounters = { star: 0, black_hole: 0, planet: 0, moon: 0, object: 0 };
    this.selectedId = null;
    this._customUiHelpers = null;

    this.reset();
  },

  _clearAllBodies() {
    for (const b of this.bodies) {
      this.root.remove(b.group, b.dropLine, b.trail.line, b.velArrow.group);
      disposeObject3D(b.group);
      disposeObject3D(b.dropLine);
      disposeObject3D(b.trail.line);
      disposeObject3D(b.velArrow.group);
    }
    this.bodies = [];
    this._nextBodyId = 1;
    this._typeCounters = { star: 0, black_hole: 0, planet: 0, moon: 0, object: 0 };
  },

  _visualRadiusForBody(kind, mass) {
    if (kind === 'black_hole') return Math.min(0.95, 0.35 + 0.08 * Math.cbrt(mass));
    if (kind === 'star') return Math.min(1.05, 0.36 + 0.09 * Math.cbrt(mass));
    if (kind === 'planet') return Math.min(0.5, 0.19 + 0.08 * Math.cbrt(mass));
    if (kind === 'moon') return Math.min(0.22, 0.11 + 0.06 * Math.cbrt(mass));
    return 0.14;
  },

  _createBody({ kind = 'planet', name = '', mass, x = 0, z = 0, vx = 0, vz = 0, colorHex = null, pinned = false }) {
    const spec = OBJECT_CATALOG[kind] || OBJECT_CATALOG.planet;
    const count = ++this._typeCounters[kind];
    const bodyMass = mass ?? spec.defaultMass;
    const palette = spec.colors;
    const color = colorHex ?? palette[(count - 1) % palette.length];
    const bodyName = name || `${spec.label} ${count}`;

    const group = new THREE.Group();
    const rVis = this._visualRadiusForBody(kind, bodyMass);

    let mesh;
    if (kind === 'black_hole') {
      mesh = new THREE.Mesh(
        new THREE.SphereGeometry(rVis, 24, 24),
        new THREE.MeshBasicMaterial({ color: 0x000000 })
      );
      const ringGeo = new THREE.RingGeometry(rVis * 1.25, rVis * 1.55, 48);
      ringGeo.rotateX(Math.PI / 2);
      const ring = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({ color: 0xf43f5e, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
      );
      group.add(ring);
    } else if (kind === 'object') {
      mesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(rVis, 0),
        new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.7, roughness: 0.3 })
      );
    } else {
      mesh = new THREE.Mesh(
        new THREE.SphereGeometry(rVis, 24, 24),
        new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: kind === 'star' ? 1.2 : 0.45,
          roughness: kind === 'star' ? 0.2 : 0.4,
        })
      );
    }
    group.add(mesh);

    if (kind === 'star' || kind === 'black_hole' || kind === 'planet') {
      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.glowTex,
          color: kind === 'black_hole' ? 0xf43f5e : color,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const hScale = kind === 'star' ? rVis * 5.2 : kind === 'black_hole' ? rVis * 4.2 : rVis * 3.2;
      halo.scale.set(hScale, hScale, 1);
      group.add(halo);
    }

    // Subtle selection highlight ring
    const selGeo = new THREE.RingGeometry(rVis * 1.45, rVis * 1.65, 36);
    selGeo.rotateX(Math.PI / 2);
    const selRing = new THREE.Mesh(
      selGeo,
      new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    selRing.visible = false;
    group.add(selRing);

    const dropGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    const dropLine = new THREE.Line(
      dropGeo,
      new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.5 })
    );

    const trail = new Trail3D(1100, color, kind === 'star' ? 0.55 : 0.9);
    const velArrow = new VectorArrow3D(color, { shaftRadius: 0.03, headRadius: 0.09, headLength: 0.24 });

    this.root.add(group, dropLine, trail.line, velArrow.group);

    const body = {
      id: this._nextBodyId++,
      kind,
      name: bodyName,
      mass: bodyMass,
      color,
      pinned,
      pos: [x, 0, z],
      vel: [vx, 0, vz],
      acc: [0, 0, 0],
      group,
      mesh,
      selRing,
      dropLine,
      trail,
      velArrow,
    };

    this.bodies.push(body);
    return body;
  },

  /**
   * Computes an automatic circular orbital velocity around the strongest nearby gravitational attractor.
   */
  _computeAutoCircularVelocity(x, z, kind, speedFactor = 1.0) {
    if (this.bodies.length === 0) return [0, 0];

    // Find dominant attractor by M / r^2
    let bestAttractor = this.bodies[0];
    let bestScore = -1;
    for (const b of this.bodies) {
      const dx = x - b.pos[0];
      const dz = z - b.pos[2];
      const r2 = dx * dx + dz * dz;
      if (r2 < 0.04) continue;
      // Moons prefer nearby planets if close enough; otherwise strongest M / r^2
      const bonus = kind === 'moon' && b.kind === 'planet' ? 8.0 : 1.0;
      const score = (b.mass * bonus) / r2;
      if (score > bestScore) {
        bestScore = score;
        bestAttractor = b;
      }
    }

    const dx = x - bestAttractor.pos[0];
    const dz = z - bestAttractor.pos[2];
    const r = Math.max(0.4, Math.hypot(dx, dz));
    const vCirc = Math.sqrt(bestAttractor.mass / r) * speedFactor;

    // Counter-clockwise tangential unit vector in XZ: (-dz/r, dx/r)
    const tx = -dz / r;
    const tz = dx / r;
    return [bestAttractor.vel[0] + vCirc * tx, bestAttractor.vel[2] + vCirc * tz];
  },

  _recomputeAllAccelerations() {
    for (let i = 0; i < this.bodies.length; i++) {
      this._computeAccelForBody(i, this.bodies[i].pos, this.bodies[i].vel, this.bodies[i].acc);
    }
  },

  _computeAccelForBody(i, pos, vel, outAcc) {
    const p = this.params;
    const self = this.bodies[i];
    if (self.pinned) {
      outAcc[0] = 0; outAcc[1] = 0; outAcc[2] = 0;
      return;
    }

    let ax = 0;
    let az = 0;
    const x = pos[0], z = pos[2];

    for (let j = 0; j < this.bodies.length; j++) {
      if (i === j) continue;
      const other = this.bodies[j];
      if (other.mass <= 0) continue;

      const dx = other.pos[0] - x;
      const dz = other.pos[2] - z;
      const r2 = Math.max(0.36, dx * dx + dz * dz);
      const r = Math.sqrt(r2);
      const invR3 = 1.0 / (r2 * r);

      let factor = other.mass * invR3;

      // Relativistic 1PN Schwarzschild correction from massive bodies
      if (p.relativityOn && p.relStrength > 0 && other.mass >= 0.5) {
        const relVx = vel[0] - other.vel[0];
        const relVz = vel[2] - other.vel[2];
        const h = (x - other.pos[0]) * relVz - (z - other.pos[2]) * relVx;
        const muOverC2 = p.relStrength * 0.45 * (other.mass / 32.0);
        factor += (3.0 * muOverC2 * h * h) / (r2 * r2 * r);
      }

      ax += factor * dx;
      az += factor * dz;
    }

    outAcc[0] = ax;
    outAcc[1] = 0;
    outAcc[2] = az;
  },

  reset() {
    const p = this.params;
    this.simTime = 0;
    this._clearAllBodies();

    const sc = p.scenario || 'single';
    if (sc === 'planet_moon') {
      this._createBody({ kind: 'star', name: 'Central Star', mass: p.mu, x: 0, z: 0, vx: 0, vz: 0 });
      const rp = p.r0;
      const vp = Math.sqrt(p.mu / rp) * p.v0Factor;
      this._createBody({ kind: 'planet', name: 'Gas Giant', mass: 2.4, x: rp, z: 0, vx: 0, vz: vp });
      const rm = 1.05;
      const vm = Math.sqrt(2.4 / rm);
      const moon = this._createBody({ kind: 'moon', name: 'Moon (Satellite)', mass: 0.01, x: rp + rm, z: 0, vx: 0, vz: vp + vm });
      this.selectedId = moon.id;
    } else if (sc === 'binary_planet') {
      const mStar = Math.max(12, p.mu * 0.65);
      const d = 1.8;
      const vBin = Math.sqrt(mStar / (2 * d));
      this._createBody({ kind: 'star', name: 'Star A', mass: mStar, x: -d, z: 0, vx: 0, vz: -vBin });
      this._createBody({ kind: 'star', name: 'Star B', mass: mStar, x: d, z: 0, vx: 0, vz: vBin });
      const rp = Math.max(6.5, p.r0);
      const vp = Math.sqrt((2 * mStar) / rp) * p.v0Factor;
      const planet = this._createBody({ kind: 'planet', name: 'Circumbinary Planet', mass: 0.3, x: rp, z: 0, vx: 0, vz: vp });
      this.selectedId = planet.id;
    } else if (sc === 'solar_multi') {
      this._createBody({ kind: 'star', name: 'Central Star', mass: p.mu, x: 0, z: 0, vx: 0, vz: 0 });
      const p1 = this._createBody({ kind: 'planet', name: 'Inner Planet', mass: 0.25, x: 3.6, z: 0, vx: 0, vz: Math.sqrt(p.mu / 3.6) * 0.92 });
      this._createBody({ kind: 'planet', name: 'Earth-Like', mass: 0.6, x: 0, z: 6.2, vx: -Math.sqrt(p.mu / 6.2), vz: 0 });
      this._createBody({ kind: 'planet', name: 'Outer Giant', mass: 1.5, x: -8.6, z: 0, vx: 0, vz: -Math.sqrt(p.mu / 8.6) * 0.96 });
      this.selectedId = p1.id;
    } else {
      // Classic single central star + orbiting planet
      this._createBody({ kind: 'star', name: 'Central Star', mass: p.mu, x: 0, z: 0, vx: 0, vz: 0, pinned: true });
      const v0 = Math.sqrt(p.mu / p.r0) * p.v0Factor;
      const planet = this._createBody({ kind: 'planet', name: 'Planet 1', mass: 0.4, x: p.r0, z: 0, vx: 0, vz: v0 });
      this.selectedId = planet.id;
    }

    this._recomputeAllAccelerations();
    this.prevR1 = p.r0;
    this.prevR2 = p.r0;
    this.lastPeriAngle = null;
    this.measuredPrecessionDeg = 0;
    this.rHistory = [];

    while (this.periMarkers.children.length > 0) {
      const m = this.periMarkers.children[0];
      this.periMarkers.remove(m);
      m.geometry.dispose();
      m.material.dispose();
    }

    this._updateCurvatureWell();
    this._syncVisuals();
    this._recordTelemetry();
    if (this._customUiHelpers) this._customUiHelpers.refreshControls();
  },

  onParamChange(key) {
    if (key === 'mu' && this.bodies.length > 0 && (this.bodies[0].kind === 'star' || this.bodies[0].kind === 'black_hole')) {
      this.bodies[0].mass = this.params.mu;
      this._updateBodyMeshScale(this.bodies[0]);
      this._updateCurvatureWell();
    } else if (['relativityOn', 'relStrength', 'showGridWell'].includes(key)) {
      this._updateCurvatureWell();
    }
    this._syncVisuals();
  },

  _updateBodyMeshScale(body) {
    const rVis = this._visualRadiusForBody(body.kind, body.mass);
    const baseR = this._visualRadiusForBody(body.kind, OBJECT_CATALOG[body.kind].defaultMass);
    const scale = rVis / Math.max(0.05, baseR);
    body.group.scale.setScalar(scale);
  },

  _getSelectedBody() {
    return this.bodies.find((b) => b.id === this.selectedId) || this.bodies[this.bodies.length - 1] || null;
  },

  addObjectFromBuilder(overridePos = null) {
    const b = this.builder;
    const x = overridePos ? Number(overridePos.x.toFixed(2)) : b.x;
    const z = overridePos ? Number(overridePos.z.toFixed(2)) : b.z;
    let vx = b.vx;
    let vz = b.vz;

    if (b.autoOrbit) {
      [vx, vz] = this._computeAutoCircularVelocity(x, z, b.kind, b.speedRatio);
    }

    const created = this._createBody({
      kind: b.kind,
      mass: b.mass,
      x,
      z,
      vx,
      vz,
    });
    // Unpin central star if user adds another massive star/black hole so binary dynamics happen naturally!
    if ((b.kind === 'star' || b.kind === 'black_hole') && this.bodies[0]) {
      this.bodies[0].pinned = false;
    }

    this.selectedId = created.id;
    this._recomputeAllAccelerations();
    this._updateCurvatureWell();
    this._syncVisuals();
    this._recordTelemetry();
    if (this._customUiHelpers) this._customUiHelpers.refreshControls();
  },

  removeBody(id) {
    if (this.bodies.length <= 1) return;
    const idx = this.bodies.findIndex((b) => b.id === id);
    if (idx < 0) return;
    const [b] = this.bodies.splice(idx, 1);
    this.root.remove(b.group, b.dropLine, b.trail.line, b.velArrow.group);
    disposeObject3D(b.group);
    disposeObject3D(b.dropLine);
    disposeObject3D(b.trail.line);
    disposeObject3D(b.velArrow.group);

    if (this.selectedId === id) {
      this.selectedId = this.bodies[this.bodies.length - 1]?.id || null;
    }
    this._recomputeAllAccelerations();
    this._updateCurvatureWell();
    this._syncVisuals();
    if (this._customUiHelpers) this._customUiHelpers.refreshControls();
  },

  onCanvasClick(raycaster) {
    // 1. First check if user clicked an existing celestial body mesh
    const meshes = this.bodies.map((b) => b.mesh);
    const bodyHits = raycaster.intersectObjects(meshes, false);
    if (bodyHits.length > 0) {
      const hitMesh = bodyHits[0].object;
      const found = this.bodies.find((b) => b.mesh === hitMesh);
      if (found) {
        this.selectedId = found.id;
        this._syncVisuals();
        if (this._customUiHelpers) this._customUiHelpers.refreshControls();
        return;
      }
    }

    // 2. Otherwise intersect the orbital spacetime plane
    const planeHits = raycaster.intersectObject(this.clickPlane, false);
    if (planeHits.length > 0) {
      const pt = planeHits[0].point;
      const mode = this.params.clickMode;
      if (mode === 'spawn') {
        this.addObjectFromBuilder({ x: pt.x, z: pt.z });
      } else if (mode === 'move') {
        const sel = this._getSelectedBody();
        if (sel) {
          sel.pos[0] = pt.x;
          sel.pos[2] = pt.z;
          sel.trail.clear();
          if (this.builder.autoOrbit && sel !== this.bodies[0]) {
            const [vx, vz] = this._computeAutoCircularVelocity(pt.x, pt.z, sel.kind, this.builder.speedRatio);
            sel.vel[0] = vx;
            sel.vel[2] = vz;
          }
          this._recomputeAllAccelerations();
          this._updateCurvatureWell();
          this._syncVisuals();
          if (this._customUiHelpers) this._customUiHelpers.refreshControls();
        }
      }
    }
  },

  _wellDepthAt(x, z) {
    const p = this.params;
    const grBoost = p.relativityOn ? 1 + p.relStrength * 1.1 : 1.0;
    let depth = 0;
    for (let i = 0; i < this.bodies.length; i++) {
      const b = this.bodies[i];
      if (b.mass < 0.02) continue;
      const dx = x - b.pos[0];
      const dz = z - b.pos[2];
      const rSoft = Math.sqrt(dx * dx + dz * dz + 0.85);
      depth += (3.2 * (b.mass / 32.0) * grBoost) / Math.pow(rSoft, 0.65);
    }
    return Math.max(-5.8, 0.4 - depth);
  },

  _updateCurvatureWell() {
    const p = this.params;
    this.wellSurface.visible = Boolean(p.showGridWell);
    if (!p.showGridWell) return;

    const posAttr = this.wellGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);
      const y = this._wellDepthAt(x, z);
      posAttr.setY(i, y);

      const intensity = Math.min(1, Math.max(0, (0.4 - y) / 3.4));
      const idx = i * 3;
      this.wellColors[idx] = 0.1 + 0.85 * intensity;
      this.wellColors[idx + 1] = 0.22 + 0.35 * (1 - intensity) + 0.18 * intensity;
      this.wellColors[idx + 2] = 0.38 + 0.55 * (1 - intensity);
    }
    posAttr.needsUpdate = true;
    this.wellGeo.attributes.color.needsUpdate = true;
  },

  step(dt) {
    const clampedDt = Math.min(dt, 0.05);
    let anyMassiveMoved = false;

    substepLoop(clampedDt, 0.0025, (subDt) => {
      const halfDt = 0.5 * subDt;
      const halfDt2 = 0.5 * subDt * subDt;

      // Symplectic N-Body Velocity Verlet
      for (let i = 0; i < this.bodies.length; i++) {
        const b = this.bodies[i];
        if (b.pinned) continue;
        b.pos[0] += b.vel[0] * subDt + b.acc[0] * halfDt2;
        b.pos[2] += b.vel[2] * subDt + b.acc[2] * halfDt2;
        b.vel[0] += b.acc[0] * halfDt;
        b.vel[2] += b.acc[2] * halfDt;
        if (b.mass >= 0.5) anyMassiveMoved = true;
      }

      for (let i = 0; i < this.bodies.length; i++) {
        const b = this.bodies[i];
        if (b.pinned) continue;
        const newAcc = [0, 0, 0];
        this._computeAccelForBody(i, b.pos, b.vel, newAcc);
        b.vel[0] += newAcc[0] * halfDt;
        b.vel[2] += newAcc[2] * halfDt;
        b.acc[0] = newAcc[0];
        b.acc[2] = newAcc[2];
      }

      this.simTime += subDt;

      // Track perihelion of primary tracked body relative to bodies[0]
      const tracked = this._getTrackedOrbiter();
      const center = this.bodies[0];
      if (tracked && center && tracked !== center) {
        const dx = tracked.pos[0] - center.pos[0];
        const dz = tracked.pos[2] - center.pos[2];
        const rNow = Math.hypot(dx, dz);
        if (this.prevR1 < this.prevR2 && this.prevR1 < rNow) {
          const angle = Math.atan2(dz, dx);
          if (this.lastPeriAngle !== null) {
            let dPhi = angle - this.lastPeriAngle;
            while (dPhi > Math.PI) dPhi -= Math.PI * 2;
            while (dPhi < -Math.PI) dPhi += Math.PI * 2;
            this.measuredPrecessionDeg = (dPhi * 180) / Math.PI;
          }
          this.lastPeriAngle = angle;

          if (this.periMarkers.children.length >= 18) {
            const oldest = this.periMarkers.children[0];
            this.periMarkers.remove(oldest);
            oldest.geometry.dispose();
            oldest.material.dispose();
          }
          const dot = new THREE.Mesh(
            new THREE.SphereGeometry(0.1, 10, 10),
            new THREE.MeshBasicMaterial({ color: 0xf43f5e })
          );
          dot.position.set(tracked.pos[0], this.orbitPlaneY, tracked.pos[2]);
          this.periMarkers.add(dot);
        }
        this.prevR2 = this.prevR1;
        this.prevR1 = rNow;
      }
    });

    if (anyMassiveMoved) {
      this._updateCurvatureWell();
    }
    this._syncVisuals();
    this._recordTelemetry();
  },

  _getTrackedOrbiter() {
    const sel = this._getSelectedBody();
    if (sel && sel !== this.bodies[0]) return sel;
    return this.bodies.length > 1 ? this.bodies[1] : this.bodies[0];
  },

  _syncVisuals() {
    const p = this.params;
    for (const b of this.bodies) {
      const x = b.pos[0];
      const z = b.pos[2];
      const wellY = this._wellDepthAt(x, z);

      // Stars & Black Holes sit nestled inside their well; orbiting bodies ride on orbital plane with geodesic drop-line
      const bodyY = (b.kind === 'star' || b.kind === 'black_hole') && b.pinned ? Math.max(-2.6, wellY * 0.55) : this.orbitPlaneY;
      b.group.position.set(x, bodyY, z);
      b.selRing.visible = b.id === this.selectedId;

      b.trail.line.visible = Boolean(p.showTrails);
      if (p.showTrails && !b.pinned) {
        b.trail.push(x, bodyY, z);
      }

      const dropPos = b.dropLine.geometry.attributes.position;
      dropPos.setXYZ(0, x, bodyY, z);
      dropPos.setXYZ(1, x, wellY, z);
      dropPos.needsUpdate = true;

      b.velArrow.setVisible(Boolean(p.showVelocity) && !b.pinned);
      if (p.showVelocity && !b.pinned) {
        b.velArrow.setVector(b.group.position, new THREE.Vector3(b.vel[0], 0, b.vel[2]), 0.55, 3.2);
      }
    }
  },

  _recordTelemetry() {
    const tracked = this._getTrackedOrbiter();
    const center = this.bodies[0];
    if (!tracked || !center) return;
    const r = tracked === center ? 0 : Math.hypot(tracked.pos[0] - center.pos[0], tracked.pos[2] - center.pos[2]);
    this.rHistory.push([this.simTime, r]);
    if (this.rHistory.length > 260) this.rHistory.shift();
  },

  renderCustomControls(container, helpers) {
    this._customUiHelpers = helpers;
    container.innerHTML = '';

    // 1. Add New Object Builder
    const addBox = document.createElement('div');
    addBox.className = 'p-2.5 rounded-lg bg-black border border-white/[0.1] space-y-2.5';
    addBox.innerHTML = `
      <div class="flex items-center justify-between">
        <span class="text-[10px] font-semibold uppercase tracking-[0.1em] text-sky-400">Add Celestial Object</span>
        <span class="text-[10px] font-mono text-zinc-500">${this.bodies.length} Active</span>
      </div>
    `;

    // Type selector
    const typeSelect = document.createElement('select');
    typeSelect.className = 'w-full bg-[#0A0A0A] border border-white/[0.1] rounded-md px-2 py-1.5 text-xs text-zinc-100 outline-none';
    for (const [k, spec] of Object.entries(OBJECT_CATALOG)) {
      const o = document.createElement('option');
      o.value = k;
      o.textContent = spec.label;
      if (this.builder.kind === k) o.selected = true;
      typeSelect.appendChild(o);
    }

    // Mass slider
    const specNow = OBJECT_CATALOG[this.builder.kind];
    const massRow = document.createElement('div');
    massRow.className = 'space-y-1';
    const massHead = document.createElement('div');
    massHead.className = 'flex justify-between text-xs';
    const massVal = document.createElement('span');
    massVal.className = 'font-mono text-sky-400 text-[11px]';
    massVal.textContent = `${this.builder.mass}`;
    massHead.innerHTML = `<span class="text-zinc-300">Mass</span>`;
    massHead.appendChild(massVal);
    const massSlider = document.createElement('input');
    massSlider.type = 'range';
    massSlider.className = 'w-full studio-slider';
    massSlider.min = specNow.minMass;
    massSlider.max = specNow.maxMass;
    massSlider.step = specNow.stepMass;
    massSlider.value = this.builder.mass;
    massSlider.addEventListener('input', () => {
      this.builder.mass = parseFloat(massSlider.value);
      massVal.textContent = `${this.builder.mass}`;
    });
    massRow.append(massHead, massSlider);

    typeSelect.addEventListener('change', () => {
      this.builder.kind = typeSelect.value;
      const nextSpec = OBJECT_CATALOG[this.builder.kind];
      this.builder.mass = nextSpec.defaultMass;
      helpers.refreshControls();
    });

    // Position X, Z numeric inputs
    const posGrid = document.createElement('div');
    posGrid.className = 'grid grid-cols-2 gap-2';
    const makeNumField = (labelTxt, val, min, max, step, onChange) => {
      const wrap = document.createElement('label');
      wrap.className = 'block space-y-0.5';
      const lblSpan = document.createElement('span');
      lblSpan.className = 'text-[10px] text-zinc-400';
      lblSpan.textContent = labelTxt;
      wrap.appendChild(lblSpan);
      const inp = document.createElement('input');
      inp.type = 'number';
      inp.min = min;
      inp.max = max;
      inp.step = step;
      inp.value = val;
      inp.className = 'w-full bg-[#0A0A0A] border border-white/[0.1] rounded px-2 py-1 text-xs font-mono text-zinc-100 outline-none';
      inp.addEventListener('input', () => {
        const parsed = parseFloat(inp.value);
        if (Number.isFinite(parsed)) onChange(parsed);
      });
      wrap.appendChild(inp);
      return wrap;
    };
    posGrid.append(
      makeNumField('Position X (u)', this.builder.x, -11, 11, 0.2, (v) => (this.builder.x = v)),
      makeNumField('Position Z (u)', this.builder.z, -11, 11, 0.2, (v) => (this.builder.z = v))
    );

    // Auto-circular orbit toggle + custom velocity
    const autoRow = document.createElement('label');
    autoRow.className = 'flex items-center justify-between gap-2 text-xs text-zinc-300 cursor-pointer';
    autoRow.innerHTML = `<span>Auto-Circular Orbit Velocity</span>`;
    const autoChk = document.createElement('input');
    autoChk.type = 'checkbox';
    autoChk.checked = this.builder.autoOrbit;
    autoChk.className = 'w-3.5 h-3.5 accent-zinc-100';
    autoRow.appendChild(autoChk);

    const velGrid = document.createElement('div');
    velGrid.className = `grid grid-cols-2 gap-2 ${this.builder.autoOrbit ? 'hidden' : ''}`;
    velGrid.append(
      makeNumField('Velocity v_x', this.builder.vx, -12, 12, 0.2, (v) => (this.builder.vx = v)),
      makeNumField('Velocity v_z', this.builder.vz, -12, 12, 0.2, (v) => (this.builder.vz = v))
    );
    autoChk.addEventListener('change', () => {
      this.builder.autoOrbit = autoChk.checked;
      velGrid.classList.toggle('hidden', this.builder.autoOrbit);
    });

    const addBtn = document.createElement('button');
    addBtn.className =
      'w-full py-1.5 px-3 rounded-md bg-zinc-100 hover:bg-white text-black font-semibold text-xs transition-colors';
    addBtn.textContent = `+ Add ${specNow.label} at (${this.builder.x}, ${this.builder.z})`;
    addBtn.addEventListener('click', () => {
      this.addObjectFromBuilder();
      helpers.refreshTelemetry();
    });

    addBox.append(typeSelect, massRow, posGrid, autoRow, velGrid, addBtn);
    container.appendChild(addBox);

    // 2. Active Objects List & Selected Body Inspector
    const listBox = document.createElement('div');
    listBox.className = 'space-y-1.5';
    listBox.innerHTML = `<div class="text-[10px] font-semibold uppercase tracking-[0.1em] text-zinc-500">Bodies in Spacetime (Select to Edit)</div>`;

    const chips = document.createElement('div');
    chips.className = 'space-y-1';
    for (const b of this.bodies) {
      const isSel = b.id === this.selectedId;
      const row = document.createElement('div');
      row.className = `flex items-center justify-between gap-2 px-2 py-1.5 rounded-md border cursor-pointer transition-colors ${
        isSel ? 'bg-white/[0.08] border-white/25 text-white' : 'bg-black border-white/[0.07] text-zinc-400 hover:border-white/15'
      }`;
      const hexStr = `#${b.color.toString(16).padStart(6, '0')}`;
      const rowLeft = document.createElement('div');
      rowLeft.className = 'flex items-center gap-2 min-w-0';
      const dot = document.createElement('span');
      dot.className = 'w-2 h-2 rounded-full shrink-0';
      dot.style.background = hexStr;
      const nameSpan = document.createElement('span');
      nameSpan.className = 'text-xs font-medium truncate';
      nameSpan.textContent = b.name;
      rowLeft.append(dot, nameSpan);
      const massBadge = document.createElement('span');
      massBadge.className = 'text-[10px] font-mono text-zinc-400 shrink-0';
      massBadge.textContent = `m=${b.mass}`;
      row.append(rowLeft, massBadge);
      row.addEventListener('click', () => {
        this.selectedId = b.id;
        this._syncVisuals();
        helpers.refreshControls();
        helpers.refreshTelemetry();
      });
      chips.appendChild(row);
    }
    listBox.appendChild(chips);
    container.appendChild(listBox);

    // 3. Selected Body Mass & Position Editor
    const sel = this._getSelectedBody();
    if (sel) {
      const selSpec = OBJECT_CATALOG[sel.kind] || OBJECT_CATALOG.planet;
      const editBox = document.createElement('div');
      editBox.className = 'p-2.5 rounded-lg bg-black border border-white/[0.1] space-y-2';

      const header = document.createElement('div');
      header.className = 'flex items-center justify-between';
      const editTitle = document.createElement('span');
      editTitle.className = 'text-xs font-semibold text-white';
      editTitle.textContent = `Edit: ${sel.name}`;
      header.appendChild(editTitle);

      if (this.bodies.length > 1) {
        const delBtn = document.createElement('button');
        delBtn.className = 'text-[10px] font-mono text-rose-400 hover:text-rose-300 px-1.5 py-0.5 rounded border border-rose-500/30';
        delBtn.textContent = 'Remove';
        delBtn.addEventListener('click', () => {
          this.removeBody(sel.id);
          helpers.refreshTelemetry();
        });
        header.appendChild(delBtn);
      }
      editBox.appendChild(header);

      // Selected Mass slider
      const mVal = document.createElement('span');
      mVal.className = 'font-mono text-sky-400 text-[11px]';
      mVal.textContent = `${sel.mass}`;
      const mHead = document.createElement('div');
      mHead.className = 'flex justify-between text-xs';
      mHead.innerHTML = `<span class="text-zinc-400">Adjust Mass</span>`;
      mHead.appendChild(mVal);
      const mSlider = document.createElement('input');
      mSlider.type = 'range';
      mSlider.className = 'w-full studio-slider';
      mSlider.min = selSpec.minMass;
      mSlider.max = Math.max(selSpec.maxMass, sel.mass);
      mSlider.step = selSpec.stepMass;
      mSlider.value = sel.mass;
      mSlider.addEventListener('input', () => {
        sel.mass = parseFloat(mSlider.value);
        mVal.textContent = `${sel.mass}`;
        this._updateBodyMeshScale(sel);
        this._updateCurvatureWell();
        this._recomputeAllAccelerations();
        helpers.refreshTelemetry();
      });
      editBox.append(mHead, mSlider);

      // Selected X / Z position sliders
      const makePosSlider = (axisName, idx) => {
        const wrap = document.createElement('div');
        wrap.className = 'space-y-0.5';
        const row = document.createElement('div');
        row.className = 'flex justify-between text-[11px]';
        const lbl = document.createElement('span');
        lbl.className = 'text-zinc-400';
        lbl.textContent = `Position ${axisName}`;
        const valEl = document.createElement('span');
        valEl.className = 'font-mono text-zinc-200 tabular-nums';
        valEl.textContent = `${sel.pos[idx].toFixed(2)} u`;
        row.append(lbl, valEl);

        const sl = document.createElement('input');
        sl.type = 'range';
        sl.className = 'w-full studio-slider';
        sl.min = -11;
        sl.max = 11;
        sl.step = 0.1;
        sl.value = sel.pos[idx];
        sl.addEventListener('input', () => {
          sel.pos[idx] = parseFloat(sl.value);
          valEl.textContent = `${sel.pos[idx].toFixed(2)} u`;
          sel.trail.clear();
          this._recomputeAllAccelerations();
          this._updateCurvatureWell();
          this._syncVisuals();
          helpers.refreshTelemetry();
        });
        wrap.append(row, sl);
        return wrap;
      };
      editBox.append(makePosSlider('X', 0), makePosSlider('Z', 2));

      // Action buttons: Circularize orbit & Pin/Unpin
      const actRow = document.createElement('div');
      actRow.className = 'grid grid-cols-2 gap-1.5 pt-1';

      const circBtn = document.createElement('button');
      circBtn.className = 'py-1 px-2 rounded border border-white/15 hover:bg-white/[0.06] text-[11px] text-zinc-200';
      circBtn.textContent = 'Circularize Orbit';
      circBtn.addEventListener('click', () => {
        const [vx, vz] = this._computeAutoCircularVelocity(sel.pos[0], sel.pos[2], sel.kind, 1.0);
        sel.vel[0] = vx;
        sel.vel[2] = vz;
        sel.pinned = false;
        this._recomputeAllAccelerations();
        this._syncVisuals();
      });

      const pinBtn = document.createElement('button');
      pinBtn.className = 'py-1 px-2 rounded border border-white/15 hover:bg-white/[0.06] text-[11px] text-zinc-200';
      pinBtn.textContent = sel.pinned ? 'Unpin Body' : 'Pin Position';
      pinBtn.addEventListener('click', () => {
        sel.pinned = !sel.pinned;
        if (sel.pinned) {
          sel.vel[0] = 0;
          sel.vel[2] = 0;
        }
        pinBtn.textContent = sel.pinned ? 'Unpin Body' : 'Pin Position';
      });

      actRow.append(circBtn, pinBtn);
      editBox.appendChild(actRow);
      container.appendChild(editBox);
    }
  },

  syncCustomControls() {
    if (this._customUiHelpers) {
      this._customUiHelpers.refreshControls();
    }
  },

  getTelemetry() {
    const p = this.params;
    const tracked = this._getTrackedOrbiter();
    const center = this.bodies[0];
    if (!tracked || !center) {
      return { metrics: [], charts: [] };
    }

    const dx = tracked === center ? 0 : tracked.pos[0] - center.pos[0];
    const dz = tracked === center ? 0 : tracked.pos[2] - center.pos[2];
    const r = Math.max(0.4, Math.hypot(dx, dz));
    const vx = tracked.vel[0], vz = tracked.vel[2];
    const v2 = vx * vx + vz * vz;
    const v = Math.sqrt(v2);

    const muRef = Math.max(0.1, center.mass);
    const h = tracked === center ? 0 : Math.abs(dx * (vz - center.vel[2]) - dz * (vx - center.vel[0]));
    const muOverC2 = p.relativityOn ? p.relStrength * 0.45 * (muRef / 32.0) : 0;
    const energySpec = tracked === center ? 0 : 0.5 * v2 - muRef / r - (muOverC2 * h * h) / (r * r * r);
    const disc = Math.max(0, 1 + (2 * energySpec * h * h) / (muRef * muRef));
    const ecc = tracked === center ? 0 : Math.sqrt(disc);

    const vEffCurve = [];
    const rMinPlot = Math.max(1.2, r * 0.35);
    const rMaxPlot = Math.max(9.5, p.r0 * 1.3);
    for (let i = 0; i <= 100; i++) {
      const rr = rMinPlot + (i / 100) * (rMaxPlot - rMinPlot);
      const vEff = -muRef / rr + (h * h) / (2 * rr * rr) - (muOverC2 * h * h) / (rr * rr * rr);
      vEffCurve.push([rr, vEff]);
    }

    const rs = 2 * muOverC2;
    const timeDilation = Math.sqrt(Math.max(0.05, 1 - rs / Math.max(rs + 0.05, r) - (v2 * muOverC2) / Math.max(1, muRef)));

    return {
      metrics: [
        { label: `Tracked: ${tracked.name}`, value: `r = ${r.toFixed(2)} u`, color: 'text-sky-400' },
        { label: 'Orbital Speed v', value: `${v.toFixed(2)} u/s`, color: 'text-emerald-400' },
        { label: 'Eccentricity e', value: `${ecc.toFixed(3)}` },
        { label: 'Apsidal Shift Δφ', value: `${this.measuredPrecessionDeg >= 0 ? '+' : ''}${this.measuredPrecessionDeg.toFixed(2)}°/orb`, color: 'text-rose-400' },
        { label: 'Total Bodies', value: `${this.bodies.length} objects`, color: 'text-amber-400' },
        { label: 'Time Rate dτ/dt', value: `${timeDilation.toFixed(4)}` },
      ],
      charts: [
        {
          title: `Radial Distance r(t) — ${tracked.name}`,
          xLabel: 'Coordinate Time t (s)',
          height: 155,
          yMin: 0,
          series: [
            { label: 'r(t)', color: '#38BDF8', data: this.rHistory, lineWidth: 2 },
          ],
        },
        {
          title: 'Effective Potential V_eff(r)',
          xLabel: 'Radius r (u)',
          height: 165,
          series: [
            { label: 'V_eff(r)', color: '#F59E0B', data: vEffCurve, lineWidth: 2 },
            { label: 'Energy ε', color: '#34D399', dashed: true, data: [[rMinPlot, energySpec], [rMaxPlot, energySpec]], lineWidth: 1.4 },
          ],
          markers: [{ x: r, y: energySpec, color: '#F43F5E' }],
        },
      ],
    };
  },

  dispose() {
    this._clearAllBodies();
    if (this.root) {
      this.scene.remove(this.root);
      disposeObject3D(this.root);
    }
  },
};
