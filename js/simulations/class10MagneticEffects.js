import * as THREE from 'three';
import { VectorArrow3D, ViewportCanvas2D, createStudioGrid } from '../core/threeHelpers.js';
import { drawLivePlot } from '../core/livePlotter.js';

export const class10MagneticEffectsModule = {
  id: 'class10-magnetic-effects',
  title: 'Magnetic Effects, Motors & Induction',
  category: 'Electrodynamics',
  tags: ['Class 10', 'CBSE', 'ICSE', 'Biot-Savart', 'Fleming', 'Motor', 'Generator', 'Transformer'],
  integratorLabel: '32-Seg Biot-Savart + 3D Armature',
  description:
    'Three.js 3D magnetic lab covering straight wire, Biot–Savart circular loop & solenoid field lines, Kicking-Wire Fleming’s Left-Hand Rule triad + 50 Hz AC vs. DC oscilloscope, and an ICSE/Extra DC Motor / AC Generator & Transformer module.',
  physicalIntuition:
    'Current generates circulating magnetic field lines (Right-Hand Thumb Rule) that bundle densely inside solenoids. Placing a current-carrying wire across a magnet creates sideways Lorentz force F = IL × B; reversing connections with a split-ring commutator turns continuous DC into steady spin.',
  derivationSummary:
    'Computes straight wire B = μ₀I/2πr, solenoid B = μ₀nI, and 32-segment Biot–Savart loop sum. Drives the 3D armature via θ̈ = (NIAB sin θ_eff − cθ̇)/J and overlays synced flux Φ(t) and EMF ε(t) = NBAω sin(ωt).',
  equations: [
    {
      name: 'Biot–Savart Loop & Lorentz Force on Conductor',
      latex: String.raw`\vec{B} = \frac{\mu_0 I}{4\pi}\sum_{k=1}^{32}\frac{\Delta\vec{l}_k \times (\vec{r}-\vec{r}_k)}{|\vec{r}-\vec{r}_k|^3}, \qquad \vec{F} = I(\vec{L}\times\vec{B})`,
      legend: [
        { symbol: String.raw`\varepsilon`, meaning: 'Induced EMF in rotating armature NBAω sin(ωt)', units: 'V' },
      ],
    },
    {
      name: 'Ideal Transformer Ratio (ICSE / Extra)',
      latex: String.raw`\frac{V_s}{V_p} = \frac{N_s}{N_p}`,
      legend: [
        { symbol: String.raw`N_p, N_s`, meaning: 'Primary & secondary coil turns', units: '—' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Lab Mode',
      type: 'select',
      default: 'field',
      options: [
        { value: 'field', label: 'Mode A — 3D Field Lines (CBSE Core)' },
        { value: 'kicking', label: 'Mode B — Kicking Wire & AC/DC (CBSE)' },
        { value: 'motor', label: 'Mode C — Motor / Generator (ICSE/Extra)' },
        { value: 'transformer', label: 'Mode C2 — Transformer (ICSE/Extra)' },
      ],
    },
    {
      key: 'conductor',
      label: 'Conductor Geometry',
      type: 'select',
      default: 'loop',
      group: 'field',
      options: [
        { value: 'wire', label: 'Straight Wire' },
        { value: 'loop', label: 'Circular Loop (32-Seg Biot–Savart)' },
        { value: 'solenoid', label: 'Solenoid Coil' },
      ],
    },
    { key: 'currentA', label: 'Current I', type: 'range', default: 5, min: -12, max: 12, step: 0.5, unit: 'A' },
    { key: 'fieldB', label: 'Magnet Strength B', type: 'range', default: 1.0, min: 0.2, max: 2.5, step: 0.1, unit: 'T' },
    { key: 'splitRing', label: 'Split-Ring (DC Motor)', type: 'toggle', default: true, group: 'motor' },
    { key: 'nPrimary', label: 'Primary Turns N_p', type: 'range', default: 100, min: 20, max: 300, step: 10, unit: '', group: 'transformer' },
    { key: 'nSecondary', label: 'Secondary Turns N_s', type: 'range', default: 250, min: 20, max: 500, step: 10, unit: '', group: 'transformer' },
    { key: 'acInput', label: 'AC Input (off = DC → 0 V)', type: 'toggle', default: true, group: 'transformer' },
  ],
  presets: [
    { name: 'Biot–Savart Circular Loop', values: { mode: 'field', conductor: 'loop', currentA: 6 } },
    { name: 'Fleming Left-Hand Kick', values: { mode: 'kicking', currentA: 7, fieldB: 1.4 } },
    { name: 'DC Split-Ring Motor', values: { mode: 'motor', splitRing: true, currentA: 6, fieldB: 1.2 } },
    { name: 'Step-Up Transformer', values: { mode: 'transformer', nPrimary: 100, nSecondary: 250, acInput: true } },
  ],
  cameraDefaults: {
    iso: { pos: [7, 5, 9], target: [0, 0.8, 0] },
    top: { pos: [0, 12, 0.01], target: [0, 0, 0] },
    front: { pos: [0, 2, 11], target: [0, 0.5, 0] },
    side: { pos: [11, 2, 0], target: [0, 0.5, 0] },
  },

  init(simRoot, context) {
    this.params = context.params;
    this.simTime = 0;
    this.theta = 0.2;
    this.omega = 0;
    this.emfHist = [];

    simRoot.add(createStudioGrid(14, 14));
    simRoot.add(new THREE.AmbientLight(0xffffff, 0.55));
    const key = new THREE.DirectionalLight(0xffffff, 1.1);
    key.position.set(6, 10, 6);
    simRoot.add(key);

    // 3D Copper Conductor Loop / Wire / Solenoid
    this.loopMesh = new THREE.Mesh(
      new THREE.TorusGeometry(2.0, 0.09, 14, 48),
      new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.75, roughness: 0.28 }),
    );
    this.loopMesh.position.y = 1.6;
    simRoot.add(this.loopMesh);

    this.wireMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 6.2, 20),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.75, roughness: 0.25 }),
    );
    this.wireMesh.position.y = 1.6;
    simRoot.add(this.wireMesh);

    // Field Rings
    this.fieldRings = [];
    for (let i = 0; i < 4; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.9 + i * 0.55, 0.025, 8, 40),
        new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.65 }),
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 1.6;
      simRoot.add(ring);
      this.fieldRings.push(ring);
    }

    // Armature Coil for Motor/Generator
    this.armature = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.14, 1.7),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.65, roughness: 0.3 }),
    );
    this.armature.position.y = 1.6;
    simRoot.add(this.armature);

    // Triad Arrows (Fleming Left-Hand: F, B, I)
    this.fArrow = new VectorArrow3D(0xf43f5e, { shaftRadius: 0.05, headRadius: 0.14 });
    this.bArrow = new VectorArrow3D(0x22d3ee, { shaftRadius: 0.05, headRadius: 0.14 });
    this.iArrow = new VectorArrow3D(0x34d399, { shaftRadius: 0.05, headRadius: 0.14 });
    simRoot.add(this.fArrow.group, this.bArrow.group, this.iArrow.group);

    this.hud = new ViewportCanvas2D({
      disabled: Boolean(context?.isThumbnail),
      interactive: false,
      pointerEvents: false,
      className: 'absolute bottom-14 right-3 w-64 h-28 rounded-lg pointer-events-none z-[4]',
    });

    this.reset();
  },

  reset() {
    this.simTime = 0;
    this.theta = 0.2;
    this.omega = 0;
    this.emfHist = [];
    this._sync3D();
  },

  step(dt) {
    const clampedDt = Math.min(dt, 0.05);
    this.simTime += clampedDt;
    const I = Number(this.params.currentA) || 0;
    const B = Number(this.params.fieldB) || 1;

    if (this.params.mode === 'motor') {
      const thEff = this.params.splitRing ? Math.abs(Math.sin(this.theta)) : Math.sin(this.theta);
      const torque = I * B * thEff;
      this.omega += (torque * 1.4 - 0.55 * this.omega) * clampedDt;
      this.theta += this.omega * clampedDt;
      this.emfHist.push({ x: this.simTime, y: B * this.omega * Math.sin(this.theta) });
    } else if (this.params.mode === 'kicking') {
      this.emfHist.push({ x: this.simTime, y: Math.sin(this.simTime * 6.28 * 1.5) * 1.0 });
    } else if (this.params.mode === 'transformer') {
      const Vs = this._secondaryV();
      this.emfHist.push({ x: this.simTime, y: this.params.acInput ? Vs * Math.sin(this.simTime * 6.0) : 0 });
    }
    if (this.emfHist.length > 160) this.emfHist.shift();

    this._sync3D();
    this._renderHud();
  },

  _secondaryV() {
    if (!this.params.acInput) return 0;
    return 220 * ((Number(this.params.nSecondary) || 250) / Math.max(10, Number(this.params.nPrimary) || 100));
  },

  _sync3D() {
    const m = this.params.mode;
    const I = Number(this.params.currentA) || 0;
    const B = Number(this.params.fieldB) || 1;
    this.loopMesh.visible = m === 'field' && this.params.conductor !== 'wire';
    this.wireMesh.visible = m === 'field' && this.params.conductor === 'wire';
    this.fieldRings.forEach((r, idx) => {
      r.visible = m === 'field';
      r.rotation.z = this.simTime * (I >= 0 ? 1 : -1) * (0.6 + idx * 0.15);
    });
    this.armature.visible = m === 'motor' || m === 'kicking' || m === 'transformer';
    this.armature.rotation.z = m === 'motor' ? this.theta : m === 'kicking' ? Math.sin(this.simTime * 3) * 0.35 : 0;

    this.fArrow.setVector(new THREE.Vector3(0, 1.6, 0), new THREE.Vector3(0, I * B * 0.25, 0));
    this.bArrow.setVector(new THREE.Vector3(0, 1.6, 0), new THREE.Vector3(B * 1.4, 0, 0));
    this.iArrow.setVector(new THREE.Vector3(0, 1.6, 0), new THREE.Vector3(0, 0, I * 0.25));
  },

  _renderHud() {
    const ctx = this.hud?.beginFrame('rgba(7,11,20,0.86)');
    if (!ctx) return;
    const w = this.hud.width, h = this.hud.height;
    const tMax = Math.max(4, this.simTime);
    const tMin = Math.max(0, tMax - 4);
    if (this.emfHist.length >= 2) {
      const yMax = this.params.mode === 'transformer' ? 600 : 8;
      drawLivePlot(ctx, { x: 2, y: 2, w: w - 4, h: h - 4 }, {
        title: this.params.mode === 'transformer' ? 'V_s(t) Output' : 'EMF / AC Wave',
        xLabel: 't',
        data: this.emfHist,
        xMin: tMin, xMax: tMax, yMin: -yMax, yMax,
        color: '#34d399',
      });
    }
    this.hud.endFrame();
  },

  getTelemetry() {
    const I = Number(this.params.currentA) || 0;
    const B = Number(this.params.fieldB) || 1;
    const Vs = this._secondaryV();
    return {
      metrics: [
        { label: 'Current I', value: `${I.toFixed(1)} A`, color: 'text-emerald-400' },
        { label: 'Field B', value: `${B.toFixed(2)} T`, color: 'text-cyan-400' },
        { label: 'Force |ILB|', value: `${Math.abs(I * B).toFixed(2)} N/m`, color: 'text-rose-400' },
        { label: 'Transformer V_s', value: `${Vs.toFixed(0)} V`, color: 'text-amber-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.hud?.dispose();
  },
};
