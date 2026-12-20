import * as THREE from 'three';
import { rk4Step, substepLoop } from '../core/integrators.js';
import { VectorArrow3D, Trail3D, createStudioGrid, disposeObject3D } from '../core/threeHelpers.js';

export const classicalCoriolisFoucaultModule = {
  id: 'classical-coriolis-foucault',
  title: 'Foucault Pendulum & Coriolis Frame',
  category: 'Classical Mechanics',
  tags: ['Classic Experiments'],
  integratorLabel: 'RK4 Non-Inertial Dynamics',
  interactionHint: 'Click the turntable or floor to re-launch from that direction',
  description:
    'UG/PG Non-Inertial Reference Frames: observe Earth’s rotation via the precession of a 3D Foucault Pendulum at latitude λ, or launch a puck across a spinning turntable to compare inertial straight-line motion with rotating-frame Coriolis & centrifugal forces.',
  physicalIntuition:
    'In a frame rotating at angular velocity Ω, Newton’s second law acquires two fictitious inertial forces: the outward centrifugal force -m Ω × (Ω × r) and the velocity-dependent Coriolis force -2m (Ω × v). On a Foucault pendulum, the horizontal Coriolis component rotates the swing plane at rate -Ω sinλ.',
  derivationSummary:
    'Transforming acceleration between inertial and rotating frames gives a_rot = a_inert - 2(Ω × v) - Ω × (Ω × r). We integrate the rotating-frame state [x, z, vx, vz] with RK4 and display both Coriolis and centrifugal vector arrows.',
  equations: [
    {
      name: 'Non-Inertial Equation of Motion',
      latex: String.raw`m\frac{d^2\vec{r}}{dt^2}\bigg|_{\text{rot}} = \vec{F}_{\text{real}} - 2m(\vec{\Omega} \times \vec{v}_{\text{rot}}) - m\,\vec{\Omega} \times (\vec{\Omega} \times \vec{r})`,
      legend: [
        { symbol: String.raw`\vec{\Omega}`, meaning: 'Frame angular velocity (Ω sinλ vertical)', units: 'rad/s' },
        { symbol: String.raw`-2m(\vec{\Omega}\times\vec{v})`, meaning: 'Coriolis fictitious force', units: 'N' },
        { symbol: String.raw`-m\vec{\Omega}\times(\vec{\Omega}\times\vec{r})`, meaning: 'Centrifugal fictitious force', units: 'N' },
      ],
    },
    {
      name: 'Foucault Precession Rate & Period',
      latex: String.raw`\Omega_{\text{prec}} = -\Omega_\oplus \sin\lambda, \qquad T_{\text{Foucault}} = \frac{2\pi}{\Omega_\oplus |\sin\lambda|}`,
      legend: [
        { symbol: String.raw`\lambda`, meaning: 'Geographic latitude (-90° to +90°)', units: '°' },
        { symbol: String.raw`\Omega_{\text{prec}}`, meaning: 'Swing-plane precession rate', units: 'rad/s' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Experiment Mode',
      type: 'select',
      default: 'foucault',
      options: [
        { value: 'foucault', label: 'Foucault Pendulum (Latitude λ)' },
        { value: 'turntable', label: 'Coriolis Turntable Puck' },
      ],
      onChangeReset: true,
    },
    { key: 'omega', label: 'Rotation Speed Ω', type: 'range', min: -1.5, max: 1.5, step: 0.05, default: 0.45, unit: 'rad/s' },
    { key: 'latitudeDeg', label: 'Latitude λ', type: 'range', min: -90, max: 90, step: 5, default: 45, unit: '°', group: 'foucault' },
    { key: 'pendLen', label: 'Pendulum Length L', type: 'range', min: 3.0, max: 8.0, step: 0.2, default: 6.0, unit: 'm', group: 'foucault' },
    { key: 'amp0', label: 'Initial Amplitude', type: 'range', min: 1.0, max: 3.5, step: 0.1, default: 2.6, unit: 'm', group: 'foucault', onChangeReset: true },
    { key: 'launchSpeed', label: 'Puck Launch Speed v₀', type: 'range', min: 1.5, max: 6.5, step: 0.2, default: 3.8, unit: 'm/s', group: 'turntable', onChangeReset: true },
    { key: 'showVectors', label: 'Show Coriolis & Centrifugal', type: 'toggle', default: true },
  ],
  presets: [
    { name: 'Paris Foucault (λ = 49° N)', values: { mode: 'foucault', omega: 0.45, latitudeDeg: 49, pendLen: 6.0, amp0: 2.6 } },
    { name: 'North Pole Max Precession (λ = 90°)', values: { mode: 'foucault', omega: 0.55, latitudeDeg: 90, pendLen: 6.0, amp0: 2.6 } },
    { name: 'Equator Zero Precession (λ = 0°)', values: { mode: 'foucault', omega: 0.55, latitudeDeg: 0, pendLen: 6.0, amp0: 2.6 } },
    { name: 'Coriolis Puck Deflection', values: { mode: 'turntable', omega: 0.85, launchSpeed: 3.6 } },
  ],
  cameraDefaults: {
    iso: { pos: [7.5, 7.2, 8.5], target: [0, 1.2, 0] },
    top: { pos: [0, 15, 0.01], target: [0, 0, 0] },
    front: { pos: [0, 3.0, 12], target: [0, 1.2, 0] },
    side: { pos: [12, 3.0, 0], target: [0, 1.2, 0] },
  },

  init(scene, context) {
    this.scene = scene;
    this.context = context;
    this.params = context.params;

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.grid = createStudioGrid(20, 20);
    this.root.add(this.grid);

    // Rotating Turntable / Floor Disc
    this.discGroup = new THREE.Group();
    this.discMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(5.2, 5.2, 0.14, 48),
      new THREE.MeshStandardMaterial({ color: 0x111113, roughness: 0.7, metalness: 0.2 })
    );
    this.discMesh.position.y = -0.07;
    const rimRing = new THREE.Mesh(
      new THREE.RingGeometry(5.12, 5.22, 64),
      new THREE.MeshBasicMaterial({ color: 0x3f3f46, side: THREE.DoubleSide })
    );
    rimRing.rotation.x = -Math.PI / 2;
    rimRing.position.y = 0.01;

    // Crosshairs on floor
    const crossMat = new THREE.LineBasicMaterial({ color: 0x27272a });
    const crossGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-5.1, 0.02, 0), new THREE.Vector3(5.1, 0.02, 0),
      new THREE.Vector3(0, 0.02, -5.1), new THREE.Vector3(0, 0.02, 5.1),
    ]);
    const cross = new THREE.LineSegments(crossGeo, crossMat);
    this.discGroup.add(this.discMesh, rimRing, cross);
    this.root.add(this.discGroup);

    // Foucault Pendulum Assembly
    this.foucaultGroup = new THREE.Group();
    this.pivotY = 6.5;
    const cableGeo = new THREE.CylinderGeometry(0.025, 0.025, 1, 8);
    cableGeo.translate(0, -0.5, 0);
    this.cable = new THREE.Mesh(cableGeo, new THREE.MeshBasicMaterial({ color: 0xa1a1aa }));
    this.bob = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 24, 24),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.65, roughness: 0.2 })
    );
    this.foucaultGroup.add(this.cable, this.bob);
    this.root.add(this.foucaultGroup);

    // Turntable Puck
    this.puck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.16, 24),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 0.55, roughness: 0.25 })
    );
    this.root.add(this.puck);

    // Trails & Fictitious Force Vectors
    this.trail = new Trail3D(900, 0x38bdf8, 0.9);
    this.root.add(this.trail.line);
    this.coriolisArrow = new VectorArrow3D(0xf43f5e);
    this.centrifArrow = new VectorArrow3D(0xfbbf24);
    this.root.add(this.coriolisArrow.group, this.centrifArrow.group);

    this.scratch = new Float64Array(24);
    this.reset();
  },

  reset() {
    const p = this.params;
    this.simTime = 0;
    this.trail.clear();
    this.history = [];

    const isFoucault = p.mode === 'foucault';
    this.foucaultGroup.visible = isFoucault;
    this.puck.visible = !isFoucault;

    if (isFoucault) {
      this.state = new Float64Array([p.amp0, 0, 0, 0]); // [x, z, vx, vz]
      this.trail.setColor(0x38bdf8);
    } else {
      this.state = new Float64Array([0, 0, p.launchSpeed, 0]); // launched radially from origin along +X
      this.trail.setColor(0xf43f5e);
    }
    this._syncVisuals();
    this._recordTelemetry();
  },

  onCanvasClick(raycaster) {
    const hits = raycaster.intersectObject(this.discMesh, false);
    if (hits.length > 0) {
      const pt = hits[0].point;
      this.trail.clear();
      if (this.params.mode === 'foucault') {
        const len = Math.hypot(pt.x, pt.z) || 1;
        const r = Math.min(3.4, Math.max(0.8, len));
        this.state = new Float64Array([(pt.x / len) * r, (pt.z / len) * r, 0, 0]);
      } else {
        // Launch puck from clicked point toward center
        const len = Math.hypot(pt.x, pt.z) || 1;
        const vx = -(pt.x / len) * this.params.launchSpeed;
        const vz = -(pt.z / len) * this.params.launchSpeed;
        this.state = new Float64Array([pt.x, pt.z, vx, vz]);
      }
    }
  },

  _effectiveOmegaY() {
    const p = this.params;
    if (p.mode === 'foucault') {
      return p.omega * Math.sin((p.latitudeDeg * Math.PI) / 180);
    }
    return p.omega;
  },

  _derivs(y, _t, out) {
    const p = this.params;
    const x = y[0], z = y[1], vx = y[2], vz = y[3];
    const om = this._effectiveOmegaY(); // rotation around +Y vertical axis: Omega = (0, om, 0)

    // -2 (Omega x v): Omega x v = (om*vz, 0, -om*vx) => -2(Omega x v) = (-2*om*vz, 0, 2*om*vx)
    // Wait! Check right-hand rule:
    // i(0*vz - om*0) + j(...) + k(0*vx - om*0)
    // Let's compute (0, om, 0) x (vx, 0, vz):
    // x-comp: om * vz - 0 = +om * vz
    // z-comp: 0*vx - om*vx = -om * vx
    // So -2 (Omega x v) = (-2*om*vz, 0, +2*om*vx)
    // And -Omega x (Omega x r): Omega x r = (om*z, 0, -om*x)
    // Omega x (Omega x r) = (om*(-om*x), 0, -om*(om*z)) = (-om^2 x, 0, -om^2 z)
    // So centrifugal = +om^2 (x, 0, z)
    const corX = -2 * om * vz;
    const corZ = 2 * om * vx;
    const centX = om * om * x;
    const centZ = om * om * z;

    let realAx = 0, realAz = 0;
    if (p.mode === 'foucault') {
      const w02 = 9.81 / p.pendLen;
      realAx = -w02 * x;
      realAz = -w02 * z;
    }

    out[0] = vx;
    out[1] = vz;
    out[2] = realAx + corX + centX;
    out[3] = realAz + corZ + centZ;
  },

  step(dt) {
    const clampedDt = Math.min(dt, 0.05);
    substepLoop(clampedDt, 0.0025, (subDt) => {
      this.state = rk4Step(this.state, this.simTime, subDt, (y, t, out) => this._derivs(y, t, out), this.scratch);
      this.simTime += subDt;

      if (this.params.mode === 'turntable') {
        const r = Math.hypot(this.state[0], this.state[1]);
        if (r > 5.0) {
          // Auto-relaunch from center when puck slides off turntable edge
          this.trail.clear();
          this.state = new Float64Array([0, 0, this.params.launchSpeed, 0]);
        }
      }
    });

    this._syncVisuals();
    this._recordTelemetry();
  },

  _syncVisuals() {
    const p = this.params;
    const [x, z, vx, vz] = this.state;
    const om = this._effectiveOmegaY();

    if (p.mode === 'foucault') {
      const L = p.pendLen;
      this.pivotY = L + 0.5;
      const dy = Math.sqrt(Math.max(0.25, L * L - x * x - z * z));
      const by = this.pivotY - dy;

      this.bob.position.set(x, by, z);
      this.cable.position.set(0, this.pivotY, 0);
      const dir = new THREE.Vector3(x, by - this.pivotY, z);
      const len = dir.length();
      this.cable.scale.set(1, len, 1);
      this.cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.normalize());
      this.trail.push(x, 0.04, z);
    } else {
      this.puck.position.set(x, 0.09, z);
      this.trail.push(x, 0.1, z);
    }

    const showVec = Boolean(p.showVectors);
    this.coriolisArrow.setVisible(showVec);
    this.centrifArrow.setVisible(showVec);

    if (showVec) {
      const origin = p.mode === 'foucault' ? this.bob.position : this.puck.position;
      this.coriolisArrow.setVector(origin, new THREE.Vector3(-2 * om * vz, 0, 2 * om * vx), 0.45, 3.2);
      this.centrifArrow.setVector(origin, new THREE.Vector3(om * om * x, 0, om * om * z), 0.45, 3.2);
    }
  },

  _recordTelemetry() {
    const [x, z] = this.state;
    const angleDeg = (Math.atan2(z, x) * 180) / Math.PI;
    this.history.push({ t: this.simTime, x, z, angleDeg });
    if (this.history.length > 260) this.history.shift();
  },

  getTelemetry() {
    const p = this.params;
    const [x, z, vx, vz] = this.state;
    const om = this._effectiveOmegaY();
    const corMag = 2 * Math.abs(om) * Math.hypot(vx, vz);
    const centMag = om * om * Math.hypot(x, z);
    const precPeriod = Math.abs(om) > 1e-4 ? (2 * Math.PI) / Math.abs(om) : Infinity;

    return {
      metrics: [
        { label: 'Effective Ω_vert', value: `${om.toFixed(3)} rad/s`, color: 'text-sky-400' },
        { label: 'Precession Period', value: Number.isFinite(precPeriod) ? `${precPeriod.toFixed(1)} s` : '∞ (Equator)', color: 'text-amber-400' },
        { label: 'Coriolis Accel |a_c|', value: `${corMag.toFixed(2)} m/s²`, color: 'text-rose-400' },
        { label: 'Centrifugal |a_cf|', value: `${centMag.toFixed(2)} m/s²`, color: 'text-amber-400' },
        { label: 'Position (x, z)', value: `${x.toFixed(2)}, ${z.toFixed(2)} m` },
        { label: 'Speed |v_rot|', value: `${Math.hypot(vx, vz).toFixed(2)} m/s` },
      ],
      charts: [
        {
          title: 'Rotating-Frame Trajectory (x, z)',
          xLabel: 'x (m)',
          height: 190,
          series: [
            { label: 'Path (x,z)', color: p.mode === 'foucault' ? '#38BDF8' : '#F43F5E', data: this.history.map((d) => [d.x, d.z]), lineWidth: 1.75 },
          ],
          markers: [{ x, y: z, color: '#FBBF24' }],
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
