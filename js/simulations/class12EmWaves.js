import * as THREE from 'three';
import { VectorArrow3D, createStudioGrid } from '../core/threeHelpers.js';

export const class12EmWavesModule = {
  id: 'class12-em-waves',
  title: '3D Electromagnetic Waves & Polarization',
  category: 'Optics & Waves',
  tags: ['Class 12', 'Ch 8', 'EM Wave', 'Poynting Vector', 'Polarization', 'Displacement Current'],
  integratorLabel: 'Analytical Maxwell Plane Wave',
  description:
    'Orbit a 3D propagating transverse plane EM wave with red E-field, blue orthogonal B-field, green Poynting vector S = (1/μ₀)(E × B), linear/circular polarization toggle, and dielectric index n slowing v = c/n.',
  physicalIntuition:
    'Maxwell showed changing E creates B and changing B creates E, self-propagating transversely at c = 1/√(μ₀ε₀). Entering glass or water (n > 1) slows speed v = c/n and compresses wavelength λ while frequency stays constant.',
  derivationSummary:
    'Renders E(x,t) = E₀ sin(kx − ωt) ŷ and B(x,t) = B₀ sin(kx − ωt) ẑ (or circular 90°-phase Ey/Ez components) across 26 spatial arrow stations with continuous crest envelopes.',
  equations: [
    {
      name: 'Plane EM Wave & Poynting Flux',
      latex: String.raw`\vec{S} = \frac{1}{\mu_0}(\vec{E}\times\vec{B}), \qquad v = \frac{c}{n} = \frac{1}{\sqrt{\mu\varepsilon}}`,
      legend: [
        { symbol: 'n', meaning: 'Medium refractive index compressing wavelength λ/n', units: '—' },
      ],
    },
  ],
  parameters: [
    { key: 'circularPol', label: 'Circular Polarization', type: 'toggle', default: false },
    { key: 'refractiveN', label: 'Medium Index n', type: 'range', default: 1.0, min: 1.0, max: 2.2, step: 0.1, unit: '' },
    { key: 'amplitude', label: 'Wave Amplitude E₀', type: 'range', default: 1.8, min: 0.6, max: 2.8, step: 0.1, unit: '' },
  ],
  presets: [
    { name: 'Vacuum Linear Polarized', values: { circularPol: false, refractiveN: 1.0, amplitude: 1.8 } },
    { name: 'Circularly Polarized Helix', values: { circularPol: true, refractiveN: 1.0, amplitude: 1.8 } },
    { name: 'Slowed in Glass (n = 1.5)', values: { circularPol: false, refractiveN: 1.5, amplitude: 1.8 } },
    { name: 'Diamond Compression (n = 2.2)', values: { circularPol: true, refractiveN: 2.2, amplitude: 1.6 } },
  ],
  cameraDefaults: { iso: { pos: [7, 4.5, 9], target: [0, 1.5, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.simTime = 0;
    simRoot.add(createStudioGrid(16, 16));
    simRoot.add(new THREE.AmbientLight(0xffffff, 0.55));
    const key = new THREE.DirectionalLight(0xffffff, 1.15); key.position.set(6, 10, 6); simRoot.add(key);

    this.eArrows = [];
    this.bArrows = [];
    this.N = 26;
    for (let i = 0; i < this.N; i++) {
      const ea = new VectorArrow3D(0xf43f5e, { shaftRadius: 0.032, headRadius: 0.085 });
      const ba = new VectorArrow3D(0x38bdf8, { shaftRadius: 0.032, headRadius: 0.085 });
      simRoot.add(ea.group, ba.group);
      this.eArrows.push(ea);
      this.bArrows.push(ba);
    }

    // Continuous smooth envelope crest lines along E-field & B-field tips
    this.linePts = 80;
    this.eLineGeo = new THREE.BufferGeometry();
    this.eLineGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.linePts * 3), 3));
    this.bLineGeo = new THREE.BufferGeometry();
    this.bLineGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.linePts * 3), 3));
    simRoot.add(
      new THREE.Line(this.eLineGeo, new THREE.LineBasicMaterial({ color: 0xfb7185 })),
      new THREE.Line(this.bLineGeo, new THREE.LineBasicMaterial({ color: 0x38bdf8 })),
    );

    // Axis spine + Poynting vector S
    const axisGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-6, 1.8, 0), new THREE.Vector3(6, 1.8, 0)]);
    simRoot.add(new THREE.Line(axisGeo, new THREE.LineBasicMaterial({ color: 0x64748b })));
    this.sArrow = new VectorArrow3D(0x34d399, { shaftRadius: 0.06, headRadius: 0.16 });
    simRoot.add(this.sArrow.group);
    this.reset();
  },

  reset() {
    this.simTime = 0;
    this._sync3D();
  },

  step(dt) {
    this.simTime += Math.min(dt, 0.05);
    this._sync3D();
  },

  _sync3D() {
    const n = Number(this.params.refractiveN) || 1.0;
    const amp = Number(this.params.amplitude) || 1.8;
    const k = 1.1 * n;
    for (let i = 0; i < this.N; i++) {
      const x = -5.5 + (i / (this.N - 1)) * 11.0;
      const phase = k * x - this.simTime * 3.8;
      const origin = new THREE.Vector3(x, 1.8, 0);
      if (this.params.circularPol) {
        const ey = amp * Math.sin(phase);
        const ez = amp * Math.cos(phase);
        this.eArrows[i].setVector(origin, new THREE.Vector3(0, ey, ez));
        this.bArrows[i].setVector(origin, new THREE.Vector3(0, -ez * 0.72, ey * 0.72));
      } else {
        const val = amp * Math.sin(phase);
        this.eArrows[i].setVector(origin, new THREE.Vector3(0, val, 0));
        this.bArrows[i].setVector(origin, new THREE.Vector3(0, 0, val * 0.78));
      }
    }

    const eArr = this.eLineGeo.attributes.position.array;
    const bArr = this.bLineGeo.attributes.position.array;
    for (let i = 0; i < this.linePts; i++) {
      const x = -5.5 + (i / (this.linePts - 1)) * 11.0;
      const phase = k * x - this.simTime * 3.8;
      const idx = i * 3;
      if (this.params.circularPol) {
        const ey = amp * Math.sin(phase);
        const ez = amp * Math.cos(phase);
        eArr[idx] = x; eArr[idx + 1] = 1.8 + ey; eArr[idx + 2] = ez;
        bArr[idx] = x; bArr[idx + 1] = 1.8 - ez * 0.72; bArr[idx + 2] = ey * 0.72;
      } else {
        const val = amp * Math.sin(phase);
        eArr[idx] = x; eArr[idx + 1] = 1.8 + val; eArr[idx + 2] = 0;
        bArr[idx] = x; bArr[idx + 1] = 1.8; bArr[idx + 2] = val * 0.78;
      }
    }
    this.eLineGeo.attributes.position.needsUpdate = true;
    this.bLineGeo.attributes.position.needsUpdate = true;
    this.sArrow.setVector(new THREE.Vector3(-5.8, 1.8, 0), new THREE.Vector3(2.8 / n, 0, 0));
  },

  getTelemetry() {
    const n = Number(this.params.refractiveN) || 1.0;
    return {
      metrics: [
        { label: 'Wave Speed v', value: `${(3.0 / n).toFixed(2)}×10⁸ m/s`, color: 'text-emerald-400' },
        { label: 'Polarization', value: this.params.circularPol ? 'Circular' : 'Linear', color: 'text-sky-400' },
        { label: 'Refractive n', value: `${n.toFixed(1)}`, color: 'text-amber-400' },
        { label: 'Poynting S', value: '+x Direction', color: 'text-cyan-400' },
      ],
      charts: [],
    };
  },

  dispose() {},
};
