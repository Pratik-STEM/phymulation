import * as THREE from 'three';
import { substepLoop } from '../core/integrators.js';
import { createStudioGrid, disposeObject3D } from '../core/threeHelpers.js';

const KB = 1.380649e-23; // J/K
const AMU = 1.660539e-27; // kg
const PHYS_TIME_PER_ANIM_SEC = 6.0e-12; // 6 ps per 1s animation time

function speedToColor(ratio, outColor) {
  // ratio = v / v_rms, mapped smoothly 0.2 -> 2.2
  const t = Math.max(0, Math.min(1, (ratio - 0.2) / 1.8));
  if (t < 0.25) {
    const k = t / 0.25;
    outColor.setRGB(0.15, 0.35 + 0.45 * k, 0.95);
  } else if (t < 0.55) {
    const k = (t - 0.25) / 0.3;
    outColor.setRGB(0.15 + 0.1 * k, 0.8 + 0.15 * k, 0.95 - 0.55 * k);
  } else if (t < 0.8) {
    const k = (t - 0.55) / 0.25;
    outColor.setRGB(0.25 + 0.72 * k, 0.95 - 0.25 * k, 0.4 - 0.3 * k);
  } else {
    const k = (t - 0.8) / 0.2;
    outColor.setRGB(0.97, 0.7 - 0.45 * k, 0.1 + 0.25 * k);
  }
}

