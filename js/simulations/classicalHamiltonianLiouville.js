import * as THREE from 'three';
import { substepLoop } from '../core/integrators.js';
import { createStudioGrid, disposeObject3D } from '../core/threeHelpers.js';

export const classicalHamiltonianLiouvilleModule = {
  id: 'classical-hamiltonian-liouville',
  title: "Hamiltonian Phase Flow & Liouville's Theorem",
  category: 'Classical Mechanics',
  integratorLabel: 'Symplectic Störmer-Verlet',
  interactionHint: 'Click anywhere on the (q, p) phase plane to relocate the ensemble patch',
  description:
    'PG Analytical Mechanics: evolve an ensemble of 144 canonical microstates (q, p) on the 3D Hamiltonian surface H(q,p) = T(p) + V(q), demonstrating separatrix saddle stretching and exact phase-space area conservation (Liouville’s Theorem).',
  physicalIntuition:
    'In Hamiltonian mechanics, phase-space flow acts like an incompressible fluid: ∇·(q̇, ṗ) = 0. Even though a square patch of initial conditions shears into a thin, folded filament near a nonlinear separatrix or unstable saddle point, its total phase-space area remains strictly constant.',
  derivationSummary:
    'Because H(q,p) = p²/(2m) + V(q) is separable, symplectic Störmer-Verlet integration guarantees exact area preservation (det J = 1 at every step). We track the perimeter shoelace area A(t)/A₀ live alongside the (q,p) phase portrait.',
  equations: [
    {
      name: "Hamilton's Canonical Equations",
      latex: String.raw`\dot{q} = \frac{\partial H}{\partial p} = \frac{p}{m}, \qquad \dot{p} = -\frac{\partial H}{\partial q} = -\frac{dV}{dq}`,
      legend: [
        { symbol: 'q, p', meaning: 'Generalized coordinate & conjugate momentum', units: 'm, kg·m/s' },
        { symbol: 'H(q, p)', meaning: 'System Hamiltonian (total energy)', units: 'J' },
      ],
    },
    {
      name: "Liouville's Theorem (Incompressible Phase Flow)",
      latex: String.raw`\frac{d\rho}{dt} = \frac{\partial \rho}{\partial t} + \{\rho, H\} = 0, \qquad \frac{d}{dt}\!\iint_{\Omega(t)} dq\,dp = 0`,
      legend: [
        { symbol: String.raw`\rho(q, p, t)`, meaning: 'Phase-space ensemble density', units: '1/(J·s)' },
        { symbol: String.raw`\{\rho, H\}`, meaning: 'Canonical Poisson bracket', units: '—' },
      ],
    },
  ],
  parameters: [
    {
      key: 'system',
      label: 'Hamiltonian System',
      type: 'select',
      default: 'pendulum',
      options: [
        { value: 'pendulum', label: 'Nonlinear Pendulum (Separatrix)' },
        { value: 'double_well', label: 'Duffing Double-Well (Figure-8)' },
        { value: 'anharmonic', label: 'Quartic Anharmonic Shear' },
      ],
      onChangeReset: true,
    },
    { key: 'q0', label: 'Patch Center q₀', type: 'range', min: -3.2, max: 3.2, step: 0.1, default: 1.4, unit: '', onChangeReset: true },
    { key: 'p0', label: 'Patch Center p₀', type: 'range', min: -2.8, max: 2.8, step: 0.1, default: 1.1, unit: '', onChangeReset: true },
    { key: 'patchSize', label: 'Patch Width Δ', type: 'range', min: 0.25, max: 1.2, step: 0.05, default: 0.65, unit: '', onChangeReset: true },
    { key: 'stiffness', label: 'Potential Scale α', type: 'range', min: 0.5, max: 2.5, step: 0.1, default: 1.2, unit: '' },
    { key: 'showSurface', label: 'Show 3D H(q,p) Manifold', type: 'toggle', default: true },
  ],
  presets: [
    { name: 'Pendulum Separatrix Saddle Shear', values: { system: 'pendulum', q0: -2.2, p0: 1.35, patchSize: 0.65, stiffness: 1.2 } },
    { name: 'Pendulum Trapped Libration', values: { system: 'pendulum', q0: 0.9, p0: 0.0, patchSize: 0.6, stiffness: 1.2 } },
    { name: 'Double-Well Homoclinic Loop', values: { system: 'double_well', q0: 0.0, p0: 0.55, patchSize: 0.65, stiffness: 1.4 } },
    { name: 'Anharmonic Differential Twist', values: { system: 'anharmonic', q0: 1.8, p0: 0.0, patchSize: 0.7, stiffness: 1.3 } },
  ],
  cameraDefaults: {
    iso: { pos: [7.5, 8.2, 9.2], target: [0, 1.0, 0] },
    top: { pos: [0, 16, 0.01], target: [0, 0, 0] },
    front: { pos: [0, 3.5, 13], target: [0, 1.2, 0] },
    side: { pos: [13, 3.5, 0], target: [0, 1.2, 0] },
  },

  init(scene, context) {
    this.scene = scene;
    this.context = context;
    this.params = context.params;

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.grid = createStudioGrid(18, 18);
    this.root.add(this.grid);

    // 3D Energy Surface H(q, p) over q in [-5, 5], p in [-4, 4]
    this.surfGeo = new THREE.PlaneGeometry(10, 8, 60, 48);
    this.surfGeo.rotateX(-Math.PI / 2);
    const vCount = this.surfGeo.attributes.position.count;
    this.surfColors = new Float32Array(vCount * 3);
    this.surfGeo.setAttribute('color', new THREE.BufferAttribute(this.surfColors, 3));

    this.surfMesh = new THREE.Mesh(
      this.surfGeo,
      new THREE.MeshBasicMaterial({
        vertexColors: true,
        wireframe: true,
        transparent: true,
        opacity: 0.28,
      })
    );
    this.root.add(this.surfMesh);

    // Clickable phase plane
    this.clickPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 10),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.clickPlane.rotation.x = -Math.PI / 2;
    this.root.add(this.clickPlane);

    // Ensemble points: 12x12 interior grid (144) + 48 perimeter ring points for exact shoelace area!
    this.gridSide = 12;
    this.interiorN = this.gridSide * this.gridSide;
    this.ringN = 48;
    this.totalN = this.interiorN + this.ringN;

    this.qArr = new Float64Array(this.totalN);
    this.pArr = new Float64Array(this.totalN);

    // Instanced spheres on the 3D surface AND projected on the phase plane
    const sphereGeo = new THREE.SphereGeometry(0.075, 10, 10);
    this.surfaceDots = new THREE.InstancedMesh(
      sphereGeo,
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
      this.interiorN
    );
    this.planeDots = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.055, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e }),
      this.interiorN
    );
    this.root.add(this.surfaceDots, this.planeDots);

    // Perimeter closed loop on phase plane
    const ringPos = new Float32Array((this.ringN + 1) * 3);
    this.ringGeo = new THREE.BufferGeometry();
    this.ringGeo.setAttribute('position', new THREE.BufferAttribute(ringPos, 3));
    this.ringLine = new THREE.Line(
      this.ringGeo,
      new THREE.LineBasicMaterial({ color: 0xfbbf24 })
    );
    this.root.add(this.ringLine);

    this._dummy = new THREE.Object3D();
    this.reset();
  },

  _evalH(q, p) {
    const a = this.params.stiffness;
    const sys = this.params.system;
    const T = 0.5 * p * p;
    let V = 0;
    if (sys === 'pendulum') {
      V = a * 1.4 * (1 - Math.cos(q));
    } else if (sys === 'double_well') {
      V = -0.8 * a * q * q + 0.14 * a * Math.pow(q, 4) + 1.15 * a;
    } else {
      V = 0.45 * a * q * q + 0.08 * a * Math.pow(q, 4);
    }
    return T + V;
  },

  _evalForce(q) {
    const a = this.params.stiffness;
    const sys = this.params.system;
    if (sys === 'pendulum') {
      return -a * 1.4 * Math.sin(q);
    }
    if (sys === 'double_well') {
      return 1.6 * a * q - 0.56 * a * q * q * q;
    }
    return -0.9 * a * q - 0.32 * a * q * q * q;
  },

  _updateSurface() {
    this.surfMesh.visible = Boolean(this.params.showSurface);
    const posAttr = this.surfGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const q = posAttr.getX(i);
      const p = posAttr.getZ(i);
      const h = Math.min(7.0, this._evalH(q, p));
      const y = h * 0.48 + 0.35;
      posAttr.setY(i, y);

      const k = Math.min(1, h / 5.5);
      const cIdx = i * 3;
      this.surfColors[cIdx] = 0.12 + 0.65 * k;
      this.surfColors[cIdx + 1] = 0.28 + 0.32 * (1 - k);
      this.surfColors[cIdx + 2] = 0.55 + 0.35 * (1 - k);
    }
    posAttr.needsUpdate = true;
    this.surfGeo.attributes.color.needsUpdate = true;
  },

  _seedPatch(qCenter, pCenter) {
    const d = this.params.patchSize;
    const half = d * 0.5;
    let idx = 0;
    for (let i = 0; i < this.gridSide; i++) {
      for (let j = 0; j < this.gridSide; j++) {
        this.qArr[idx] = qCenter - half + (i / (this.gridSide - 1)) * d;
        this.pArr[idx] = pCenter - half + (j / (this.gridSide - 1)) * d;
        idx++;
      }
    }

    // Perimeter square boundary ordered counter-clockwise for shoelace area
    const sidePts = this.ringN / 4;
    for (let k = 0; k < this.ringN; k++) {
      const seg = Math.floor(k / sidePts);
      const s = (k % sidePts) / sidePts;
      let q = 0, p = 0;
      if (seg === 0) { q = qCenter - half + s * d; p = pCenter - half; }
      else if (seg === 1) { q = qCenter + half; p = pCenter - half + s * d; }
      else if (seg === 2) { q = qCenter + half - s * d; p = pCenter + half; }
      else { q = qCenter - half; p = pCenter + half - s * d; }
      this.qArr[this.interiorN + k] = q;
      this.pArr[this.interiorN + k] = p;
    }

    this.initialArea = d * d;
  },

  reset() {
    this.simTime = 0;
    this._seedPatch(this.params.q0, this.params.p0);
    this._updateSurface();
    this._syncVisuals();
  },

  onParamChange(key) {
    if (key === 'stiffness' || key === 'showSurface') {
      this._updateSurface();
    }
  },

  onCanvasClick(raycaster) {
    const hits = raycaster.intersectObject(this.clickPlane, false);
    if (hits.length > 0) {
      const pt = hits[0].point;
      const q = Math.max(-4.0, Math.min(4.0, pt.x));
      const p = Math.max(-3.0, Math.min(3.0, pt.z));
      this.params.q0 = Number(q.toFixed(1));
      this.params.p0 = Number(p.toFixed(1));
      this._seedPatch(q, p);
      this._syncVisuals();
    }
  },

  step(dt) {
    const clampedDt = Math.min(dt, 0.05);
    // Symplectic Stormer-Verlet (Kick-Drift-Kick) preserves phase-space area exactly
    substepLoop(clampedDt, 0.004, (subDt) => {
      const halfDt = 0.5 * subDt;
      for (let i = 0; i < this.totalN; i++) {
        let q = this.qArr[i];
        let p = this.pArr[i];

        p += this._evalForce(q) * halfDt;
        q += p * subDt;
        p += this._evalForce(q) * halfDt;

        // Wrap pendulum q smoothly across [-2π, 2π] visual band if desired, or keep unwrapped in 2D chart
        this.qArr[i] = q;
        this.pArr[i] = p;
      }
      this.simTime += subDt;
    });

    this._syncVisuals();
  },

  _computeShoelaceArea() {
    let sum = 0;
    for (let k = 0; k < this.ringN; k++) {
      const kNext = (k + 1) % this.ringN;
      const q1 = this.qArr[this.interiorN + k];
      const p1 = this.pArr[this.interiorN + k];
      const q2 = this.qArr[this.interiorN + kNext];
      const p2 = this.pArr[this.interiorN + kNext];
      sum += q1 * p2 - q2 * p1;
    }
    return 0.5 * Math.abs(sum);
  },

  _syncVisuals() {
    const wrapPend = (q) => (this.params.system === 'pendulum' ? ((q + 5) % 10 + 10) % 10 - 5 : Math.max(-5, Math.min(5, q)));

    for (let i = 0; i < this.interiorN; i++) {
      const q = wrapPend(this.qArr[i]);
      const p = Math.max(-4, Math.min(4, this.pArr[i]));
      const ySurf = Math.min(7.0, this._evalH(q, p)) * 0.48 + 0.35;

      this._dummy.position.set(q, ySurf, p);
      this._dummy.scale.setScalar(1);
      this._dummy.updateMatrix();
      this.surfaceDots.setMatrixAt(i, this._dummy.matrix);

      this._dummy.position.set(q, 0.04, p);
      this._dummy.updateMatrix();
      this.planeDots.setMatrixAt(i, this._dummy.matrix);
    }
    this.surfaceDots.instanceMatrix.needsUpdate = true;
    this.planeDots.instanceMatrix.needsUpdate = true;

    const ringPos = this.ringGeo.attributes.position;
    for (let k = 0; k <= this.ringN; k++) {
      const idx = this.interiorN + (k % this.ringN);
      const q = wrapPend(this.qArr[idx]);
      const p = Math.max(-4, Math.min(4, this.pArr[idx]));
      ringPos.setXYZ(k, q, 0.05, p);
    }
    ringPos.needsUpdate = true;
  },

  getTelemetry() {
    const area = this._computeShoelaceArea();
    const ratio = area / Math.max(1e-6, this.initialArea);

    const centerIdx = Math.floor(this.interiorN / 2);
    const qc = this.qArr[centerIdx];
    const pc = this.pArr[centerIdx];
    const hc = this._evalH(qc, pc);

    const ringPts = [];
    for (let k = 0; k <= this.ringN; k++) {
      const idx = this.interiorN + (k % this.ringN);
      ringPts.push([this.qArr[idx], this.pArr[idx]]);
    }

    return {
      metrics: [
        { label: 'Patch Area A(t)', value: `${area.toFixed(4)}`, color: 'text-amber-400' },
        { label: 'Liouville Ratio A/A₀', value: `${ratio.toFixed(5)}`, color: Math.abs(ratio - 1) < 0.01 ? 'text-emerald-400' : 'text-sky-400' },
        { label: 'Center Energy H', value: `${hc.toFixed(3)} J`, color: 'text-sky-400' },
        { label: 'Center State (q, p)', value: `${qc.toFixed(2)}, ${pc.toFixed(2)}` },
        { label: 'Ensemble States', value: `${this.interiorN} microstates` },
        { label: 'Divergence ∇·v_phase', value: '0.0000 (Exact)' },
      ],
      charts: [
        {
          title: 'Phase-Space Ensemble Boundary (q, p)',
          xLabel: 'Generalized Coordinate q',
          height: 195,
          series: [
            { label: 'Boundary Ω(t)', color: '#FBBF24', data: ringPts, lineWidth: 2 },
          ],
          markers: [{ x: qc, y: pc, color: '#38BDF8' }],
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
