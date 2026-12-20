import * as THREE from 'three';
import { substepLoop } from '../core/integrators.js';
import { createStudioGrid, disposeObject3D } from '../core/threeHelpers.js';

function speedColor(ratio, out) {
  const t = Math.max(0, Math.min(1, (ratio - 0.8) / 3.2));
  if (t < 0.35) {
    const k = t / 0.35;
    out.setRGB(0.22, 0.74 + 0.15 * k, 0.97 - 0.3 * k);
  } else if (t < 0.7) {
    const k = (t - 0.35) / 0.35;
    out.setRGB(0.22 + 0.74 * k, 0.89 - 0.15 * k, 0.67 - 0.55 * k);
  } else {
    const k = (t - 0.7) / 0.3;
    out.setRGB(0.96, 0.74 - 0.48 * k, 0.12 + 0.28 * k);
  }
}

export const fluidBernoulliVenturiModule = {
  id: 'fluid-bernoulli-venturi',
  title: 'Venturi Tube & Bernoulli Flow',
  category: 'Fluid Mechanics',
  tags: ['Classic Experiments'],
  integratorLabel: 'RK4 Streamline Advection',
  description:
    'Axisymmetric 3D Venturi nozzle demonstrating mass continuity and Bernoulli energy conservation, with live piezometer pressure columns and speed-mapped Lagrangian fluid tracers.',
  physicalIntuition:
    'Because incompressible mass flux Q = A·v is constant, fluid must accelerate as it enters the narrow throat. By Bernoulli’s energy balance, rising dynamic pressure ½ρv² is paid for by a drop in static pressure P, visibly lowering the throat piezometer column.',
  derivationSummary:
    'For steady incompressible flow, continuity sets v(x) = v₁(D₁/D(x))² while Bernoulli with optional minor loss gives P(x) = P₁ + ½ρ(v₁² - v(x)²) - ΔP_loss(x). Streamline tracers integrate dr/dt = u(r,x) via 4th-order Runge-Kutta.',
  equations: [
    {
      name: 'Continuity & Bernoulli Equation',
      latex: String.raw`A_1 v_1 = A_2 v_2, \qquad P_1 + \frac{1}{2}\rho v_1^2 = P_2 + \frac{1}{2}\rho v_2^2 + \Delta P_{\text{loss}}`,
      legend: [
        { symbol: 'A_1, A_2', meaning: 'Inlet & throat cross-sectional areas', units: 'm²' },
        { symbol: 'v_1, v_2', meaning: 'Inlet & throat mean flow speeds', units: 'm/s' },
        { symbol: 'P_1, P_2', meaning: 'Static pressures at inlet & throat', units: 'Pa' },
        { symbol: String.raw`\rho`, meaning: 'Fluid mass density', units: 'kg/m³' },
      ],
    },
    {
      name: 'Piezometric Head & Venturi ΔP',
      latex: String.raw`h(x) = \frac{P(x)}{\rho g}, \qquad \Delta P = \frac{1}{2}\rho v_1^2\left[\left(\frac{D_1}{D_2}\right)^4 - 1\right]`,
      legend: [
        { symbol: 'h(x)', meaning: 'Manometer column height above centerline', units: 'm' },
        { symbol: 'D_1, D_2', meaning: 'Inlet & throat diameters', units: 'm' },
      ],
    },
  ],
  parameters: [
    { key: 'v1', label: 'Inlet Velocity v₁', type: 'range', min: 0.8, max: 4.5, step: 0.1, default: 2.0, unit: 'm/s' },
    { key: 'D1', label: 'Inlet Diameter D₁', type: 'range', min: 1.4, max: 2.8, step: 0.1, default: 2.2, unit: 'm' },
    { key: 'D2', label: 'Throat Diameter D₂', type: 'range', min: 0.6, max: 1.8, step: 0.05, default: 1.0, unit: 'm' },
    { key: 'rho', label: 'Fluid Density ρ', type: 'range', min: 500, max: 2000, step: 50, default: 1000, unit: 'kg/m³' },
    { key: 'p1Kpa', label: 'Inlet Pressure P₁', type: 'range', min: 25, max: 120, step: 5, default: 65, unit: 'kPa' },
    { key: 'lossFactor', label: 'Viscous Head Loss K_L', type: 'range', min: 0.0, max: 0.35, step: 0.02, default: 0.04, unit: '' },
    { key: 'particleCount', label: 'Tracer Particles', type: 'range', min: 150, max: 500, step: 50, default: 360, unit: '', onChangeReset: true },
  ],
  presets: [
    { name: 'Inviscid Water Venturi', values: { v1: 2.0, D1: 2.2, D2: 1.0, rho: 1000, p1Kpa: 65, lossFactor: 0.0 } },
    { name: 'Cavitation-Threshold Throat', values: { v1: 3.4, D1: 2.4, D2: 0.85, rho: 1000, p1Kpa: 55, lossFactor: 0.02 } },
    { name: 'High-Viscosity Lossy Diffuser', values: { v1: 2.4, D1: 2.2, D2: 1.0, rho: 1260, p1Kpa: 75, lossFactor: 0.24 } },
  ],
  cameraDefaults: {
    iso: { pos: [9, 6.5, 13], target: [0, 1.4, 0] },
    top: { pos: [0, 18, 0.01], target: [0, 0, 0] },
    front: { pos: [0, 2.2, 16], target: [0, 1.5, 0] },
    side: { pos: [17, 2.2, 0], target: [0, 1.5, 0] },
  },

  init(scene, context) {
    this.scene = scene;
    this.context = context;
    this.params = context.params;

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.grid = createStudioGrid(24, 24);
    this.grid.position.y = -2.2;
    this.root.add(this.grid);

    this.pipeHalfLen = 7.5;
    this.pipeMesh = null;
    this.pipeWire = null;

    // 3 Piezometer manometer tubes (inlet x=-4.8, throat x=0, outlet x=4.8)
    this.tapXs = [-4.8, 0.0, 4.8];
    this.manometerShells = [];
    this.manometerLiquids = [];
    const shellMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.14,
      roughness: 0.1,
      depthWrite: false,
    });
    const liqMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.6,
      transparent: true,
      opacity: 0.8,
    });

    for (const tx of this.tapXs) {
      const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 6.5, 16, 1, true), shellMat);
      shell.position.set(tx, 3.25, 0);
      const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1, 16), liqMat);
      liq.geometry.translate(0, 0.5, 0);
      liq.position.set(tx, 0, 0);
      this.root.add(shell, liq);
      this.manometerShells.push(shell);
      this.manometerLiquids.push(liq);
    }

    // Tracer particles via InstancedMesh
    this.maxParticles = 500;
    const sphereGeo = new THREE.SphereGeometry(0.08, 10, 10);
    const sphereMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.tracers = new THREE.InstancedMesh(sphereGeo, sphereMat, this.maxParticles);
    this.tracers.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.root.add(this.tracers);

    this.pX = new Float64Array(this.maxParticles);
    this.pFracR = new Float64Array(this.maxParticles); // normalized radial streamtube r/R(x) in [0..0.92]
    this.pTheta = new Float64Array(this.maxParticles);
    this._dummy = new THREE.Object3D();
    this._color = new THREE.Color();

    this.reset();
  },

  _radiusAt(x) {
    const p = this.params;
    const R1 = p.D1 * 0.5;
    const R2 = p.D2 * 0.5;
    // Smooth cosine contraction centered at x=0 with half-width 3.6
    const w = 3.6;
    if (Math.abs(x) >= w) return R1;
    const s = 0.5 * (1 + Math.cos((Math.PI * x) / w));
    return R1 - (R1 - R2) * s;
  },

  _flowAt(x) {
    const p = this.params;
    const R1 = p.D1 * 0.5;
    const Rx = this._radiusAt(x);
    const vx = p.v1 * (R1 / Rx) * (R1 / Rx);
    const p1Pa = p.p1Kpa * 1000;
    // Irreversible loss accumulates mostly in diverging diffuser (x > 0)
    const lossFrac = x <= 0 ? 0.12 * Math.max(0, (x + 3.6) / 3.6) : 0.12 + 0.88 * Math.min(1, x / 5.0);
    const vThroat = p.v1 * (p.D1 / p.D2) ** 2;
    const lossPa = p.lossFactor * 0.5 * p.rho * Math.max(0, vThroat * vThroat - p.v1 * p.v1) * lossFrac;
    const P = p1Pa + 0.5 * p.rho * (p.v1 * p.v1 - vx * vx) - lossPa;
    return { Rx, vx, P };
  },

  _rebuildPipeMesh() {
    if (this.pipeMesh) {
      this.root.remove(this.pipeMesh);
      this.pipeMesh.geometry.dispose();
      this.pipeMesh.material.dispose();
    }
    if (this.pipeWire) {
      this.root.remove(this.pipeWire);
      this.pipeWire.geometry.dispose();
      this.pipeWire.material.dispose();
    }

    const pts = [];
    const steps = 64;
    for (let i = 0; i <= steps; i++) {
      const x = -this.pipeHalfLen + (i / steps) * (2 * this.pipeHalfLen);
      pts.push(new THREE.Vector2(this._radiusAt(x), x));
    }
    // LatheGeometry revolves around Y; rotate Z by -PI/2 so pipe axis aligns with X
    const latheGeo = new THREE.LatheGeometry(pts, 36);
    latheGeo.rotateZ(-Math.PI / 2);

    this.pipeMesh = new THREE.Mesh(
      latheGeo,
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.08,
        roughness: 0.15,
        metalness: 0.2,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );

    const wireGeo = new THREE.WireframeGeometry(latheGeo);
    this.pipeWire = new THREE.LineSegments(
      wireGeo,
      new THREE.LineBasicMaterial({ color: 0x3f3f46, transparent: true, opacity: 0.35 })
    );

    this.root.add(this.pipeMesh, this.pipeWire);
  },

  _enforceParams() {
    const p = this.params;
    if (p.D2 >= p.D1 * 0.9) {
      p.D2 = Math.max(0.4, Number((p.D1 * 0.9).toFixed(2)));
    }
  },

  reset() {
    this.simTime = 0;
    this._enforceParams();
    this._rebuildPipeMesh();

    this.N = Math.min(this.maxParticles, this.params.particleCount);
    for (let i = 0; i < this.N; i++) {
      this.pX[i] = -this.pipeHalfLen + Math.random() * (2 * this.pipeHalfLen);
      this.pFracR[i] = Math.sqrt(Math.random()) * 0.9;
      this.pTheta[i] = Math.random() * Math.PI * 2;
    }
    this.tracers.count = this.N;
    this._updateManometers();
    this._syncTracers();
  },

  onParamChange(key) {
    this._enforceParams();
    if (key === 'D1' || key === 'D2' || key === '__preset__') {
      this._rebuildPipeMesh();
    }
    this._updateManometers();
    this._syncTracers();
  },

  _updateManometers() {
    const g = 9.81;
    const rho = this.params.rho;
    for (let i = 0; i < this.tapXs.length; i++) {
      const tx = this.tapXs[i];
      const { Rx, P } = this._flowAt(tx);
      this.manometerShells[i].position.y = Rx + 3.25;
      this.manometerLiquids[i].position.y = Rx;
      const headM = Math.max(0.05, P / (rho * g));
      // Scale meters of head cleanly into 0.2..6.2 column height
      const visH = Math.min(6.3, Math.max(0.15, headM * 0.55));
      this.manometerLiquids[i].scale.set(1, visH, 1);
    }
  },

  step(dt) {
    const clampedDt = Math.min(dt, 0.05);
    const L = this.pipeHalfLen;

    substepLoop(clampedDt, 0.006, (subDt) => {
      for (let i = 0; i < this.N; i++) {
        // RK4 along 1D streamline coordinate x(t) since streamtube r/R(x) is invariant
        const x0 = this.pX[i];
        const k1 = this._flowAt(x0).vx;
        const k2 = this._flowAt(x0 + 0.5 * subDt * k1).vx;
        const k3 = this._flowAt(x0 + 0.5 * subDt * k2).vx;
        const k4 = this._flowAt(x0 + subDt * k3).vx;
        let xNext = x0 + (subDt / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
        if (xNext > L) {
          xNext = -L + (xNext - L);
        }
        this.pX[i] = xNext;
      }
      this.simTime += subDt;
    });

    this._syncTracers();
  },

  _syncTracers() {
    const v1 = Math.max(0.1, this.params.v1);
    for (let i = 0; i < this.N; i++) {
      const x = this.pX[i];
      const { Rx, vx } = this._flowAt(x);
      const r = this.pFracR[i] * Rx;
      const th = this.pTheta[i];
      this._dummy.position.set(x, r * Math.sin(th), r * Math.cos(th));
      this._dummy.scale.setScalar(1);
      this._dummy.updateMatrix();
      this.tracers.setMatrixAt(i, this._dummy.matrix);

      speedColor(vx / v1, this._color);
      this.tracers.setColorAt(i, this._color);
    }
    this.tracers.instanceMatrix.needsUpdate = true;
    if (this.tracers.instanceColor) this.tracers.instanceColor.needsUpdate = true;
  },

  getTelemetry() {
    const p = this.params;
    const inlet = this._flowAt(-4.8);
    const throat = this._flowAt(0);
    const outlet = this._flowAt(4.8);
    const Q = Math.PI * (p.D1 * 0.5) ** 2 * p.v1;
    const dP = (inlet.P - throat.P) / 1000;
    const reThroat = (p.rho * throat.vx * p.D2) / 1e-3; // assuming water-like viscosity 1 mPa·s

    const pCurve = [];
    const vCurve = [];
    for (let i = 0; i <= 80; i++) {
      const x = -this.pipeHalfLen + (i / 80) * (2 * this.pipeHalfLen);
      const f = this._flowAt(x);
      pCurve.push([x, f.P / 1000]);
      vCurve.push([x, f.vx]);
    }

    return {
      metrics: [
        { label: 'Throat Velocity v₂', value: `${throat.vx.toFixed(2)} m/s`, color: 'text-rose-400' },
        { label: 'Throat Pressure P₂', value: `${(throat.P / 1000).toFixed(1)} kPa`, color: 'text-sky-400' },
        { label: 'Pressure Drop ΔP', value: `${dP.toFixed(2)} kPa`, color: 'text-amber-400' },
        { label: 'Volumetric Flow Q', value: `${Q.toFixed(2)} m³/s`, color: 'text-emerald-400' },
        { label: 'Outlet Recovery P₃', value: `${(outlet.P / 1000).toFixed(1)} kPa` },
        { label: 'Throat Re (water)', value: `${(reThroat / 1e6).toFixed(2)}×10⁶` },
      ],
      charts: [
        {
          title: 'Static Pressure P(x) along Axis',
          xLabel: 'Axial Position x (m)',
          height: 155,
          series: [
            { label: 'P (kPa)', color: '#38BDF8', data: pCurve, fillColor: 'rgba(56, 189, 248, 0.14)', lineWidth: 2 },
          ],
        },
        {
          title: 'Flow Speed v(x) along Axis',
          xLabel: 'Axial Position x (m)',
          height: 155,
          yMin: 0,
          series: [
            { label: 'v (m/s)', color: '#F43F5E', data: vCurve, lineWidth: 2 },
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
