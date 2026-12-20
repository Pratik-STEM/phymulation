import * as THREE from 'three';
import { createStudioGrid, disposeObject3D } from '../core/threeHelpers.js';

function factorial(n) {
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

function assocLegendre(l, m, x) {
  let pmm = 1.0;
  if (m > 0) {
    const somx2 = Math.sqrt(Math.max(0, (1 - x) * (1 + x)));
    let fact = 1.0;
    for (let i = 1; i <= m; i++) {
      pmm *= -fact * somx2;
      fact += 2.0;
    }
  }
  if (l === m) return pmm;
  let pmmp1 = x * (2 * m + 1) * pmm;
  if (l === m + 1) return pmmp1;
  let pll = 0;
  for (let ll = m + 2; ll <= l; ll++) {
    pll = ((2 * ll - 1) * x * pmmp1 - (ll + m - 1) * pmm) / (ll - m);
    pmm = pmmp1;
    pmmp1 = pll;
  }
  return pll;
}

function legendreP(l, x) {
  return assocLegendre(l, 0, x);
}

function hermiteH(n, x) {
  if (n === 0) return 1;
  if (n === 1) return 2 * x;
  let h0 = 1, h1 = 2 * x;
  for (let k = 2; k <= n; k++) {
    const h2 = 2 * x * h1 - 2 * (k - 1) * h0;
    h0 = h1;
    h1 = h2;
  }
  return h1;
}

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

export const mathSpecialFunctionsModule = {
  id: 'math-special-functions',
  title: 'Spherical Harmonics & Special Functions',
  category: 'Mathematical Physics',
  integratorLabel: 'Sturm-Liouville Spectral Surface',
  interactionHint: 'Click the harmonic surface to toggle wireframe / solid rendering',
  description:
    '3D parametric visualization of Spherical Harmonics Y_l^m(θ, φ) on S², Associated Legendre polynomials P_l^m(cosθ), nodal lines, complex phase rotation, and Sturm-Liouville orthonormality verification.',
  physicalIntuition:
    'Spherical harmonics are the angular eigenfunctions of the Laplacian on a sphere (L² Y_l^m = l(l+1) Y_l^m), forming a complete orthonormal basis used across multipole electrostatics, gravitational geopotentials, cosmic microwave background spectra, and quantum angular momentum.',
  derivationSummary:
    'Separating Laplace’s equation in spherical coordinates produces the Sturm-Liouville Legendre equation whose regular solutions are P_l^|m|(cosθ). Each vertex (θ, φ) on S² is displaced radially by |Y_l^m(θ, φ)|.',
  equations: [
    {
      name: 'Spherical Harmonics & Angular Laplacian',
      latex: String.raw`Y_l^m(\theta,\phi) = \sqrt{\frac{2l+1}{4\pi}\frac{(l-|m|)!}{(l+|m|)!}}\,P_l^{|m|}(\cos\theta)\,e^{im\phi}, \qquad \nabla_{S^2}^2 Y_l^m = -l(l+1)Y_l^m`,
      legend: [
        { symbol: 'l', meaning: 'Harmonic degree (number of angular nodal rings)', units: '—' },
        { symbol: 'm', meaning: 'Azimuthal order (-l ≤ m ≤ l)', units: '—' },
        { symbol: String.raw`P_l^m`, meaning: 'Associated Legendre polynomial', units: '—' },
      ],
    },
    {
      name: 'S² Orthonormality Relation',
      latex: String.raw`\int_0^{2\pi}\!\int_0^{\pi} \left(Y_l^m\right)^* Y_{l'}^{m'} \sin\theta\,d\theta\,d\phi = \delta_{ll'}\delta_{mm'}`,
      legend: [
        { symbol: String.raw`\delta_{ll'}`, meaning: 'Kronecker delta orthogonality', units: '—' },
      ],
    },
  ],
  parameters: [
    { key: 'l', label: 'Harmonic Degree l', type: 'range', min: 0, max: 6, step: 1, default: 3, unit: '' },
    { key: 'm', label: 'Azimuthal Order m', type: 'range', min: -6, max: 6, step: 1, default: 2, unit: '' },
    {
      key: 'basis',
      label: 'Harmonic Representation',
      type: 'select',
      default: 'real',
      options: [
        { value: 'real', label: 'Real Tesseral Harmonics (+ / − Lobes)' },
        { value: 'complex', label: 'Complex Phase e^{imφ} Surface' },
      ],
    },
    {
      key: 'polyPlot',
      label: '2D Polynomial Plot',
      type: 'select',
      default: 'legendre',
      options: [
        { value: 'legendre', label: 'Associated Legendre P_l^m(x)' },
        { value: 'legendre_pure', label: 'Legendre P_l(x) (Multipoles)' },
        { value: 'hermite', label: 'Hermite H_l(x) (Quantum/Gauss)' },
      ],
    },
    { key: 'showUnitSphere', label: 'Show Unit Sphere Cage', type: 'toggle', default: true },
    { key: 'animateRot', label: 'Animate Phase / Rotation', type: 'toggle', default: true },
  ],
  presets: [
    { name: 'Octupole Harmonic Y₃² (l=3, m=2)', values: { l: 3, m: 2, basis: 'real', polyPlot: 'legendre' } },
    { name: 'Quadrupole Zonal Y₂⁰ (l=2, m=0)', values: { l: 2, m: 0, basis: 'real', polyPlot: 'legendre_pure' } },
    { name: 'Complex Multipole Y₄³ (l=4, m=3)', values: { l: 4, m: 3, basis: 'complex', polyPlot: 'legendre' } },
    { name: 'High-Order Sectoral Y₆⁴ (l=6, m=4)', values: { l: 6, m: 4, basis: 'real', polyPlot: 'hermite' } },
  ],
  cameraDefaults: {
    iso: { pos: [6.5, 5.0, 7.5], target: [0, 0, 0] },
    top: { pos: [0, 10.5, 0.01], target: [0, 0, 0] },
    front: { pos: [0, 0, 10.5], target: [0, 0, 0] },
    side: { pos: [10.5, 0, 0], target: [0, 0, 0] },
  },

  init(scene, context) {
    this.scene = scene;
    this.context = context;
    this.params = context.params;

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.grid = createStudioGrid(14, 14);
    this.grid.position.y = -3.4;
    this.root.add(this.grid);

    // Spherical Harmonic Mesh (lat x lon)
    this.nTheta = 64;
    this.nPhi = 96;
    const vCount = (this.nTheta + 1) * (this.nPhi + 1);
    this.posBuf = new Float32Array(vCount * 3);
    this.colBuf = new Float32Array(vCount * 3);
    const indices = [];
    for (let i = 0; i < this.nTheta; i++) {
      for (let j = 0; j < this.nPhi; j++) {
        const a = i * (this.nPhi + 1) + j;
        const b = a + (this.nPhi + 1);
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    this.harmGeo = new THREE.BufferGeometry();
    this.harmGeo.setIndex(indices);
    this.harmGeo.setAttribute('position', new THREE.BufferAttribute(this.posBuf, 3));
    this.harmGeo.setAttribute('color', new THREE.BufferAttribute(this.colBuf, 3));

    this.harmMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.28,
      metalness: 0.12,
      side: THREE.DoubleSide,
      wireframe: false,
    });
    this.harmMesh = new THREE.Mesh(this.harmGeo, this.harmMat);
    this.root.add(this.harmMesh);

    // Subtle Unit Reference Sphere Wireframe
    this.refSphere = new THREE.LineSegments(
      new THREE.WireframeGeometry(new THREE.SphereGeometry(2.0, 16, 12)),
      new THREE.LineBasicMaterial({ color: 0x27272a, transparent: true, opacity: 0.35 })
    );
    this.root.add(this.refSphere);

    this.reset();
  },

  _enforceBounds() {
    const p = this.params;
    p.l = Math.max(0, Math.min(6, Math.round(p.l)));
    if (Math.abs(p.m) > p.l) p.m = Math.sign(p.m) * p.l;
  },

  reset() {
    this.simTime = 0;
    this.harmMesh.rotation.y = 0;
    this._enforceBounds();
    this._rebuildMesh();
  },

  onParamChange(key) {
    this._enforceBounds();
    if (key === 'showUnitSphere') {
      this.refSphere.visible = Boolean(this.params.showUnitSphere);
    } else {
      this._rebuildMesh();
    }
  },

  onCanvasClick() {
    this.harmMat.wireframe = !this.harmMat.wireframe;
  },

  _evalYlm(l, m, theta, phi, basis) {
    const absM = Math.abs(m);
    const norm = Math.sqrt(((2 * l + 1) / (4 * Math.PI)) * (factorial(l - absM) / factorial(l + absM)));
    const P = assocLegendre(l, absM, Math.cos(theta));
    const base = norm * P;

    if (basis === 'complex') {
      return { mag: Math.abs(base), sign: base >= 0 ? 1 : -1 };
    }
    let ang = 1.0;
    if (m > 0) ang = Math.SQRT2 * Math.cos(absM * phi);
    else if (m < 0) ang = Math.SQRT2 * Math.sin(absM * phi);
    const val = base * ang;
    return { mag: Math.abs(val), sign: val >= 0 ? 1 : -1 };
  },

  _rebuildMesh() {
    const p = this.params;
    this.refSphere.visible = Boolean(p.showUnitSphere);
    const { l, m, basis } = p;
    const phaseShift = basis === 'complex' ? this.simTime * 1.4 : 0;
    const scaleR = 5.4;

    let normIntegral = 0;
    const dTh = Math.PI / this.nTheta;
    const dPh = (2 * Math.PI) / this.nPhi;

    let idx = 0;
    for (let i = 0; i <= this.nTheta; i++) {
      const th = i * dTh;
      const sinT = Math.sin(th);
      const cosT = Math.cos(th);

      for (let j = 0; j <= this.nPhi; j++) {
        const phi = j * dPh;
        const { mag, sign } = this._evalYlm(l, m, th, phi, basis);
        const r = 0.08 + scaleR * mag;

        if (i < this.nTheta && j < this.nPhi) {
          normIntegral += mag * mag * sinT * dTh * dPh;
        }

        // Map polar axis (+Z quantum) to +Y vertical in Three.js
        this.posBuf[idx * 3] = r * sinT * Math.cos(phi);
        this.posBuf[idx * 3 + 1] = r * cosT;
        this.posBuf[idx * 3 + 2] = r * sinT * Math.sin(phi);

        const cIdx = idx * 3;
        if (basis === 'real') {
          if (mag < 0.02) {
            this.colBuf[cIdx] = 0.9; this.colBuf[cIdx + 1] = 0.9; this.colBuf[cIdx + 2] = 0.95;
          } else if (sign >= 0) {
            this.colBuf[cIdx] = 0.16; this.colBuf[cIdx + 1] = 0.72; this.colBuf[cIdx + 2] = 0.97;
          } else {
            this.colBuf[cIdx] = 0.96; this.colBuf[cIdx + 1] = 0.25; this.colBuf[cIdx + 2] = 0.42;
          }
        } else {
          const ang = m * phi - phaseShift + (sign < 0 ? Math.PI : 0);
          const hue = (((ang / (Math.PI * 2)) % 1) + 1) % 1;
          const [cr, cg, cb] = hslToRgb(hue, 0.88, 0.55);
          this.colBuf[cIdx] = cr; this.colBuf[cIdx + 1] = cg; this.colBuf[cIdx + 2] = cb;
        }
        idx++;
      }
    }

    this.lastNormIntegral = normIntegral;
    this.harmGeo.attributes.position.needsUpdate = true;
    this.harmGeo.attributes.color.needsUpdate = true;
    this.harmGeo.computeVertexNormals();
  },

  step(dt) {
    this.simTime += Math.min(dt, 0.05);
    if (this.params.animateRot) {
      if (this.params.basis === 'complex') {
        this._rebuildMesh();
      } else {
        this.harmMesh.rotation.y += dt * 0.35;
      }
    }
  },

  getTelemetry() {
    const { l, m, polyPlot } = this.params;
    const absM = Math.abs(m);
    const eigenvalue = l * (l + 1);

    const curve = [];
    if (polyPlot === 'hermite') {
      for (let i = 0; i <= 100; i++) {
        const x = -2.6 + (i / 100) * 5.2;
        const val = hermiteH(l, x) * Math.exp(-0.5 * x * x);
        curve.push([x, val]);
      }
    } else {
      for (let i = 0; i <= 100; i++) {
        const x = -1 + (i / 100) * 2;
        const val = polyPlot === 'legendre' ? assocLegendre(l, absM, x) : legendreP(l, x);
        curve.push([x, val]);
      }
    }

    return {
      metrics: [
        { label: 'Harmonic Y_l^m', value: `l = ${l}, m = ${m}`, color: 'text-sky-400' },
        { label: 'Eigenvalue l(l+1)', value: `${eigenvalue}`, color: 'text-emerald-400' },
        { label: '∫ |Y_l^m|² dΩ', value: `${(this.lastNormIntegral || 1).toFixed(4)}`, color: 'text-amber-400' },
        { label: 'θ Nodal Cones (l−|m|)', value: `${l - absM}` },
        { label: 'φ Nodal Planes (|m|)', value: `${absM}` },
        { label: 'Parity (−1)^l', value: l % 2 === 0 ? '+1 (Even)' : '−1 (Odd)' },
      ],
      charts: [
        {
          title:
            polyPlot === 'hermite'
              ? `Hermite-Gaussian ψ_${l}(x) = H_${l}(x)e^{−x²/2}`
              : polyPlot === 'legendre'
              ? `Associated Legendre P_${l}^${absM}(x)`
              : `Legendre Polynomial P_${l}(x)`,
          xLabel: polyPlot === 'hermite' ? 'x' : 'x = cos(θ)',
          height: 185,
          series: [{ label: 'Eigenfunction', color: '#38BDF8', data: curve, lineWidth: 2.2 }],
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
