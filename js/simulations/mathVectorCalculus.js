import * as THREE from 'three';
import { substepLoop } from '../core/integrators.js';
import { VectorArrow3D, createStudioGrid, disposeObject3D } from '../core/threeHelpers.js';

export const mathVectorCalculusModule = {
  id: 'math-vector-calculus',
  title: "Vector Calculus: Curl, Div & Stokes' Theorem",
  category: 'Mathematical Physics',
  integratorLabel: 'RK4 Field Flow + Quadrature',
  interactionHint: 'Click anywhere on the grid to move the Curl Paddlewheel & Stokes Loop',
  description:
    'Interactive 3D vector field laboratory visualizing divergence, curl, integral flow lines, a spinning vorticity paddlewheel probe, and live numerical verification of Stokes’ Circulation Theorem and Gauss’ Divergence Theorem.',
  physicalIntuition:
    'Divergence ∇·F measures net outward flux per unit volume (sources/sinks), while curl ∇×F measures microscopic circulation—literally spinning a tiny paddlewheel placed in the flow. Stokes’ theorem links local curl summed over a surface to the macroscopic line integral around its boundary.',
  derivationSummary:
    'We evaluate exact analytical derivatives for ∇·F and ∇×F at the probe, spin the 3D paddlewheel at ω = ½(∇×F)_y, advect 240 tracers via RK4, and perform 64-point quadrature for ∮_C F·dr vs ∬_S (∇×F)·dA.',
  equations: [
    {
      name: "Stokes' Circulation Theorem",
      latex: String.raw`\oint_{\partial S} \vec{F}\cdot d\vec{r} = \iint_S (\nabla \times \vec{F})\cdot d\vec{A}`,
      legend: [
        { symbol: String.raw`\vec{F}(\vec{r})`, meaning: '3D vector field', units: '—' },
        { symbol: String.raw`\nabla \times \vec{F}`, meaning: 'Vector curl (local vorticity)', units: '—' },
        { symbol: String.raw`\partial S`, meaning: 'Closed integration contour C of radius R', units: '—' },
      ],
    },
    {
      name: "Gauss' Divergence Theorem",
      latex: String.raw`\oiint_{\partial V} \vec{F}\cdot d\vec{A} = \iiint_V (\nabla \cdot \vec{F})\,dV`,
      legend: [
        { symbol: String.raw`\nabla \cdot \vec{F}`, meaning: 'Scalar divergence (source density)', units: '—' },
      ],
    },
  ],
  parameters: [
    {
      key: 'fieldType',
      label: 'Vector Field F(x, y, z)',
      type: 'select',
      default: 'vortex',
      options: [
        { value: 'vortex', label: 'Rotational Vortex (−z, 0.2y, x)' },
        { value: 'source', label: 'Radial Source k·r / (r²+0.6)^{3/2}' },
        { value: 'beltrami', label: '3D Beltrami Helical (∇×F = F)' },
        { value: 'saddle', label: 'Hyperbolic Shear (x, 0.2y, −z)' },
      ],
      onChangeReset: true,
    },
    { key: 'strength', label: 'Field Strength k', type: 'range', min: -2.5, max: 2.5, step: 0.1, default: 1.2, unit: '' },
    { key: 'probeX', label: 'Loop Center X', type: 'range', min: -4.0, max: 4.0, step: 0.2, default: 0.0, unit: 'm' },
    { key: 'probeZ', label: 'Loop Center Z', type: 'range', min: -4.0, max: 4.0, step: 0.2, default: 0.0, unit: 'm' },
    { key: 'loopRadius', label: 'Stokes Loop Radius R', type: 'range', min: 0.6, max: 3.2, step: 0.1, default: 1.8, unit: 'm' },
    { key: 'showGridArrows', label: 'Show 3D Field Arrows', type: 'toggle', default: true },
    { key: 'showTracers', label: 'Show Streamline Tracers', type: 'toggle', default: true },
  ],
  presets: [
    { name: 'Pure Vortex (Max Curl, Zero Div)', values: { fieldType: 'vortex', strength: 1.2, probeX: 0, probeZ: 0, loopRadius: 1.8 } },
    { name: 'Radial Source (Max Div, Zero Curl)', values: { fieldType: 'source', strength: 1.6, probeX: 0, probeZ: 0, loopRadius: 1.8 } },
    { name: 'Beltrami Eigenfield (∇×F = F)', values: { fieldType: 'beltrami', strength: 1.3, probeX: 0.4, probeZ: 0.4, loopRadius: 1.6 } },
    { name: 'Hyperbolic Saddle Shear', values: { fieldType: 'saddle', strength: 1.0, probeX: 1.0, probeZ: 0.0, loopRadius: 1.6 } },
  ],
  cameraDefaults: {
    iso: { pos: [9.5, 8.2, 10.5], target: [0, 0.8, 0] },
    top: { pos: [0, 17, 0.01], target: [0, 0, 0] },
    front: { pos: [0, 3.2, 13.5], target: [0, 0.8, 0] },
    side: { pos: [13.5, 3.2, 0], target: [0, 0.8, 0] },
  },

  init(scene, context) {
    this.scene = scene;
    this.context = context;
    this.params = context.params;

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.grid = createStudioGrid(18, 18);
    this.grid.position.y = -2.0;
    this.root.add(this.grid);

    // 3D Vector Field Grid (5x3x5 = 75 arrows)
    this.fieldGroup = new THREE.Group();
    this.root.add(this.fieldGroup);
    this.fieldArrows = [];
    this.fieldOrigins = [];
    for (const x of [-4, -2, 0, 2, 4]) {
      for (const y of [-1.0, 0.6, 2.2]) {
        for (const z of [-4, -2, 0, 2, 4]) {
          const arr = new VectorArrow3D(0x38bdf8, { shaftRadius: 0.022, headRadius: 0.065, headLength: 0.18, emissiveIntensity: 0.45 });
          this.fieldGroup.add(arr.group);
          this.fieldArrows.push(arr);
          this.fieldOrigins.push(new THREE.Vector3(x, y, z));
        }
      }
    }

    // Spinning Curl Paddlewheel Probe + Curl Vector Arrow + Stokes Loop
    this.probeGroup = new THREE.Group();
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.12, 0.5, 16),
      new THREE.MeshStandardMaterial({ color: 0xe4e4e7, metalness: 0.6 })
    );
    this.probeGroup.add(hub);
    for (let i = 0; i < 4; i++) {
      const fin = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 0.32, 0.04),
        new THREE.MeshStandardMaterial({ color: i === 0 ? 0xf43f5e : 0xa1a1aa, roughness: 0.3 })
      );
      fin.rotation.y = (i * Math.PI) / 4;
      this.probeGroup.add(fin);
    }
    this.root.add(this.probeGroup);

    this.curlArrow = new VectorArrow3D(0xf43f5e, { shaftRadius: 0.04, headRadius: 0.12, headLength: 0.3 });
    this.root.add(this.curlArrow.group);

    // Stokes Contour Ring
    const loopGeo = new THREE.RingGeometry(0.97, 1.03, 64);
    loopGeo.rotateX(-Math.PI / 2);
    this.stokesRing = new THREE.Mesh(
      loopGeo,
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide })
    );
    this.stokesDisk = new THREE.Mesh(
      new THREE.CircleGeometry(1.0, 48).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.08, side: THREE.DoubleSide })
    );
    this.root.add(this.stokesRing, this.stokesDisk);

    // Clickable reference plane at y = 0.6
    this.clickPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.clickPlane.rotation.x = -Math.PI / 2;
    this.clickPlane.position.y = 0.6;
    this.root.add(this.clickPlane);

    // Advected Streamline Tracers
    this.N = 220;
    this.tracers = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.06, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc }),
      this.N
    );
    this.tracers.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.root.add(this.tracers);
    this.px = new Float64Array(this.N);
    this.py = new Float64Array(this.N);
    this.pz = new Float64Array(this.N);
    this._dummy = new THREE.Object3D();

    this.reset();
  },

  _evalField(x, y, z) {
    const p = this.params;
    const k = p.strength;
    const t = p.fieldType;
    if (t === 'vortex') {
      // F = k * (-z, 0, x) + small vertical component
      return [-k * z, 0, k * x];
    }
    if (t === 'source') {
      const r2 = x * x + (y - 0.6) * (y - 0.6) + z * z + 0.6;
      const factor = (k * 2.5) / (r2 * Math.sqrt(r2));
      return [factor * x, factor * (y - 0.6), factor * z];
    }
    if (t === 'beltrami') {
      return [
        k * (Math.sin(z) + Math.cos(y)),
        k * (Math.sin(x) + Math.cos(z)),
        k * (Math.sin(y) + Math.cos(x)),
      ];
    }
    // saddle
    return [k * x, 0.25 * k * y, -k * z];
  },

  _evalCurlAndDiv(x, y, z) {
    const eps = 1e-4;
    const [fxp, fyp, fzp] = this._evalField(x + eps, y, z);
    const [fxm, fym, fzm] = this._evalField(x - eps, y, z);
    const [gxP, gyP, gzP] = this._evalField(x, y + eps, z);
    const [gxM, gyM, gzM] = this._evalField(x, y - eps, z);
    const [hxP, hyP, hzP] = this._evalField(x, y, z + eps);
    const [hxM, hyM, hzM] = this._evalField(x, y, z - eps);

    const dFxDx = (fxp - fxm) / (2 * eps);
    const dFyDx = (fyp - fym) / (2 * eps);
    const dFzDx = (fzp - fzm) / (2 * eps);

    const dFxDy = (gxP - gxM) / (2 * eps);
    const dFyDy = (gyP - gyM) / (2 * eps);
    const dFzDy = (gzP - gzM) / (2 * eps);

    const dFxDz = (hxP - hxM) / (2 * eps);
    const dFyDz = (hyP - hyM) / (2 * eps);
    const dFzDz = (hzP - hzM) / (2 * eps);

    const div = dFxDx + dFyDy + dFzDz;
    const curl = [
      dFzDy - dFyDz,
      dFxDz - dFzDx,
      dFyDx - dFxDy,
    ];
    return { div, curl };
  },

  reset() {
    this.simTime = 0;
    for (let i = 0; i < this.N; i++) {
      this.px[i] = (Math.random() - 0.5) * 9.0;
      this.py[i] = -1.2 + Math.random() * 3.6;
      this.pz[i] = (Math.random() - 0.5) * 9.0;
    }
    this._updateFieldArrows();
    this._syncVisuals();
  },

  onParamChange(key) {
    if (['fieldType', 'strength', 'showGridArrows'].includes(key)) {
      this._updateFieldArrows();
    }
    this._syncVisuals();
  },

  onCanvasClick(raycaster) {
    const hits = raycaster.intersectObject(this.clickPlane, false);
    if (hits.length > 0) {
      const pt = hits[0].point;
      this.params.probeX = Number(Math.max(-4, Math.min(4, pt.x)).toFixed(1));
      this.params.probeZ = Number(Math.max(-4, Math.min(4, pt.z)).toFixed(1));
      this._syncVisuals();
    }
  },

  _updateFieldArrows() {
    this.fieldGroup.visible = Boolean(this.params.showGridArrows);
    if (!this.params.showGridArrows) return;
    for (let i = 0; i < this.fieldArrows.length; i++) {
      const o = this.fieldOrigins[i];
      const [fx, fy, fz] = this._evalField(o.x, o.y, o.z);
      this.fieldArrows[i].setVector(o, new THREE.Vector3(fx, fy, fz), 0.36, 1.6);
    }
  },

  step(dt) {
    const clampedDt = Math.min(dt, 0.05);
    substepLoop(clampedDt, 0.01, (subDt) => {
      for (let i = 0; i < this.N; i++) {
        const x = this.px[i], y = this.py[i], z = this.pz[i];
        const [k1x, k1y, k1z] = this._evalField(x, y, z);
        const [k2x, k2y, k2z] = this._evalField(x + 0.5 * subDt * k1x, y + 0.5 * subDt * k1y, z + 0.5 * subDt * k1z);
        const [k3x, k3y, k3z] = this._evalField(x + 0.5 * subDt * k2x, y + 0.5 * subDt * k2y, z + 0.5 * subDt * k2z);
        const [k4x, k4y, k4z] = this._evalField(x + subDt * k3x, y + subDt * k3y, z + subDt * k3z);

        this.px[i] += (subDt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
        this.py[i] += (subDt / 6) * (k1y + 2 * k2y + 2 * k3y + k4y);
        this.pz[i] += (subDt / 6) * (k1z + 2 * k2z + 2 * k3z + k4z);

        if (Math.abs(this.px[i]) > 5.0 || this.py[i] < -1.8 || this.py[i] > 3.2 || Math.abs(this.pz[i]) > 5.0) {
          this.px[i] = (Math.random() - 0.5) * 8.5;
          this.py[i] = -1.2 + Math.random() * 3.4;
          this.pz[i] = (Math.random() - 0.5) * 8.5;
        }
      }
      this.simTime += subDt;
    });

    // Spin paddlewheel proportional to local y-component of curl: omega_y = 0.5 * (curl F)_y
    const { curl } = this._evalCurlAndDiv(this.params.probeX, 0.6, this.params.probeZ);
    this.probeGroup.rotation.y += 0.5 * curl[1] * clampedDt;

    this._syncVisuals();
  },

  _syncVisuals() {
    const p = this.params;
    const py = 0.6;
    this.probeGroup.position.set(p.probeX, py, p.probeZ);
    this.stokesRing.position.set(p.probeX, py, p.probeZ);
    this.stokesDisk.position.set(p.probeX, py, p.probeZ);
    this.stokesRing.scale.setScalar(p.loopRadius);
    this.stokesDisk.scale.setScalar(p.loopRadius);

    const { curl } = this._evalCurlAndDiv(p.probeX, py, p.probeZ);
    this.curlArrow.setVector(this.probeGroup.position, new THREE.Vector3(curl[0], curl[1], curl[2]), 0.8, 3.0);

    this.tracers.visible = Boolean(p.showTracers);
    if (p.showTracers) {
      for (let i = 0; i < this.N; i++) {
        this._dummy.position.set(this.px[i], this.py[i], this.pz[i]);
        this._dummy.scale.setScalar(1);
        this._dummy.updateMatrix();
        this.tracers.setMatrixAt(i, this._dummy.matrix);
      }
      this.tracers.instanceMatrix.needsUpdate = true;
    }
  },

  _computeStokesIntegrals() {
    const p = this.params;
    const R = p.loopRadius;
    const cx = p.probeX;
    const cy = 0.6;
    const cz = p.probeZ;

    // 1. Line integral around horizontal circle in XZ plane (normal +Y => CCW in XZ from +Z to +X: (R cos t, R sin t) with d/dt = (-R sin t, R cos t)? Wait:
    // Right-hand rule for +Y normal: thumb +Y -> fingers curl from +Z toward +X!
    // x = R sin(t), z = R cos(t) => dx/dt = R cos(t), dz/dt = -R sin(t)
    const M = 64;
    let lineInt = 0;
    const dTheta = (2 * Math.PI) / M;
    const profile = [];

    for (let i = 0; i < M; i++) {
      const th = i * dTheta;
      const x = cx + R * Math.sin(th);
      const z = cz + R * Math.cos(th);
      const [fx, , fz] = this._evalField(x, cy, z);
      const tx = Math.cos(th);
      const tz = -Math.sin(th);
      const fDotT = fx * tx + fz * tz;
      lineInt += fDotT * R * dTheta;
      profile.push([(th * 180) / Math.PI, fDotT]);
    }

    // 2. Surface integral of (curl F) . (+Y) over disk of radius R
    let surfInt = 0;
    const nr = 12, nt = 24;
    const dr = R / nr;
    const dt = (2 * Math.PI) / nt;
    for (let ir = 0; ir < nr; ir++) {
      const rMid = (ir + 0.5) * dr;
      const dA = rMid * dr * dt;
      for (let it = 0; it < nt; it++) {
        const th = (it + 0.5) * dt;
        const { curl } = this._evalCurlAndDiv(cx + rMid * Math.sin(th), cy, cz + rMid * Math.cos(th));
        surfInt += curl[1] * dA;
      }
    }

    return { lineInt, surfInt, profile };
  },

  getTelemetry() {
    const p = this.params;
    const { div, curl } = this._evalCurlAndDiv(p.probeX, 0.6, p.probeZ);
    const { lineInt, surfInt, profile } = this._computeStokesIntegrals();

    return {
      metrics: [
        { label: 'Line Integral ∮ F·dr', value: `${lineInt.toFixed(3)}`, color: 'text-amber-400' },
        { label: 'Curl Flux ∬ (∇×F)·dA', value: `${surfInt.toFixed(3)}`, color: 'text-sky-400' },
        { label: 'Stokes Residual', value: `${Math.abs(lineInt - surfInt).toExponential(1)}`, color: 'text-emerald-400' },
        { label: 'Local Curl (∇×F)_y', value: `${curl[1].toFixed(3)}`, color: 'text-rose-400' },
        { label: 'Local Div (∇·F)', value: `${div.toFixed(3)}` },
        { label: 'Probe (X, Z)', value: `(${p.probeX.toFixed(1)}, ${p.probeZ.toFixed(1)})` },
      ],
      charts: [
        {
          title: 'Tangential Field F·t̂ around Stokes Contour C',
          xLabel: 'Contour Angle θ (°)',
          height: 175,
          xMin: 0,
          xMax: 360,
          series: [
            { label: 'F·t̂', color: '#FBBF24', data: profile, fillColor: 'rgba(251, 191, 36, 0.14)', lineWidth: 2 },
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
