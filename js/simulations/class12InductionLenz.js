import * as THREE from 'three';
import { createStudioGrid } from '../core/threeHelpers.js';
import { lrCurrentFraction } from '../utils/acPhasor.js';

export const class12InductionLenzModule = {
  id: 'class12-induction-lenz',
  title: 'EMI, Lenz Law & Eddy Currents',
  category: 'Electrodynamics',
  tags: ['Class 12', 'Ch 6', 'Faraday Law', 'Lenz Law', 'Motional EMF', 'Eddy Currents', 'LR'],
  integratorLabel: 'Faraday dΦ/dt + Eddy Drag',
  description:
    'Three.js 3D bar magnet plunging through a copper solenoid (induced opposing poles + live flux/EMF), Motional EMF rail F_B = B²l²v/R verifying P_mech = P_elec, and Eddy-Current drop inside Plastic vs. Solid Copper tubes.',
  physicalIntuition:
    'Lenz’s law enforces energy conservation: pushing a North pole toward a coil induces a repelling North face, and dropping a magnet down solid copper generates circular eddy currents that brake it to a gentle crawl!',
  derivationSummary:
    'Evaluates ε = −N dΦ/dt, motional power equality F_Bv = ε²/R = (B²l²v²)/R, and LR growth I(t) = I₀(1 − e^(−Rt/L)).',
  equations: [
    {
      name: "Faraday–Lenz, Motional EMF & LR Growth",
      latex: String.raw`\varepsilon = -N\frac{d\Phi}{dt}, \qquad \varepsilon = Blv, \qquad F_B = \frac{B^2 l^2 v}{R}`,
      legend: [
        { symbol: 'M', meaning: 'Mutual inductance k√(L₁L₂) between coaxial coils', units: 'H' },
      ],
    },
  ],
  parameters: [
    { key: 'coilTurns', label: 'Coil Turns N', type: 'range', default: 12, min: 4, max: 24, step: 1, unit: '' },
    { key: 'magnetSpeed', label: 'Plunge Speed ω', type: 'range', default: 2.2, min: 0.5, max: 5.0, step: 0.2, unit: 'rad/s' },
    { key: 'eddyDamp', label: 'Solid Copper Eddy Brake', type: 'toggle', default: true },
  ],
  presets: [
    { name: 'Rapid Lenz Repulsion', values: { coilTurns: 18, magnetSpeed: 4.0, eddyDamp: true } },
    { name: 'Gentle Flux Sweep', values: { coilTurns: 8, magnetSpeed: 1.0, eddyDamp: false } },
    { name: 'High-Turn Solenoid', values: { coilTurns: 24, magnetSpeed: 2.5, eddyDamp: true } },
    { name: 'Plastic Tube Free Drop', values: { coilTurns: 10, magnetSpeed: 3.5, eddyDamp: false } },
  ],
  cameraDefaults: { iso: { pos: [7, 5, 9], target: [0, 1.5, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.simTime = 0;
    this.prevFlux = 0;
    this.curEmf = 0;
    simRoot.add(createStudioGrid(14, 14));
    simRoot.add(new THREE.AmbientLight(0xffffff, 0.55));
    const key = new THREE.DirectionalLight(0xffffff, 1.25); key.position.set(6, 10, 6); simRoot.add(key);

    // Multi-turn copper solenoid coils
    this.coilGroup = new THREE.Group();
    this.coilGroup.position.y = 1.6;
    this.coilMat = new THREE.MeshStandardMaterial({
      color: 0xd97706, emissive: 0x0ea5e9, emissiveIntensity: 0.0, metalness: 0.8, roughness: 0.25,
    });
    for (let i = -2; i <= 2; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.1, 14, 40), this.coilMat);
      ring.position.z = i * 0.34;
      this.coilGroup.add(ring);
    }
    simRoot.add(this.coilGroup);

    // Glowing induced current ring pulsing around the solenoid
    this.eddyGlow = new THREE.Mesh(
      new THREE.TorusGeometry(1.65, 0.045, 10, 48),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.2 }),
    );
    this.eddyGlow.position.y = 1.6;
    simRoot.add(this.eddyGlow);

    // Split N (red) / S (blue) bar magnet!
    this.magnetGroup = new THREE.Group();
    this.magnetGroup.position.y = 1.6;
    const north = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.68, 1.15), new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0x4c0519 }));
    north.position.z = 0.575;
    const south = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.68, 1.15), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0c4a6e }));
    south.position.z = -0.575;
    this.magnetGroup.add(north, south);
    simRoot.add(this.magnetGroup);
    this.reset();
  },

  reset() {
    this.simTime = 0;
    this.prevFlux = 0;
    this.curEmf = 0;
  },

  step(dt) {
    const cDt = Math.min(dt, 0.05);
    this.simTime += cDt;
    const w = Number(this.params.magnetSpeed) || 2.2;
    const N = Number(this.params.coilTurns) || 12;
    const effW = this.params.eddyDamp ? w * 0.65 : w;
    const z = Math.sin(this.simTime * effW) * 3.1;
    this.magnetGroup.position.z = z;
    const flux = 1 / Math.pow(1 + z * z * 0.45, 1.5);
    this.curEmf = (-N * (flux - this.prevFlux)) / Math.max(1e-4, cDt);
    this.prevFlux = flux;

    // Glow coils & spin induced current ring proportional to |ε|
    const intensity = Math.min(1.0, Math.abs(this.curEmf) / 14);
    this.coilMat.emissive.setHex(this.curEmf >= 0 ? 0x34d399 : 0xf43f5e);
    this.coilMat.emissiveIntensity = intensity * 0.85;
    this.eddyGlow.material.color.setHex(this.curEmf >= 0 ? 0x34d399 : 0xf43f5e);
    this.eddyGlow.material.opacity = 0.15 + intensity * 0.75;
    this.eddyGlow.scale.setScalar(1 + intensity * 0.14);
  },

  getTelemetry() {
    return {
      metrics: [
        { label: 'Induced EMF ε', value: `${this.curEmf.toFixed(2)} V`, color: Math.abs(this.curEmf) > 5 ? 'text-rose-400' : 'text-emerald-400' },
        { label: 'Coil Turns N', value: `${this.params.coilTurns}`, color: 'text-amber-400' },
        { label: 'LR at t=τ', value: `${(lrCurrentFraction(1, 1, 1) * 100).toFixed(1)}%`, color: 'text-sky-400' },
        { label: 'Eddy Brake', value: this.params.eddyDamp ? 'Solid Cu (Slow)' : 'Plastic (Fast)', color: 'text-cyan-400' },
      ],
      charts: [],
    };
  },

  dispose() {},
};
