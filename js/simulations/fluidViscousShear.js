import * as THREE from 'three';
import { substepLoop } from '../core/integrators.js';
import { VectorArrow3D, createStudioGrid, disposeObject3D } from '../core/threeHelpers.js';

function velocityColor(u, uScale, out) {
  const ratio = u / Math.max(0.1, uScale);
  if (ratio < 0) {
    // Backflow highlighted in violet/magenta
    const k = Math.min(1, Math.abs(ratio));
    out.setRGB(0.65 + 0.3 * k, 0.25, 0.95);
    return;
  }
  const t = Math.min(1, ratio);
  if (t < 0.5) {
    const k = t / 0.5;
    out.setRGB(0.15, 0.45 + 0.45 * k, 0.95 - 0.1 * k);
  } else {
    const k = (t - 0.5) / 0.5;
    out.setRGB(0.15 + 0.8 * k, 0.9 - 0.2 * k, 0.85 - 0.65 * k);
  }
}

export const fluidViscousShearModule = {
  id: 'fluid-viscous-poiseuille',
  title: 'Viscous Poiseuille & Couette Flow',
  category: 'Fluid Mechanics',
  integratorLabel: 'Exact Navier-Stokes + RK4',
  description:
    'Visualize exact laminar Navier-Stokes velocity profiles in a cylindrical pipe (Hagen-Poiseuille) and between parallel shear plates (Couette-Poiseuille), highlighting the no-slip boundary condition and viscous shear stress.',
  physicalIntuition:
    'Fluid sticks to solid walls (u = 0 at stationary boundaries). Viscosity μ diffuses momentum inward, producing a parabolic profile under a pressure gradient and a linear shear profile under a moving plate. Flow rate scales dramatically as R⁴ in a pipe.',
  derivationSummary:
    'For steady, fully developed, incompressible laminar flow (∂u/∂x = 0), the Navier-Stokes momentum equation simplifies to μ ∇²u = dP/dx. Integrating twice with no-slip boundary conditions gives the exact parabolic and Couette-Poiseuille solutions.',
  equations: [
    {
      name: 'Hagen-Poiseuille Pipe Profile & Flow Rate',
      latex: String.raw`u(r) = \frac{\Delta P}{4\mu L}\left(R^2 - r^2\right), \qquad Q = \frac{\pi R^4 \Delta P}{8\mu L}`,
      legend: [
        { symbol: 'u(r)', meaning: 'Axial velocity at radius r', units: 'm/s' },
        { symbol: String.raw`\Delta P / L`, meaning: 'Axial pressure gradient magnitude', units: 'Pa/m' },
        { symbol: String.raw`\mu`, meaning: 'Dynamic viscosity', units: 'Pa·s' },
        { symbol: 'Q', meaning: 'Volumetric flow rate', units: 'm³/s' },
      ],
    },
    {
      name: 'Couette-Poiseuille Channel Profile',
      latex: String.raw`u(y) = U\frac{y}{H} + \frac{1}{2\mu}\left(-\frac{dP}{dx}\right) y(H - y), \qquad \tau_{xy} = \mu\frac{du}{dy}`,
      legend: [
        { symbol: 'U', meaning: 'Upper plate tangential speed', units: 'm/s' },
        { symbol: 'H', meaning: 'Channel gap height', units: 'm' },
        { symbol: String.raw`\tau_{xy}`, meaning: 'Viscous shear stress', units: 'Pa' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Flow Geometry',
      type: 'select',
      default: 'pipe',
      options: [
        { value: 'pipe', label: 'Cylindrical Pipe (Hagen-Poiseuille)' },
        { value: 'couette', label: 'Parallel Plates (Couette-Poiseuille)' },
      ],
      onChangeReset: true,
    },
    { key: 'dpDx', label: 'Pressure Drop −dP/dx', type: 'range', min: -20, max: 60, step: 2, default: 28, unit: 'Pa/m' },
    { key: 'mu', label: 'Viscosity μ', type: 'range', min: 0.4, max: 4.0, step: 0.1, default: 1.2, unit: 'Pa·s' },
    { key: 'pipeRadius', label: 'Pipe Radius R', type: 'range', min: 0.8, max: 2.2, step: 0.1, default: 1.6, unit: 'm', group: 'pipe' },
    { key: 'gapHeight', label: 'Channel Gap H', type: 'range', min: 1.5, max: 4.0, step: 0.1, default: 3.0, unit: 'm', group: 'couette' },
    { key: 'plateSpeed', label: 'Top Plate Speed U', type: 'range', min: -3.0, max: 5.0, step: 0.2, default: 2.4, unit: 'm/s', group: 'couette' },
    { key: 'showVectors', label: 'Show 3D Profile Vectors', type: 'toggle', default: true },
  ],
  presets: [
    { name: 'Pipe Parabolic Laminar', values: { mode: 'pipe', dpDx: 30, mu: 1.2, pipeRadius: 1.6 } },
    { name: 'Pure Couette Linear Shear', values: { mode: 'couette', dpDx: 0, mu: 1.0, gapHeight: 3.0, plateSpeed: 3.0 } },
    { name: 'Adverse Pressure Backflow', values: { mode: 'couette', dpDx: -16, mu: 1.0, gapHeight: 3.2, plateSpeed: 2.2 } },
    { name: 'Combined Poiseuille + Couette', values: { mode: 'couette', dpDx: 22, mu: 1.2, gapHeight: 3.0, plateSpeed: 2.0 } },
  ],
  cameraDefaults: {
    iso: { pos: [7.5, 5.2, 10.5], target: [0, 0.5, 0] },
    top: { pos: [0, 15, 0.01], target: [0, 0, 0] },
    front: { pos: [0, 1.5, 13], target: [0, 0.5, 0] },
    side: { pos: [14, 1.5, 0], target: [0, 0.5, 0] },
  },

  init(scene, context) {
    this.scene = scene;
    this.context = context;
    this.params = context.params;

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.grid = createStudioGrid(22, 22);
    this.grid.position.y = -2.4;
    this.root.add(this.grid);

    this.lenX = 12.0;

    // Pipe container
    this.pipeGroup = new THREE.Group();
    this.root.add(this.pipeGroup);
    const cylGeo = new THREE.CylinderGeometry(1, 1, this.lenX, 32, 1, true);
    cylGeo.rotateZ(Math.PI / 2);
    this.pipeShell = new THREE.Mesh(
      cylGeo,
      new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false })
    );
    this.pipeWire = new THREE.LineSegments(
      new THREE.WireframeGeometry(cylGeo),
      new THREE.LineBasicMaterial({ color: 0x3f3f46, transparent: true, opacity: 0.35 })
    );
    this.pipeGroup.add(this.pipeShell, this.pipeWire);

    // Channel container
    this.channelGroup = new THREE.Group();
    this.root.add(this.channelGroup);
    const plateGeo = new THREE.BoxGeometry(this.lenX, 0.14, 3.6);
    this.bottomPlate = new THREE.Mesh(
      plateGeo,
      new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.4, metalness: 0.5 })
    );
    this.bottomPlate.position.y = -0.07;

    this.topPlate = new THREE.Mesh(
      plateGeo,
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.3, transparent: true, opacity: 0.55 })
    );
    // Moving stripe indicators on top plate
    this.plateMarkers = new THREE.Group();
    for (let i = -5; i <= 5; i += 2) {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.18, 3.65),
        new THREE.MeshBasicMaterial({ color: 0xe4e4e7 })
      );
      bar.position.x = i;
      this.plateMarkers.add(bar);
    }
    this.topPlate.add(this.plateMarkers);
    this.channelGroup.add(this.bottomPlate, this.topPlate);

    // Profile Vector Arrows at x = -0.6
    this.vecGroup = new THREE.Group();
    this.root.add(this.vecGroup);
    this.vecCount = 15;
    this.profileArrows = [];
    for (let i = 0; i < this.vecCount; i++) {
      const arr = new VectorArrow3D(0x38bdf8, { shaftRadius: 0.025, headRadius: 0.075, headLength: 0.2 });
      this.vecGroup.add(arr.group);
      this.profileArrows.push(arr);
    }

    // Tracers via InstancedMesh
    this.N = 400;
    this.tracers = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.065, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
      this.N
    );
    this.tracers.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.root.add(this.tracers);

    this.pX = new Float64Array(this.N);
    this.pCoord1 = new Float64Array(this.N); // r/R in pipe, y/H in couette
    this.pCoord2 = new Float64Array(this.N); // theta in pipe, z in couette
    this._dummy = new THREE.Object3D();
    this._color = new THREE.Color();

    this.reset();
  },

  reset() {
    this.simTime = 0;
    this.plateMarkerOffset = 0;
    for (let i = 0; i < this.N; i++) {
      this.pX[i] = (Math.random() - 0.5) * this.lenX;
      if (this.params.mode === 'pipe') {
        this.pCoord1[i] = (Math.random() * 2 - 1) * 0.96; // signed vertical slice or radial
        this.pCoord2[i] = Math.random() * Math.PI * 2;
      } else {
        this.pCoord1[i] = 0.02 + Math.random() * 0.96; // y / H
        this.pCoord2[i] = (Math.random() - 0.5) * 3.2; // z
      }
    }
    this._syncGeometry();
    this._syncVisuals();
  },

  onParamChange() {
    this._syncGeometry();
    this._syncVisuals();
  },

  _syncGeometry() {
    const p = this.params;
    const isPipe = p.mode === 'pipe';
    this.pipeGroup.visible = isPipe;
    this.channelGroup.visible = !isPipe;

    if (isPipe) {
      this.pipeShell.scale.set(1, p.pipeRadius, p.pipeRadius);
      this.pipeWire.scale.set(1, p.pipeRadius, p.pipeRadius);
    } else {
      this.bottomPlate.position.y = -p.gapHeight * 0.5 - 0.07;
      this.topPlate.position.y = p.gapHeight * 0.5 + 0.07;
    }
  },

  _evalVelocity(frac) {
    const p = this.params;
    if (p.mode === 'pipe') {
      const dp = Math.max(0, p.dpDx);
      const R = p.pipeRadius;
      const r = Math.abs(frac) * R;
      return (dp / (4 * p.mu)) * (R * R - r * r);
    }
    const H = p.gapHeight;
    const y = frac * H; // frac in [0, 1]
    return p.plateSpeed * frac + (p.dpDx / (2 * p.mu)) * y * (H - y);
  },

  step(dt) {
    const p = this.params;
    const clampedDt = Math.min(dt, 0.05);
    const halfLen = this.lenX * 0.5;

    substepLoop(clampedDt, 0.008, (subDt) => {
      for (let i = 0; i < this.N; i++) {
        const u = this._evalVelocity(this.pCoord1[i]);
        let x = this.pX[i] + u * subDt;
        if (x > halfLen) x -= this.lenX;
        else if (x < -halfLen) x += this.lenX;
        this.pX[i] = x;
      }
      if (p.mode === 'couette') {
        this.plateMarkerOffset = (this.plateMarkerOffset + p.plateSpeed * subDt) % 2.0;
      }
      this.simTime += subDt;
    });

    this._syncVisuals();
  },

  _syncVisuals() {
    const p = this.params;
    const isPipe = p.mode === 'pipe';
    const uRef = isPipe
      ? Math.max(0.5, (Math.max(0, p.dpDx) * p.pipeRadius ** 2) / (4 * p.mu))
      : Math.max(0.5, Math.abs(p.plateSpeed) + (Math.abs(p.dpDx) * p.gapHeight ** 2) / (8 * p.mu));

    for (let i = 0; i < this.N; i++) {
      const f = this.pCoord1[i];
      const u = this._evalVelocity(f);
      if (isPipe) {
        const r = Math.abs(f) * p.pipeRadius;
        const th = this.pCoord2[i];
        this._dummy.position.set(this.pX[i], r * Math.sin(th), r * Math.cos(th));
      } else {
        const y = (f - 0.5) * p.gapHeight;
        this._dummy.position.set(this.pX[i], y, this.pCoord2[i]);
      }
      this._dummy.scale.setScalar(1);
      this._dummy.updateMatrix();
      this.tracers.setMatrixAt(i, this._dummy.matrix);

      velocityColor(u, uRef, this._color);
      this.tracers.setColorAt(i, this._color);
    }
    this.tracers.instanceMatrix.needsUpdate = true;
    if (this.tracers.instanceColor) this.tracers.instanceColor.needsUpdate = true;

    if (!isPipe) {
      this.plateMarkers.position.x = this.plateMarkerOffset;
    }

    // Update 3D velocity profile vector arrows
    this.vecGroup.visible = Boolean(p.showVectors);
    if (p.showVectors) {
      const vScale = Math.min(1.5, 3.2 / Math.max(0.5, uRef));
      for (let i = 0; i < this.vecCount; i++) {
        const s = i / (this.vecCount - 1);
        const f = isPipe ? -0.94 + s * 1.88 : 0.04 + s * 0.92;
        const y = isPipe ? f * p.pipeRadius : (f - 0.5) * p.gapHeight;
        const u = this._evalVelocity(f);
        this.profileArrows[i].setVector(
          new THREE.Vector3(-1.5, y, 0),
          new THREE.Vector3(u, 0, 0),
          vScale,
          4.2
        );
      }
    }
  },

  getTelemetry() {
    const p = this.params;
    const isPipe = p.mode === 'pipe';
    const profileCurve = [];
    const shearCurve = [];

    let uMax = 0;
    let uMean = 0;
    let wallShear = 0;
    let Q = 0;
    let Re = 0;

    if (isPipe) {
      const dp = Math.max(0, p.dpDx);
      const R = p.pipeRadius;
      uMax = (dp * R * R) / (4 * p.mu);
      uMean = 0.5 * uMax;
      wallShear = (R * dp) / 2;
      Q = (Math.PI * Math.pow(R, 4) * dp) / (8 * p.mu);
      Re = (1000 * uMean * (2 * R)) / p.mu;

      for (let i = 0; i <= 60; i++) {
        const r = -R + (i / 60) * 2 * R;
        const u = (dp / (4 * p.mu)) * (R * R - r * r);
        const tau = -(dp / 2) * r;
        profileCurve.push([u, r]);
        shearCurve.push([tau, r]);
      }
    } else {
      const H = p.gapHeight;
      Q = 0.5 * p.plateSpeed * H + (p.dpDx * Math.pow(H, 3)) / (12 * p.mu); // per unit width
      uMean = Q / H;
      wallShear = p.mu * (p.plateSpeed / H) + 0.5 * p.dpDx * H;
      Re = (1000 * Math.abs(uMean) * H) / p.mu;

      for (let i = 0; i <= 60; i++) {
        const f = i / 60;
        const y = f * H;
        const u = this._evalVelocity(f);
        const dudy = p.plateSpeed / H + (p.dpDx / (2 * p.mu)) * (H - 2 * y);
        const tau = p.mu * dudy;
        if (Math.abs(u) > Math.abs(uMax)) uMax = u;
        profileCurve.push([u, y]);
        shearCurve.push([tau, y]);
      }
    }

    return {
      metrics: [
        { label: isPipe ? 'Centerline u_max' : 'Peak Speed u_max', value: `${uMax.toFixed(2)} m/s`, color: 'text-sky-400' },
        { label: 'Mean Velocity u_avg', value: `${uMean.toFixed(2)} m/s`, color: 'text-emerald-400' },
        { label: isPipe ? 'Flow Rate Q' : 'Unit Flux q = Q/W', value: `${Q.toFixed(2)} ${isPipe ? 'm³/s' : 'm²/s'}`, color: 'text-amber-400' },
        { label: 'Wall Shear τ_w', value: `${wallShear.toFixed(2)} Pa`, color: 'text-rose-400' },
        { label: 'Reynolds Number Re', value: `${Re.toFixed(0)}`, color: Re < 2300 ? 'text-emerald-400' : 'text-amber-400' },
        { label: 'Regime', value: Re < 2300 ? 'Laminar (Re < 2300)' : 'Transitional' },
      ],
      charts: [
        {
          title: isPipe ? 'Velocity Profile u(r)' : 'Velocity Profile u(y)',
          xLabel: 'Velocity u (m/s)',
          height: 165,
          series: [{ label: 'u (m/s)', color: '#38BDF8', data: profileCurve, lineWidth: 2.2 }],
        },
        {
          title: isPipe ? 'Shear Stress τ(r)' : 'Shear Stress τ(y)',
          xLabel: 'Shear Stress τ (Pa)',
          height: 155,
          series: [{ label: 'τ (Pa)', color: '#F59E0B', data: shearCurve, lineWidth: 2 }],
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
