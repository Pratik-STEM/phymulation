import * as THREE from 'three';
import { wavelengthToRGB, createStudioGrid, disposeObject3D } from '../core/threeHelpers.js';

const HC_EV_NM = 1239.84198;

export const opticsDoubleSlitModule = {
  id: 'optics-double-slit',
  title: "Young's Double-Slit Interference",
  category: 'Optics & Waves',
  tags: ['Classic Experiments'],
  integratorLabel: 'Huygens-Fresnel Wavefront',
  description:
    'Real-time 3D coherent wave propagation through finite-width double slits onto an observation screen, demonstrating both two-source interference fringes and the single-slit diffraction envelope with true spectral RGB coloring.',
  physicalIntuition:
    'Each slit acts as a finite array of coherent Huygens sources. Where path differences between the two slits equal integer multiples of λ, waves interfere constructively; where path differences across a single slit of width a cancel out, a broader diffraction minimum suppresses the fringes.',
  derivationSummary:
    'Combining two-beam phase difference δ = (π d sinθ)/λ with single-slit phasor integration β = (π a sinθ)/λ yields the Fraunhofer intensity I(θ) = I₀ (sinβ / β)² cos²δ. In the 3D scene, coherent sub-sources across each slit compute the live scalar field ψ(x, z, t).',
  equations: [
    {
      name: 'Double-Slit Fraunhofer Intensity',
      latex: String.raw`I(\theta) = I_0 \left(\frac{\sin\beta}{\beta}\right)^2 \cos^2\delta`,
      legend: [
        { symbol: 'I(\\theta)', meaning: 'Time-averaged irradiance at angle θ', units: 'W/m²' },
        { symbol: String.raw`\beta`, meaning: 'Single-slit diffraction phase (π a sinθ / λ)', units: 'rad' },
        { symbol: String.raw`\delta`, meaning: 'Double-slit interference phase (π d sinθ / λ)', units: 'rad' },
      ],
    },
    {
      name: 'Fringe Spacing & Diffraction Minimum',
      latex: String.raw`\Delta y \approx \frac{\lambda L}{d}, \qquad a \sin\theta_{\min} = m\lambda \;\; (m = 1, 2, \dots)`,
      legend: [
        { symbol: String.raw`\lambda`, meaning: 'Monochromatic laser wavelength', units: 'nm' },
        { symbol: 'd', meaning: 'Center-to-center slit separation', units: 'μm' },
        { symbol: 'a', meaning: 'Individual slit aperture width', units: 'μm' },
        { symbol: 'L', meaning: 'Slit-to-screen distance', units: 'm' },
      ],
    },
    {
      name: 'Photon Energy',
      latex: String.raw`E_\gamma = \frac{hc}{\lambda}`,
      legend: [
        { symbol: String.raw`E_\gamma`, meaning: 'Single photon quantum energy', units: 'eV' },
      ],
    },
  ],
  parameters: [
    { key: 'lambdaNm', label: 'Wavelength λ', type: 'range', min: 380, max: 750, step: 2, default: 532, unit: 'nm' },
    { key: 'slitSepUm', label: 'Slit Separation d', type: 'range', min: 2.0, max: 20.0, step: 0.2, default: 8.0, unit: 'μm' },
    { key: 'slitWidthUm', label: 'Slit Width a', type: 'range', min: 0.5, max: 5.0, step: 0.1, default: 1.8, unit: 'μm' },
    { key: 'screenDistM', label: 'Screen Distance L', type: 'range', min: 0.5, max: 3.0, step: 0.1, default: 1.5, unit: 'm' },
    { key: 'amplitude', label: 'Wave Amplitude', type: 'range', min: 0.2, max: 1.4, step: 0.05, default: 0.75, unit: '' },
    { key: 'showEnvelope', label: 'Show Diffraction Envelope', type: 'toggle', default: true },
  ],
  presets: [
    { name: '532 nm Green Laser (Classic)', values: { lambdaNm: 532, slitSepUm: 8.0, slitWidthUm: 1.8, screenDistM: 1.5, amplitude: 0.75 } },
    { name: '633 nm Red HeNe Wide Fringes', values: { lambdaNm: 633, slitSepUm: 5.0, slitWidthUm: 1.4, screenDistM: 2.0, amplitude: 0.8 } },
    { name: '405 nm Violet Fine Fringes', values: { lambdaNm: 405, slitSepUm: 12.0, slitWidthUm: 1.5, screenDistM: 1.5, amplitude: 0.75 } },
    { name: 'Wide Slit Diffraction Dominated', values: { lambdaNm: 589, slitSepUm: 10.0, slitWidthUm: 4.0, screenDistM: 1.5, amplitude: 0.75 } },
  ],
  cameraDefaults: {
    iso: { pos: [11, 9.5, 11], target: [0, 0.8, 0] },
    top: { pos: [0, 19, 0.01], target: [0, 0, 0] },
    front: { pos: [0, 4.5, 16], target: [0, 0.5, 0] },
    side: { pos: [17, 4, 0], target: [0, 0.5, 0] },
  },

  init(scene, context) {
    this.scene = scene;
    this.context = context;
    this.params = context.params;

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.grid = createStudioGrid(26, 26);
    this.grid.position.y = -0.8;
    this.root.add(this.grid);

    // Wave propagation plane mesh (x: -9..9, z: -7.5..6.5)
    this.segX = 128;
    this.segZ = 100;
    this.waveGeo = new THREE.PlaneGeometry(18, 14, this.segX, this.segZ);
    this.waveGeo.rotateX(-Math.PI / 2);
    this.waveGeo.translate(0, 0, -0.5); // spans z in [-7.5, +6.5]

    const vCount = this.waveGeo.attributes.position.count;
    this.waveColors = new Float32Array(vCount * 3);
    this.waveGeo.setAttribute('color', new THREE.BufferAttribute(this.waveColors, 3));

    this.waveMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.35,
      metalness: 0.15,
      side: THREE.DoubleSide,
    });
    this.waveMesh = new THREE.Mesh(this.waveGeo, this.waveMat);
    this.root.add(this.waveMesh);

    // Physical Barrier Wall at z = -3.0 (3 pieces: left, center divider, right)
    this.barrierZ = -3.0;
    const barrierMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.35 });
    const unitBox = new THREE.BoxGeometry(1, 2.6, 0.28);
    this.wallLeft = new THREE.Mesh(unitBox, barrierMat);
    this.wallCenter = new THREE.Mesh(unitBox, barrierMat);
    this.wallRight = new THREE.Mesh(unitBox, barrierMat);
    this.wallLeft.position.set(0, 0.5, this.barrierZ);
    this.wallCenter.position.set(0, 0.5, this.barrierZ);
    this.wallRight.position.set(0, 0.5, this.barrierZ);
    this.root.add(this.wallLeft, this.wallCenter, this.wallRight);

    // Detector Screen at z = +6.5
    this.screenZ = 6.5;
    this.screenSegX = 180;
    this.screenGeo = new THREE.PlaneGeometry(18, 3.6, this.screenSegX, 1);
    const sCount = this.screenGeo.attributes.position.count;
    this.screenColors = new Float32Array(sCount * 3);
    this.screenGeo.setAttribute('color', new THREE.BufferAttribute(this.screenColors, 3));
    this.screenMat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
    });
    this.screenMesh = new THREE.Mesh(this.screenGeo, this.screenMat);
    this.screenMesh.position.set(0, 1.3, this.screenZ);
    this.root.add(this.screenMesh);

    // Screen frame border
    const frameEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(18.1, 3.7, 0.15));
    const frame = new THREE.LineSegments(frameEdges, new THREE.LineBasicMaterial({ color: 0x475569 }));
    frame.position.set(0, 1.3, this.screenZ + 0.08);
    this.root.add(frame);

    this.simTime = 0;
    this.intensityCurve = [];
    this.envelopeCurve = [];
    this.reset();
  },

  _enforceSlitGeometry() {
    const p = this.params;
    if (p.slitWidthUm >= p.slitSepUm * 0.85) {
      p.slitWidthUm = Math.max(0.5, Number((p.slitSepUm * 0.85).toFixed(1)));
    }
  },

  reset() {
    this.simTime = 0;
    this._enforceSlitGeometry();
    this._updateBarrierAndScreen();
    this._updateWaveField();
  },

  onParamChange() {
    this._enforceSlitGeometry();
    this._updateBarrierAndScreen();
    this._updateWaveField();
  },

  _updateBarrierAndScreen() {
    const p = this.params;
    const rgb = wavelengthToRGB(p.lambdaNm);

    // Map slitSepUm (2..20) & slitWidthUm (0.5..5) to 3D barrier visual coordinates
    const scaleVis = 0.24;
    const dVis = p.slitSepUm * scaleVis;
    const aVis = Math.max(0.22, p.slitWidthUm * scaleVis);

    const innerEdge = Math.max(0.08, dVis - aVis);
    const outerStart = dVis * 0.5 + aVis * 0.5;
    const totalHalfWidth = 9.0;
    const sideWidth = Math.max(0.2, totalHalfWidth - outerStart);

    this.wallCenter.scale.set(innerEdge, 1, 1);
    this.wallCenter.position.x = 0;

    this.wallLeft.scale.set(sideWidth, 1, 1);
    this.wallLeft.position.x = -(outerStart + sideWidth * 0.5);

    this.wallRight.scale.set(sideWidth, 1, 1);
    this.wallRight.position.x = outerStart + sideWidth * 0.5;

    // Update Detector Screen & Telemetry Curves using exact Fraunhofer Intensity
    const posAttr = this.screenGeo.attributes.position;
    const dMeters = p.slitSepUm * 1e-6;
    const aMeters = p.slitWidthUm * 1e-6;
    const lamMeters = p.lambdaNm * 1e-9;

    this.intensityCurve = [];
    this.envelopeCurve = [];

    // Screen x in [-9, 9] maps to observation angle theta in [-28 deg, +28 deg]
    const maxAngleRad = (28 * Math.PI) / 180;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const sinTheta = (x / 9.0) * Math.sin(maxAngleRad);
      const beta = (Math.PI * aMeters * sinTheta) / lamMeters;
      const delta = (Math.PI * dMeters * sinTheta) / lamMeters;

      const diffEnv = Math.abs(beta) < 1e-6 ? 1.0 : Math.pow(Math.sin(beta) / beta, 2);
      const interf = Math.pow(Math.cos(delta), 2);
      const I = diffEnv * interf;

      const idx = i * 3;
      const glow = 0.04 + 0.96 * Math.pow(I, 0.72);
      this.screenColors[idx] = rgb.r * glow;
      this.screenColors[idx + 1] = rgb.g * glow;
      this.screenColors[idx + 2] = rgb.b * glow;
    }
    this.screenGeo.attributes.color.needsUpdate = true;

    // Sample 200 points for 2D intensity chart
    const samples = 220;
    for (let i = 0; i <= samples; i++) {
      const deg = -26 + (i / samples) * 52;
      const sinT = Math.sin((deg * Math.PI) / 180);
      const beta = (Math.PI * aMeters * sinT) / lamMeters;
      const delta = (Math.PI * dMeters * sinT) / lamMeters;
      const env = Math.abs(beta) < 1e-6 ? 1.0 : Math.pow(Math.sin(beta) / beta, 2);
      const intensity = env * Math.pow(Math.cos(delta), 2);
      this.intensityCurve.push([deg, intensity]);
      this.envelopeCurve.push([deg, env]);
    }
  },

  _updateWaveField() {
    const p = this.params;
    const rgb = wavelengthToRGB(p.lambdaNm);
    const posAttr = this.waveGeo.attributes.position;

    // Effective wavenumber scaled smoothly with 1/lambda so fringes match screen visually
    const k = (2 * Math.PI) / (p.lambdaNm / 320.0);
    const omega = 6.5;
    const phase = omega * this.simTime;

    const scaleVis = 0.24;
    const dHalf = p.slitSepUm * scaleVis * 0.5;
    const aHalf = p.slitWidthUm * scaleVis * 0.5;

    // 5 coherent Huygens sub-sources across each slit to produce both interference & diffraction
    const subOffsets = [-0.8, -0.4, 0, 0.4, 0.8];
    const sourcesX = [];
    for (const o of subOffsets) {
      sourcesX.push(-dHalf + o * aHalf);
      sourcesX.push(dHalf + o * aHalf);
    }

    const barrierZ = this.barrierZ;
    const amp = p.amplitude;

    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);
      let psi = 0;

      if (z < barrierZ) {
        // Incident coherent plane wave
        psi = amp * 0.65 * Math.cos(k * (z - barrierZ) - phase);
      } else {
        const dz = z - barrierZ;
        let sum = 0;
        for (let s = 0; s < sourcesX.length; s++) {
          const dx = x - sourcesX[s];
          const r = Math.hypot(dx, dz);
          sum += Math.cos(k * r - phase) / Math.sqrt(r + 0.65);
        }
        psi = amp * 0.26 * sum;
      }

      posAttr.setY(i, psi);

      // Map crest intensity to spectral color
      const crest = Math.max(0, psi / Math.max(0.15, amp) + 0.35);
      const bright = Math.min(1.0, 0.1 + 0.9 * crest * crest);
      const idx = i * 3;
      this.waveColors[idx] = rgb.r * bright;
      this.waveColors[idx + 1] = rgb.g * bright;
      this.waveColors[idx + 2] = rgb.b * bright;
    }

    posAttr.needsUpdate = true;
    this.waveGeo.attributes.color.needsUpdate = true;
    this.waveGeo.computeVertexNormals();
  },

  step(dt) {
    this.simTime += Math.min(dt, 0.05);
    this._updateWaveField();
  },

  getTelemetry() {
    const p = this.params;
    const rgb = wavelengthToRGB(p.lambdaNm);
    const lamM = p.lambdaNm * 1e-9;
    const dM = p.slitSepUm * 1e-6;
    const aM = p.slitWidthUm * 1e-6;
    const fringeSpacingMm = ((lamM * p.screenDistM) / dM) * 1e3;
    const ratio = lamM / aM;
    const diffMinDeg = ratio <= 1 ? (Math.asin(ratio) * 180) / Math.PI : null;
    const photonEv = HC_EV_NM / p.lambdaNm;
    const missingOrder = (p.slitSepUm / p.slitWidthUm).toFixed(2);

    const series = [
      {
        label: 'I(θ) / I₀',
        color: rgb.css,
        data: this.intensityCurve,
        fillColor: 'rgba(56, 189, 248, 0.12)',
        lineWidth: 2,
      },
    ];
    if (p.showEnvelope) {
      series.push({
        label: 'Diffraction Env',
        color: '#94A3B8',
        data: this.envelopeCurve,
        dashed: true,
        lineWidth: 1.3,
      });
    }

    return {
      metrics: [
        { label: 'Wavelength λ', value: `${p.lambdaNm} nm`, color: 'text-sky-400' },
        { label: 'Photon Energy E_γ', value: `${photonEv.toFixed(2)} eV`, color: 'text-amber-400' },
        { label: 'Fringe Spacing Δy', value: `${fringeSpacingMm.toFixed(1)} mm`, color: 'text-emerald-400' },
        { label: '1st Diff. Min θ₁', value: diffMinDeg !== null ? `±${diffMinDeg.toFixed(2)}°` : 'No Min (a < λ)' },
        { label: 'Order Ratio d / a', value: `${missingOrder}` },
        { label: 'Screen Distance L', value: `${p.screenDistM.toFixed(1)} m` },
      ],
      charts: [
        {
          title: 'Screen Intensity Profile I(θ) / I₀',
          xLabel: 'Observation Angle θ (°)',
          height: 195,
          xMin: -26,
          xMax: 26,
          yMin: 0,
          yMax: 1.08,
          series,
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
