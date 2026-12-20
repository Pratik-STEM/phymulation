import * as THREE from 'three';
import { createStudioGrid, disposeObject3D } from '../core/threeHelpers.js';

function hslToRgb(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h * 6) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  const sector = Math.floor(h * 6) % 6;
  if (sector === 0) [r, g, b] = [c, x, 0];
  else if (sector === 1) [r, g, b] = [x, c, 0];
  else if (sector === 2) [r, g, b] = [0, c, x];
  else if (sector === 3) [r, g, b] = [0, x, c];
  else if (sector === 4) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [r + m, g + m, b + m];
}

function evalComplex(fnName, x, y, a = 1.0) {
  const r2 = x * x + y * y;
  if (fnName === 'z2') {
    return { re: x * x - y * y, im: 2 * x * y, dre: 2 * x, dim: 2 * y };
  }
  if (fnName === 'inv_z') {
    const d = Math.max(0.03, r2);
    return { re: x / d, im: -y / d, dre: -(x * x - y * y) / (d * d), dim: (2 * x * y) / (d * d) };
  }
  if (fnName === 'joukowski') {
    const d = Math.max(0.05, r2);
    const a2 = a * a;
    return {
      re: x + (a2 * x) / d,
      im: y - (a2 * y) / d,
      dre: 1 - (a2 * (x * x - y * y)) / (d * d),
      dim: (2 * a2 * x * y) / (d * d),
    };
  }
  if (fnName === 'exp') {
    const ex = Math.exp(Math.max(-6, Math.min(3.5, x)));
    const re = ex * Math.cos(y);
    const im = ex * Math.sin(y);
    return { re, im, dre: re, dim: im };
  }
  if (fnName === 'sin') {
    const re = Math.sin(x) * Math.cosh(y);
    const im = Math.cos(x) * Math.sinh(y);
    return { re, im, dre: Math.cos(x) * Math.cosh(y), dim: -Math.sin(x) * Math.sinh(y) };
  }
  // log(z)
  const r = Math.max(0.06, Math.sqrt(r2));
  const th = Math.atan2(y, x);
  return { re: Math.log(r), im: th, dre: x / (r * r), dim: -y / (r * r) };
}