export const thermoIdealGasModule = {
  id: 'thermo-ideal-gas',
  title: '3D Kinetic Theory Ideal Gas',
  category: 'Thermodynamics & Stat Mech',
  integratorLabel: 'Velocity Verlet + Hard-Sphere',
  description:
    '3D elastic hard-sphere gas chamber with a movable piston, isothermal/adiabatic compression, speed color-coding, wall-impulse pressure measurement, and live Maxwell-Boltzmann distribution verification.',
  physicalIntuition:
    'Macroscopic temperature and pressure emerge directly from microscopic molecular chaos: T measures mean translational kinetic energy (½m⟨v²⟩ = 3/2 k_B T), while pressure P is the rate of momentum transfer per unit area on the chamber walls and piston.',
  derivationSummary:
    'Positions advance via symplectic Velocity Verlet with exact elastic wall reflections and O(N) spatial-hashed 3D elastic sphere collisions. Particle speeds rapidly relax toward the equilibrium 3D Maxwell-Boltzmann probability density f(v).',
  equations: [
    {
      name: 'Maxwell-Boltzmann Speed Distribution',
      latex: String.raw`f(v) = 4\pi \left(\frac{m}{2\pi k_B T}\right)^{3/2} v^2 \exp\!\left(-\frac{m v^2}{2 k_B T}\right)`,
      legend: [
        { symbol: 'f(v)', meaning: 'Speed probability density', units: 's/m' },
        { symbol: 'm', meaning: 'Single gas molecule mass', units: 'kg' },
        { symbol: 'k_B', meaning: 'Boltzmann constant (1.381×10⁻²³)', units: 'J/K' },
        { symbol: 'T', meaning: 'Absolute thermodynamic temperature', units: 'K' },
      ],
    },
    {
      name: 'Ideal Gas Law & Equipartition',
      latex: String.raw`P V = N k_B T, \qquad v_{\text{rms}} = \sqrt{\frac{3 k_B T}{m}}`,
      legend: [
        { symbol: 'P', meaning: 'Gas pressure from wall momentum transfer', units: 'Pa' },
        { symbol: 'V', meaning: 'Chamber volume L_x · L_z · H', units: 'm³' },
        { symbol: 'N', meaning: 'Number of gas molecules', units: '—' },
        { symbol: String.raw`v_{\text{rms}}`, meaning: 'Root-mean-square molecular speed', units: 'm/s' },
      ],
    },
  ],
  parameters: [
    { key: 'particleCount', label: 'Particles N', type: 'range', min: 50, max: 300, step: 10, default: 180, unit: '', onChangeReset: true },
    { key: 'temperatureK', label: 'Target Temp T', type: 'range', min: 60, max: 1500, step: 20, default: 300, unit: 'K' },
    { key: 'massAmu', label: 'Molecular Mass', type: 'range', min: 4, max: 84, step: 2, default: 40, unit: 'u', onChangeReset: true },
    { key: 'pistonHeight', label: 'Piston Height H', type: 'range', min: 2.4, max: 8.5, step: 0.1, default: 6.0, unit: 'nm' },
    { key: 'isothermal', label: 'Isothermal Thermostat', type: 'toggle', default: true },
    { key: 'particleRadius', label: 'Collision Radius', type: 'range', min: 0.12, max: 0.28, step: 0.02, default: 0.18, unit: 'nm', onChangeReset: true },
  ],
  presets: [
    { name: 'Room Temp Argon (300 K)', values: { particleCount: 180, temperatureK: 300, massAmu: 40, pistonHeight: 6.0, isothermal: true } },
    { name: 'Hot Fast Gas (1200 K)', values: { particleCount: 200, temperatureK: 1200, massAmu: 20, pistonHeight: 6.5, isothermal: true } },
    { name: 'Cryogenic Slow Gas (80 K)', values: { particleCount: 160, temperatureK: 80, massAmu: 40, pistonHeight: 6.0, isothermal: true } },
    { name: 'Adiabatic Compression Ready', values: { particleCount: 220, temperatureK: 300, massAmu: 40, pistonHeight: 8.0, isothermal: false } },
  ],
  cameraDefaults: {
    iso: { pos: [11, 8, 12], target: [0, 3.2, 0] },
    top: { pos: [0, 17, 0.01], target: [0, 3, 0] },
    front: { pos: [0, 3.5, 14.5], target: [0, 3.2, 0] },
    side: { pos: [14.5, 3.5, 0], target: [0, 3.2, 0] },
  },

  init(scene, context) {
    this.scene = scene;
    this.context = context;
    this.params = context.params;

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.grid = createStudioGrid(24, 24);
    this.root.add(this.grid);

    this.boxW = 8.0; // nm
    this.boxD = 8.0; // nm
    this.maxBoxH = 8.8;

    // Chamber wireframe
    const frameGeo = new THREE.BoxGeometry(this.boxW, this.maxBoxH, this.boxD);
    const edges = new THREE.EdgesGeometry(frameGeo);
    frameGeo.dispose();
    this.chamberLines = new THREE.LineSegments(
      edges,
      new THREE.LineBasicMaterial({ color: 0x334155, transparent: true, opacity: 0.7 })
    );
    this.chamberLines.position.y = this.maxBoxH * 0.5;
    this.root.add(this.chamberLines);

    // Movable Piston Mesh
    this.pistonGroup = new THREE.Group();
    const plateGeo = new THREE.BoxGeometry(this.boxW - 0.04, 0.16, this.boxD - 0.04);
    const plateMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.25,
      transparent: true,
      opacity: 0.42,
      metalness: 0.5,
      roughness: 0.2,
    });
    this.pistonPlate = new THREE.Mesh(plateGeo, plateMat);
    const plateEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(plateGeo),
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 })
    );
    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 4.0, 16),
      new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.25 })
    );
    rod.position.y = 2.08;
    this.pistonGroup.add(this.pistonPlate, plateEdges, rod);
    this.root.add(this.pistonGroup);

    // Pre-allocate InstancedMesh for up to 320 spheres
    this.maxN = 320;
    const sphereGeo = new THREE.SphereGeometry(1, 16, 14);
    const sphereMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.25,
      metalness: 0.15,
    });
    this.instancedSpheres = new THREE.InstancedMesh(sphereGeo, sphereMat, this.maxN);
    this.instancedSpheres.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.root.add(this.instancedSpheres);

    this.pos = new Float64Array(this.maxN * 3);
    this.vel = new Float64Array(this.maxN * 3); // SI m/s
    this._dummy = new THREE.Object3D();
    this._color = new THREE.Color();

    this.impulseAccum = 0;
    this.impulseWindowTime = 0;
    this.measuredPressurePa = 0;
    this.prevPistonH = this.params.pistonHeight;

    this.reset();
  },

  reset() {
    const p = this.params;
    this.simTime = 0;
    this.N = p.particleCount;
    this.prevPistonH = p.pistonHeight;
    this.impulseAccum = 0;
    this.impulseWindowTime = 0;
    this.measuredPressurePa = 0;

    const r = p.particleRadius;
    const halfX = this.boxW * 0.5 - r;
    const halfZ = this.boxD * 0.5 - r;
    const maxY = p.pistonHeight - r;

    const molMass = p.massAmu * AMU;
    const sigmaV = Math.sqrt((KB * p.temperatureK) / molMass);

    // Initialize positions on jittered lattice + Gaussian velocities (Box-Muller)
    const randNorm = () => {
      const u1 = Math.max(1e-7, Math.random());
      const u2 = Math.random();
      return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    };

    for (let i = 0; i < this.N; i++) {
      const idx = i * 3;
      this.pos[idx] = (Math.random() * 2 - 1) * halfX;
      this.pos[idx + 1] = r + Math.random() * Math.max(0.4, maxY - r);
      this.pos[idx + 2] = (Math.random() * 2 - 1) * halfZ;

      this.vel[idx] = randNorm() * sigmaV;
      this.vel[idx + 1] = randNorm() * sigmaV;
      this.vel[idx + 2] = randNorm() * sigmaV;
    }

    // Remove net center-of-mass drift & rescale exact initial temperature
    let vxMean = 0, vyMean = 0, vzMean = 0;
    for (let i = 0; i < this.N; i++) {
      vxMean += this.vel[i * 3];
      vyMean += this.vel[i * 3 + 1];
      vzMean += this.vel[i * 3 + 2];
    }
    vxMean /= this.N;
    vyMean /= this.N;
    vzMean /= this.N;
    for (let i = 0; i < this.N; i++) {
      this.vel[i * 3] -= vxMean;
      this.vel[i * 3 + 1] -= vyMean;
      this.vel[i * 3 + 2] -= vzMean;
    }

    this._rescaleToTemp(p.temperatureK, 1.0);
    this.instancedSpheres.count = this.N;
    this._syncInstances();
  },

  onParamChange(key) {
    if (key === 'temperatureK' && this.params.isothermal) {
      this._rescaleToTemp(this.params.temperatureK, 1.0);
      this._syncInstances();
    }
  },

  _computeInstantTemp() {
    const molMass = this.params.massAmu * AMU;
    let sumV2 = 0;
    for (let i = 0; i < this.N; i++) {
      const idx = i * 3;
      sumV2 += this.vel[idx] ** 2 + this.vel[idx + 1] ** 2 + this.vel[idx + 2] ** 2;
    }
    return (molMass * sumV2) / (3 * this.N * KB);
  },

  _rescaleToTemp(targetT, blend = 1.0) {
    const currentT = Math.max(1e-3, this._computeInstantTemp());
    const scale = Math.sqrt(targetT / currentT);
    const factor = 1 + blend * (scale - 1);
    for (let i = 0; i < this.N * 3; i++) {
      this.vel[i] *= factor;
    }
  },

  step(dt) {
    const p = this.params;
    const clampedDt = Math.min(dt, 0.05);
    const molMass = p.massAmu * AMU;
    const r = p.particleRadius;
    const halfX = this.boxW * 0.5 - r;
    const halfZ = this.boxD * 0.5 - r;

    // Piston velocity in SI m/s (1 scene unit = 1e-9 m)
    const pistonDeltaNm = p.pistonHeight - this.prevPistonH;
    const pistonVelSI = clampedDt > 1e-5 ? (pistonDeltaNm * 1e-9) / (clampedDt * PHYS_TIME_PER_ANIM_SEC) : 0;
    this.prevPistonH = p.pistonHeight;

    // Velocity Verlet substepping (free-flight Hamiltonian + exact hard-sphere collisions)
    substepLoop(clampedDt, 0.008, (subDt) => {
      const physDt = subDt * PHYS_TIME_PER_ANIM_SEC;
      // Displacement in nm: v [m/s] * physDt [s] * 1e9 [nm/m]
      const nmFactor = physDt * 1e9;
      const topY = p.pistonHeight - r;

      for (let i = 0; i < this.N; i++) {
        const idx = i * 3;
        this.pos[idx] += this.vel[idx] * nmFactor;
        this.pos[idx + 1] += this.vel[idx + 1] * nmFactor;
        this.pos[idx + 2] += this.vel[idx + 2] * nmFactor;

        // Elastic wall collisions & momentum transfer tracking
        if (this.pos[idx] > halfX) {
          this.pos[idx] = halfX;
          this.impulseAccum += 2 * molMass * Math.abs(this.vel[idx]);
          this.vel[idx] = -Math.abs(this.vel[idx]);
        } else if (this.pos[idx] < -halfX) {
          this.pos[idx] = -halfX;
          this.impulseAccum += 2 * molMass * Math.abs(this.vel[idx]);
          this.vel[idx] = Math.abs(this.vel[idx]);
        }

        if (this.pos[idx + 2] > halfZ) {
          this.pos[idx + 2] = halfZ;
          this.impulseAccum += 2 * molMass * Math.abs(this.vel[idx + 2]);
          this.vel[idx + 2] = -Math.abs(this.vel[idx + 2]);
        } else if (this.pos[idx + 2] < -halfZ) {
          this.pos[idx + 2] = -halfZ;
          this.impulseAccum += 2 * molMass * Math.abs(this.vel[idx + 2]);
          this.vel[idx + 2] = Math.abs(this.vel[idx + 2]);
        }

        if (this.pos[idx + 1] < r) {
          this.pos[idx + 1] = r;
          this.impulseAccum += 2 * molMass * Math.abs(this.vel[idx + 1]);
          this.vel[idx + 1] = Math.abs(this.vel[idx + 1]);
        } else if (this.pos[idx + 1] > topY) {
          this.pos[idx + 1] = topY;
          const relVy = this.vel[idx + 1] - pistonVelSI;
          if (relVy > 0) {
            this.vel[idx + 1] = pistonVelSI - relVy;
            this.impulseAccum += 2 * molMass * relVy;
          } else {
            this.vel[idx + 1] = -Math.abs(this.vel[idx + 1]);
          }
        }
      }

      // 3D Spatial Hash Pairwise Elastic Hard-Sphere Collisions
      this._resolveCollisions(r);

      if (p.isothermal) {
        this._rescaleToTemp(p.temperatureK, 0.25);
      }

      this.impulseWindowTime += physDt;
      this.simTime += subDt;
    });

    // Update pressure estimate every ~0.25s animation time
    if (this.impulseWindowTime >= 1.5e-12) {
      const w = this.boxW * 1e-9;
      const d = this.boxD * 1e-9;
      const h = p.pistonHeight * 1e-9;
      const area = 2 * (w * d + w * h + d * h);
      this.measuredPressurePa = this.impulseAccum / (area * this.impulseWindowTime);
      this.impulseAccum = 0;
      this.impulseWindowTime = 0;
    }

    this._syncInstances();
  },

  _resolveCollisions(r) {
    const diam = 2 * r;
    const diam2 = diam * diam;
    const cellSize = Math.max(diam * 1.15, 0.4);
    const grid = new Map();

    for (let i = 0; i < this.N; i++) {
      const idx = i * 3;
      const cx = Math.floor(this.pos[idx] / cellSize);
      const cy = Math.floor(this.pos[idx + 1] / cellSize);
      const cz = Math.floor(this.pos[idx + 2] / cellSize);
      const key = `${cx},${cy},${cz}`;
      let list = grid.get(key);
      if (!list) {
        list = [];
        grid.set(key, list);
      }
      list.push(i);
    }

    for (let i = 0; i < this.N; i++) {
      const i3 = i * 3;
      const xi = this.pos[i3], yi = this.pos[i3 + 1], zi = this.pos[i3 + 2];
      const cx = Math.floor(xi / cellSize);
      const cy = Math.floor(yi / cellSize);
      const cz = Math.floor(zi / cellSize);

      for (let dxC = -1; dxC <= 1; dxC++) {
        for (let dyC = -1; dyC <= 1; dyC++) {
          for (let dzC = -1; dzC <= 1; dzC++) {
            const list = grid.get(`${cx + dxC},${cy + dyC},${cz + dzC}`);
            if (!list) continue;
            for (let k = 0; k < list.length; k++) {
              const j = list[k];
              if (j <= i) continue;
              const j3 = j * 3;
              const dx = this.pos[j3] - xi;
              const dy = this.pos[j3 + 1] - yi;
              const dz = this.pos[j3 + 2] - zi;
              const dist2 = dx * dx + dy * dy + dz * dz;
              if (dist2 < diam2 && dist2 > 1e-10) {
                const dist = Math.sqrt(dist2);
                const nx = dx / dist;
                const ny = dy / dist;
                const nz = dz / dist;

                // Separate overlap equally
                const overlap = 0.5 * (diam - dist);
                this.pos[i3] -= nx * overlap;
                this.pos[i3 + 1] -= ny * overlap;
                this.pos[i3 + 2] -= nz * overlap;
                this.pos[j3] += nx * overlap;
                this.pos[j3 + 1] += ny * overlap;
                this.pos[j3 + 2] += nz * overlap;

                // Elastic equal-mass velocity exchange along collision normal
                const rvx = this.vel[i3] - this.vel[j3];
                const rvy = this.vel[i3 + 1] - this.vel[j3 + 1];
                const rvz = this.vel[i3 + 2] - this.vel[j3 + 2];
                const vn = rvx * nx + rvy * ny + rvz * nz;
                if (vn > 0) {
                  this.vel[i3] -= vn * nx;
                  this.vel[i3 + 1] -= vn * ny;
                  this.vel[i3 + 2] -= vn * nz;
                  this.vel[j3] += vn * nx;
                  this.vel[j3 + 1] += vn * ny;
                  this.vel[j3 + 2] += vn * nz;
                }
              }
            }
          }
        }
      }
    }
  },

  _syncInstances() {
    const p = this.params;
    this.pistonGroup.position.y = p.pistonHeight + 0.08;

    const T = this._computeInstantTemp();
    const molMass = p.massAmu * AMU;
    const vRmsRef = Math.sqrt((3 * KB * Math.max(10, T)) / molMass);
    const r = p.particleRadius;

    for (let i = 0; i < this.N; i++) {
      const idx = i * 3;
      this._dummy.position.set(this.pos[idx], this.pos[idx + 1], this.pos[idx + 2]);
      this._dummy.scale.setScalar(r);
      this._dummy.updateMatrix();
      this.instancedSpheres.setMatrixAt(i, this._dummy.matrix);

      const speed = Math.hypot(this.vel[idx], this.vel[idx + 1], this.vel[idx + 2]);
      speedToColor(speed / vRmsRef, this._color);
      this.instancedSpheres.setColorAt(i, this._color);
    }

    this.instancedSpheres.instanceMatrix.needsUpdate = true;
    if (this.instancedSpheres.instanceColor) {
      this.instancedSpheres.instanceColor.needsUpdate = true;
    }
  },

  getTelemetry() {
    const p = this.params;
    const molMass = p.massAmu * AMU;
    const T = this._computeInstantTemp();
    const vRms = Math.sqrt((3 * KB * T) / molMass);
    const vProb = Math.sqrt((2 * KB * T) / molMass);

    const V = this.boxW * this.boxD * p.pistonHeight * 1e-27; // m^3
    const pIdeal = (this.N * KB * T) / V;
    const pShown = this.measuredPressurePa > 0 ? this.measuredPressurePa : pIdeal;
    const pvRatio = pShown * V / (this.N * KB * Math.max(1, T));

    // Speed histogram + theoretical Maxwell-Boltzmann PDF
    const maxV = Math.max(600, vRms * 2.5);
    const numBins = 22;
    const binWidth = maxV / numBins;
    const bins = new Array(numBins).fill(0);

    for (let i = 0; i < this.N; i++) {
      const idx = i * 3;
      const spd = Math.hypot(this.vel[idx], this.vel[idx + 1], this.vel[idx + 2]);
      const b = Math.min(numBins - 1, Math.floor(spd / binWidth));
      bins[b] += 1 / (this.N * binWidth); // normalized probability density (s/m)
    }

    const mbCurve = [];
    const coef = 4 * Math.PI * Math.pow(molMass / (2 * Math.PI * KB * Math.max(1, T)), 1.5);
    for (let i = 0; i <= 100; i++) {
      const v = (i / 100) * maxV;
      const f = coef * v * v * Math.exp(-(molMass * v * v) / (2 * KB * Math.max(1, T)));
      mbCurve.push([v, f]);
    }

    return {
      metrics: [
        { label: 'Measured Temp T', value: `${T.toFixed(1)} K`, color: 'text-amber-400' },
        { label: 'RMS Speed v_rms', value: `${vRms.toFixed(1)} m/s`, color: 'text-sky-400' },
        { label: 'Most Probable v_p', value: `${vProb.toFixed(1)} m/s` },
        { label: 'Pressure P (wall)', value: `${(pShown / 1e6).toFixed(2)} MPa`, color: 'text-emerald-400' },
        { label: 'Ideal P = NkT/V', value: `${(pIdeal / 1e6).toFixed(2)} MPa` },
        { label: 'PV / (Nk_B T)', value: `${pvRatio.toFixed(2)}` },
      ],
      charts: [
        {
          title: 'Speed Distribution vs Maxwell-Boltzmann f(v)',
          xLabel: 'Molecular Speed v (m/s)',
          height: 195,
          xMin: 0,
          xMax: maxV,
          yMin: 0,
          histogram: {
            label: 'Sim Histogram',
            bins,
            minX: 0,
            maxX: maxV,
            color: 'rgba(56, 189, 248, 0.38)',
            borderColor: 'rgba(56, 189, 248, 0.85)',
          },
          series: [
            {
              label: 'Theory M-B f(v)',
              color: '#F59E0B',
              data: mbCurve,
              lineWidth: 2.2,
            },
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
