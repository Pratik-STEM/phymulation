import * as THREE from 'three';
import { rk4Step, substepLoop } from '../core/integrators.js';
import { VectorArrow3D, createStudioGrid, disposeObject3D } from '../core/threeHelpers.js';

export const fluidHydrostaticsTorricelliModule = {
  id: 'fluid-hydrostatics-torricelli',
  title: 'Archimedes Buoyancy & Torricelli Jet',
  category: 'Fluid Mechanics',
  integratorLabel: 'RK4 Coupled ODEs',
  description:
    'Interactive 3D fluid tank combining Archimedes’ buoyant force dynamics on a submerged body with Torricelli’s law for draining orifice jets and hydrostatic pressure head.',
  physicalIntuition:
    'A body displaces fluid equal to its submerged volume, experiencing an upward buoyant force F_B = ρ_f V_sub g equal to the weight of displaced fluid. Meanwhile, an orifice at depth Δh converts potential energy ρgΔh into kinetic efflux v = √(2gΔh), maximizing horizontal range when the hole sits halfway down the water column.',
  derivationSummary:
    'We integrate the coupled state [h, y_obj, v_obj] using 4th-order Runge-Kutta: tank level drains via dh/dt = -(A_o/A_t)√(2g(h - h_o)), while the solid block obeys m d²y/dt² = ρ_f V_sub(y,h)g - mg - c_d v_y with floor contact clamping.',
  equations: [
    {
      name: 'Hydrostatic Pressure & Archimedes Buoyancy',
      latex: String.raw`P(z) = P_0 + \rho_f g (h - z), \qquad F_B = \rho_f V_{\text{sub}} g`,
      legend: [
        { symbol: 'P(z)', meaning: 'Gauge hydrostatic pressure at elevation z', units: 'Pa' },
        { symbol: String.raw`\rho_f`, meaning: 'Fluid density', units: 'kg/m³' },
        { symbol: 'F_B', meaning: 'Upward buoyant force', units: 'N' },
        { symbol: String.raw`V_{\text{sub}}`, meaning: 'Submerged block volume', units: 'm³' },
      ],
    },
    {
      name: "Torricelli's Efflux Law & Jet Range",
      latex: String.raw`v_{\text{jet}} = C_v\sqrt{2 g (h - h_o)}, \qquad R_{\text{jet}} = 2\sqrt{h_o(h - h_o)}`,
      legend: [
        { symbol: String.raw`v_{\text{jet}}`, meaning: 'Orifice exit speed', units: 'm/s' },
        { symbol: 'h, h_o', meaning: 'Fluid surface & orifice heights', units: 'm' },
        { symbol: String.raw`R_{\text{jet}}`, meaning: 'Horizontal landing distance on floor', units: 'm' },
      ],
    },
  ],
  parameters: [
    { key: 'fluidRho', label: 'Fluid Density ρ_f', type: 'range', min: 600, max: 2000, step: 50, default: 1000, unit: 'kg/m³' },
    { key: 'objRho', label: 'Block Density ρ_obj', type: 'range', min: 200, max: 2200, step: 50, default: 650, unit: 'kg/m³' },
    { key: 'h0', label: 'Initial Water Height h₀', type: 'range', min: 2.5, max: 6.2, step: 0.1, default: 5.2, unit: 'm', onChangeReset: true },
    { key: 'holeH', label: 'Orifice Height h_o', type: 'range', min: 0.4, max: 4.0, step: 0.1, default: 2.2, unit: 'm' },
    { key: 'orificeOpen', label: 'Open Drain Orifice', type: 'toggle', default: true },
    { key: 'orificeRadius', label: 'Orifice Radius r_o', type: 'range', min: 0.08, max: 0.35, step: 0.01, default: 0.18, unit: 'm' },
    { key: 'g', label: 'Gravity g', type: 'range', min: 1.6, max: 15.0, step: 0.1, default: 9.81, unit: 'm/s²' },
    { key: 'showVectors', label: 'Show F_B & Weight Vectors', type: 'toggle', default: true },
  ],
  presets: [
    { name: 'Wood Block Floating + Mid Orifice', values: { fluidRho: 1000, objRho: 650, h0: 5.2, holeH: 2.5, orificeOpen: true, orificeRadius: 0.18, g: 9.81 } },
    { name: 'Iceberg (92% Submerged) Sealed', values: { fluidRho: 1025, objRho: 920, h0: 4.8, holeH: 1.5, orificeOpen: false, g: 9.81 } },
    { name: 'Heavy Steel Sinks in Water', values: { fluidRho: 1000, objRho: 1900, h0: 5.0, holeH: 2.0, orificeOpen: true, orificeRadius: 0.15, g: 9.81 } },
    { name: 'Max-Range Torricelli (h_o = h/2)', values: { fluidRho: 1000, objRho: 500, h0: 5.6, holeH: 2.8, orificeOpen: true, orificeRadius: 0.22, g: 9.81 } },
  ],
  cameraDefaults: {
    iso: { pos: [9.5, 6.8, 11.5], target: [1.2, 2.5, 0] },
    top: { pos: [1, 17, 0.01], target: [1, 0, 0] },
    front: { pos: [1.2, 3.2, 15], target: [1.2, 2.5, 0] },
    side: { pos: [15, 3.2, 0], target: [0, 2.5, 0] },
  },

  init(scene, context) {
    this.scene = scene;
    this.context = context;
    this.params = context.params;

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.grid = createStudioGrid(26, 26);
    this.root.add(this.grid);

    this.tankR = 2.0;
    this.tankH = 6.6;
    this.tankX = -2.2;
    this.blockSize = 1.1;

    // Glass cylindrical tank
    const tankGeo = new THREE.CylinderGeometry(this.tankR, this.tankR, this.tankH, 36, 1, true);
    const tankShell = new THREE.Mesh(
      tankGeo,
      new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false })
    );
    tankShell.position.set(this.tankX, this.tankH * 0.5, 0);
    const tankEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(tankGeo),
      new THREE.LineBasicMaterial({ color: 0x3f3f46, transparent: true, opacity: 0.4 })
    );
    tankEdges.position.copy(tankShell.position);

    const tankBase = new THREE.Mesh(
      new THREE.CylinderGeometry(this.tankR, this.tankR, 0.08, 36),
      new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.5 })
    );
    tankBase.position.set(this.tankX, 0.04, 0);
    this.root.add(tankShell, tankEdges, tankBase);

    // Fluid column mesh
    const fluidGeo = new THREE.CylinderGeometry(this.tankR - 0.04, this.tankR - 0.04, 1, 36);
    fluidGeo.translate(0, 0.5, 0);
    this.fluidMesh = new THREE.Mesh(
      fluidGeo,
      new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        emissive: 0x0369a1,
        emissiveIntensity: 0.35,
        transparent: true,
        opacity: 0.38,
        roughness: 0.15,
      })
    );
    this.fluidMesh.position.set(this.tankX, 0, 0);
    this.root.add(this.fluidMesh);

    // Orifice nozzle ring on right side (+X) of tank
    this.nozzle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.25, 16),
      new THREE.MeshStandardMaterial({ color: 0xe4e4e7, metalness: 0.6, roughness: 0.25 })
    );
    this.nozzle.rotation.z = Math.PI / 2;
    this.root.add(this.nozzle);

    // Parabolic Jet Tube / Line + Droplets
    this.jetPtsCount = 50;
    this.jetPositions = new Float32Array(this.jetPtsCount * 3);
    this.jetGeo = new THREE.BufferGeometry();
    this.jetGeo.setAttribute('position', new THREE.BufferAttribute(this.jetPositions, 3));
    this.jetLine = new THREE.Line(
      this.jetGeo,
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 })
    );
    this.root.add(this.jetLine);

    // Jet droplets
    this.dropCount = 60;
    this.droplets = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.06, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc }),
      this.dropCount
    );
    this.root.add(this.droplets);
    this._dummy = new THREE.Object3D();

    // Floating / Sinking Cube
    this.blockMesh = new THREE.Mesh(
      new THREE.BoxGeometry(this.blockSize, this.blockSize, this.blockSize),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.15 })
    );
    this.root.add(this.blockMesh);

    // Buoyant force & weight vectors
    this.buoyArrow = new VectorArrow3D(0x38bdf8);
    this.weightArrow = new VectorArrow3D(0xf43f5e);
    this.root.add(this.buoyArrow.group, this.weightArrow.group);

    this.scratch = new Float64Array(24);
    this.reset();
  },

  reset() {
    const p = this.params;
    this.simTime = 0;
    // State: [fluidHeight h, blockCenterY, blockVelY]
    const startY = Math.max(this.blockSize * 0.5, p.h0 - 0.1);
    this.state = new Float64Array([p.h0, startY, 0]);
    this.history = [];
    this._syncVisuals();
    this._recordTelemetry();
  },

  onParamChange() {
    this._syncVisuals();
  },

  _submergedFraction(yCenter, hFluid) {
    const half = this.blockSize * 0.5;
    const bottom = yCenter - half;
    const subH = Math.max(0, Math.min(this.blockSize, hFluid - bottom));
    return subH / this.blockSize;
  },

  _derivs(y, _t, out) {
    const p = this.params;
    const h = y[0];
    const yObj = y[1];
    const vObj = y[2];

    // 1. Torricelli drain rate dh/dt
    let dhdt = 0;
    if (p.orificeOpen && h > p.holeH) {
      const areaRatio = (p.orificeRadius * p.orificeRadius) / (this.tankR * this.tankR);
      // Scale visual drain slightly slower or exact SI? Exact SI with radius ~0.18m drains in ~8-15s!
      dhdt = -areaRatio * Math.sqrt(2 * p.g * Math.max(0, h - p.holeH));
    }

    // 2. Archimedes buoyancy + fluid viscous drag
    const fSub = this._submergedFraction(yObj, h);
    const vol = Math.pow(this.blockSize, 3);
    const mass = p.objRho * vol;
    const Fb = p.fluidRho * (vol * fSub) * p.g;
    const W = mass * p.g;
    const drag = (0.4 + 3.8 * fSub) * mass * vObj;
    const ay = (Fb - W - drag) / mass;

    out[0] = dhdt;
    out[1] = vObj;
    out[2] = ay;
  },

  step(dt) {
    const clampedDt = Math.min(dt, 0.05);
    const minY = this.blockSize * 0.5 + 0.08;

    substepLoop(clampedDt, 0.004, (subDt) => {
      this.state = rk4Step(this.state, this.simTime, subDt, (y, t, out) => this._derivs(y, t, out), this.scratch);

      if (this.state[0] < 0.05) this.state[0] = 0.05;
      if (this.state[1] <= minY) {
        this.state[1] = minY;
        if (this.state[2] < 0) this.state[2] = 0;
      }
      if (this.state[1] > this.tankH - this.blockSize * 0.5) {
        this.state[1] = this.tankH - this.blockSize * 0.5;
        if (this.state[2] > 0) this.state[2] = 0;
      }
      this.simTime += subDt;
    });

    this._syncVisuals();
    this._recordTelemetry();
  },

  _syncVisuals() {
    const p = this.params;
    const h = this.state[0];
    const yObj = this.state[1];

    // Update fluid column
    this.fluidMesh.scale.set(1, Math.max(0.05, h), 1);

    // Update block position & density tint
    this.blockMesh.position.set(this.tankX, yObj, 0);
    const densityRatio = Math.min(1, p.objRho / 2000);
    this.blockMesh.material.color.setRGB(0.95 - 0.55 * densityRatio, 0.65 - 0.3 * densityRatio, 0.12 + 0.4 * densityRatio);

    // Update nozzle
    this.nozzle.position.set(this.tankX + this.tankR, p.holeH, 0);
    const rScale = p.orificeRadius / 0.18;
    this.nozzle.scale.set(rScale, 1, rScale);

    // Update Torricelli jet trajectory & droplets
    const activeJet = p.orificeOpen && h > p.holeH + 0.02;
    this.jetLine.visible = activeJet;
    this.droplets.visible = activeJet;

    if (activeJet) {
      const vJet = Math.sqrt(2 * p.g * (h - p.holeH));
      const tFlight = Math.sqrt((2 * p.holeH) / p.g);
      const startX = this.tankX + this.tankR + 0.12;

      const posAttr = this.jetGeo.attributes.position;
      for (let i = 0; i < this.jetPtsCount; i++) {
        const s = i / (this.jetPtsCount - 1);
        const t = s * tFlight;
        posAttr.setXYZ(i, startX + vJet * t, p.holeH - 0.5 * p.g * t * t, 0);
      }
      posAttr.needsUpdate = true;

      // Animate droplets along parabola
      for (let i = 0; i < this.dropCount; i++) {
        const phase = ((i / this.dropCount + this.simTime * 1.4) % 1);
        const t = phase * tFlight;
        const jx = startX + vJet * t + (Math.sin(i * 12.7) * 0.03);
        const jy = p.holeH - 0.5 * p.g * t * t;
        const jz = Math.cos(i * 7.3) * 0.03;
        this._dummy.position.set(jx, jy, jz);
        this._dummy.scale.setScalar(1);
        this._dummy.updateMatrix();
        this.droplets.setMatrixAt(i, this._dummy.matrix);
      }
      this.droplets.instanceMatrix.needsUpdate = true;
    }

    // Buoyant & Weight vectors
    const showVec = Boolean(p.showVectors);
    this.buoyArrow.setVisible(showVec);
    this.weightArrow.setVisible(showVec);
    if (showVec) {
      const fSub = this._submergedFraction(yObj, h);
      const vol = Math.pow(this.blockSize, 3);
      const Fb = p.fluidRho * vol * fSub * p.g;
      const W = p.objRho * vol * p.g;
      const forceScale = 0.00018;
      const center = this.blockMesh.position;
      this.buoyArrow.setVector(center, new THREE.Vector3(0, Fb, 0), forceScale, 3.5);
      this.weightArrow.setVector(center, new THREE.Vector3(0, -W, 0), forceScale, 3.5);
    }
  },

  _recordTelemetry() {
    const p = this.params;
    const h = this.state[0];
    const range = p.orificeOpen && h > p.holeH ? 2 * Math.sqrt(p.holeH * (h - p.holeH)) : 0;
    this.history.push({ t: this.simTime, h, range });
    if (this.history.length > 220) this.history.shift();
  },

  getTelemetry() {
    const p = this.params;
    const h = this.state[0];
    const yObj = this.state[1];
    const fSub = this._submergedFraction(yObj, h);
    const vol = Math.pow(this.blockSize, 3);
    const Fb = p.fluidRho * vol * fSub * p.g;
    const W = p.objRho * vol * p.g;
    const vJet = p.orificeOpen && h > p.holeH ? Math.sqrt(2 * p.g * (h - p.holeH)) : 0;
    const range = p.orificeOpen && h > p.holeH ? 2 * Math.sqrt(p.holeH * (h - p.holeH)) : 0;
    const pFloor = (p.fluidRho * p.g * h) / 1000;

    return {
      metrics: [
        { label: 'Water Level h(t)', value: `${h.toFixed(2)} m`, color: 'text-sky-400' },
        { label: 'Jet Speed v_jet', value: `${vJet.toFixed(2)} m/s`, color: 'text-emerald-400' },
        { label: 'Jet Range R_jet', value: `${range.toFixed(2)} m`, color: 'text-amber-400' },
        { label: 'Submerged Volume', value: `${(fSub * 100).toFixed(1)} %` },
        { label: 'Buoyant Force F_B', value: `${(Fb / 1000).toFixed(2)} kN`, color: 'text-sky-400' },
        { label: 'Floor Hydrostatic P', value: `${pFloor.toFixed(2)} kPa` },
      ],
      charts: [
        {
          title: 'Tank Level h(t) & Jet Range R(t)',
          xLabel: 'Time t (s)',
          height: 175,
          yMin: 0,
          series: [
            { label: 'Level h (m)', color: '#38BDF8', data: this.history.map((d) => [d.t, d.h]), lineWidth: 2 },
            { label: 'Range R (m)', color: '#F59E0B', data: this.history.map((d) => [d.t, d.range]), lineWidth: 1.8 },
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
