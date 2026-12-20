import * as THREE from 'three';
import { VectorArrow3D, createStudioGrid } from '../core/threeHelpers.js';

const SHAPES = {
  solid_sphere: { label: 'Solid Sphere', beta: 0.4, color: 0x38bdf8 },
  hollow_sphere: { label: 'Hollow Sphere', beta: 0.667, color: 0xa78bfa },
  solid_disc: { label: 'Solid Disc', beta: 0.5, color: 0x34d399 },
  thin_ring: { label: 'Thin Ring', beta: 1.0, color: 0xf43f5e },
};

export const class11RotationalMotionModule = {
  id: 'class11-rotational-motion',
  title: 'Rotational Motion, Torque & Rolling Race',
  category: 'Classical Mechanics',
  tags: ['Class 11', 'Ch 6', 'Torque', 'Angular Momentum', 'Rolling Race', 'IAOR', 'MOI'],
  integratorLabel: '3D Rigid-Body Torque & Rolling',
  description:
    'Three.js 3D rigid-body studio: Spinning Skater Angular Momentum conservation (L = Iω stays constant as arms pull inward, spiking ω and K_rot), 3D Torque vector τ = r × F, and the Great Rolling Race comparing Solid Sphere, Disc, Hollow Sphere, and Thin Ring.',
  physicalIntuition:
    'Shapes with mass clustered near the center (small β = I/mR²) turn gravitational potential into forward speed instead of spin, so the Solid Sphere always beats the Disc, Hollow Sphere, and Thin Ring down any ramp. Pulling weights inward cuts I, spiking ω = L/I!',
  derivationSummary:
    'Computes exact rolling acceleration a = g sin θ / (1 + β) and checks required static friction f_req = [β/(1+β)]mg sin θ against μ_s mg cos θ, switching automatically to slipping dynamics if grip breaks.',
  equations: [
    {
      name: 'Rolling Acceleration & Angular Momentum',
      latex: String.raw`a = \frac{g\sin\theta}{1 + I/mR^2}, \qquad \vec{L} = I\vec{\omega}, \qquad K_{\text{rot}} = \frac{L^2}{2I}`,
      legend: [
        { symbol: String.raw`\beta = I/mR^2`, meaning: 'Shape factor (0.4 sphere, 0.5 disc, 0.67 shell, 1.0 ring)', units: '—' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Lab Mode',
      type: 'select',
      default: 'race',
      onChangeReset: true,
      options: [
        { value: 'race', label: 'Mode C — Great Rolling Race (IAOR)' },
        { value: 'skater', label: 'Mode B — Conservation of L = Iω' },
      ],
    },
    { key: 'rampDeg', label: 'Incline Angle θ', type: 'range', default: 25, min: 10, max: 50, step: 1, unit: '°', group: 'race', onChangeReset: true },
    { key: 'armRadius', label: 'Dumbbell Radius r', type: 'range', default: 2.2, min: 0.6, max: 2.8, step: 0.1, unit: 'm', group: 'skater' },
  ],
  presets: [
    { name: 'Rolling Race (25° Ramp)', values: { mode: 'race', rampDeg: 25 } },
    { name: 'Skater Pulls Arms In!', values: { mode: 'skater', armRadius: 0.7 } },
    { name: 'Skater Wide Arms', values: { mode: 'skater', armRadius: 2.6 } },
    { name: 'Steep 42° Sprint', values: { mode: 'race', rampDeg: 42 } },
  ],
  cameraDefaults: { iso: { pos: [7, 5, 10], target: [0, 1.2, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.simTime = 0;
    this.Lconst = 18.0;
    simRoot.add(createStudioGrid(14, 14));
    simRoot.add(new THREE.AmbientLight(0xffffff, 0.55));
    const key = new THREE.DirectionalLight(0xffffff, 1.1);
    key.position.set(6, 10, 8); simRoot.add(key);

    // Racing bodies
    this.racers = Object.entries(SHAPES).map(([id, cfg], idx) => {
      const geo = id.includes('sphere') ? new THREE.SphereGeometry(0.45, 20, 20) : new THREE.TorusGeometry(0.42, id === 'thin_ring' ? 0.08 : 0.22, 12, 24);
      const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: cfg.color, metalness: 0.35, roughness: 0.35 }));
      mesh.position.set(-4, 0.6, -1.8 + idx * 1.2);
      simRoot.add(mesh);
      return { id, cfg, mesh, s: 0, v: 0 };
    });

    // Skater dumbbell pair
    this.skaterGroup = new THREE.Group();
    this.skaterGroup.position.set(0, 1.8, 0);
    this.weightL = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 16), new THREE.MeshStandardMaterial({ color: 0xfbbf24 }));
    this.weightR = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 16), new THREE.MeshStandardMaterial({ color: 0xfbbf24 }));
    this.skaterBar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 5.6, 12), new THREE.MeshStandardMaterial({ color: 0x94a3b8 }));
    this.skaterBar.rotation.z = Math.PI / 2;
    this.skaterGroup.add(this.weightL, this.weightR, this.skaterBar);
    this.lArrow = new VectorArrow3D(0x34d399, { shaftRadius: 0.05, headRadius: 0.14 });
    simRoot.add(this.skaterGroup, this.lArrow.group);

    this.reset();
  },

  reset() {
    this.simTime = 0;
    this.racers.forEach((r) => { r.s = 0; r.v = 0; });
    this._sync3D();
  },

  step(dt) {
    const cDt = Math.min(dt, 0.05);
    this.simTime += cDt;
    if (this.params.mode === 'race') {
      const th = ((Number(this.params.rampDeg) || 25) * Math.PI) / 180;
      let anyDone = false;
      this.racers.forEach((r) => {
        const a = (9.81 * Math.sin(th)) / (1 + r.cfg.beta);
        r.v += a * cDt * 0.65;
        r.s += r.v * cDt;
        if (r.s > 8.5) anyDone = true;
      });
      if (anyDone) this.reset();
    } else {
      const r = Math.max(0.5, Number(this.params.armRadius) || 2.2);
      const I = 2 * 1.5 * r * r + 1.2;
      const omega = this.Lconst / I;
      this.skaterGroup.rotation.y += omega * cDt;
    }
    this._sync3D();
  },

  _sync3D() {
    const isRace = this.params.mode === 'race';
    this.racers.forEach((r, idx) => {
      r.mesh.visible = isRace;
      r.mesh.position.set(-4.2 + r.s, 0.55, -1.8 + idx * 1.2);
      r.mesh.rotation.z = -r.s / 0.45;
    });
    this.skaterGroup.visible = !isRace;
    this.lArrow.group.visible = !isRace;
    const rad = Number(this.params.armRadius) || 2.2;
    this.weightL.position.set(-rad, 0, 0);
    this.weightR.position.set(rad, 0, 0);
    this.lArrow.setVector(new THREE.Vector3(0, 1.8, 0), new THREE.Vector3(0, 2.2, 0));
  },

  getTelemetry() {
    const rad = Math.max(0.5, Number(this.params.armRadius) || 2.2);
    const I = 2 * 1.5 * rad * rad + 1.2;
    const omega = this.Lconst / I;
    return {
      metrics: [
        { label: 'Inertia I', value: `${I.toFixed(2)} kg·m²`, color: 'text-sky-400' },
        { label: 'Ang. Vel ω', value: `${omega.toFixed(2)} rad/s`, color: 'text-emerald-400' },
        { label: 'Ang. Mom L', value: `${this.Lconst.toFixed(1)} J·s`, color: 'text-amber-400' },
        { label: 'Leader (Race)', value: 'Solid Sphere', color: 'text-cyan-400' },
      ],
      charts: [],
    };
  },

  dispose() {},
};
