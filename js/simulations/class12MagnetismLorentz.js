import * as THREE from 'three';
import { Trail3D, VectorArrow3D, createStudioGrid } from '../core/threeHelpers.js';
import { borisPush } from '../utils/emSolvers.js';

export const class12MagnetismLorentzModule = {
  id: 'class12-magnetism-lorentz',
  title: 'Moving Charges & Boris Lorentz Helix',
  category: 'Electrodynamics',
  tags: ['Class 12', 'Ch 4', 'Boris Pusher', 'Lorentz Force', 'Helix', 'Cycloid', 'Velocity Selector'],
  integratorLabel: 'Symplectic Boris Pusher',
  description:
    'Three.js 3D particle accelerator powered by the symplectic Boris Pusher: launch charged particles into uniform B and perpendicular E fields to trace exact circles, helices (r = mv sin θ / qB), and E×B cycloid drifts with zero energy spiral drift.',
  physicalIntuition:
    'Unlike standard RK4, the Boris Pusher rotates velocity orthogonally to B so kinetic energy stays strictly conserved over thousands of turns in pure magnetic fields. Turning on perpendicular E adds steady E×B drift velocity v = E/B.',
  derivationSummary:
    'Advances position/velocity with borisPush(pos, vel, q/m, E, B, dt). In pure B, radius r = mv⊥/(qB) and pitch p = 2πmv∥/(qB).',
  equations: [
    {
      name: 'Lorentz Force, Helical Radius & Pitch',
      latex: String.raw`\vec{F} = q(\vec{E} + \vec{v}\times\vec{B}), \qquad r = \frac{mv\sin\theta}{qB}, \qquad p = \frac{2\pi mv\cos\theta}{qB}`,
      legend: [
        { symbol: 'v_d = E/B', meaning: 'Velocity selector / E×B drift speed', units: 'm/s' },
      ],
    },
  ],
  parameters: [
    { key: 'fieldB', label: 'Magnetic Field B_y', type: 'range', default: 1.4, min: 0.3, max: 3.5, step: 0.1, unit: 'T' },
    { key: 'fieldE', label: 'Electric Field E_z', type: 'range', default: 0.0, min: -1.5, max: 1.5, step: 0.1, unit: 'V/m' },
    { key: 'pitchDeg', label: 'Launch Pitch θ', type: 'range', default: 72, min: 20, max: 90, step: 2, unit: '°', onChangeReset: true },
    { key: 'qOverM', label: 'Charge-to-Mass q/m', type: 'range', default: 1.5, min: -3.0, max: 3.0, step: 0.25, unit: 'C/kg', onChangeReset: true },
  ],
  presets: [
    { name: 'Pure Magnetic Helix', values: { fieldB: 1.5, fieldE: 0, pitchDeg: 72, qOverM: 1.5 } },
    { name: 'Closed Circle (90°)', values: { fieldB: 1.8, fieldE: 0, pitchDeg: 90, qOverM: 1.5 } },
    { name: 'E×B Cycloid Drift', values: { fieldB: 1.5, fieldE: 0.9, pitchDeg: 90, qOverM: 1.5 } },
    { name: 'Antimatter Reverse Curve', values: { fieldB: 1.5, fieldE: 0, pitchDeg: 70, qOverM: -1.5 } },
  ],
  cameraDefaults: { iso: { pos: [7, 6, 9], target: [0, 1.8, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    simRoot.add(createStudioGrid(14, 14));
    simRoot.add(new THREE.AmbientLight(0xffffff, 0.55));
    const key = new THREE.DirectionalLight(0xffffff, 1.2); key.position.set(6, 10, 6); simRoot.add(key);

    this.particle = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 18, 18),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.8 }),
    );
    simRoot.add(this.particle);
    this.trail = new Trail3D(450, 0x38bdf8);
    simRoot.add(this.trail.line);

    // Uniform 3D B-field reference grid arrows
    this.bArrows = [];
    for (const gx of [-3.5, 0, 3.5]) {
      for (const gz of [-3.5, 3.5]) {
        const a = new VectorArrow3D(0x22d3ee, { shaftRadius: 0.032, headRadius: 0.095 });
        simRoot.add(a.group);
        this.bArrows.push({ a, x: gx, z: gz });
      }
    }
    this.eArrow = new VectorArrow3D(0xf43f5e, { shaftRadius: 0.045, headRadius: 0.13 });
    this.velArrow = new VectorArrow3D(0x34d399, { shaftRadius: 0.04, headRadius: 0.11 });
    simRoot.add(this.eArrow.group, this.velArrow.group);
    this.reset();
  },

  reset() {
    this.pos = [0, 0.2, 0];
    const rad = ((Number(this.params.pitchDeg) || 72) * Math.PI) / 180;
    const v0 = 3.2;
    this.vel = [v0 * Math.sin(rad), v0 * Math.cos(rad), 0];
    this.initKE = 0.5 * v0 * v0;
    this.trail?.clear();
    this.particle.position.set(0, 0.2, 0);
  },

  step(dt) {
    const cDt = Math.min(dt, 0.05);
    const sub = 0.005;
    const n = Math.max(1, Math.ceil(cDt / sub));
    const h = cDt / n;
    const B = [0, Number(this.params.fieldB) || 1.4, 0];
    const E = [0, 0, Number(this.params.fieldE) || 0];
    const qm = Number(this.params.qOverM) || 1.5;

    for (let i = 0; i < n; i++) {
      const out = borisPush(this.pos, this.vel, qm, E, B, h);
      this.pos = out.pos;
      this.vel = out.vel;
    }
    if (Math.hypot(this.pos[0], this.pos[2]) > 9 || this.pos[1] > 8 || this.pos[1] < -2) {
      this.reset();
      return;
    }
    this.particle.position.set(this.pos[0], this.pos[1], this.pos[2]);
    this.particle.material.color.setHex(qm >= 0 ? 0xfbbf24 : 0xf43f5e);
    this.trail.push(this.particle.position);
    this.velArrow.setVector(this.particle.position, new THREE.Vector3(this.vel[0] * 0.45, this.vel[1] * 0.45, this.vel[2] * 0.45));
    this.bArrows.forEach(({ a, x, z }) => {
      a.setVector(new THREE.Vector3(x, 0.2, z), new THREE.Vector3(0, B[1] * 1.45, 0));
    });
    this.eArrow.group.visible = Math.abs(E[2]) > 0.05;
    this.eArrow.setVector(new THREE.Vector3(0, 1.5, -3.5), new THREE.Vector3(0, 0, E[2] * 2.2));
  },

  getTelemetry() {
    const v = Math.hypot(this.vel[0], this.vel[1], this.vel[2]);
    const ke = 0.5 * v * v;
    const driftPct = Math.abs(ke - this.initKE) / Math.max(1e-6, this.initKE) * 100;
    return {
      metrics: [
        { label: 'Speed |v|', value: `${v.toFixed(2)} m/s`, color: 'text-emerald-400' },
        { label: 'KE Drift (Boris)', value: `${driftPct.toExponential(1)}%`, color: 'text-sky-400' },
        { label: 'Field B_y', value: `${Number(this.params.fieldB).toFixed(1)} T`, color: 'text-cyan-400' },
        { label: 'Selector E/B', value: `${(Number(this.params.fieldE) / Math.max(0.1, Number(this.params.fieldB))).toFixed(2)} m/s`, color: 'text-amber-400' },
      ],
      charts: [],
    };
  },

  dispose() {},
};
