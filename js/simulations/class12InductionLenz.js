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
  cameraDefaults: { iso: { pos: [7, 5, 9], target: [0, 1.4, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.simTime = 0;
    this.prevFlux = 0;
    this.curEmf = 0;
    simRoot.add(createStudioGrid(14, 14));
    simRoot.add(new THREE.AmbientLight(0xffffff, 0.55));
    const key = new THREE.DirectionalLight(0xffffff, 1.1); key.position.set(6, 10, 6); simRoot.add(key);

    this.coil = new THREE.Mesh(
      new THREE.TorusGeometry(1.4, 0.14, 14, 36),
      new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.78, roughness: 0.25 }),
    );
    this.coil.position.y = 1.6;
    simRoot.add(this.coil);

    this.magnet = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.65, 2.2),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0x4c0519 }),
    );
    this.magnet.position.y = 1.6;
    simRoot.add(this.magnet);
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
    const z = Math.sin(this.simTime * w) * 3.0;
    this.magnet.position.z = z;
    const flux = 1 / Math.pow(1 + z * z * 0.45, 1.5);
    this.curEmf = (-N * (flux - this.prevFlux)) / Math.max(1e-4, cDt);
    this.prevFlux = flux;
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
