import * as THREE from 'three';
import { createStudioGrid } from '../core/threeHelpers.js';

export const opticsStandingWavesDopplerModule = {
  id: 'optics-standing-waves-doppler',
  title: 'Standing Waves, Harmonics & Doppler Shift',
  category: 'Optics & Waves',
  tags: ['High School', 'AP Physics', 'Waves', 'Sound', 'Doppler'],
  integratorLabel: 'Analytical Modal Superposition',
  description:
    'Explore vibrating string harmonics with stationary nodes and antinodes alongside a 3D moving Doppler wavefront emitter that transitions smoothly from subsonic frequency compression into a supersonic Mach cone.',
  physicalIntuition:
    'In a standing wave, identical waves traveling opposite ways trap energy into fixed Nodes (zero motion) and Antinodes (max swing). In Doppler motion, wavefronts bunch up ahead of a moving source—raising observed pitch—until source speed v_s > v creates a Mach shock wave.',
  derivationSummary:
    'Evaluates quantized string eigenfrequencies f_n = (n/2L)√(T/μ) and exact moving-emitter wave spheres r_k = v(t − t_k) centered at emitter positions x_s(t_k), yielding Doppler shift ratio f_obs / f_0 = v / (v − v_s).',
  equations: [
    {
      name: 'Quantized Standing Wave Harmonics',
      latex: String.raw`y(x,t) = A\sin\!\left(\frac{n\pi x}{L}\right)\cos(\omega_n t), \qquad f_n = \frac{n}{2L}\sqrt{\frac{T}{\mu}}`,
      legend: [
        { symbol: 'n', meaning: 'Harmonic integer mode (number of antinode loops)', units: '—' },
        { symbol: 'T, \mu', meaning: 'String tension & linear mass density', units: 'N, kg/m' },
        { symbol: 'L', meaning: 'Fixed string length between clamps', units: 'm' },
      ],
    },
    {
      name: 'Doppler Frequency Shift & Mach Cone',
      latex: String.raw`f_{\text{ahead}} = f_0\frac{v}{v - v_s}, \qquad \sin\theta_M = \frac{v}{v_s} \;\; (M = v_s/v > 1)`,
      legend: [
        { symbol: 'v_s / v', meaning: 'Mach ratio (source speed over wave speed)', units: '—' },
        { symbol: String.raw`\theta_M`, meaning: 'Mach shock cone half-angle', units: 'deg' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Wave Phenomenon',
      type: 'select',
      default: 'standing',
      onChangeReset: true,
      options: [
        { value: 'standing', label: 'Standing Wave Harmonics (String)' },
        { value: 'doppler', label: '3D Doppler Wavefronts & Mach Cone' },
      ],
    },
    { key: 'harmonicN', label: 'Harmonic Order n', type: 'range', default: 3, min: 1, max: 6, step: 1, unit: '', group: 'standing' },
    { key: 'tensionN', label: 'String Tension T', type: 'range', default: 40, min: 10, max: 120, step: 2, unit: 'N', group: 'standing' },
    { key: 'amplitude', label: 'Amplitude A', type: 'range', default: 1.4, min: 0.4, max: 2.2, step: 0.1, unit: 'm', group: 'standing' },
    { key: 'machRatio', label: 'Source Speed v_s / v', type: 'range', default: 0.55, min: 0.0, max: 1.65, step: 0.05, unit: 'M', group: 'doppler' },
    { key: 'emitFreq', label: 'Source Frequency f₀', type: 'range', default: 2.2, min: 1.0, max: 4.5, step: 0.1, unit: 'Hz', group: 'doppler' },
  ],
  presets: [
    { name: '3rd Harmonic (4 Nodes)', values: { mode: 'standing', harmonicN: 3, tensionN: 40, amplitude: 1.4 } },
    { name: 'Fundamental n = 1', values: { mode: 'standing', harmonicN: 1, tensionN: 36, amplitude: 1.6 } },
    { name: 'Subsonic Doppler (0.6 M)', values: { mode: 'doppler', machRatio: 0.6, emitFreq: 2.4 } },
    { name: 'Supersonic Mach Cone (1.4 M)', values: { mode: 'doppler', machRatio: 1.4, emitFreq: 2.6 } },
  ],
  cameraDefaults: {
    iso: { pos: [0, 5.2, 11.2], target: [0, 0.5, 0] },
    top: { pos: [0, 14.5, 0.01], target: [0, 0, 0] },
    front: { pos: [0, 1.5, 12], target: [0, 0.5, 0] },
    side: { pos: [12, 2, 0], target: [0, 0.5, 0] },
  },

  init(simRoot, context) {
    this.simRoot = simRoot;
    this.params = context.params;
    this.simTime = 0;

    this.grid = createStudioGrid(24, 24);
    simRoot.add(this.grid);

    // Standing wave group
    this.standingGroup = new THREE.Group();
    simRoot.add(this.standingGroup);

    this.stringLen = 10.0;
    this.N = 120;
    const pts = Array.from({ length: this.N }, (_, i) => new THREE.Vector3(-5 + (i / (this.N - 1)) * 10, 1.5, 0));

    this.waveLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: 0x38bdf8 }),
    );
    this.envTop = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineDashedMaterial({ color: 0xa78bfa, dashSize: 0.22, gapSize: 0.14, transparent: true, opacity: 0.55 }),
    );
    this.envTop.userData.isMathOverlay = true;
    this.envBot = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineDashedMaterial({ color: 0xa78bfa, dashSize: 0.22, gapSize: 0.14, transparent: true, opacity: 0.55 }),
    );
    this.envBot.userData.isMathOverlay = true;
    this.standingGroup.add(this.waveLine, this.envTop, this.envBot);

    // Post clamps
    const clampMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.3 });
    for (const cx of [-5, 5]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.0, 12), clampMat);
      post.position.set(cx, 1.5, 0);
      this.standingGroup.add(post);
    }

    // Node landmark spheres (max 7)
    this.nodeMarkers = [];
    for (let i = 0; i < 7; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), new THREE.MeshBasicMaterial({ color: 0x34d399 }));
      m.userData.isMathOverlay = true;
      this.standingGroup.add(m);
      this.nodeMarkers.push(m);
    }

    // Standing wave beads for extra 3D depth perception
    this.beads = [];
    const beadGeo = new THREE.SphereGeometry(0.11, 14, 10);
    for (let i = 0; i < 25; i++) {
      const b = new THREE.Mesh(beadGeo, new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.5 }));
      this.standingGroup.add(b);
      this.beads.push(b);
    }

    // Doppler wavefront group
    this.dopplerGroup = new THREE.Group();
    simRoot.add(this.dopplerGroup);

    this.sourceMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 20, 16),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 0.8 }),
    );
    this.dopplerGroup.add(this.sourceMesh);

    this.ringPool = [];
    for (let i = 0; i < 18; i++) {
      const torus = new THREE.Mesh(
        new THREE.TorusGeometry(1, 0.035, 10, 64),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.8 }),
      );
      torus.rotation.x = Math.PI / 2;
      torus.visible = false;
      this.dopplerGroup.add(torus);
      this.ringPool.push(torus);
    }

    // Mach shock tangent lines
    this.machLines = [];
    for (let i = 0; i < 2; i++) {
      const l = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
        new THREE.LineBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.9 }),
      );
      l.userData.isMathOverlay = true;
      l.visible = false;
      this.dopplerGroup.add(l);
      this.machLines.push(l);
    }

    this.reset();
  },

  reset() {
    this.simTime = 0;
    this.waveSpeed = 3.2;
    this.sourceX = -6.0;
    this.emittedWaves = [];
    this.lastEmitTime = -1;
    this._syncVisuals();
  },

  perturb() {
    if (this.params.mode === 'standing') {
      this.simTime += 0.35;
    } else {
      this.sourceX = -6.0;
      this.emittedWaves = [];
      this.lastEmitTime = -1;
    }
    this._syncVisuals();
  },

  step(dt) {
    const clampedDt = Math.min(dt, 0.05);
    this.simTime += clampedDt;

    if (this.params.mode === 'doppler') {
      const vs = this.params.machRatio * this.waveSpeed;
      this.sourceX += vs * clampedDt;
      if (this.sourceX > 6.5) {
        this.sourceX = -6.5;
        this.emittedWaves = [];
        this.lastEmitTime = this.simTime;
      }

      const period = 1 / Math.max(0.5, this.params.emitFreq);
      if (this.lastEmitTime < 0 || this.simTime - this.lastEmitTime >= period) {
        this.lastEmitTime = this.simTime;
        this.emittedWaves.push({ x0: this.sourceX, t0: this.simTime });
        if (this.emittedWaves.length > this.ringPool.length) {
          this.emittedWaves.shift();
        }
      }
    }

    this._syncVisuals();
  },

  _syncVisuals() {
    const p = this.params;
    const isStanding = p.mode === 'standing';
    this.standingGroup.visible = isStanding;
    this.dopplerGroup.visible = !isStanding;

    if (isStanding) {
      const n = Math.round(p.harmonicN);
      const mu = 0.05;
      const c = Math.sqrt(p.tensionN / mu);
      const omega = (n * Math.PI * c) / this.stringLen;
      const phase = Math.cos(omega * this.simTime * 0.16);

      const posW = this.waveLine.geometry.attributes.position.array;
      const posT = this.envTop.geometry.attributes.position.array;
      const posB = this.envBot.geometry.attributes.position.array;
      for (let i = 0; i < this.N; i++) {
        const u = i / (this.N - 1);
        const x = -5 + u * 10;
        const env = p.amplitude * Math.sin(n * Math.PI * u);
        posW[i * 3] = x; posW[i * 3 + 1] = 1.5 + env * phase; posW[i * 3 + 2] = 0;
        posT[i * 3] = x; posT[i * 3 + 1] = 1.5 + Math.abs(env); posT[i * 3 + 2] = 0;
        posB[i * 3] = x; posB[i * 3 + 1] = 1.5 - Math.abs(env); posB[i * 3 + 2] = 0;
      }
      this.waveLine.geometry.attributes.position.needsUpdate = true;
      this.envTop.geometry.attributes.position.needsUpdate = true;
      this.envBot.geometry.attributes.position.needsUpdate = true;
      this.envTop.geometry.computeLineDistances();
      this.envBot.geometry.computeLineDistances();

      for (let b = 0; b < this.beads.length; b++) {
        const u = b / (this.beads.length - 1);
        const y = 1.5 + p.amplitude * Math.sin(n * Math.PI * u) * phase;
        this.beads[b].position.set(-5 + u * 10, y, 0);
      }
      this.nodeMarkers.forEach((m, idx) => {
        if (idx <= n) {
          m.visible = true;
          m.position.set(-5 + (idx / n) * 10, 1.5, 0);
        } else {
          m.visible = false;
        }
      });
    } else {
      this.sourceMesh.position.set(this.sourceX, 0.35, 0);
      for (let i = 0; i < this.ringPool.length; i++) {
        const ring = this.ringPool[i];
        const w = this.emittedWaves[i];
        if (!w) {
          ring.visible = false;
          continue;
        }
        const age = Math.max(0.01, this.simTime - w.t0);
        const rad = age * this.waveSpeed;
        if (rad > 14) {
          ring.visible = false;
          continue;
        }
        ring.visible = true;
        ring.position.set(w.x0, 0.15, 0);
        ring.scale.setScalar(rad);
        ring.material.opacity = Math.max(0.08, 0.85 * (1 - rad / 14));
      }

      const mach = p.machRatio;
      const showMach = mach > 1.02;
      this.machLines.forEach((l, sIdx) => {
        l.visible = showMach;
        if (showMach) {
          const theta = Math.asin(1 / mach);
          const len = 8.5;
          const sign = sIdx === 0 ? 1 : -1;
          const arr = l.geometry.attributes.position.array;
          arr[0] = this.sourceX; arr[1] = 0.25; arr[2] = 0;
          arr[3] = this.sourceX - len * Math.cos(theta);
          arr[4] = 0.25;
          arr[5] = sign * len * Math.sin(theta);
          l.geometry.attributes.position.needsUpdate = true;
        }
      });
    }
  },

  getTelemetry() {
    const p = this.params;
    if (p.mode === 'standing') {
      const n = Math.round(p.harmonicN);
      const mu = 0.05;
      const vWave = Math.sqrt(p.tensionN / mu);
      const fn = (n * vWave) / (2 * this.stringLen);
      const lambda = (2 * this.stringLen) / n;

      const pts = [];
      for (let i = 0; i <= 80; i++) {
        const u = i / 80;
        pts.push([u * this.stringLen, p.amplitude * Math.sin(n * Math.PI * u)]);
      }
      return {
        metrics: [
          { label: 'Frequency f_n', value: `${fn.toFixed(2)} Hz`, color: 'text-sky-400' },
          { label: 'Wavelength λ_n', value: `${lambda.toFixed(2)} m`, color: 'text-violet-400' },
          { label: 'Nodes / Antinodes', value: `${n + 1} / ${n}`, color: 'text-emerald-400' },
          { label: 'Wave Speed c', value: `${vWave.toFixed(1)} m/s`, color: 'text-amber-400' },
        ],
        charts: [
          {
            title: `Spatial Standing Mode Profile (n = ${n})`,
            xLabel: 'x (m)',
            height: 170,
            series: [{ label: 'Envelope ±A(x)', color: '#38BDF8', data: pts, lineWidth: 2 }],
          },
        ],
      };
    }

    const mach = p.machRatio;
    const fAhead = mach < 0.99 ? p.emitFreq / (1 - mach) : Infinity;
    const fBehind = p.emitFreq / (1 + mach);
    const machAngle = mach > 1 ? (Math.asin(1 / mach) * 180) / Math.PI : 90;

    const curve = [];
    for (let m = 0; m <= 0.92; m += 0.04) {
      curve.push([m, p.emitFreq / (1 - m)]);
    }

    return {
      metrics: [
        { label: 'Mach Number M', value: `${mach.toFixed(2)}`, color: mach >= 1 ? 'text-amber-400' : 'text-sky-400' },
        { label: 'Ahead Pitch f_ahead', value: Number.isFinite(fAhead) ? `${fAhead.toFixed(2)} Hz` : 'Shock Front', color: 'text-rose-400' },
        { label: 'Behind Pitch f_behind', value: `${fBehind.toFixed(2)} Hz`, color: 'text-sky-400' },
        { label: 'Mach Angle θ_M', value: mach > 1 ? `${machAngle.toFixed(1)}°` : 'Subsonic', color: 'text-emerald-400' },
      ],
      charts: [
        {
          title: 'Observed Frequency Ahead vs Mach Ratio',
          xLabel: 'v_s / v',
          height: 170,
          series: [{ label: 'f_ahead (Hz)', color: '#F43F5E', data: curve, lineWidth: 2 }],
          markers: mach < 0.95 ? [{ x: mach, y: fAhead, color: '#FBBF24' }] : [],
        },
      ],
    };
  },

  dispose() {},
};
