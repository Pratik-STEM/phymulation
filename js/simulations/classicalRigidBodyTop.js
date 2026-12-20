import * as THREE from 'three';
import { rk4Step, substepLoop } from '../core/integrators.js';
import { VectorArrow3D, Trail3D, createStudioGrid, disposeObject3D } from '../core/threeHelpers.js';

export const classicalRigidBodyTopModule = {
  id: 'classical-rigid-body-top',
  title: 'Rigid Body: Lagrange Top & Dzhanibekov',
  category: 'Classical Mechanics',
  integratorLabel: 'RK4 Quaternion + Euler Eqns',
  interactionHint: 'Click the spinning body to apply a lateral perturbation',
  description:
    'PG/UG Rigid Body Dynamics using exact quaternion kinematics and Euler’s rotational equations: explore precession and nutation in a heavy symmetric Lagrange top, or the torque-free Intermediate Axis (Dzhanibekov) instability.',
  physicalIntuition:
    'In a heavy spinning top, gravity exerts a horizontal torque perpendicular to spin angular momentum L, steering L into steady precession rather than letting the top fall—modulated by nutation in tilt θ. In torque-free asymmetric rotation (I₁ < I₂ < I₃), rotation about the intermediate axis I₂ is exponentially unstable, causing periodic 180° flips while L stays fixed in space.',
  derivationSummary:
    'We integrate the singularity-free 7D state [q_w, q_x, q_y, q_z, ω₁, ω₂, ω₃] via RK4, solving I dω/dt + ω × (Iω) = τ_body alongside q̇ = ½ q ⊗ (0, ω). Both total energy E and space-frame angular momentum L are monitored live.',
  equations: [
    {
      name: "Euler's Principal-Axis Equations",
      latex: String.raw`I_1 \dot{\omega}_1 - (I_2 - I_3)\omega_2\omega_3 = \tau_1, \quad I_2 \dot{\omega}_2 - (I_3 - I_1)\omega_3\omega_1 = \tau_2, \quad I_3 \dot{\omega}_3 - (I_1 - I_2)\omega_1\omega_2 = \tau_3`,
      legend: [
        { symbol: 'I_1, I_2, I_3', meaning: 'Principal moments of inertia', units: 'kg·m²' },
        { symbol: String.raw`\vec{\omega}`, meaning: 'Body-frame angular velocity vector', units: 'rad/s' },
        { symbol: String.raw`\vec{\tau}`, meaning: 'External torque in body frame', units: 'N·m' },
      ],
    },
    {
      name: 'Lagrange Top Precession Rate',
      latex: String.raw`\Omega_p \approx \frac{M g l}{I_3 \omega_3} \quad (\text{fast spin } I_3\omega_3^2 \gg 4 M g l I_1)`,
      legend: [
        { symbol: String.raw`\Omega_p`, meaning: 'Steady azimuthal precession rate', units: 'rad/s' },
        { symbol: 'M g l', meaning: 'Gravitational torque scale', units: 'N·m' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Rigid Body System',
      type: 'select',
      default: 'lagrange_top',
      options: [
        { value: 'lagrange_top', label: 'Heavy Symmetric Top (Precession & Nutation)' },
        { value: 'dzhanibekov', label: 'Torque-Free Asymmetric (Dzhanibekov Flip)' },
      ],
      onChangeReset: true,
    },
    { key: 'spinRate', label: 'Initial Spin ω_spin', type: 'range', min: 4, max: 32, step: 1, default: 18, unit: 'rad/s', onChangeReset: true },
    { key: 'tiltDeg', label: 'Initial Tilt θ₀', type: 'range', min: 5, max: 65, step: 1, default: 28, unit: '°', group: 'lagrange_top', onChangeReset: true },
    { key: 'precessInit', label: 'Initial Precession φ̇₀', type: 'range', min: -3.0, max: 5.0, step: 0.2, default: 0.0, unit: 'rad/s', group: 'lagrange_top', onChangeReset: true },
    { key: 'gravityTorque', label: 'Gravity Scale Mgl', type: 'range', min: 2.0, max: 20.0, step: 0.5, default: 10.0, unit: 'N·m', group: 'lagrange_top' },
    { key: 'perturb', label: 'Axis Perturbation ε', type: 'range', min: 0.02, max: 0.8, step: 0.02, default: 0.14, unit: 'rad/s', group: 'dzhanibekov', onChangeReset: true },
    { key: 'showVectors', label: 'Show L & ω Vectors', type: 'toggle', default: true },
    { key: 'showTrail', label: 'Show Tip Locus Trail', type: 'toggle', default: true },
  ],
  presets: [
    { name: 'Cuspidal Nutation + Precession', values: { mode: 'lagrange_top', spinRate: 18, tiltDeg: 28, precessInit: 0.0, gravityTorque: 10.0 } },
    { name: 'Smooth Steady Precession', values: { mode: 'lagrange_top', spinRate: 24, tiltDeg: 26, precessInit: 1.4, gravityTorque: 10.0 } },
    { name: 'Dzhanibekov Intermediate Axis Flip', values: { mode: 'dzhanibekov', spinRate: 14, perturb: 0.16 } },
  ],
  cameraDefaults: {
    iso: { pos: [5.5, 4.8, 6.2], target: [0, 1.5, 0] },
    top: { pos: [0, 9.5, 0.01], target: [0, 1.5, 0] },
    front: { pos: [0, 2.2, 8.0], target: [0, 1.5, 0] },
    side: { pos: [8.0, 2.2, 0], target: [0, 1.5, 0] },
  },

  init(scene, context) {
    this.scene = scene;
    this.context = context;
    this.params = context.params;

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.grid = createStudioGrid(16, 16);
    this.root.add(this.grid);

    // Pedestal for Lagrange Top
    this.pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.45, 0.5, 24),
      new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.6, roughness: 0.3 })
    );
    this.pedestal.position.y = 0.25;
    this.root.add(this.pedestal);

    // Rigid Body Pivot Group
    this.bodyGroup = new THREE.Group();
    this.root.add(this.bodyGroup);

    // Lagrange Top visual assembly (symmetry axis along +Y in body frame)
    this.topVisual = new THREE.Group();
    const spindle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.025, 2.6, 16),
      new THREE.MeshStandardMaterial({ color: 0xe4e4e7, metalness: 0.75, roughness: 0.2 })
    );
    spindle.position.y = 1.3;
    const rotor = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.15, 0.32, 32),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.35, metalness: 0.5, roughness: 0.25 })
    );
    rotor.position.y = 1.6;
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(2.34, 0.34, 0.14),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e })
    );
    stripe.position.y = 1.6;
    const tipDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
    );
    tipDot.position.y = 2.6;
    this.topVisual.add(spindle, rotor, stripe, tipDot);
    this.bodyGroup.add(this.topVisual);

    // Dzhanibekov T-handle visual assembly (principal axes X:I1, Y:I2 intermediate, Z:I3)
    this.tHandleVisual = new THREE.Group();
    const crossbar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 2.8, 18),
      new THREE.MeshStandardMaterial({ color: 0xe4e4e7, metalness: 0.65, roughness: 0.25 })
    );
    crossbar.rotation.z = Math.PI / 2; // along X
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.13, 1.5, 18),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.4, metalness: 0.5 })
    );
    stem.position.y = 0.75; // along +Y (intermediate axis)
    const tipMarker = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 14, 14),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e })
    );
    tipMarker.position.y = 1.55;
    this.tHandleVisual.add(crossbar, stem, tipMarker);
    this.bodyGroup.add(this.tHandleVisual);

    // Angular Momentum L (emerald) & Angular Velocity ω (amber) vectors
    this.LArrow = new VectorArrow3D(0x10b981);
    this.omegaArrow = new VectorArrow3D(0xfbbf24);
    this.root.add(this.LArrow.group, this.omegaArrow.group);

    this.trail = new Trail3D(750, 0xfbbf24, 0.9);
    this.root.add(this.trail.line);

    this.scratch = new Float64Array(48);
    this._quat = new THREE.Quaternion();
    this._vec = new THREE.Vector3();
    this.reset();
  },

  _getInertia() {
    if (this.params.mode === 'lagrange_top') {
      return [1.8, 1.8, 1.2]; // I1 = I2 (X, Z transverse), I3 (Y spin axis)
    }
    // Asymmetric T-handle: I_x (around crossbar) < I_y (stem intermediate) < I_z (out-of-plane)
    return [0.7, 1.6, 2.3];
  },

  reset() {
    const p = this.params;
    this.simTime = 0;
    this.trail.clear();
    this.history = [];

    const isTop = p.mode === 'lagrange_top';
    this.topVisual.visible = isTop;
    this.pedestal.visible = isTop;
    this.tHandleVisual.visible = !isTop;
    this.bodyGroup.position.set(0, isTop ? 0.5 : 2.1, 0);

    if (isTop) {
      const th = (p.tiltDeg * Math.PI) / 180;
      const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -th);
      // Initial body-frame omega: spin along body +Y (index 5), optional precession along space +Y mapped to body
      const precessVec = new THREE.Vector3(0, p.precessInit, 0).applyQuaternion(q.clone().invert());
      this.state = new Float64Array([
        q.w, q.x, q.y, q.z,
        precessVec.x,
        p.spinRate + precessVec.y,
        precessVec.z,
      ]);
    } else {
      // Spin primarily around intermediate axis Y (omega_y = spinRate) with small perturbation
      this.state = new Float64Array([1, 0, 0, 0, p.perturb, p.spinRate, p.perturb * 0.5]);
    }

    this._syncVisuals();
    this._recordTelemetry();
  },

  onCanvasClick() {
    // Apply lateral angular velocity kick
    this.state[4] += 1.6;
    this.state[6] -= 1.2;
  },

  _derivs(y, _t, out) {
    const [qw, qx, qy, qz, wx, wy, wz] = y;
    const [Ix, Iy, Iz] = this._getInertia();

    let tx = 0, ty = 0, tz = 0;
    if (this.params.mode === 'lagrange_top') {
      // Symmetry axis in space frame is q * (0,1,0) * q^-1
      // Gravity torque in space frame = (r_cm) x (0, -Mgl, 0) => transform to body frame
      const q = this._quat.set(qx, qy, qz, qw).normalize();
      const axisSpace = this._vec.set(0, 1, 0).applyQuaternion(q);
      const tauSpace = new THREE.Vector3().crossVectors(axisSpace, new THREE.Vector3(0, -this.params.gravityTorque, 0));
      const tauBody = tauSpace.applyQuaternion(q.clone().invert());
      tx = tauBody.x;
      ty = tauBody.y;
      tz = tauBody.z;
    }

    // Quaternion kinematics: q_dot = 0.5 * q * (0, wx, wy, wz)
    out[0] = 0.5 * (-qx * wx - qy * wy - qz * wz);
    out[1] = 0.5 * (qw * wx + qy * wz - qz * wy);
    out[2] = 0.5 * (qw * wy - qx * wz + qz * wx);
    out[3] = 0.5 * (qw * wz + qx * wy - qy * wx);

    // Euler's rotational equations in body frame
    out[4] = ((Iy - Iz) * wy * wz + tx) / Ix;
    out[5] = ((Iz - Ix) * wz * wx + ty) / Iy;
    out[6] = ((Ix - Iy) * wx * wy + tz) / Iz;
  },

  step(dt) {
    const clampedDt = Math.min(dt, 0.05);
    substepLoop(clampedDt, 0.002, (subDt) => {
      this.state = rk4Step(this.state, this.simTime, subDt, (y, t, out) => this._derivs(y, t, out), this.scratch);
      // Re-normalize unit quaternion to prevent radial drift
      const qNorm = Math.hypot(this.state[0], this.state[1], this.state[2], this.state[3]) || 1;
      this.state[0] /= qNorm;
      this.state[1] /= qNorm;
      this.state[2] /= qNorm;
      this.state[3] /= qNorm;
      this.simTime += subDt;
    });

    this._syncVisuals();
    this._recordTelemetry();
  },

  _syncVisuals() {
    const p = this.params;
    const [qw, qx, qy, qz, wx, wy, wz] = this.state;
    const q = new THREE.Quaternion(qx, qy, qz, qw);
    this.bodyGroup.quaternion.copy(q);

    const tipLocal = p.mode === 'lagrange_top' ? new THREE.Vector3(0, 2.6, 0) : new THREE.Vector3(0, 1.55, 0);
    const tipWorld = tipLocal.applyQuaternion(q).add(this.bodyGroup.position);

    this.trail.line.visible = Boolean(p.showTrail);
    if (p.showTrail) {
      this.trail.push(tipWorld.x, tipWorld.y, tipWorld.z);
    }

    const showVec = Boolean(p.showVectors);
    this.LArrow.setVisible(showVec);
    this.omegaArrow.setVisible(showVec);

    if (showVec) {
      const [Ix, Iy, Iz] = this._getInertia();
      const LSpace = new THREE.Vector3(Ix * wx, Iy * wy, Iz * wz).applyQuaternion(q);
      const wSpace = new THREE.Vector3(wx, wy, wz).applyQuaternion(q);
      this.LArrow.setVector(this.bodyGroup.position, LSpace, 0.14, 3.6);
      this.omegaArrow.setVector(this.bodyGroup.position, wSpace, 0.16, 3.6);
    }
  },

  _recordTelemetry() {
    const [qw, qx, qy, qz, wx, wy, wz] = this.state;
    const q = new THREE.Quaternion(qx, qy, qz, qw);
    const axisY = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
    const tiltDeg = (Math.acos(Math.max(-1, Math.min(1, axisY.y))) * 180) / Math.PI;
    this.history.push({ t: this.simTime, tiltDeg, wx, wy, wz });
    if (this.history.length > 220) this.history.shift();
  },

  getTelemetry() {
    const p = this.params;
    const [qw, qx, qy, qz, wx, wy, wz] = this.state;
    const [Ix, Iy, Iz] = this._getInertia();
    const q = new THREE.Quaternion(qx, qy, qz, qw);
    const axisY = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
    const tiltDeg = (Math.acos(Math.max(-1, Math.min(1, axisY.y))) * 180) / Math.PI;

    const Trot = 0.5 * (Ix * wx * wx + Iy * wy * wy + Iz * wz * wz);
    const Vgrav = p.mode === 'lagrange_top' ? p.gravityTorque * axisY.y : 0;
    const Etot = Trot + Vgrav;
    const Lmag = Math.hypot(Ix * wx, Iy * wy, Iz * wz);

    return {
      metrics: [
        { label: 'Nutation Tilt θ', value: `${tiltDeg.toFixed(1)}°`, color: 'text-sky-400' },
        { label: 'Total Energy E', value: `${Etot.toFixed(2)} J`, color: 'text-emerald-400' },
        { label: 'Angular Mom. |L|', value: `${Lmag.toFixed(2)} kg·m²/s`, color: 'text-amber-400' },
        { label: 'Body Spin ω_y', value: `${wy.toFixed(2)} rad/s` },
        { label: 'Body ω_x / ω_z', value: `${wx.toFixed(1)} / ${wz.toFixed(1)}` },
        { label: 'Rotational KE T', value: `${Trot.toFixed(2)} J` },
      ],
      charts: [
        p.mode === 'lagrange_top'
          ? {
              title: 'Nutation Angle θ(t)',
              xLabel: 'Time t (s)',
              height: 170,
              series: [
                { label: 'Tilt θ (°)', color: '#38BDF8', data: this.history.map((d) => [d.t, d.tiltDeg]), lineWidth: 2 },
              ],
            }
          : {
              title: 'Body-Frame Angular Velocity ω(t) Flips',
              xLabel: 'Time t (s)',
              height: 170,
              series: [
                { label: 'ω_y (interm.)', color: '#F43F5E', data: this.history.map((d) => [d.t, d.wy]), lineWidth: 2 },
                { label: 'ω_x', color: '#38BDF8', data: this.history.map((d) => [d.t, d.wx]), lineWidth: 1.4 },
                { label: 'ω_z', color: '#FBBF24', data: this.history.map((d) => [d.t, d.wz]), lineWidth: 1.4 },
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
