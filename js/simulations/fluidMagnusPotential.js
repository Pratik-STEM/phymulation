import * as THREE from 'three';
import { substepLoop } from '../core/integrators.js';
import { VectorArrow3D, createStudioGrid, disposeObject3D } from '../core/threeHelpers.js';

function cpToColor(cp, out) {
  // Cp in [-3 .. +1]: negative Cp (low pressure / fast) -> cyan/emerald, positive Cp (stagnation) -> rose/amber
  if (cp >= 0) {
    const k = Math.min(1, cp);
    out.setRGB(0.25 + 0.72 * k, 0.75 - 0.35 * k, 0.9 - 0.65 * k);
  } else {
    const k = Math.min(1, -cp / 3.0);
    out.setRGB(0.15 - 0.05 * k, 0.75 + 0.2 * k, 0.95);
  }
}

export const fluidMagnusPotentialModule = {
  id: 'fluid-magnus-potential',
  title: 'Magnus Effect & Potential Flow Lift',
  category: 'Fluid Mechanics',
  integratorLabel: 'RK4 Potential Streamlines',
  description:
    'Exact 3D potential-flow superposition of a uniform stream, doublet, and point vortex around a spinning cylinder, demonstrating the Magnus effect, moving stagnation points, and the Kutta-Joukowski lift theorem.',
  physicalIntuition:
    'Adding clockwise circulation Γ accelerates flow over the top of the cylinder and slows flow underneath. By Bernoulli’s equation, the resulting pressure asymmetry creates net upward aerodynamic lift L′ = ρ U_∞ Γ perpendicular to the freestream—the same physics behind curveballs and Flettner rotor ships.',
  derivationSummary:
    'Superposing complex potential W(z) = U_∞(z + R²/z) + (iΓ/2π)ln(z) gives exact analytical velocity u(x,y) and surface pressure C_p(θ) = 1 - [2sinθ + Γ/(2π R U_∞)]². Streamlines and Lagrangian tracers advance via RK4.',
  equations: [
    {
      name: 'Kutta-Joukowski Lift & Circulation',
      latex: String.raw`L' = \rho\, U_\infty\, \Gamma, \qquad \Gamma = 2\pi R^2 \Omega_{\text{eff}}`,
      legend: [
        { symbol: "L'", meaning: 'Aerodynamic lift force per unit span', units: 'N/m' },
        { symbol: String.raw`U_\infty`, meaning: 'Freestream inflow velocity', units: 'm/s' },
        { symbol: String.raw`\Gamma`, meaning: 'Bound aerodynamic circulation', units: 'm²/s' },
        { symbol: String.raw`\rho`, meaning: 'Fluid density', units: 'kg/m³' },
      ],
    },
    {
      name: 'Surface Pressure Coefficient & Stagnation',
      latex: String.raw`C_p(\theta) = 1 - \left(2\sin\theta + \frac{\Gamma}{2\pi R U_\infty}\right)^2, \qquad \sin\theta_s = -\frac{\Gamma}{4\pi R U_\infty}`,
      legend: [
        { symbol: String.raw`C_p(\theta)`, meaning: 'Dimensionless surface pressure coefficient', units: '—' },
        { symbol: String.raw`\theta_s`, meaning: 'Stagnation point angular location', units: 'rad' },
      ],
    },
  ],
  parameters: [
    { key: 'uInf', label: 'Freestream Speed U_∞', type: 'range', min: 1.0, max: 6.0, step: 0.2, default: 3.0, unit: 'm/s' },
    { key: 'gamma', label: 'Circulation Γ', type: 'range', min: -35, max: 35, step: 1, default: 16, unit: 'm²/s' },
    { key: 'radius', label: 'Cylinder Radius R', type: 'range', min: 0.7, max: 1.8, step: 0.05, default: 1.2, unit: 'm' },
    { key: 'rho', label: 'Fluid Density ρ', type: 'range', min: 1.0, max: 1000, step: 10, default: 1.225, unit: 'kg/m³' },
    { key: 'showStreamlines', label: 'Show Potential Streamlines', type: 'toggle', default: true },
    { key: 'showLiftVector', label: 'Show Kutta-Joukowski Lift', type: 'toggle', default: true },
  ],
  presets: [
    { name: 'Standard Upward Magnus Lift', values: { uInf: 3.0, gamma: 16, radius: 1.2, rho: 1.225 } },
    { name: 'Zero Spin Symmetric Potential Flow', values: { uInf: 3.2, gamma: 0, radius: 1.2, rho: 1.225 } },
    { name: 'Critical Merged Stagnation (Γ = 4πRU)', values: { uInf: 2.5, gamma: 35, radius: 1.1, rho: 1.225 } },
    { name: 'Reverse Downforce Spin (−Γ)', values: { uInf: 3.2, gamma: -20, radius: 1.2, rho: 1.225 } },
  ],
  cameraDefaults: {
    iso: { pos: [7, 5.5, 11.5], target: [0, 0.2, 0] },
    top: { pos: [0, 15, 0.01], target: [0, 0, 0] },
    front: { pos: [0, 0.5, 14.5], target: [0, 0.2, 0] },
    side: { pos: [15, 1, 0], target: [0, 0.2, 0] },
  },

  init(scene, context) {
    this.scene = scene;
    this.context = context;
    this.params = context.params;

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.grid = createStudioGrid(24, 24);
    this.grid.position.y = -3.8;
    this.root.add(this.grid);

    // Rotating 3D Cylinder along Z axis
    this.cylGroup = new THREE.Group();
    const cylGeo = new THREE.CylinderGeometry(1, 1, 3.2, 36);
    cylGeo.rotateX(Math.PI / 2);
    this.cylMesh = new THREE.Mesh(
      cylGeo,
      new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.65, roughness: 0.25 })
    );
    this.cylGroup.add(this.cylMesh);

    // Visual rotation marker ribs on cylinder
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const rib = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.1, 3.24),
        new THREE.MeshBasicMaterial({ color: i === 0 ? 0x38bdf8 : 0x71717a })
      );
      rib.position.set(Math.cos(ang), Math.sin(ang), 0);
      rib.rotation.z = ang;
      this.cylGroup.add(rib);
    }
    this.root.add(this.cylGroup);

    // Stagnation point markers
    const stagGeo = new THREE.SphereGeometry(0.11, 14, 14);
    const stagMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
    this.stag1 = new THREE.Mesh(stagGeo, stagMat);
    this.stag2 = new THREE.Mesh(stagGeo, stagMat);
    this.root.add(this.stag1, this.stag2);

    // Lift Vector Arrow
    this.liftArrow = new VectorArrow3D(0x10b981, { shaftRadius: 0.06, headRadius: 0.16, headLength: 0.4 });
    this.root.add(this.liftArrow.group);

    // Streamlines Pool
    this.streamGroup = new THREE.Group();
    this.root.add(this.streamGroup);
    this.streamLines = [];
    this.streamSeedsY = [];
    const numLines = 15;
    for (let i = 0; i < numLines; i++) {
      const ySeed = -3.4 + (i / (numLines - 1)) * 6.8;
      this.streamSeedsY.push(ySeed);
      const ptsCount = 90;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ptsCount * 3), 3));
      geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(ptsCount * 3), 3));
      const line = new THREE.Line(
        geo,
        new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.72 })
      );
      this.streamGroup.add(line);
      this.streamLines.push(line);
    }

    // Advected Tracer Particles
    this.N = 320;
    this.tracers = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.065, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
      this.N
    );
    this.tracers.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.root.add(this.tracers);

    this.px = new Float64Array(this.N);
    this.py = new Float64Array(this.N);
    this.pz = new Float64Array(this.N);
    this._dummy = new THREE.Object3D();
    this._color = new THREE.Color();

    this.reset();
  },

  _velAt(x, y) {
    const p = this.params;
    const R = p.radius;
    const U = p.uInf;
    const r2 = Math.max(R * R * 0.25, x * x + y * y);
    const r4 = r2 * r2;
    const R2 = R * R;
    const gFactor = p.gamma / (2 * Math.PI * r2);

    const ux = U * (1 - (R2 * (x * x - y * y)) / r4) + gFactor * y;
    const uy = -U * ((2 * R2 * x * y) / r4) - gFactor * x;
    return [ux, uy];
  },

  _rk4StepXY(x, y, dt) {
    const [k1x, k1y] = this._velAt(x, y);
    const [k2x, k2y] = this._velAt(x + 0.5 * dt * k1x, y + 0.5 * dt * k1y);
    const [k3x, k3y] = this._velAt(x + 0.5 * dt * k2x, y + 0.5 * dt * k2y);
    const [k4x, k4y] = this._velAt(x + dt * k3x, y + dt * k3y);
    return [
      x + (dt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x),
      y + (dt / 6) * (k1y + 2 * k2y + 2 * k3y + k4y),
    ];
  },

  reset() {
    this.simTime = 0;
    const R = this.params.radius;
    for (let i = 0; i < this.N; i++) {
      let x = -7.5 + Math.random() * 15.0;
      let y = -3.4 + Math.random() * 6.8;
      if (x * x + y * y < (R + 0.12) ** 2) {
        x = -7.5 + Math.random() * 2.0;
      }
      this.px[i] = x;
      this.py[i] = y;
      this.pz[i] = (Math.random() - 0.5) * 2.8;
    }
    this._rebuildFieldOverlays();
    this._syncVisuals();
  },

  onParamChange() {
    this._rebuildFieldOverlays();
    this._syncVisuals();
  },

  _rebuildFieldOverlays() {
    const p = this.params;
    const R = p.radius;
    this.cylGroup.scale.set(R, R, 1);

    // Update stagnation points
    const k = p.gamma / (4 * Math.PI * R * Math.max(0.1, p.uInf));
    if (Math.abs(k) <= 1.0) {
      const th1 = Math.asin(-k);
      const th2 = Math.PI - th1;
      this.stag1.position.set(R * Math.cos(th1), R * Math.sin(th1), 1.62);
      this.stag2.position.set(R * Math.cos(th2), R * Math.sin(th2), 1.62);
      this.stag1.visible = true;
      this.stag2.visible = true;
    } else {
      // Single off-body stagnation point along x = 0
      const sign = Math.sign(k);
      const absK = Math.abs(k);
      const rMag = R * (absK + Math.sqrt(absK * absK - 1));
      this.stag1.position.set(0, -sign * rMag, 1.62);
      this.stag1.visible = true;
      this.stag2.visible = false;
    }

    // Update Lift Vector
    this.liftArrow.setVisible(Boolean(p.showLiftVector));
    if (p.showLiftVector) {
      const liftDir = Math.sign(p.gamma);
      const liftMag = Math.min(3.8, Math.abs(p.gamma) * 0.11 * (p.uInf / 3.0));
      this.liftArrow.setVector(
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, liftDir * liftMag, 0),
        1.0,
        3.8
      );
    }

    // Recompute streamlines via RK4
    this.streamGroup.visible = Boolean(p.showStreamlines);
    if (p.showStreamlines) {
      const U = Math.max(0.2, p.uInf);
      const stepDt = 0.06 / (U / 3.0);
      for (let l = 0; l < this.streamLines.length; l++) {
        const line = this.streamLines[l];
        const posAttr = line.geometry.attributes.position;
        const colAttr = line.geometry.attributes.color;
        let x = -7.5;
        let y = this.streamSeedsY[l];
        const ptsCount = posAttr.count;

        for (let i = 0; i < ptsCount; i++) {
          posAttr.setXYZ(i, x, y, 0);
          const [ux, uy] = this._velAt(x, y);
          const cp = 1 - (ux * ux + uy * uy) / (U * U);
          cpToColor(cp, this._color);
          colAttr.setXYZ(i, this._color.r, this._color.g, this._color.b);

          const [nx, ny] = this._rk4StepXY(x, y, stepDt);
          // Guard against entering cylinder
          const rNext = Math.hypot(nx, ny);
          if (rNext < R * 1.02) {
            const ang = Math.atan2(ny, nx);
            x = R * 1.03 * Math.cos(ang);
            y = R * 1.03 * Math.sin(ang);
          } else {
            x = nx;
            y = ny;
          }
        }
        posAttr.needsUpdate = true;
        colAttr.needsUpdate = true;
      }
    }
  },

  step(dt) {
    const p = this.params;
    const clampedDt = Math.min(dt, 0.05);
    const R = p.radius;

    substepLoop(clampedDt, 0.008, (subDt) => {
      for (let i = 0; i < this.N; i++) {
        let [nx, ny] = this._rk4StepXY(this.px[i], this.py[i], subDt);
        const r = Math.hypot(nx, ny);
        if (r < R * 1.03) {
          const ang = Math.atan2(ny, nx);
          nx = R * 1.04 * Math.cos(ang);
          ny = R * 1.04 * Math.sin(ang);
        }
        if (nx > 7.5 || nx < -7.6 || Math.abs(ny) > 4.2) {
          nx = -7.5;
          ny = -3.4 + Math.random() * 6.8;
        }
        this.px[i] = nx;
        this.py[i] = ny;
      }
      this.simTime += subDt;
    });

    // Spin cylinder proportionally to circulation (clockwise for +Gamma)
    const omega = p.gamma / (2 * Math.PI * R * R);
    this.cylGroup.rotation.z -= omega * clampedDt;

    this._syncVisuals();
  },

  _syncVisuals() {
    const U = Math.max(0.2, this.params.uInf);
    for (let i = 0; i < this.N; i++) {
      const x = this.px[i];
      const y = this.py[i];
      this._dummy.position.set(x, y, this.pz[i]);
      this._dummy.scale.setScalar(1);
      this._dummy.updateMatrix();
      this.tracers.setMatrixAt(i, this._dummy.matrix);

      const [ux, uy] = this._velAt(x, y);
      const cp = 1 - (ux * ux + uy * uy) / (U * U);
      cpToColor(cp, this._color);
      this.tracers.setColorAt(i, this._color);
    }
    this.tracers.instanceMatrix.needsUpdate = true;
    if (this.tracers.instanceColor) this.tracers.instanceColor.needsUpdate = true;
  },

  getTelemetry() {
    const p = this.params;
    const R = p.radius;
    const U = p.uInf;
    const liftPerSpan = p.rho * U * p.gamma;
    const cl = p.gamma / (R * U); // L' / (0.5 * rho * U^2 * 2R) = Gamma / (R * U)
    const spinRatio = p.gamma / (2 * Math.PI * R * U);
    const k = p.gamma / (4 * Math.PI * R * U);
    const stagDeg = Math.abs(k) <= 1 ? ((Math.asin(-k) * 180) / Math.PI).toFixed(1) + '°' : 'Detached';

    const cpCurve = [];
    for (let deg = 0; deg <= 360; deg += 4) {
      const th = (deg * Math.PI) / 180;
      const uThetaOverU = 2 * Math.sin(th) + p.gamma / (2 * Math.PI * R * U);
      const cp = 1 - uThetaOverU * uThetaOverU;
      cpCurve.push([deg, cp]);
    }

    return {
      metrics: [
        { label: 'Lift / Span L′', value: `${liftPerSpan.toFixed(1)} N/m`, color: 'text-emerald-400' },
        { label: 'Lift Coeff C_L', value: `${cl.toFixed(2)}`, color: 'text-sky-400' },
        { label: 'Circulation Γ', value: `${p.gamma.toFixed(1)} m²/s` },
        { label: 'Spin Ratio ΩR/U_∞', value: `${spinRatio.toFixed(2)}` },
        { label: 'Stagnation θ_s', value: stagDeg, color: 'text-rose-400' },
        { label: 'Min C_p (Top)', value: `${(1 - (2 + Math.abs(spinRatio)) ** 2).toFixed(2)}` },
      ],
      charts: [
        {
          title: 'Surface Pressure Coefficient C_p(θ)',
          xLabel: 'Angle θ (°)',
          height: 185,
          xMin: 0,
          xMax: 360,
          series: [
            { label: 'C_p(θ)', color: '#38BDF8', data: cpCurve, fillColor: 'rgba(56, 189, 248, 0.14)', lineWidth: 2 },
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
