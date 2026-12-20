import * as THREE from 'three';
import { rk4Step, substepLoop } from '../core/integrators.js';
import { Trail3D, createStudioGrid, disposeObject3D } from '../core/threeHelpers.js';

export const mathDynamicalEigensystemsModule = {
  id: 'math-dynamical-eigensystems',
  title: '3D Eigensystems & Strange Attractors',
  category: 'Mathematical Physics',
  integratorLabel: 'RK4 Dynamical Flows',
  interactionHint: 'Click viewport to re-seed trajectories with fresh initial conditions',
  description:
    'Analyze linear and nonlinear differential equations in 3D state space: visualize invariant eigenplanes and complex-eigenvalue spiral flows for ẋ = Ax, or explore deterministic chaos and Lyapunov divergence on the Lorenz and Rössler strange attractors.',
  physicalIntuition:
    'Near any hyperbolic equilibrium, linearizing f(x) gives the Jacobian A whose eigenvalues λ = σ ± iω dictate stability: Re(λ) < 0 attracts trajectories inward, while Im(λ) ≠ 0 induces rotation. In nonlinear dissipative systems like Lorenz (∇·f < 0), trajectories compress onto a zero-volume fractal strange attractor while nearby points diverge exponentially.',
  derivationSummary:
    'All trajectories integrate via 4th-order Runge-Kutta. For linear systems, trace(A) = ∑λ_i gives phase-volume contraction rate ∇·(Ax) = 2σ + λ₃. For Lorenz/Rössler, a perturbed twin (|δ₀| = 10⁻³) tracks sensitive dependence.',
  equations: [
    {
      name: '3D Linear Dynamical System & Eigenvalues',
      latex: String.raw`\dot{\vec{x}} = \mathbf{A}\vec{x}, \qquad \mathbf{A} = \begin{pmatrix} \sigma & 0 & -\omega \\ 0 & \lambda_3 & 0 \\ \omega & 0 & \sigma \end{pmatrix}, \qquad \lambda_{1,2} = \sigma \pm i\omega`,
      legend: [
        { symbol: String.raw`\sigma`, meaning: 'Real part of planar eigenvalues (growth/decay)', units: '1/s' },
        { symbol: String.raw`\omega`, meaning: 'Imaginary rotation frequency in (X, Z)', units: 'rad/s' },
        { symbol: String.raw`\lambda_3`, meaning: 'Real eigenvalue along Y eigenvector', units: '1/s' },
      ],
    },
    {
      name: 'Lorenz System (Deterministic Chaos)',
      latex: String.raw`\dot{x} = \sigma_L(y - x), \quad \dot{y} = x(\rho - z) - y, \quad \dot{z} = xy - \beta z`,
      legend: [
        { symbol: String.raw`\sigma_L, \rho, \beta`, meaning: 'Prandtl, Rayleigh & geometric parameters', units: '—' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Dynamical System',
      type: 'select',
      default: 'lorenz',
      options: [
        { value: 'lorenz', label: 'Lorenz Strange Attractor (Chaos)' },
        { value: 'rossler', label: 'Rössler Band Attractor' },
        { value: 'linear', label: '3D Linear Eigensystem ẋ = Ax' },
      ],
      onChangeReset: true,
    },
    // Linear matrix params
    { key: 'sigma', label: 'Planar Real Part σ', type: 'range', min: -1.5, max: 1.0, step: 0.05, default: -0.25, unit: '', group: 'linear' },
    { key: 'omega', label: 'Planar Freq ω', type: 'range', min: 0.0, max: 4.0, step: 0.1, default: 2.2, unit: 'rad/s', group: 'linear' },
    { key: 'lambda3', label: 'Vertical Eigenvalue λ₃', type: 'range', min: -2.0, max: 1.5, step: 0.05, default: -0.6, unit: '', group: 'linear' },

    // Lorenz params
    { key: 'lorenzRho', label: 'Rayleigh ρ', type: 'range', min: 10, max: 45, step: 0.5, default: 28, unit: '', group: 'lorenz' },
    { key: 'lorenzSigma', label: 'Prandtl σ_L', type: 'range', min: 4, max: 18, step: 0.5, default: 10, unit: '', group: 'lorenz' },
    { key: 'lorenzBeta', label: 'Geometry β', type: 'range', min: 0.5, max: 5.0, step: 0.1, default: 2.67, unit: '', group: 'lorenz' },

    // Rossler params
    { key: 'rosslerC', label: 'Bifurcation Param c', type: 'range', min: 2.0, max: 9.0, step: 0.1, default: 5.7, unit: '', group: 'rossler' },

    { key: 'showTwin', label: 'Show Chaos Twin (δ₀ = 0.001)', type: 'toggle', default: true },
  ],
  presets: [
    { name: 'Lorenz Butterfly (ρ = 28)', values: { mode: 'lorenz', lorenzRho: 28, lorenzSigma: 10, lorenzBeta: 2.67, showTwin: true } },
    { name: 'Rössler Chaos Band (c = 5.7)', values: { mode: 'rossler', rosslerC: 5.7, showTwin: true } },
    { name: '3D Spiral Sink (σ<0, λ₃<0)', values: { mode: 'linear', sigma: -0.25, omega: 2.2, lambda3: -0.6 } },
    { name: '3D Saddle-Focus (σ<0, λ₃>0)', values: { mode: 'linear', sigma: -0.3, omega: 2.5, lambda3: 0.45 } },
  ],
  cameraDefaults: {
    iso: { pos: [9.5, 8.0, 11.5], target: [0, 1.8, 0] },
    top: { pos: [0, 17, 0.01], target: [0, 0, 0] },
    front: { pos: [0, 2.5, 14], target: [0, 1.8, 0] },
    side: { pos: [14, 2.5, 0], target: [0, 1.8, 0] },
  },

  init(scene, context) {
    this.scene = scene;
    this.context = context;
    this.params = context.params;

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.grid = createStudioGrid(20, 20);
    this.grid.position.y = -2.2;
    this.root.add(this.grid);

    // Linear Eigenplane & Y-eigenvector guide
    this.eigenGroup = new THREE.Group();
    const planeGeo = new THREE.RingGeometry(0.1, 4.5, 48);
    planeGeo.rotateX(-Math.PI / 2);
    this.eigenPlane = new THREE.Mesh(
      planeGeo,
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.07, side: THREE.DoubleSide })
    );
    const yAxisGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, -3.5, 0),
      new THREE.Vector3(0, 4.5, 0),
    ]);
    const yAxis = new THREE.Line(yAxisGeo, new THREE.LineBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.5 }));
    this.eigenGroup.add(this.eigenPlane, yAxis);
    this.root.add(this.eigenGroup);

    // Trajectory pool (up to 14 trajectories for linear swarm, or 2 for Lorenz/Rossler twin)
    this.maxTraj = 14;
    this.trajectories = [];
    for (let i = 0; i < this.maxTraj; i++) {
      const col = i === 0 ? 0x38bdf8 : i === 1 ? 0xf43f5e : new THREE.Color().setHSL((i / this.maxTraj) * 0.75, 0.8, 0.6).getHex();
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(i < 2 ? 0.14 : 0.09, 14, 14),
        new THREE.MeshBasicMaterial({ color: col })
      );
      const trail = new Trail3D(i < 2 ? 1500 : 380, col, i < 2 ? 0.95 : 0.65);
      this.root.add(head, trail.line);
      this.trajectories.push({ head, trail, state: new Float64Array(3), active: false });
    }

    this.scratch = new Float64Array(24);
    this.reset();
  },

  reset() {
    const p = this.params;
    this.simTime = 0;
    const isLinear = p.mode === 'linear';
    this.eigenGroup.visible = isLinear;

    for (let i = 0; i < this.maxTraj; i++) {
      const tr = this.trajectories[i];
      tr.trail.clear();
      if (isLinear) {
        tr.active = true;
        tr.head.visible = true;
        tr.trail.line.visible = true;
        const ang = (i / this.maxTraj) * Math.PI * 2;
        const yOff = (i % 2 === 0 ? 1 : -1) * (1.2 + (i % 3) * 0.7);
        const rad = 3.2;
        tr.state = new Float64Array([rad * Math.cos(ang), yOff, rad * Math.sin(ang)]);
      } else {
        tr.active = i === 0 || (i === 1 && Boolean(p.showTwin));
        tr.head.visible = tr.active;
        tr.trail.line.visible = tr.active;
        if (p.mode === 'lorenz') {
          tr.state = new Float64Array([1.0 + (i === 1 ? 0.001 : 0), 1.0, 1.0]);
        } else {
          tr.state = new Float64Array([0.5 + (i === 1 ? 0.001 : 0), 0.5, 0.5]);
        }
      }
    }

    this.divHistory = [];
    this.xzHistory = [];
    this._syncVisuals();
    this._recordTelemetry();
  },

  onParamChange(key) {
    if (key === 'showTwin' && this.params.mode !== 'linear') {
      this.trajectories[1].active = Boolean(this.params.showTwin);
      this.trajectories[1].head.visible = Boolean(this.params.showTwin);
      this.trajectories[1].trail.line.visible = Boolean(this.params.showTwin);
    }
  },

  onCanvasClick() {
    this.reset();
  },

  _derivs(y, _t, out) {
    const p = this.params;
    const x = y[0], yv = y[1], z = y[2];
    if (p.mode === 'linear') {
      out[0] = p.sigma * x - p.omega * z;
      out[1] = p.lambda3 * yv;
      out[2] = p.omega * x + p.sigma * y[2];
      return;
    }
    if (p.mode === 'lorenz') {
      out[0] = p.lorenzSigma * (yv - x);
      out[1] = x * (p.lorenzRho - z) - yv;
      out[2] = x * yv - p.lorenzBeta * z;
      return;
    }
    // Rossler
    const a = 0.2, b = 0.2, c = p.rosslerC;
    out[0] = -yv - z;
    out[1] = x + a * yv;
    out[2] = b + z * (x - c);
  },

  step(dt) {
    const p = this.params;
    const clampedDt = Math.min(dt, 0.05);
    const timeMul = p.mode === 'lorenz' ? 0.75 : p.mode === 'rossler' ? 1.8 : 1.0;

    substepLoop(clampedDt * timeMul, 0.004, (subDt) => {
      for (const tr of this.trajectories) {
        if (!tr.active) continue;
        tr.state = rk4Step(tr.state, this.simTime, subDt, (y, t, out) => this._derivs(y, t, out), this.scratch);

        if (p.mode === 'linear') {
          const r = Math.hypot(tr.state[0], tr.state[1], tr.state[2]);
          if (r > 7.5 || r < 0.03) {
            const ang = Math.random() * Math.PI * 2;
            const yNew = (Math.random() - 0.5) * 4.5;
            tr.trail.clear();
            tr.state = new Float64Array([3.2 * Math.cos(ang), yNew, 3.2 * Math.sin(ang)]);
          }
        }
      }
      this.simTime += subDt;
    });

    this._syncVisuals();
    this._recordTelemetry();
  },

  _mapToScene(state) {
    const m = this.params.mode;
    if (m === 'lorenz') {
      // Lorenz x,y in ~[-25,25], z in [0, 50] -> map z to +Y vertical
      return [state[0] * 0.2, state[2] * 0.16 - 1.5, state[1] * 0.2];
    }
    if (m === 'rossler') {
      return [state[0] * 0.35, state[2] * 0.22 - 0.5, state[1] * 0.35];
    }
    return [state[0], state[1] + 0.5, state[2]];
  },

  _syncVisuals() {
    for (const tr of this.trajectories) {
      if (!tr.active) continue;
      const [wx, wy, wz] = this._mapToScene(tr.state);
      tr.head.position.set(wx, wy, wz);
      tr.trail.push(wx, wy, wz);
    }
  },

  _recordTelemetry() {
    const s0 = this.trajectories[0].state;
    const s1 = this.trajectories[1].state;
    const delta = Math.hypot(s0[0] - s1[0], s0[1] - s1[1], s0[2] - s1[2]);
    this.divHistory.push([this.simTime, delta]);
    if (this.divHistory.length > 220) this.divHistory.shift();

    this.xzHistory.push([s0[0], this.params.mode === 'lorenz' ? s0[2] : s0[1]]);
    if (this.xzHistory.length > 350) this.xzHistory.shift();
  },

  getTelemetry() {
    const p = this.params;
    const s0 = this.trajectories[0].state;
    const s1 = this.trajectories[1].state;

    if (p.mode === 'linear') {
      const trace = 2 * p.sigma + p.lambda3;
      const kind =
        p.sigma < 0 && p.lambda3 < 0
          ? p.omega > 0.05 ? '3D Spiral Sink' : 'Stable Node'
          : p.sigma > 0 && p.lambda3 > 0
          ? p.omega > 0.05 ? '3D Spiral Source' : 'Unstable Node'
          : p.sigma === 0 && p.lambda3 === 0
          ? 'Neutral Center'
          : '3D Saddle-Focus';

      return {
        metrics: [
          { label: 'Fixed-Point Class', value: kind, color: 'text-sky-400' },
          { label: 'Planar Eigenvalues', value: `${p.sigma.toFixed(2)} ± ${p.omega.toFixed(1)}i`, color: 'text-amber-400' },
          { label: 'Vertical Eigenvalue λ₃', value: `${p.lambda3.toFixed(2)}` },
          { label: 'Phase Divergence tr(A)', value: `${trace.toFixed(2)}`, color: trace < 0 ? 'text-emerald-400' : 'text-rose-400' },
          { label: 'Lead State |x|', value: `${Math.hypot(s0[0], s0[1], s0[2]).toFixed(2)}` },
          { label: 'Active Trajectories', value: `${this.maxTraj}` },
        ],
        charts: [
          {
            title: 'Planar Projection (x₁, x₃)',
            xLabel: 'x₁',
            height: 180,
            series: [{ label: 'Orbit', color: '#38BDF8', data: this.xzHistory, lineWidth: 1.8 }],
          },
        ],
      };
    }

    const delta = Math.hypot(s0[0] - s1[0], s0[1] - s1[1], s0[2] - s1[2]);
    const divRate = p.mode === 'lorenz' ? -(p.lorenzSigma + 1 + p.lorenzBeta) : 0.2 - p.rosslerC;

    return {
      metrics: [
        { label: 'State x', value: `${s0[0].toFixed(2)}`, color: 'text-sky-400' },
        { label: 'State y', value: `${s0[1].toFixed(2)}`, color: 'text-emerald-400' },
        { label: 'State z', value: `${s0[2].toFixed(2)}`, color: 'text-amber-400' },
        { label: 'Twin Divergence |δ|', value: p.showTwin ? `${delta.toFixed(3)}` : 'Off', color: 'text-rose-400' },
        { label: 'Volume Contraction ∇·f', value: `${divRate.toFixed(2)}` },
        { label: 'Attractor', value: p.mode === 'lorenz' ? 'Lorenz Butterfly' : 'Rössler Band' },
      ],
      charts: [
        {
          title: p.mode === 'lorenz' ? 'Lorenz Butterfly Projection (x, z)' : 'Rössler Projection (x, y)',
          xLabel: 'x',
          height: 160,
          series: [{ label: 'Attractor', color: '#38BDF8', data: this.xzHistory, lineWidth: 1.5 }],
          markers: this.xzHistory.length ? [{ x: this.xzHistory[this.xzHistory.length - 1][0], y: this.xzHistory[this.xzHistory.length - 1][1], color: '#F43F5E' }] : [],
        },
        {
          title: 'Twin Trajectory Divergence |δ(t)|',
          xLabel: 'Time t',
          height: 145,
          yMin: 0,
          series: [{ label: '|δ(t)|', color: '#F43F5E', data: this.divHistory, lineWidth: 1.8 }],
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
