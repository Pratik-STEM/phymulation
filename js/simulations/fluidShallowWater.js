import * as THREE from 'three';
import { substepLoop } from '../core/integrators.js';
import { createStudioGrid, disposeObject3D } from '../core/threeHelpers.js';

export const fluidShallowWaterModule = {
  id: 'fluid-shallow-water',
  title: '3D Shallow-Water Wave Tank',
  category: 'Fluid Mechanics',
  integratorLabel: 'Staggered CFL Shallow-Water PDE',
  interactionHint: 'Click anywhere on the water surface to create a 3D splash',
  description:
    'Real-time 2D nonlinear Saint-Venant shallow-water wave solver in a 3D glass tank, demonstrating wave shoaling over submerged bathymetry, wall reflections, interference ripples, and floating buoy dynamics.',
  physicalIntuition:
    'When water depth H is small compared to wavelength λ, gravity wave phase speed depends directly on local depth: c = √(gH). As waves enter shallower water over a submerged reef, c decreases, wavelengths compress, and wave amplitude grows (shoaling).',
  derivationSummary:
    'Integrating the Euler equations vertically under the hydrostatic pressure assumption yields the shallow-water conservation laws for surface elevation η and depth-averaged velocity (u, v), marched on a staggered C-grid obeying the Courant-Friedrichs-Lewy (CFL) limit.',
  equations: [
    {
      name: 'Shallow-Water Continuity & Momentum',
      latex: String.raw`\frac{\partial \eta}{\partial t} + \nabla\cdot\big(h\vec{u}\big) = 0, \qquad \frac{\partial \vec{u}}{\partial t} + (\vec{u}\cdot\nabla)\vec{u} + g\nabla\eta = -\gamma\vec{u}`,
      legend: [
        { symbol: String.raw`\eta(x,z,t)`, meaning: 'Free-surface elevation relative to mean level', units: 'm' },
        { symbol: 'h', meaning: 'Total local water depth (H₀ + η - b)', units: 'm' },
        { symbol: String.raw`\vec{u}`, meaning: 'Depth-averaged horizontal velocity', units: 'm/s' },
        { symbol: 'g', meaning: 'Gravitational acceleration', units: 'm/s²' },
      ],
    },
    {
      name: 'Wave Phase Speed & Froude Number',
      latex: String.raw`c = \sqrt{g H}, \qquad Fr = \frac{|\vec{u}|}{\sqrt{g H}}`,
      legend: [
        { symbol: 'c', meaning: 'Shallow-water gravity wave celerity', units: 'm/s' },
        { symbol: 'Fr', meaning: 'Froude number (subcritical Fr < 1)', units: '—' },
      ],
    },
  ],
  parameters: [
    {
      key: 'waveMode',
      label: 'Tank Excitation',
      type: 'select',
      default: 'wavemaker',
      options: [
        { value: 'wavemaker', label: 'Oscillating Wave Maker + Reef' },
        { value: 'droplets', label: 'Periodic Interference Droplets' },
        { value: 'seiche', label: 'Standing Basin Seiche Mode' },
      ],
      onChangeReset: true,
    },
    { key: 'meanDepth', label: 'Mean Depth H₀', type: 'range', min: 1.0, max: 3.5, step: 0.1, default: 2.0, unit: 'm' },
    { key: 'driveAmp', label: 'Wave Amplitude', type: 'range', min: 0.1, max: 0.65, step: 0.05, default: 0.35, unit: 'm' },
    { key: 'driveFreq', label: 'Drive Frequency ω', type: 'range', min: 1.0, max: 5.5, step: 0.2, default: 3.0, unit: 'rad/s' },
    { key: 'reefHeight', label: 'Submerged Reef Height', type: 'range', min: 0.0, max: 1.4, step: 0.1, default: 0.8, unit: 'm' },
    { key: 'damping', label: 'Viscous Damping γ', type: 'range', min: 0.01, max: 0.4, step: 0.01, default: 0.06, unit: '1/s' },
    { key: 'g', label: 'Gravity g', type: 'range', min: 2.0, max: 18.0, step: 0.2, default: 9.81, unit: 'm/s²' },
  ],
  presets: [
    { name: 'Shoaling Waves over Reef', values: { waveMode: 'wavemaker', meanDepth: 2.0, driveAmp: 0.35, driveFreq: 3.2, reefHeight: 1.0, damping: 0.05, g: 9.81 } },
    { name: 'Circular Wave Interference', values: { waveMode: 'droplets', meanDepth: 1.8, driveAmp: 0.45, driveFreq: 2.8, reefHeight: 0.0, damping: 0.07, g: 9.81 } },
    { name: 'Sloshing Basin Seiche', values: { waveMode: 'seiche', meanDepth: 2.2, driveAmp: 0.45, driveFreq: 2.5, reefHeight: 0.0, damping: 0.02, g: 9.81 } },
  ],
  cameraDefaults: {
    iso: { pos: [9.5, 8.2, 10.5], target: [0, 0.4, 0] },
    top: { pos: [0, 17, 0.01], target: [0, 0, 0] },
    front: { pos: [0, 3.5, 14.5], target: [0, 0.4, 0] },
    side: { pos: [14.5, 3.5, 0], target: [0, 0.4, 0] },
  },

  init(scene, context) {
    this.scene = scene;
    this.context = context;
    this.params = context.params;

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.grid = createStudioGrid(24, 24);
    this.grid.position.y = -0.02;
    this.root.add(this.grid);

    this.N = 64;
    this.tankSize = 11.0;
    this.dx = this.tankSize / (this.N - 1);

    this.eta = new Float32Array(this.N * this.N);
    this.bed = new Float32Array(this.N * this.N);
    this.u = new Float32Array((this.N + 1) * this.N);
    this.v = new Float32Array(this.N * (this.N + 1));

    // Glass Tank Wireframe
    const tankH = 3.8;
    const tankGeo = new THREE.BoxGeometry(this.tankSize, tankH, this.tankSize);
    const tankEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(tankGeo),
      new THREE.LineBasicMaterial({ color: 0x3f3f46, transparent: true, opacity: 0.55 })
    );
    tankGeo.dispose();
    tankEdges.position.y = tankH * 0.5;
    this.root.add(tankEdges);

    // Submerged Reef Mesh
    this.reefGeo = new THREE.PlaneGeometry(this.tankSize, this.tankSize, this.N - 1, this.N - 1);
    this.reefGeo.rotateX(-Math.PI / 2);
    this.reefMesh = new THREE.Mesh(
      this.reefGeo,
      new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.85, metalness: 0.1 })
    );
    this.root.add(this.reefMesh);

    // Water Surface Mesh
    this.waterGeo = new THREE.PlaneGeometry(this.tankSize, this.tankSize, this.N - 1, this.N - 1);
    this.waterGeo.rotateX(-Math.PI / 2);
    const wCount = this.waterGeo.attributes.position.count;
    this.waterColors = new Float32Array(wCount * 3);
    this.waterGeo.setAttribute('color', new THREE.BufferAttribute(this.waterColors, 3));

    this.waterMesh = new THREE.Mesh(
      this.waterGeo,
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.18,
        metalness: 0.15,
        transparent: true,
        opacity: 0.86,
        side: THREE.DoubleSide,
      })
    );
    this.root.add(this.waterMesh);

    // Wave maker paddle indicator
    this.paddleMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 2.8, this.tankSize - 0.1),
      new THREE.MeshStandardMaterial({ color: 0xe4e4e7, transparent: true, opacity: 0.45 })
    );
    this.paddleMesh.position.set(-this.tankSize * 0.5 + 0.12, 1.4, 0);
    this.root.add(this.paddleMesh);

    // Floating Buoy
    this.buoy = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.24, 0.45, 20),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.35, roughness: 0.3 })
    );
    this.root.add(this.buoy);

    this.reset();
  },

  _updateBathymetry() {
    const N = this.N;
    const hReef = this.params.reefHeight;
    const posAttr = this.reefGeo.attributes.position;

    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const x = -this.tankSize * 0.5 + i * this.dx;
        const z = -this.tankSize * 0.5 + j * this.dx;
        // Smooth Gaussian shoaling sill centered at x = +1.5
        const b = hReef * Math.exp(-Math.pow((x - 1.5) / 1.9, 2) - 0.08 * z * z);
        const idx = j * N + i;
        this.bed[idx] = b;
        posAttr.setY(idx, b);
      }
    }
    posAttr.needsUpdate = true;
    this.reefGeo.computeVertexNormals();
    this.reefMesh.visible = hReef > 0.02;
  },

  reset() {
    const p = this.params;
    const N = this.N;
    this.simTime = 0;
    this.dropTimer = 0;
    this.eta.fill(0);
    this.u.fill(0);
    this.v.fill(0);
    this._updateBathymetry();

    if (p.waveMode === 'seiche') {
      for (let j = 0; j < N; j++) {
        for (let i = 0; i < N; i++) {
          const xNorm = (i / (N - 1)) * 2 - 1;
          this.eta[j * N + i] = p.driveAmp * Math.sin(xNorm * Math.PI * 0.5);
        }
      }
    } else if (p.waveMode === 'droplets') {
      this._addSplash(-1.8, -1.2, p.driveAmp * 1.1);
      this._addSplash(1.8, 1.2, p.driveAmp * 1.1);
    }

    this.paddleMesh.visible = p.waveMode === 'wavemaker';
    this.energyHistory = [];
    this._syncVisuals();
  },

  onParamChange(key) {
    if (key === 'reefHeight') this._updateBathymetry();
    this.paddleMesh.visible = this.params.waveMode === 'wavemaker';
  },

  onCanvasClick(raycaster) {
    const hits = raycaster.intersectObject(this.waterMesh, false);
    if (hits.length > 0) {
      const pt = hits[0].point;
      this._addSplash(pt.x, pt.z, Math.max(0.35, this.params.driveAmp * 1.4));
      this._syncVisuals();
    }
  },

  _addSplash(wx, wz, amp) {
    const N = this.N;
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const x = -this.tankSize * 0.5 + i * this.dx;
        const z = -this.tankSize * 0.5 + j * this.dx;
        const r2 = (x - wx) ** 2 + (z - wz) ** 2;
        this.eta[j * N + i] += amp * Math.exp(-r2 / 0.55);
      }
    }
  },

  step(dt) {
    const p = this.params;
    const N = this.N;
    const clampedDt = Math.min(dt, 0.05);
    const H0 = p.meanDepth;
    const g = p.g;
    const dx = this.dx;

    // CFL-safe substep
    const cMax = Math.sqrt(g * (H0 + p.driveAmp + 0.5));
    const maxSubDt = Math.min(0.012, (0.35 * dx) / Math.max(1.0, cMax));

    if (p.waveMode === 'droplets') {
      this.dropTimer += clampedDt;
      const period = (2 * Math.PI) / p.driveFreq;
      if (this.dropTimer >= period) {
        this.dropTimer = 0;
        const rx = (Math.random() - 0.5) * 6.5;
        const rz = (Math.random() - 0.5) * 6.5;
        this._addSplash(rx, rz, p.driveAmp * 0.9);
      }
    }

    substepLoop(clampedDt, maxSubDt, (subDt) => {
      // 1. Update wave-maker boundary forcing
      if (p.waveMode === 'wavemaker') {
        const etaWave = p.driveAmp * Math.sin(p.driveFreq * this.simTime);
        for (let j = 0; j < N; j++) {
          this.eta[j * N + 1] = etaWave;
        }
      }

      // 2. Update u (size (N+1) x N)
      const damp = Math.max(0, 1 - p.damping * subDt);
      for (let j = 0; j < N; j++) {
        this.u[j * (N + 1) + 0] = 0;
        this.u[j * (N + 1) + N] = 0;
        for (let i = 1; i < N; i++) {
          const dEtaDx = (this.eta[j * N + i] - this.eta[j * N + (i - 1)]) / dx;
          this.u[j * (N + 1) + i] = (this.u[j * (N + 1) + i] - g * dEtaDx * subDt) * damp;
        }
      }

      // 3. Update v (size N x (N+1))
      for (let i = 0; i < N; i++) {
        this.v[0 * N + i] = 0;
        this.v[N * N + i] = 0;
      }
      for (let j = 1; j < N; j++) {
        for (let i = 0; i < N; i++) {
          const dEtaDz = (this.eta[j * N + i] - this.eta[(j - 1) * N + i]) / dx;
          this.v[j * N + i] = (this.v[j * N + i] - g * dEtaDz * subDt) * damp;
        }
      }

      // 4. Continuity update for eta using local depth h = max(0.15, H0 + eta - bed)
      for (let j = 0; j < N; j++) {
        for (let i = 0; i < N; i++) {
          const idx = j * N + i;
          const hC = Math.max(0.15, H0 + this.eta[idx] - this.bed[idx]);

          const uR = this.u[j * (N + 1) + (i + 1)];
          const uL = this.u[j * (N + 1) + i];
          const vT = this.v[(j + 1) * N + i];
          const vB = this.v[j * N + i];

          const hR = i < N - 1 ? Math.max(0.15, H0 + 0.5 * (this.eta[idx] + this.eta[idx + 1]) - 0.5 * (this.bed[idx] + this.bed[idx + 1])) : hC;
          const hL = i > 0 ? Math.max(0.15, H0 + 0.5 * (this.eta[idx] + this.eta[idx - 1]) - 0.5 * (this.bed[idx] + this.bed[idx - 1])) : hC;
          const hT = j < N - 1 ? Math.max(0.15, H0 + 0.5 * (this.eta[idx] + this.eta[idx + N]) - 0.5 * (this.bed[idx] + this.bed[idx + N])) : hC;
          const hB = j > 0 ? Math.max(0.15, H0 + 0.5 * (this.eta[idx] + this.eta[idx - N]) - 0.5 * (this.bed[idx] + this.bed[idx - N])) : hC;

          const div = (hR * uR - hL * uL + hT * vT - hB * vB) / dx;
          this.eta[idx] -= div * subDt;
        }
      }

      this.simTime += subDt;
    });

    this._syncVisuals();
  },

  _syncVisuals() {
    const p = this.params;
    const N = this.N;
    const H0 = p.meanDepth;
    const posAttr = this.waterGeo.attributes.position;

    let maxEta = 0;
    let totalPE = 0;
    let totalKE = 0;
    let maxU = 0;

    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const idx = j * N + i;
        const e = this.eta[idx];
        const y = Math.max(this.bed[idx] + 0.05, H0 + e);
        posAttr.setY(idx, y);

        if (Math.abs(e) > maxEta) maxEta = Math.abs(e);

        const ux = 0.5 * (this.u[j * (N + 1) + i] + this.u[j * (N + 1) + (i + 1)]);
        const vz = 0.5 * (this.v[j * N + i] + this.v[(j + 1) * N + i]);
        const spd = Math.hypot(ux, vz);
        if (spd > maxU) maxU = spd;

        const h = Math.max(0.15, H0 + e - this.bed[idx]);
        totalPE += 0.5 * 1000 * p.g * e * e * this.dx * this.dx;
        totalKE += 0.5 * 1000 * h * (ux * ux + vz * vz) * this.dx * this.dx;

        // Crest highlight coloring (deep ocean cyan -> luminous foam crest)
        const c = Math.max(-1, Math.min(1, e / Math.max(0.15, p.driveAmp)));
        const cIdx = idx * 3;
        if (c >= 0) {
          this.waterColors[cIdx] = 0.05 + 0.55 * c * c;
          this.waterColors[cIdx + 1] = 0.42 + 0.52 * c;
          this.waterColors[cIdx + 2] = 0.72 + 0.28 * c;
        } else {
          const k = -c;
          this.waterColors[cIdx] = 0.03;
          this.waterColors[cIdx + 1] = 0.42 - 0.26 * k;
          this.waterColors[cIdx + 2] = 0.72 - 0.35 * k;
        }
      }
    }

    posAttr.needsUpdate = true;
    this.waterGeo.attributes.color.needsUpdate = true;
    this.waterGeo.computeVertexNormals();

    if (p.waveMode === 'wavemaker') {
      this.paddleMesh.position.x = -this.tankSize * 0.5 + 0.14 + 0.16 * Math.sin(p.driveFreq * this.simTime);
    }

    // Update Floating Buoy at (x = +1.0, z = 0)
    const bi = Math.floor(N * 0.58);
    const bj = Math.floor(N * 0.5);
    const bIdx = bj * N + bi;
    const bY = H0 + this.eta[bIdx];
    const slopeX = (this.eta[bIdx + 1] - this.eta[bIdx - 1]) / (2 * this.dx);
    const slopeZ = (this.eta[bIdx + N] - this.eta[bIdx - N]) / (2 * this.dx);
    this.buoy.position.set(-this.tankSize * 0.5 + bi * this.dx, bY + 0.05, 0);
    this.buoy.rotation.z = -Math.atan(slopeX);
    this.buoy.rotation.x = Math.atan(slopeZ);

    this.lastMaxEta = maxEta;
    this.lastMaxU = maxU;
    this.lastEnergyKJ = (totalPE + totalKE) / 1000;
    this.energyHistory.push([this.simTime, this.lastEnergyKJ]);
    if (this.energyHistory.length > 200) this.energyHistory.shift();
  },

  getTelemetry() {
    const p = this.params;
    const cDeep = Math.sqrt(p.g * p.meanDepth);
    const cReef = Math.sqrt(p.g * Math.max(0.2, p.meanDepth - p.reefHeight));
    const froude = (this.lastMaxU || 0) / Math.max(0.1, cDeep);

    const N = this.N;
    const midJ = Math.floor(N / 2);
    const profile = [];
    for (let i = 0; i < N; i++) {
      const x = -this.tankSize * 0.5 + i * this.dx;
      profile.push([x, this.eta[midJ * N + i]]);
    }

    return {
      metrics: [
        { label: 'Wave Speed c (deep)', value: `${cDeep.toFixed(2)} m/s`, color: 'text-sky-400' },
        { label: 'Wave Speed c (reef)', value: `${cReef.toFixed(2)} m/s`, color: 'text-amber-400' },
        { label: 'Peak Amplitude η_max', value: `${(this.lastMaxEta || 0).toFixed(3)} m`, color: 'text-emerald-400' },
        { label: 'Froude Number Fr', value: `${froude.toFixed(3)}` },
        { label: 'Total Wave Energy', value: `${(this.lastEnergyKJ || 0).toFixed(1)} kJ/m` },
        { label: 'Mean Depth H₀', value: `${p.meanDepth.toFixed(1)} m` },
      ],
      charts: [
        {
          title: 'Centerline Surface Elevation η(x)',
          xLabel: 'Tank Position x (m)',
          height: 155,
          series: [
            { label: 'η(x)', color: '#38BDF8', data: profile, fillColor: 'rgba(56, 189, 248, 0.14)', lineWidth: 2 },
          ],
        },
        {
          title: 'Total Mechanical Wave Energy E(t)',
          xLabel: 'Time t (s)',
          height: 145,
          yMin: 0,
          series: [
            { label: 'Energy (kJ)', color: '#F59E0B', data: this.energyHistory, lineWidth: 1.8 },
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
