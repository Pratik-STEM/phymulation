import * as THREE from 'three';
import { createGlowTexture, disposeObject3D } from '../core/threeHelpers.js';

function factorial(n) {
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

/**
 * Generalized Laguerre polynomial L_k^alpha(x) via recurrence.
 */
function assocLaguerre(k, alpha, x) {
  if (k <= 0) return 1.0;
  if (k === 1) return 1.0 + alpha - x;
  let L0 = 1.0;
  let L1 = 1.0 + alpha - x;
  for (let i = 2; i <= k; i++) {
    const L2 = ((2 * i - 1 + alpha - x) * L1 - (i - 1 + alpha) * L0) / i;
    L0 = L1;
    L1 = L2;
  }
  return L1;
}

/**
 * Associated Legendre polynomial P_l^m(x) for m >= 0, x = cos(theta) in [-1, 1].
 */
function assocLegendre(l, m, x) {
  let pmm = 1.0;
  if (m > 0) {
    const somx2 = Math.sqrt(Math.max(0, (1.0 - x) * (1.0 + x)));
    let fact = 1.0;
    for (let i = 1; i <= m; i++) {
      pmm *= -fact * somx2;
      fact += 2.0;
    }
  }
  if (l === m) return pmm;
  let pmmp1 = x * (2.0 * m + 1.0) * pmm;
  if (l === m + 1) return pmmp1;
  let pll = 0.0;
  for (let ll = m + 2; ll <= l; ll++) {
    pll = ((2.0 * ll - 1.0) * x * pmmp1 - (ll + m - 1.0) * pmm) / (ll - m);
    pmm = pmmp1;
    pmmp1 = pll;
  }
  return pll;
}

function radialR(n, l, r) {
  const rho = (2.0 * r) / n;
  const k = n - l - 1;
  const alpha = 2 * l + 1;
  const norm = Math.sqrt(
    Math.pow(2.0 / n, 3) * (factorial(k) / (2.0 * n * factorial(n + l)))
  );
  return norm * Math.exp(-0.5 * rho) * Math.pow(rho, l) * assocLaguerre(k, alpha, rho);
}

function angularNorm(l, absM) {
  return Math.sqrt(((2 * l + 1) / (4 * Math.PI)) * (factorial(l - absM) / factorial(l + absM)));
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

export const quantumOrbitalsModule = {
  id: 'quantum-hydrogen-orbitals',
  title: '3D Hydrogen Atom Orbitals |ψ|²',
  category: 'Quantum Mechanics',
  integratorLabel: 'Monte Carlo + Analytical',
  description:
    'Volumetric Monte Carlo probability cloud of exact Hydrogen eigenstates ψ_{n,l,m}(r,θ,φ), displaying angular lobes, radial nodal shells, wavefunction phase coloring, and live radial probability P(r).',
  physicalIntuition:
    'In quantum mechanics, the electron does not orbit on a classical path; instead it occupies a stationary wave pattern determined by quantum numbers (n, l, m). Nodes occur where the wavefunction changes sign—radial nodes (n - l - 1) form concentric spheres, while angular nodes (l) form nodal planes or cones.',
  derivationSummary:
    'Separating the time-independent Schrödinger equation in spherical coordinates splits ψ_{n,l,m}(r,θ,φ) = R_{n,l}(r) Y_l^m(θ,φ) into associated Laguerre polynomials R_{n,l} and spherical harmonics Y_l^m. The 3D cloud importance-samples r²|ψ|² dr d(cosθ) dφ.',
  equations: [
    {
      name: 'Hydrogen Eigenstate Wavefunction',
      latex: String.raw`\psi_{n,l,m}(r,\theta,\phi) = R_{n,l}(r)\,Y_l^m(\theta,\phi)`,
      legend: [
        { symbol: 'n', meaning: 'Principal quantum number (shell, n ≥ 1)', units: '—' },
        { symbol: 'l', meaning: 'Orbital angular momentum (0 ≤ l < n)', units: '—' },
        { symbol: 'm', meaning: 'Magnetic quantum number (-l ≤ m ≤ l)', units: '—' },
        { symbol: String.raw`a_0`, meaning: 'Bohr radius (0.529 Å = 5.29×10⁻¹¹ m)', units: 'm' },
      ],
    },
    {
      name: 'Radial Probability Density',
      latex: String.raw`P_{n,l}(r) = r^2 \left|R_{n,l}(r)\right|^2, \qquad \langle r \rangle = \frac{a_0}{2}\left[3n^2 - l(l+1)\right]`,
      legend: [
        { symbol: String.raw`P_{n,l}(r)`, meaning: 'Radial probability density per unit radius', units: '1/a₀' },
        { symbol: String.raw`\langle r \rangle`, meaning: 'Expected radial distance from nucleus', units: 'a₀' },
      ],
    },
    {
      name: 'Energy Eigenvalues',
      latex: String.raw`E_n = -\frac{13.6057\text{ eV}}{n^2} = -\frac{2.1799\times 10^{-18}\text{ J}}{n^2}`,
      legend: [
        { symbol: 'E_n', meaning: 'Bound electron energy level', units: 'eV' },
      ],
    },
  ],
  parameters: [
    { key: 'n', label: 'Principal n', type: 'range', min: 1, max: 5, step: 1, default: 3, unit: '' },
    { key: 'l', label: 'Azimuthal l (< n)', type: 'range', min: 0, max: 4, step: 1, default: 2, unit: '' },
    { key: 'm', label: 'Magnetic m (|m| ≤ l)', type: 'range', min: -4, max: 4, step: 1, default: 0, unit: '' },
    {
      key: 'basis',
      label: 'Orbital Basis',
      type: 'select',
      default: 'real',
      options: [
        { value: 'real', label: 'Real Harmonics (+ / − Lobes)' },
        { value: 'complex', label: 'Complex Phase (e^{imφ} Wheel)' },
      ],
    },
    { key: 'sampleCount', label: 'Cloud Points', type: 'range', min: 8000, max: 45000, step: 2000, default: 26000, unit: 'pts' },
    { key: 'cutaway', label: 'Cross-Section Cutaway', type: 'toggle', default: false },
    { key: 'animatePhase', label: 'Evolve Quantum Phase', type: 'toggle', default: true },
  ],
  presets: [
    { name: '3d_z² Torus & Lobes (3,2,0)', values: { n: 3, l: 2, m: 0, basis: 'real', cutaway: false } },
    { name: '1s Ground State (1,0,0)', values: { n: 1, l: 0, m: 0, basis: 'real', cutaway: false } },
    { name: '2p_z Dumbbell (2,1,0)', values: { n: 2, l: 1, m: 0, basis: 'real', cutaway: false } },
    { name: '3s Concentric Nodes (Cutaway)', values: { n: 3, l: 0, m: 0, basis: 'real', cutaway: true } },
    { name: '3d_{x²-y²} Clover (3,2,2)', values: { n: 3, l: 2, m: 2, basis: 'real', cutaway: false } },
    { name: '4f Ring Multipole (4,3,1) Complex', values: { n: 4, l: 3, m: 1, basis: 'complex', cutaway: false } },
  ],
  cameraDefaults: {
    iso: { pos: [9, 6.5, 11], target: [0, 0, 0] },
    top: { pos: [0, 14, 0.01], target: [0, 0, 0] },
    front: { pos: [0, 0, 14], target: [0, 0, 0] },
    side: { pos: [14, 0, 0], target: [0, 0, 0] },
  },

  init(scene, context) {
    this.scene = scene;
    this.context = context;
    this.params = context.params;

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.glowTex = createGlowTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0)', 64);

    // Subtle Bohr radius & equatorial ring
    const ringGeo = new THREE.RingGeometry(0.98, 1.02, 64);
    ringGeo.rotateX(Math.PI / 2);
    this.bohrRing = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color: 0x334155, side: THREE.DoubleSide, transparent: true, opacity: 0.45 })
    );
    this.root.add(this.bohrRing);

    // Nucleus marker
    this.nucleus = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 16, 16),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 1.2 })
    );
    this.root.add(this.nucleus);

    // Point cloud buffers (max 45000)
    this.maxPts = 46000;
    this.positions = new Float32Array(this.maxPts * 3);
    this.colors = new Float32Array(this.maxPts * 3);
    this.phis = new Float32Array(this.maxPts);
    this.signs = new Int8Array(this.maxPts);

    this.cloudGeo = new THREE.BufferGeometry();
    this.cloudGeo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.cloudGeo.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));

    this.cloudMat = new THREE.PointsMaterial({
      size: 0.14,
      map: this.glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.cloudPoints = new THREE.Points(this.cloudGeo, this.cloudMat);
    this.root.add(this.cloudPoints);

    this.simTime = 0;
    this.radialCurve = [];
    this.reset();
  },

  _enforceQuantumBounds() {
    const p = this.params;
    p.n = Math.max(1, Math.min(5, Math.round(p.n)));
    if (p.l >= p.n) p.l = p.n - 1;
    if (p.l < 0) p.l = 0;
    if (Math.abs(p.m) > p.l) {
      p.m = Math.sign(p.m) * p.l;
    }
  },

  reset() {
    this.simTime = 0;
    this.cloudPoints.rotation.y = 0;
    this._enforceQuantumBounds();
    this._generateCloud();
    this._computeRadialCurve();
  },

  onParamChange(key) {
    this._enforceQuantumBounds();
    if (['n', 'l', 'm', 'basis', 'sampleCount', 'cutaway'].includes(key)) {
      this._generateCloud();
      this._computeRadialCurve();
    }
  },

  _evalPsi(n, l, m, r, cosTheta, phi, basis) {
    const R = radialR(n, l, r);
    const absM = Math.abs(m);
    const P = assocLegendre(l, absM, cosTheta);
    const norm = angularNorm(l, absM);

    if (basis === 'complex') {
      const psiMag = Math.abs(R * norm * P);
      return { density: psiMag * psiMag, sign: R * P >= 0 ? 1 : -1 };
    }

    // Real spherical harmonics
    let ang = norm * P;
    if (m > 0) ang *= Math.SQRT2 * Math.cos(absM * phi);
    else if (m < 0) ang *= Math.SQRT2 * Math.sin(absM * phi);
    const val = R * ang;
    return { density: val * val, sign: val >= 0 ? 1 : -1 };
  },

  _generateCloud() {
    const p = this.params;
    const { n, l, m, basis, sampleCount, cutaway } = p;
    const targetCount = Math.min(this.maxPts, sampleCount);

    // Radial domain in Bohr radii a0
    const rMax = n * n * 2.5 + 6.0;
    // Scale to ~4.5 scene units radius so every n=1..5 orbital fills viewport cleanly
    const sceneScale = 5.2 / (n * n * 1.45 + 2.2);
    this.bohrRing.scale.setScalar(Math.max(0.2, sceneScale));

    // Estimate max of r^2 |psi|^2 for rejection sampling
    let maxWeight = 1e-12;
    for (let i = 0; i < 4500; i++) {
      const r = Math.random() * rMax;
      const u = Math.random() * 2 - 1;
      const phi = Math.random() * Math.PI * 2;
      const { density } = this._evalPsi(n, l, m, r, u, phi, basis);
      const w = r * r * density;
      if (w > maxWeight) maxWeight = w;
    }
    maxWeight *= 1.18;

    let count = 0;
    let attempts = 0;
    const maxAttempts = targetCount * 85;

    while (count < targetCount && attempts < maxAttempts) {
      attempts++;
      const r = Math.random() * rMax;
      const u = Math.random() * 2 - 1; // cos(theta)
      const phi = Math.random() * Math.PI * 2;

      const sinTheta = Math.sqrt(Math.max(0, 1 - u * u));
      const x = r * sinTheta * Math.cos(phi);
      const y = r * u; // align polar axis z_quantum with Three.js +Y up
      const z = r * sinTheta * Math.sin(phi);

      if (cutaway && z > 0) continue;

      const { density, sign } = this._evalPsi(n, l, m, r, u, phi, basis);
      const w = r * r * density;
      if (Math.random() * maxWeight <= w) {
        const idx = count * 3;
        this.positions[idx] = x * sceneScale;
        this.positions[idx + 1] = y * sceneScale;
        this.positions[idx + 2] = z * sceneScale;
        this.phis[count] = phi;
        this.signs[count] = sign;
        count++;
      }
    }

    this.activeCount = count;
    this.cloudGeo.attributes.position.needsUpdate = true;
    this.cloudGeo.setDrawRange(0, count);
    this._updateColors();
  },

  _updateColors() {
    const { basis, m } = this.params;
    const count = this.activeCount || 0;
    const phaseShift = this.simTime * 1.4;

    for (let i = 0; i < count; i++) {
      const idx = i * 3;
      if (basis === 'real') {
        if (this.signs[i] >= 0) {
          this.colors[idx] = 0.22;
          this.colors[idx + 1] = 0.74;
          this.colors[idx + 2] = 0.97;
        } else {
          this.colors[idx] = 0.96;
          this.colors[idx + 1] = 0.26;
          this.colors[idx + 2] = 0.42;
        }
      } else {
        // Complex phase arg(psi) = m*phi - omega*t
        const angle = m * this.phis[i] - phaseShift + (this.signs[i] < 0 ? Math.PI : 0);
        const hue = (((angle / (Math.PI * 2)) % 1) + 1) % 1;
        const [r, g, b] = hslToRgb(hue, 0.9, 0.58);
        this.colors[idx] = r;
        this.colors[idx + 1] = g;
        this.colors[idx + 2] = b;
      }
    }
    this.cloudGeo.attributes.color.needsUpdate = true;
  },

  _computeRadialCurve() {
    const { n, l } = this.params;
    const rMax = n * n * 2.5 + 5.0;
    const steps = 140;
    this.radialCurve = [];
    for (let i = 0; i <= steps; i++) {
      const r = (i / steps) * rMax;
      const R = radialR(n, l, r);
      const P = r * r * R * R;
      this.radialCurve.push([r, P]);
    }
  },

  step(dt) {
    this.simTime += dt;
    if (this.params.animatePhase) {
      if (this.params.basis === 'complex') {
        this._updateColors();
      } else {
        // Subtle slow azimuthal precession for visual depth perception
        this.cloudPoints.rotation.y += dt * 0.12;
      }
    }
  },

  getTelemetry() {
    const { n, l, m } = this.params;
    const subshells = ['s', 'p', 'd', 'f', 'g'];
    const orbitalName = `${n}${subshells[l] || '?'}` + (l > 0 ? ` (m=${m})` : '');
    const energyEv = -13.6057 / (n * n);
    const meanR = 0.5 * (3 * n * n - l * (l + 1)); // in a0
    const radialNodes = n - l - 1;
    const angularNodes = l;

    return {
      metrics: [
        { label: 'Orbital State', value: orbitalName, color: 'text-sky-400' },
        { label: 'Energy E_n', value: `${energyEv.toFixed(3)} eV`, color: 'text-emerald-400' },
        { label: 'Mean Radius ⟨r⟩', value: `${meanR.toFixed(2)} a₀ (${(meanR * 0.529).toFixed(2)} Å)`, color: 'text-amber-400' },
        { label: 'Radial Nodes (n−l−1)', value: `${radialNodes}` },
        { label: 'Angular Nodes (l)', value: `${angularNodes}` },
        { label: 'Sampled Cloud', value: `${(this.activeCount || 0).toLocaleString()} pts` },
      ],
      charts: [
        {
          title: `Radial Probability P(r) = r²|R_${n}${l}(r)|²`,
          xLabel: 'Radius r (a₀)',
          height: 185,
          yMin: 0,
          series: [
            {
              label: 'P(r)',
              color: '#38BDF8',
              data: this.radialCurve,
              fillColor: 'rgba(56, 189, 248, 0.18)',
              lineWidth: 2,
            },
          ],
          markers: this.radialCurve.length
            ? [
                {
                  x: meanR,
                  y: (() => {
                    const R = radialR(n, l, meanR);
                    return meanR * meanR * R * R;
                  })(),
                  color: '#FBBF24',
                },
              ]
            : [],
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
