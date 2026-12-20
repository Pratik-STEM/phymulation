import * as THREE from 'three';
import { createStudioGrid, disposeObject3D } from '../core/threeHelpers.js';

// Exact Bessel J_m(x) via power series (converges rapidly for x <= 20)
function besselJ(m, x) {
  let sum = 0;
  let term = Math.pow(0.5 * x, m) / factorial(m);
  for (let k = 0; k < 28; k++) {
    sum += term;
    term *= (-0.25 * x * x) / ((k + 1) * (k + m + 1));
    if (Math.abs(term) < 1e-12) break;
  }
  return sum;
}

function factorial(n) {
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

// First 3 roots of J_m(x) = 0 for m = 0..4
const BESSEL_ZEROS = [
  [2.4048, 5.5201, 8.6537],
  [3.8317, 7.0156, 10.1735],
  [5.1356, 8.4172, 11.6198],
  [6.3802, 9.7610, 13.0152],
  [7.5883, 11.0647, 14.3725],
];

export const mathFourierHarmonicsModule = {
  id: 'math-fourier-harmonics',
  title: 'Fourier Series & Helmholtz Eigenmodes',
  category: 'Mathematical Physics',
  integratorLabel: 'Orthogonal Spectral Expansion',
  interactionHint: 'Click the wave or membrane to toggle standing/traveling phase',
  description:
    'Explore Hilbert-space orthogonal function expansions: watch individual 3D Fourier harmonics + rotating phasor epicycles synthesize discontinuous waveforms (revealing the Gibbs phenomenon), or inspect 2D Bessel J_m(α_mn r) Helmholtz drumhead eigenmodes.',
  physicalIntuition:
    'Any piecewise-smooth function decomposes into orthogonal eigenfunctions of the Laplacian. Near a jump discontinuity, partial Fourier sums always overshoot by ≈8.95% (the Gibbs phenomenon), no matter how many terms N are added. In 2D circular domains, radial symmetry replaces sines with Bessel functions J_m.',
  derivationSummary:
    'In 1D, f_N(x) = a₀/2 + ∑ [a_k cos(kx) + b_k sin(kx)] minimizes the L² error ‖f - f_N‖₂. In 2D polar coordinates, separating ∇²u + k²u = 0 yields radial Bessel equations with Dirichlet roots α_mn fixing discrete eigenfrequencies ω_mn = c α_mn / R.',
  equations: [
    {
      name: 'Fourier Series & Parseval Identity',
      latex: String.raw`f_N(x) = \frac{a_0}{2} + \sum_{k=1}^{N}\left[a_k\cos(kx) + b_k\sin(kx)\right], \qquad \frac{1}{\pi}\int_{-\pi}^{\pi}|f(x)|^2 dx = \frac{a_0^2}{2} + \sum_{k=1}^\infty (a_k^2 + b_k^2)`,
      legend: [
        { symbol: 'a_k, b_k', meaning: 'Orthogonal Fourier expansion coefficients', units: '—' },
        { symbol: 'N', meaning: 'Truncation harmonic order', units: '—' },
      ],
    },
    {
      name: '2D Circular Helmholtz Bessel Eigenmodes',
      latex: String.raw`\nabla^2 u + k^2 u = 0 \implies u_{mn}(r,\theta,t) = J_m\!\left(\alpha_{mn}\frac{r}{R}\right)\cos(m\theta)\cos(\omega_{mn}t)`,
      legend: [
        { symbol: 'J_m(x)', meaning: 'Bessel function of the first kind of order m', units: '—' },
        { symbol: String.raw`\alpha_{mn}`, meaning: 'n-th positive zero of J_m(x)', units: '—' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Spectral Representation',
      type: 'select',
      default: 'waterfall',
      options: [
        { value: 'waterfall', label: '1D Fourier 3D Waterfall & Epicycles' },
        { value: 'membrane', label: '2D Bessel J_m Helmholtz Eigenmode' },
      ],
      onChangeReset: true,
    },
    {
      key: 'waveform',
      label: 'Target Waveform f(x)',
      type: 'select',
      default: 'square',
      options: [
        { value: 'square', label: 'Square Wave (Gibbs Overshoot)' },
        { value: 'sawtooth', label: 'Sawtooth Wave' },
        { value: 'triangle', label: 'Triangle Wave (Fast 1/k²)' },
        { value: 'rectifier', label: 'Half-Wave Rectified' },
      ],
      group: 'waterfall',
    },
    { key: 'harmonics', label: 'Harmonics N', type: 'range', min: 1, max: 40, step: 1, default: 9, unit: 'terms', group: 'waterfall' },
    { key: 'sigmaFactor', label: 'Lanczos σ-Smoothing', type: 'toggle', default: false, group: 'waterfall' },
    { key: 'besselM', label: 'Angular Order m', type: 'range', min: 0, max: 4, step: 1, default: 2, unit: '', group: 'membrane' },
    { key: 'besselN', label: 'Radial Mode n', type: 'range', min: 1, max: 3, step: 1, default: 2, unit: '', group: 'membrane' },
    { key: 'waveAmp', label: 'Amplitude Scale', type: 'range', min: 0.4, max: 2.0, step: 0.1, default: 1.2, unit: '' },
  ],
  presets: [
    { name: 'Square Wave Gibbs Phenomenon (N=15)', values: { mode: 'waterfall', waveform: 'square', harmonics: 15, sigmaFactor: false, waveAmp: 1.2 } },
    { name: 'Lanczos σ-Filtered Square Wave', values: { mode: 'waterfall', waveform: 'square', harmonics: 15, sigmaFactor: true, waveAmp: 1.2 } },
    { name: 'Sawtooth Spectral Waterfall (N=12)', values: { mode: 'waterfall', waveform: 'sawtooth', harmonics: 12, sigmaFactor: false, waveAmp: 1.1 } },
    { name: 'Bessel Drumhead Mode (m=2, n=2)', values: { mode: 'membrane', besselM: 2, besselN: 2, waveAmp: 1.3 } },
    { name: 'Symmetric Radial Mode (m=0, n=3)', values: { mode: 'membrane', besselM: 0, besselN: 3, waveAmp: 1.3 } },
  ],
  cameraDefaults: {
    iso: { pos: [7.5, 6.2, 10.5], target: [0, 0.8, 0] },
    top: { pos: [0, 15, 0.01], target: [0, 0, 0] },
    front: { pos: [0, 2.2, 13.5], target: [0, 0.8, 0] },
    side: { pos: [13.5, 2.5, 0], target: [0, 0.8, 0] },
  },

  init(scene, context) {
    this.scene = scene;
    this.context = context;
    this.params = context.params;

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.grid = createStudioGrid(20, 20);
    this.grid.position.y = -0.5;
    this.root.add(this.grid);

    // Group A: 1D Waterfall & Epicycles
    this.waterfallGroup = new THREE.Group();
    this.root.add(this.waterfallGroup);

    this.samplePts = 240;
    this.sumLine = this._makeLine(0x38bdf8, this.samplePts);
    this.targetLine = this._makeLine(0x71717a, this.samplePts);
    this.epicycleLine = this._makeLine(0xfbbf24, 96);
    this.waterfallGroup.add(this.sumLine, this.targetLine, this.epicycleLine);

    this.maxStacks = 12;
    this.stackLines = [];
    for (let k = 0; k < this.maxStacks; k++) {
      const col = new THREE.Color().setHSL((k / this.maxStacks) * 0.65, 0.85, 0.58);
      const l = this._makeLine(col.getHex(), 120);
      this.waterfallGroup.add(l);
      this.stackLines.push(l);
    }

    // Group B: 2D Bessel Circular Membrane Mesh
    this.membraneGroup = new THREE.Group();
    this.root.add(this.membraneGroup);

    this.radSegs = 44;
    this.angSegs = 72;
    this.memR = 4.6;
    this.memGeo = new THREE.BufferGeometry();
    const vCount = (this.radSegs + 1) * (this.angSegs + 1);
    this.memPos = new Float32Array(vCount * 3);
    this.memCol = new Float32Array(vCount * 3);
    const indices = [];
    for (let i = 0; i < this.radSegs; i++) {
      for (let j = 0; j < this.angSegs; j++) {
        const a = i * (this.angSegs + 1) + j;
        const b = a + (this.angSegs + 1);
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    this.memGeo.setIndex(indices);
    this.memGeo.setAttribute('position', new THREE.BufferAttribute(this.memPos, 3));
    this.memGeo.setAttribute('color', new THREE.BufferAttribute(this.memCol, 3));

    this.memMesh = new THREE.Mesh(
      this.memGeo,
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.3,
        metalness: 0.1,
        side: THREE.DoubleSide,
      })
    );
    const rim = new THREE.Mesh(
      new THREE.RingGeometry(this.memR - 0.04, this.memR + 0.08, 72),
      new THREE.MeshBasicMaterial({ color: 0xe4e4e7, side: THREE.DoubleSide })
    );
    rim.rotation.x = -Math.PI / 2;
    this.membraneGroup.add(this.memMesh, rim);

    this.travelPhase = true;
    this.reset();
  },

  _makeLine(colorHex, count) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: colorHex }));
    line.frustumCulled = false;
    return line;
  },

  _targetValue(x) {
    const w = this.params.waveform;
    const xm = ((x + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
    if (w === 'square') return xm >= 0 ? 1 : -1;
    if (w === 'sawtooth') return xm / Math.PI;
    if (w === 'triangle') return 1 - (2 * Math.abs(xm)) / Math.PI;
    // half-wave rectifier
    return xm >= 0 ? Math.sin(xm) : 0;
  },

  _fourierCoeffs(k) {
    const w = this.params.waveform;
    if (k === 0) {
      return { a: w === 'rectifier' ? 2 / Math.PI : 0, b: 0 };
    }
    if (w === 'square') {
      return { a: 0, b: k % 2 === 1 ? 4 / (Math.PI * k) : 0 };
    }
    if (w === 'sawtooth') {
      return { a: 0, b: (2 * (k % 2 === 1 ? 1 : -1)) / (Math.PI * k) };
    }
    if (w === 'triangle') {
      return { a: k % 2 === 1 ? 8 / (Math.PI * Math.PI * k * k) : 0, b: 0 };
    }
    // half-wave rectifier
    if (k === 1) return { a: 0, b: 0.5 };
    if (k % 2 === 0) return { a: -2 / (Math.PI * (k * k - 1)), b: 0 };
    return { a: 0, b: 0 };
  },

  reset() {
    this.simTime = 0;
    this._syncVisuals();
  },

  onCanvasClick() {
    this.travelPhase = !this.travelPhase;
  },

  step(dt) {
    if (this.travelPhase) {
      this.simTime += Math.min(dt, 0.05);
    }
    this._syncVisuals();
  },

  _syncVisuals() {
    const p = this.params;
    const isWaterfall = p.mode === 'waterfall';
    this.waterfallGroup.visible = isWaterfall;
    this.membraneGroup.visible = !isWaterfall;

    if (isWaterfall) {
      this._updateWaterfall();
    } else {
      this._updateMembrane();
    }
  },

  _updateWaterfall() {
    const p = this.params;
    const N = p.harmonics;
    const amp = p.waveAmp;
    const phase = this.simTime * 1.4;
    const sigma = (k) => (p.sigmaFactor && k > 0 ? Math.sin((Math.PI * k) / (N + 1)) / ((Math.PI * k) / (N + 1)) : 1.0);

    const xMin = -3.8;
    const xMax = 5.6;
    const zFront = 4.2;

    const sumPos = this.sumLine.geometry.attributes.position;
    const tgtPos = this.targetLine.geometry.attributes.position;

    let errSq = 0;
    let maxVal = 0;
    const a0Half = 0.5 * this._fourierCoeffs(0).a;

    for (let i = 0; i < this.samplePts; i++) {
      const s = i / (this.samplePts - 1);
      const wx = xMin + s * (xMax - xMin);
      const theta = (s * 2 - 1) * Math.PI - phase;

      let ySum = a0Half;
      for (let k = 1; k <= N; k++) {
        const { a, b } = this._fourierCoeffs(k);
        const sig = sigma(k);
        ySum += sig * (a * Math.cos(k * theta) + b * Math.sin(k * theta));
      }
      const yTgt = this._targetValue(theta);
      errSq += (ySum - yTgt) ** 2;
      if (Math.abs(ySum) > maxVal) maxVal = Math.abs(ySum);

      sumPos.setXYZ(i, wx, 1.2 + ySum * amp, zFront);
      tgtPos.setXYZ(i, wx, 1.2 + yTgt * amp, zFront - 0.04);
    }
    sumPos.needsUpdate = true;
    tgtPos.needsUpdate = true;

    this.lastRmsError = Math.sqrt(errSq / this.samplePts);
    this.lastOvershootPct = Math.max(0, (maxVal - 1.0) * 100);

    // Update 3D harmonic stack lines behind the sum wave
    let activeStacks = 0;
    for (let k = 1; k <= N && activeStacks < this.maxStacks; k++) {
      const { a, b } = this._fourierCoeffs(k);
      if (Math.abs(a) < 1e-5 && Math.abs(b) < 1e-5) continue;
      const line = this.stackLines[activeStacks];
      line.visible = true;
      const pos = line.geometry.attributes.position;
      const zRow = zFront - 0.9 - activeStacks * 0.72;
      const sig = sigma(k);

      for (let i = 0; i < pos.count; i++) {
        const s = i / (pos.count - 1);
        const wx = xMin + s * (xMax - xMin);
        const theta = (s * 2 - 1) * Math.PI - phase;
        const val = sig * (a * Math.cos(k * theta) + b * Math.sin(k * theta));
        pos.setXYZ(i, wx, 1.2 + val * amp, zRow);
      }
      pos.needsUpdate = true;
      activeStacks++;
    }
    for (let i = activeStacks; i < this.maxStacks; i++) {
      this.stackLines[i].visible = false;
    }

    // Update Rotating Phasor Epicycle tip on left (x = -5.6, z = zFront)
    const epiPos = this.epicycleLine.geometry.attributes.position;
    let cx = -5.6;
    let cy = 1.2 + a0Half * amp;
    const epiTheta = -Math.PI - phase;
    let idx = 0;
    epiPos.setXYZ(idx++, cx, cy, zFront);
    for (let k = 1; k <= N && idx < epiPos.count - 1; k++) {
      const { a, b } = this._fourierCoeffs(k);
      if (Math.abs(a) < 1e-5 && Math.abs(b) < 1e-5) continue;
      const sig = sigma(k);
      cx += sig * (b * Math.cos(k * epiTheta) - a * Math.sin(k * epiTheta)) * amp;
      cy += sig * (a * Math.cos(k * epiTheta) + b * Math.sin(k * epiTheta)) * amp;
      epiPos.setXYZ(idx++, cx, cy, zFront);
    }
    // Connect final epicycle tip horizontally to start of summed wave
    for (let j = idx; j < epiPos.count; j++) {
      epiPos.setXYZ(j, j === epiPos.count - 1 ? xMin : cx, cy, zFront);
    }
    epiPos.needsUpdate = true;
  },

  _updateMembrane() {
    const p = this.params;
    const m = Math.max(0, Math.min(4, Math.round(p.besselM)));
    const n = Math.max(1, Math.min(3, Math.round(p.besselN)));
    const alpha = BESSEL_ZEROS[m][n - 1];
    const timeOsc = Math.cos(this.simTime * alpha * 0.65);

    const R = this.memR;
    let idx = 0;
    for (let i = 0; i <= this.radSegs; i++) {
      const rFrac = i / this.radSegs;
      const r = rFrac * R;
      const jVal = besselJ(m, alpha * rFrac);

      for (let j = 0; j <= this.angSegs; j++) {
        const th = (j / this.angSegs) * Math.PI * 2;
        const u = jVal * Math.cos(m * th) * timeOsc;
        const y = u * p.waveAmp * 1.6 + 0.6;

        this.memPos[idx * 3] = r * Math.cos(th);
        this.memPos[idx * 3 + 1] = y;
        this.memPos[idx * 3 + 2] = r * Math.sin(th);

        const cIdx = idx * 3;
        if (Math.abs(u) < 0.035) {
          // Highlight nodal lines
          this.memCol[cIdx] = 0.85;
          this.memCol[cIdx + 1] = 0.85;
          this.memCol[cIdx + 2] = 0.9;
        } else if (u >= 0) {
          const k = Math.min(1, u * 1.3);
          this.memCol[cIdx] = 0.08 + 0.14 * k;
          this.memCol[cIdx + 1] = 0.25 + 0.55 * k;
          this.memCol[cIdx + 2] = 0.4 + 0.6 * k;
        } else {
          const k = Math.min(1, -u * 1.3);
          this.memCol[cIdx] = 0.35 + 0.62 * k;
          this.memCol[cIdx + 1] = 0.08 + 0.18 * k;
          this.memCol[cIdx + 2] = 0.2 + 0.25 * k;
        }
        idx++;
      }
    }
    this.memGeo.attributes.position.needsUpdate = true;
    this.memGeo.attributes.color.needsUpdate = true;
    this.memGeo.computeVertexNormals();
  },

  getTelemetry() {
    const p = this.params;
    if (p.mode === 'membrane') {
      const m = Math.max(0, Math.min(4, Math.round(p.besselM)));
      const n = Math.max(1, Math.min(3, Math.round(p.besselN)));
      const alpha = BESSEL_ZEROS[m][n - 1];
      const radialCurve = [];
      for (let i = 0; i <= 80; i++) {
        const r = i / 80;
        radialCurve.push([r, besselJ(m, alpha * r)]);
      }

      return {
        metrics: [
          { label: 'Bessel Mode (m, n)', value: `(${m}, ${n})`, color: 'text-sky-400' },
          { label: 'Eigenroot α_mn', value: `${alpha.toFixed(4)}`, color: 'text-amber-400' },
          { label: 'Freq Ratio ω/ω₀₁', value: `${(alpha / 2.4048).toFixed(3)}×`, color: 'text-emerald-400' },
          { label: 'Nodal Diameters', value: `${m}` },
          { label: 'Nodal Circles', value: `${n - 1} + rim` },
          { label: 'Amplitude Scale', value: `${p.waveAmp.toFixed(1)}` },
        ],
        charts: [
          {
            title: `Radial Eigenfunction J_${m}(α_${m}${n} r/R)`,
            xLabel: 'Normalized Radius r / R',
            height: 175,
            xMin: 0,
            xMax: 1,
            series: [{ label: `J_${m}`, color: '#38BDF8', data: radialCurve, lineWidth: 2.2 }],
          },
        ],
      };
    }

    const bins = [];
    const N = p.harmonics;
    for (let k = 1; k <= Math.max(12, N); k++) {
      const { a, b } = this._fourierCoeffs(k);
      bins.push(k <= N ? Math.hypot(a, b) : 0);
    }

    return {
      metrics: [
        { label: 'Harmonics N', value: `${N} terms`, color: 'text-sky-400' },
        { label: 'L² RMS Error', value: `${(this.lastRmsError || 0).toFixed(4)}`, color: 'text-emerald-400' },
        { label: 'Gibbs Overshoot', value: p.waveform === 'square' || p.waveform === 'sawtooth' ? `${(this.lastOvershootPct || 0).toFixed(1)} %` : '0.0 % (Smooth)', color: 'text-amber-400' },
        { label: 'Lanczos σ-Filter', value: p.sigmaFactor ? 'Active' : 'Off' },
        { label: 'Waveform', value: p.waveform },
        { label: 'a₀/2 DC Offset', value: `${(0.5 * this._fourierCoeffs(0).a).toFixed(3)}` },
      ],
      charts: [
        {
          title: 'Fourier Amplitude Spectrum |c_k|',
          xLabel: 'Harmonic Index k',
          height: 175,
          yMin: 0,
          histogram: {
            label: '|c_k|',
            bins,
            minX: 1,
            maxX: bins.length + 1,
            color: 'rgba(56, 189, 248, 0.45)',
            borderColor: 'rgba(56, 189, 248, 0.9)',
          },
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
