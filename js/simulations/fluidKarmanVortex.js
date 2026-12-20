import * as THREE from 'three';
import { createStudioGrid, disposeObject3D } from '../core/threeHelpers.js';

// D2Q9 Lattice Constants
const CX = [0, 1, 0, -1, 0, 1, -1, -1, 1];
const CY = [0, 0, 1, 0, -1, 1, 1, -1, -1];
const W = [4 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 36, 1 / 36, 1 / 36, 1 / 36];
const OPP = [0, 3, 4, 1, 2, 7, 8, 5, 6];

export const fluidKarmanVortexModule = {
  id: 'fluid-karman-vortex',
  title: 'Kármán Vortex Street (Navier-Stokes CFD)',
  category: 'Fluid Mechanics',
  tags: ['Classic Experiments'],
  integratorLabel: 'D2Q9 Lattice Boltzmann CFD',
  description:
    'Live incompressible Navier-Stokes computational fluid dynamics (CFD) solver simulating unsteady flow past a cylinder, capturing boundary-layer separation, alternating von Kármán vortex shedding, and oscillating lift/drag forces.',
  physicalIntuition:
    'At low Reynolds numbers (Re < 40), viscous diffusion keeps the wake symmetric and steady. Above the critical Re ≈ 47, shear layers peel off alternating sides of the cylinder in a periodic von Kármán vortex street, inducing oscillating transverse lift forces (vortex-induced vibration).',
  derivationSummary:
    'A D2Q9 Lattice Boltzmann solver (f_i with Smagorinsky subgrid stabilization) recovers the 2D incompressible Navier-Stokes equations in the low-Mach limit. Momentum exchange across bounce-back cylinder boundary nodes yields instantaneous drag C_D and lift C_L.',
  equations: [
    {
      name: 'Incompressible Navier-Stokes Equations',
      latex: String.raw`\nabla \cdot \vec{u} = 0, \qquad \frac{\partial \vec{u}}{\partial t} + (\vec{u}\cdot\nabla)\vec{u} = -\frac{1}{\rho}\nabla P + \nu \nabla^2\vec{u}`,
      legend: [
        { symbol: String.raw`\vec{u}`, meaning: 'Eulerian fluid velocity field', units: 'm/s' },
        { symbol: 'P', meaning: 'Kinematic pressure field', units: 'Pa' },
        { symbol: String.raw`\nu`, meaning: 'Kinematic viscosity (μ/ρ)', units: 'm²/s' },
      ],
    },
    {
      name: 'Reynolds & Strouhal Numbers',
      latex: String.raw`Re = \frac{U_\infty D}{\nu}, \qquad St = \frac{f_{\text{shed}} D}{U_\infty} \approx 0.198\left(1 - \frac{19.7}{Re}\right)`,
      legend: [
        { symbol: 'Re', meaning: 'Inertial-to-viscous force ratio', units: '—' },
        { symbol: 'D', meaning: 'Cylinder diameter', units: 'm' },
        { symbol: 'St', meaning: 'Dimensionless shedding frequency', units: '—' },
      ],
    },
  ],
  parameters: [
    { key: 'reynolds', label: 'Reynolds Number Re', type: 'range', min: 20, max: 260, step: 5, default: 140, unit: '' },
    { key: 'cylRadius', label: 'Cylinder Radius R', type: 'range', min: 4.5, max: 9.0, step: 0.5, default: 6.5, unit: 'px', onChangeReset: true },
    { key: 'inflowU', label: 'Inflow Speed U_∞', type: 'range', min: 0.06, max: 0.13, step: 0.005, default: 0.105, unit: 'Ma_lat' },
    {
      key: 'fieldMode',
      label: '3D Field Coloring',
      type: 'select',
      default: 'vorticity',
      options: [
        { value: 'vorticity', label: 'Vorticity ω_z (Curl)' },
        { value: 'speed', label: 'Flow Speed |u|' },
      ],
    },
    { key: 'showTracers', label: 'Show Advected Dye Particles', type: 'toggle', default: true },
    { key: 'reliefHeight', label: '3D Relief Amplitude', type: 'range', min: 0.0, max: 1.5, step: 0.1, default: 0.5, unit: '' },
  ],
  presets: [
    { name: 'Classic Vortex Street (Re = 140)', values: { reynolds: 140, cylRadius: 6.5, inflowU: 0.105, fieldMode: 'vorticity', reliefHeight: 0.5 } },
    { name: 'Steady Laminar Twin Eddies (Re = 25)', values: { reynolds: 25, cylRadius: 6.5, inflowU: 0.095, fieldMode: 'vorticity', reliefHeight: 0.4 } },
    { name: 'High-Re Energetic Wake (Re = 240)', values: { reynolds: 240, cylRadius: 7.5, inflowU: 0.115, fieldMode: 'vorticity', reliefHeight: 0.7 } },
    { name: 'Velocity Magnitude Map', values: { reynolds: 150, cylRadius: 6.5, inflowU: 0.105, fieldMode: 'speed', reliefHeight: 0.4 } },
  ],
  cameraDefaults: {
    iso: { pos: [0, 12.5, 11.5], target: [0.5, 0, 0] },
    top: { pos: [0, 17, 0.01], target: [0, 0, 0] },
    front: { pos: [0, 3.5, 14], target: [0, 0, 0] },
    side: { pos: [15, 4, 0], target: [0, 0, 0] },
  },

  init(scene, context) {
    this.scene = scene;
    this.context = context;
    this.params = context.params;

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.grid = createStudioGrid(24, 24);
    this.grid.position.y = -0.35;
    this.root.add(this.grid);

    // LBM Grid Dimensions
    this.nx = 144;
    this.ny = 56;
    this.size = this.nx * this.ny;
    this.worldW = 16.0;
    this.worldD = (this.worldW * this.ny) / this.nx; // ~6.22

    this.f = new Float32Array(this.size * 9);
    this.fNext = new Float32Array(this.size * 9);
    this.ux = new Float32Array(this.size);
    this.uy = new Float32Array(this.size);
    this.rho = new Float32Array(this.size);
    this.curl = new Float32Array(this.size);
    this.solid = new Uint8Array(this.size);

    // 3D CFD Field Surface Mesh
    this.surfGeo = new THREE.PlaneGeometry(this.worldW, this.worldD, this.nx - 1, this.ny - 1);
    this.surfGeo.rotateX(-Math.PI / 2);
    const vCount = this.surfGeo.attributes.position.count;
    this.surfColors = new Float32Array(vCount * 3);
    this.surfGeo.setAttribute('color', new THREE.BufferAttribute(this.surfColors, 3));

    this.surfMesh = new THREE.Mesh(
      this.surfGeo,
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.45,
        metalness: 0.1,
        side: THREE.DoubleSide,
      })
    );
    this.root.add(this.surfMesh);

    // Solid 3D Cylinder Obstacle
    this.cylMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(1, 1, 1.35, 28),
      new THREE.MeshStandardMaterial({ color: 0xe4e4e7, metalness: 0.55, roughness: 0.25 })
    );
    this.root.add(this.cylMesh);

    // Advected Dye Tracers
    this.tracerCount = 280;
    this.tracers = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.055, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xfef08a }),
      this.tracerCount
    );
    this.tracers.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.root.add(this.tracers);
    this.tX = new Float32Array(this.tracerCount);
    this.tY = new Float32Array(this.tracerCount);
    this._dummy = new THREE.Object3D();

    this.reset();
  },

  _buildObstacle() {
    this.solid.fill(0);
    this.cylCx = Math.floor(this.nx * 0.23);
    this.cylCy = Math.floor(this.ny * 0.5);
    const r = this.params.cylRadius;
    const r2 = r * r;

    for (let y = 0; y < this.ny; y++) {
      for (let x = 0; x < this.nx; x++) {
        const idx = y * this.nx + x;
        if (y === 0 || y === this.ny - 1) {
          this.solid[idx] = 1; // Top & bottom channel walls
        } else {
          const dx = x - this.cylCx;
          const dy = y - this.cylCy;
          if (dx * dx + dy * dy <= r2) {
            this.solid[idx] = 1;
          }
        }
      }
    }

    // Position 3D cylinder obstacle in world coordinates
    const scaleX = this.worldW / (this.nx - 1);
    const worldCx = -this.worldW * 0.5 + this.cylCx * scaleX;
    const worldR = r * scaleX;
    this.cylMesh.position.set(worldCx, 0.45, 0);
    this.cylMesh.scale.set(worldR, 1, worldR);
  },

  reset() {
    this.simTime = 0;
    this._buildObstacle();

    const u0 = this.params.inflowU;
    for (let y = 0; y < this.ny; y++) {
      for (let x = 0; x < this.nx; x++) {
        const idx = y * this.nx + x;
        this.rho[idx] = 1.0;
        if (this.solid[idx]) {
          this.ux[idx] = 0;
          this.uy[idx] = 0;
        } else {
          // Small asymmetric perturbation near cylinder to trigger natural shedding quickly
          const dy = y - this.cylCy;
          const dx = x - this.cylCx;
          const near = Math.exp(-(dx * dx + dy * dy) / 220);
          this.ux[idx] = u0;
          this.uy[idx] = 0.018 * u0 * Math.sin((y / this.ny) * Math.PI * 2) * near;
        }

        const ux = this.ux[idx];
        const uy = this.uy[idx];
        const u2 = ux * ux + uy * uy;
        const base = idx * 9;
        for (let k = 0; k < 9; k++) {
          const cu = CX[k] * ux + CY[k] * uy;
          this.f[base + k] = W[k] * (1.0 + 3.0 * cu + 4.5 * cu * cu - 1.5 * u2);
        }
      }
    }

    // Seed tracers upstream of cylinder
    for (let i = 0; i < this.tracerCount; i++) {
      this.tX[i] = 2 + Math.random() * (this.nx - 10);
      this.tY[i] = 3 + Math.random() * (this.ny - 6);
    }

    this.forceHistory = [];
    this.lastCd = 0;
    this.lastCl = 0;
    this.peakCurl = 0;

    // Warm up a few steps so initial frame already shows crisp flow
    for (let s = 0; s < 16; s++) this._lbmStep();
    this._syncVisuals();
  },

  onParamChange(key) {
    if (key === 'showTracers') {
      this.tracers.visible = Boolean(this.params.showTracers);
    }
  },

  _lbmStep() {
    const nx = this.nx;
    const ny = this.ny;
    const p = this.params;
    const u0 = p.inflowU;
    const D = 2.0 * p.cylRadius;
    const nu = (u0 * D) / Math.max(15, p.reynolds);
    const tau0 = 0.5 + 3.0 * nu;

    let forceX = 0;
    let forceY = 0;

    // 1. Collision + Streaming (Pull/Push combined cleanly via f -> fNext)
    for (let y = 0; y < ny; y++) {
      for (let x = 0; x < nx; x++) {
        const idx = y * nx + x;
        const base = idx * 9;

        if (this.solid[idx]) {
          // Bounce-back for solid cylinder/walls
          for (let k = 0; k < 9; k++) {
            const nxX = x + CX[k];
            const nxY = y + CY[k];
            if (nxX >= 0 && nxX < nx && nxY >= 0 && nxY < ny) {
              const nIdx = nxY * nx + nxX;
              if (!this.solid[nIdx]) {
                const opp = OPP[k];
                const fVal = this.f[base + opp];
                this.fNext[nIdx * 9 + k] = fVal;
                if (y > 1 && y < ny - 2) {
                  // Momentum exchange on cylinder
                  forceX += 2 * CX[opp] * fVal;
                  forceY += 2 * CY[opp] * fVal;
                }
              }
            }
          }
          this.ux[idx] = 0;
          this.uy[idx] = 0;
          continue;
        }

        // Compute macroscopic rho, ux, uy
        let rho = 0;
        let ux = 0;
        let uy = 0;
        for (let k = 0; k < 9; k++) {
          const fk = this.f[base + k];
          rho += fk;
          ux += fk * CX[k];
          uy += fk * CY[k];
        }
        if (rho < 0.2) rho = 1.0;
        ux /= rho;
        uy /= rho;

        // Gentle Mach guard
        const uMag = Math.hypot(ux, uy);
        if (uMag > 0.26) {
          const s = 0.26 / uMag;
          ux *= s;
          uy *= s;
        }

        this.rho[idx] = rho;
        this.ux[idx] = ux;
        this.uy[idx] = uy;

        // Smagorinsky subgrid relaxation time for high-Re stability
        const u2 = ux * ux + uy * uy;
        let qxx = 0, qxy = 0, qyy = 0;
        for (let k = 0; k < 9; k++) {
          const cu = CX[k] * ux + CY[k] * uy;
          const feq = W[k] * rho * (1.0 + 3.0 * cu + 4.5 * cu * cu - 1.5 * u2);
          const fNeq = this.f[base + k] - feq;
          qxx += CX[k] * CX[k] * fNeq;
          qxy += CX[k] * CY[k] * fNeq;
          qyy += CY[k] * CY[k] * fNeq;
        }
        const qNorm = Math.sqrt(qxx * qxx + 2 * qxy * qxy + qyy * qyy);
        const tauEff = 0.5 * (tau0 + Math.sqrt(tau0 * tau0 + 0.45 * qNorm / rho));
        const omega = 1.0 / Math.max(0.515, tauEff);

        // Collide & stream to neighbor
        for (let k = 0; k < 9; k++) {
          const cu = CX[k] * ux + CY[k] * uy;
          const feq = W[k] * rho * (1.0 + 3.0 * cu + 4.5 * cu * cu - 1.5 * u2);
          const fPost = this.f[base + k] * (1.0 - omega) + feq * omega;

          const nxX = x + CX[k];
          const nxY = y + CY[k];
          if (nxX >= 0 && nxX < nx && nxY >= 0 && nxY < ny) {
            const nIdx = nxY * nx + nxX;
            if (this.solid[nIdx]) {
              // Store inside solid node for bounce-back next step
              this.fNext[nIdx * 9 + k] = fPost;
            } else {
              this.fNext[nIdx * 9 + k] = fPost;
            }
          }
        }
      }
    }

    // Swap buffers
    const tmp = this.f;
    this.f = this.fNext;
    this.fNext = tmp;

    // 2. Inlet BC (x = 0) & Outflow BC (x = nx - 1)
    const asym = 0.012 * Math.sin(this.simTime * 3.5);
    for (let y = 1; y < ny - 1; y++) {
      const inIdx = y * nx;
      const uyIn = asym * Math.sin((y / ny) * Math.PI);
      const u2 = u0 * u0 + uyIn * uyIn;
      for (let k = 0; k < 9; k++) {
        const cu = CX[k] * u0 + CY[k] * uyIn;
        this.f[inIdx * 9 + k] = W[k] * (1.0 + 3.0 * cu + 4.5 * cu * cu - 1.5 * u2);
      }

      const outIdx = y * nx + (nx - 1);
      const prevIdx = y * nx + (nx - 2);
      for (let k = 0; k < 9; k++) {
        this.f[outIdx * 9 + k] = this.f[prevIdx * 9 + k];
      }
    }

    const qDyn = 0.5 * 1.0 * u0 * u0 * D;
    this.lastCd = forceX / Math.max(1e-5, qDyn);
    this.lastCl = forceY / Math.max(1e-5, qDyn);
  },

  step(dt) {
    const substeps = 5;
    for (let s = 0; s < substeps; s++) {
      this._lbmStep();
    }
    this.simTime += Math.min(dt, 0.05);

    // Advect dye tracers in lattice coordinates
    if (this.params.showTracers) {
      const speedMul = 22.0 * Math.min(dt, 0.05);
      for (let i = 0; i < this.tracerCount; i++) {
        let x = this.tX[i];
        let y = this.tY[i];
        const ix = Math.max(0, Math.min(this.nx - 1, Math.round(x)));
        const iy = Math.max(0, Math.min(this.ny - 1, Math.round(y)));
        const idx = iy * this.nx + ix;
        x += this.ux[idx] * speedMul;
        y += this.uy[idx] * speedMul;

        if (x >= this.nx - 2 || this.solid[idx] || y <= 1 || y >= this.ny - 2) {
          x = 2 + Math.random() * 6;
          // Concentrate dye tracers near the cylinder wake band for striking vortex curls
          y = this.cylCy + (Math.random() * 2 - 1) * (this.params.cylRadius * 2.1);
        }
        this.tX[i] = x;
        this.tY[i] = y;
      }
    }

    this.forceHistory.push({ t: this.simTime, cd: this.lastCd, cl: this.lastCl });
    if (this.forceHistory.length > 220) this.forceHistory.shift();

    this._syncVisuals();
  },

  _syncVisuals() {
    const p = this.params;
    const nx = this.nx;
    const ny = this.ny;
    const posAttr = this.surfGeo.attributes.position;
    const isVort = p.fieldMode === 'vorticity';
    const relief = p.reliefHeight;
    const u0 = Math.max(0.05, p.inflowU);
    let maxCurl = 0;

    for (let y = 0; y < ny; y++) {
      for (let x = 0; x < nx; x++) {
        const idx = y * nx + x;
        const ym = Math.max(0, y - 1);
        const yp = Math.min(ny - 1, y + 1);
        const xm = Math.max(0, x - 1);
        const xp = Math.min(nx - 1, x + 1);

        const dvdx = 0.5 * (this.uy[y * nx + xp] - this.uy[y * nx + xm]);
        const dudy = 0.5 * (this.ux[yp * nx + x] - this.ux[ym * nx + x]);
        const w = dvdx - dudy;
        this.curl[idx] = w;
        if (Math.abs(w) > maxCurl) maxCurl = Math.abs(w);

        // PlaneGeometry vertices are ordered row-by-row (z = -worldD/2 .. +worldD/2)
        const vIdx = y * nx + x;
        const cIdx = vIdx * 3;

        if (this.solid[idx]) {
          posAttr.setY(vIdx, 0);
          this.surfColors[cIdx] = 0.06;
          this.surfColors[cIdx + 1] = 0.06;
          this.surfColors[cIdx + 2] = 0.07;
          continue;
        }

        if (isVort) {
          const normW = Math.max(-1, Math.min(1, w / 0.025));
          posAttr.setY(vIdx, Math.abs(normW) * relief);
          if (normW >= 0) {
            // Positive vorticity: Electric Cyan -> White
            this.surfColors[cIdx] = 0.04 + 0.25 * normW;
            this.surfColors[cIdx + 1] = 0.06 + 0.72 * normW;
            this.surfColors[cIdx + 2] = 0.08 + 0.9 * normW;
          } else {
            // Negative vorticity: Rose / Amber
            const k = -normW;
            this.surfColors[cIdx] = 0.08 + 0.9 * k;
            this.surfColors[cIdx + 1] = 0.04 + 0.28 * k;
            this.surfColors[cIdx + 2] = 0.05 + 0.35 * k;
          }
        } else {
          const spd = Math.hypot(this.ux[idx], this.uy[idx]) / (u0 * 1.6);
          const k = Math.min(1, spd);
          posAttr.setY(vIdx, k * relief);
          this.surfColors[cIdx] = 0.05 + 0.9 * Math.max(0, k - 0.45) * 1.8;
          this.surfColors[cIdx + 1] = 0.06 + 0.75 * k;
          this.surfColors[cIdx + 2] = 0.1 + 0.85 * Math.sin(k * Math.PI * 0.8);
        }
      }
    }

    this.peakCurl = maxCurl;
    posAttr.needsUpdate = true;
    this.surfGeo.attributes.color.needsUpdate = true;
    this.surfGeo.computeVertexNormals();

    this.tracers.visible = Boolean(p.showTracers);
    if (p.showTracers) {
      const sx = this.worldW / (nx - 1);
      const sz = this.worldD / (ny - 1);
      for (let i = 0; i < this.tracerCount; i++) {
        const wx = -this.worldW * 0.5 + this.tX[i] * sx;
        const wz = -this.worldD * 0.5 + this.tY[i] * sz;
        this._dummy.position.set(wx, 0.22, wz);
        this._dummy.scale.setScalar(1);
        this._dummy.updateMatrix();
        this.tracers.setMatrixAt(i, this._dummy.matrix);
      }
      this.tracers.instanceMatrix.needsUpdate = true;
    }
  },

  getTelemetry() {
    const Re = this.params.reynolds;
    const stTheory = Re > 47 ? 0.198 * (1 - 19.7 / Re) : 0;
    const shedRegime = Re < 5 ? 'Stokes Creeping' : Re < 47 ? 'Symmetric Eddies' : 'Kármán Vortex Street';

    return {
      metrics: [
        { label: 'Reynolds Number Re', value: `${Re}`, color: 'text-sky-400' },
        { label: 'Flow Regime', value: shedRegime, color: Re >= 47 ? 'text-amber-400' : 'text-emerald-400' },
        { label: 'Strouhal St (theory)', value: stTheory > 0 ? stTheory.toFixed(3) : 'Steady' },
        { label: 'Peak Vorticity |ω|_max', value: `${(this.peakCurl * 100).toFixed(2)} ×10⁻²` },
        { label: 'Lift Proxy C_L(t)', value: `${this.lastCl.toFixed(2)}`, color: 'text-rose-400' },
        { label: 'Drag Proxy C_D(t)', value: `${this.lastCd.toFixed(2)}`, color: 'text-emerald-400' },
      ],
      charts: [
        {
          title: 'Vortex-Induced Lift C_L(t) & Drag C_D(t)',
          xLabel: 'Time t (s)',
          height: 180,
          series: [
            { label: 'Lift C_L', color: '#F43F5E', data: this.forceHistory.map((d) => [d.t, d.cl]), lineWidth: 2 },
            { label: 'Drag C_D', color: '#38BDF8', data: this.forceHistory.map((d) => [d.t, d.cd]), lineWidth: 1.75 },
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