export const mathComplexConformalModule = {
  id: 'math-complex-conformal',
  title: 'Complex Analysis & Conformal Maps',
  category: 'Mathematical Physics',
  integratorLabel: 'Cauchy-Riemann Analytical Map',
  interactionHint: 'Click the complex z-plane to inspect f(z₀), phase arg, and derivative f′(z₀)',
  description:
    'Visualize holomorphic functions w = f(z) in 3D via cyclic phase domain coloring, Riemann surfaces for ln(z), and live conformal grid morphing including the aerodynamic Joukowski transformation.',
  physicalIntuition:
    'Holomorphic functions satisfy the Cauchy-Riemann equations ∂u/∂x = ∂v/∂y and ∂u/∂y = -∂v/∂x, making every local map a pure rotation + uniform scaling by |f′(z)|. Consequently, orthogonal coordinate curves stay strictly perpendicular except at critical points where f′(z) = 0.',
  derivationSummary:
    'Domain coloring maps arg(f(z)) ∈ (-π, π] to cyclic hue while plotting |f(z)| or Im f(z) as 3D elevation. For conformal morphing, grid curves smoothly interpolate w(τ) = (1 - τ)z + τ f(z) to track angle preservation.',
  equations: [
    {
      name: 'Cauchy-Riemann Equations & Holomorphicity',
      latex: String.raw`\frac{\partial u}{\partial x} = \frac{\partial v}{\partial y}, \qquad \frac{\partial u}{\partial y} = -\frac{\partial v}{\partial x}, \qquad f(z) = u(x,y) + i v(x,y)`,
      legend: [
        { symbol: 'z = x + iy', meaning: 'Input complex plane coordinate', units: '—' },
        { symbol: 'u, v', meaning: 'Harmonic real & imaginary parts (∇²u = ∇²v = 0)', units: '—' },
        { symbol: String.raw`|f'(z)|`, meaning: 'Local conformal magnification factor', units: '—' },
      ],
    },
    {
      name: 'Joukowski Conformal Airfoil Transform',
      latex: String.raw`w = z + \frac{a^2}{z}`,
      legend: [
        { symbol: 'a', meaning: 'Joukowski critical radius parameter', units: '—' },
      ],
    },
  ],
  parameters: [
    {
      key: 'func',
      label: 'Complex Function f(z)',
      type: 'select',
      default: 'z2',
      options: [
        { value: 'z2', label: 'f(z) = z² (Angle Doubling)' },
        { value: 'inv_z', label: 'f(z) = 1/z (Pole Singularity)' },
        { value: 'joukowski', label: 'f(z) = z + a²/z (Joukowski)' },
        { value: 'sin', label: 'f(z) = sin(z) (Periodic Saddle)' },
        { value: 'exp', label: 'f(z) = e^z (Polar Grid Map)' },
        { value: 'log', label: 'f(z) = ln(z) (Riemann Helicoid)' },
      ],
    },
    {
      key: 'viewMode',
      label: '3D Visualization Mode',
      type: 'select',
      default: 'surface',
      options: [
        { value: 'surface', label: '3D Domain-Colored Surface' },
        { value: 'conformal', label: 'Conformal Grid Homotopy Morph' },
      ],
    },
    {
      key: 'heightProp',
      label: 'Surface Elevation',
      type: 'select',
      default: 'mod',
      options: [
        { value: 'mod', label: '|f(z)| Modulus' },
        { value: 're', label: 'Re f(z) Harmonic' },
        { value: 'im', label: 'Im f(z) / Branch Sheet' },
      ],
      group: 'surface',
    },
    { key: 'morphT', label: 'Conformal Morph τ', type: 'range', min: 0.0, max: 1.0, step: 0.02, default: 0.85, unit: '' },
    { key: 'autoMorph', label: 'Animate Morph / Phase', type: 'toggle', default: true },
    { key: 'paramA', label: 'Scale Parameter a', type: 'range', min: 0.4, max: 2.0, step: 0.1, default: 1.0, unit: '' },
  ],
  presets: [
    { name: 'Domain-Colored z² Surface', values: { func: 'z2', viewMode: 'surface', heightProp: 'mod', autoMorph: true } },
    { name: '1/z Pole Singularity', values: { func: 'inv_z', viewMode: 'surface', heightProp: 'mod', autoMorph: false } },
    { name: 'Riemann Surface Helicoid ln(z)', values: { func: 'log', viewMode: 'surface', heightProp: 'im', autoMorph: false } },
    { name: 'Joukowski Conformal Grid Morph', values: { func: 'joukowski', viewMode: 'conformal', morphT: 1.0, paramA: 1.1, autoMorph: true } },
  ],
  cameraDefaults: {
    iso: { pos: [7.5, 8.0, 9.0], target: [0, 0.8, 0] },
    top: { pos: [0, 15, 0.01], target: [0, 0, 0] },
    front: { pos: [0, 3.0, 12], target: [0, 0.8, 0] },
    side: { pos: [12, 3.0, 0], target: [0, 0.8, 0] },
  },

  init(scene, context) {
    this.scene = scene;
    this.context = context;
    this.params = context.params;

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.grid = createStudioGrid(16, 16);
    this.grid.position.y = -0.05;
    this.root.add(this.grid);

    // 3D Domain-Colored Surface
    this.surfGeo = new THREE.PlaneGeometry(6.4, 6.4, 84, 84);
    this.surfGeo.rotateX(-Math.PI / 2);
    const vCount = this.surfGeo.attributes.position.count;
    this.surfColors = new Float32Array(vCount * 3);
    this.surfGeo.setAttribute('color', new THREE.BufferAttribute(this.surfColors, 3));

    this.surfMesh = new THREE.Mesh(
      this.surfGeo,
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.3,
        metalness: 0.1,
        side: THREE.DoubleSide,
      })
    );
    this.root.add(this.surfMesh);

    // Conformal Grid Lines (11 vertical + 11 horizontal lines, 80 samples each)
    this.conformalGroup = new THREE.Group();
    this.root.add(this.conformalGroup);
    this.gridLines = [];
    this.lineSpecs = [];
    const linesPerAxis = 11;
    const ptsPerLine = 81;

    for (let i = 0; i < linesPerAxis; i++) {
      const c = -2.4 + (i / (linesPerAxis - 1)) * 4.8;
      // Vertical x = c
      this.lineSpecs.push({ type: 'v', fixed: c });
      this.gridLines.push(this._makeGridLine(0x38bdf8, ptsPerLine));
      // Horizontal y = c
      this.lineSpecs.push({ type: 'h', fixed: c });
      this.gridLines.push(this._makeGridLine(0xf43f5e, ptsPerLine));
    }
    // Also add unit/offset circle for Joukowski airfoil demo
    this.lineSpecs.push({ type: 'circle', fixed: 1.25 });
    this.gridLines.push(this._makeGridLine(0xfbbf24, ptsPerLine));

    for (const l of this.gridLines) this.conformalGroup.add(l);

    // Probe sphere at z0
    this.probeZ = { x: 1.2, y: 0.8 };
    this.probeMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    this.root.add(this.probeMesh);

    // Clickable reference plane
    this.clickPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 14),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.clickPlane.rotation.x = -Math.PI / 2;
    this.root.add(this.clickPlane);

    this.reset();
  },

  _makeGridLine(colorHex, count) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: colorHex }));
    line.frustumCulled = false;
    return line;
  },

  reset() {
    this.simTime = 0;
    this.probeZ = { x: 1.2, y: 0.8 };
    this._syncVisuals();
  },

  onParamChange() {
    this._syncVisuals();
  },

  onCanvasClick(raycaster) {
    const hits = raycaster.intersectObject(this.clickPlane, false);
    if (hits.length > 0) {
      const pt = hits[0].point;
      this.probeZ.x = Math.max(-3.0, Math.min(3.0, pt.x));
      this.probeZ.y = Math.max(-3.0, Math.min(3.0, pt.z));
      this._syncVisuals();
    }
  },

  step(dt) {
    this.simTime += Math.min(dt, 0.05);
    if (this.params.autoMorph) {
      if (this.params.viewMode === 'conformal') {
        this.params.morphT = Number((0.5 + 0.5 * Math.sin(this.simTime * 0.9 - Math.PI * 0.5)).toFixed(2));
      }
      this._syncVisuals();
    }
  },

  _syncVisuals() {
    const p = this.params;
    const isSurf = p.viewMode === 'surface';
    this.surfMesh.visible = isSurf;
    this.conformalGroup.visible = !isSurf;

    if (isSurf) {
      const posAttr = this.surfGeo.attributes.position;
      const phaseShift = p.autoMorph ? this.simTime * 0.5 : 0;

      for (let i = 0; i < posAttr.count; i++) {
        const x = posAttr.getX(i);
        const y = posAttr.getZ(i);
        const val = evalComplex(p.func, x, y, p.paramA);
        const mod = Math.hypot(val.re, val.im);
        const arg = Math.atan2(val.im, val.re);

        let elev = 0;
        if (p.heightProp === 'mod') elev = Math.min(4.2, mod * 0.55);
        else if (p.heightProp === 're') elev = 1.6 + Math.max(-2.2, Math.min(2.2, val.re * 0.45));
        else elev = 1.6 + Math.max(-2.2, Math.min(2.2, val.im * 0.45));

        posAttr.setY(i, elev);

        const hue = (((arg + phaseShift) / (Math.PI * 2)) % 1 + 1) % 1;
        const light = 0.22 + 0.46 * (1 - Math.exp(-mod * 0.75));
        const [r, g, b] = hslToRgb(hue, 0.9, light);
        const cIdx = i * 3;
        this.surfColors[cIdx] = r;
        this.surfColors[cIdx + 1] = g;
        this.surfColors[cIdx + 2] = b;
      }
      posAttr.needsUpdate = true;
      this.surfGeo.attributes.color.needsUpdate = true;
      this.surfGeo.computeVertexNormals();

      const pv = evalComplex(p.func, this.probeZ.x, this.probeZ.y, p.paramA);
      const pMod = Math.hypot(pv.re, pv.im);
      const py = p.heightProp === 'mod' ? Math.min(4.2, pMod * 0.55) : p.heightProp === 're' ? 1.6 + Math.max(-2.2, Math.min(2.2, pv.re * 0.45)) : 1.6 + Math.max(-2.2, Math.min(2.2, pv.im * 0.45));
      this.probeMesh.position.set(this.probeZ.x, py + 0.08, this.probeZ.y);
    } else {
      const tau = p.morphT;
      for (let l = 0; l < this.gridLines.length; l++) {
        const spec = this.lineSpecs[l];
        const pos = this.gridLines[l].geometry.attributes.position;
        const count = pos.count;

        for (let i = 0; i < count; i++) {
          const s = i / (count - 1);
          let zx = 0, zy = 0;
          if (spec.type === 'v') {
            zx = spec.fixed;
            zy = -2.4 + s * 4.8;
          } else if (spec.type === 'h') {
            zx = -2.4 + s * 4.8;
            zy = spec.fixed;
          } else {
            // Offset Joukowski circle centered at (-0.15, 0.15)
            const ang = s * Math.PI * 2;
            zx = -0.15 + spec.fixed * Math.cos(ang);
            zy = 0.15 + spec.fixed * Math.sin(ang);
          }

          const w = evalComplex(p.func, zx, zy, p.paramA);
          const wx = (1 - tau) * zx + tau * Math.max(-6, Math.min(6, w.re));
          const wz = (1 - tau) * zy + tau * Math.max(-6, Math.min(6, w.im));
          pos.setXYZ(i, wx, 0.15 + tau * 0.35 * (spec.type === 'circle' ? 1 : 0), wz);
        }
        pos.needsUpdate = true;
      }

      const pw = evalComplex(p.func, this.probeZ.x, this.probeZ.y, p.paramA);
      const px = (1 - tau) * this.probeZ.x + tau * Math.max(-6, Math.min(6, pw.re));
      const pz = (1 - tau) * this.probeZ.y + tau * Math.max(-6, Math.min(6, pw.im));
      this.probeMesh.position.set(px, 0.2, pz);
    }
  },

  getTelemetry() {
    const p = this.params;
    const z = this.probeZ;
    const val = evalComplex(p.func, z.x, z.y, p.paramA);
    const mod = Math.hypot(val.re, val.im);
    const argDeg = (Math.atan2(val.im, val.re) * 180) / Math.PI;
    const derivMag = Math.hypot(val.dre, val.dim);

    const reSlice = [];
    const imSlice = [];
    for (let i = 0; i <= 100; i++) {
      const x = -3.0 + (i / 100) * 6.0;
      const v = evalComplex(p.func, x, z.y, p.paramA);
      reSlice.push([x, Math.max(-8, Math.min(8, v.re))]);
      imSlice.push([x, Math.max(-8, Math.min(8, v.im))]);
    }

    return {
      metrics: [
        { label: 'Probe z₀', value: `${z.x.toFixed(2)} ${z.y >= 0 ? '+' : '−'} ${Math.abs(z.y).toFixed(2)}i`, color: 'text-sky-400' },
        { label: 'Image f(z₀)', value: `${val.re.toFixed(2)} ${val.im >= 0 ? '+' : '−'} ${Math.abs(val.im).toFixed(2)}i`, color: 'text-emerald-400' },
        { label: 'Modulus |f(z₀)|', value: `${mod.toFixed(3)}`, color: 'text-amber-400' },
        { label: 'Phase arg(f)', value: `${argDeg.toFixed(1)}°` },
        { label: 'Scale |f′(z₀)|', value: `${derivMag.toFixed(3)}`, color: 'text-rose-400' },
        { label: 'Area Jacobian |f′|²', value: `${(derivMag * derivMag).toFixed(3)}` },
      ],
      charts: [
        {
          title: `Real & Imaginary Slices along y = ${z.y.toFixed(1)}`,
          xLabel: 'x = Re(z)',
          height: 175,
          series: [
            { label: 'Re f(z)', color: '#38BDF8', data: reSlice, lineWidth: 2 },
            { label: 'Im f(z)', color: '#F43F5E', data: imSlice, lineWidth: 1.8 },
          ],
          markers: [{ x: z.x, y: Math.max(-8, Math.min(8, val.re)), color: '#FBBF24' }],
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
