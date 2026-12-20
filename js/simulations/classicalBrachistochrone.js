import * as THREE from 'three';
import { rk4Step, substepLoop } from '../core/integrators.js';
import { createStudioGrid, disposeObject3D } from '../core/threeHelpers.js';

function solveCycloidThetaEnd(spanX, dropH) {
  const target = spanX / Math.max(0.2, dropH);
  let lo = 0.05;
  let hi = Math.PI * 2 - 0.05;
  for (let i = 0; i < 40; i++) {
    const mid = 0.5 * (lo + hi);
    const val = (mid - Math.sin(mid)) / (1 - Math.cos(mid));
    if (val < target) lo = mid;
    else hi = mid;
  }
  const thetaF = 0.5 * (lo + hi);
  const R = dropH / (1 - Math.cos(thetaF));
  return { thetaF, R };
}

export const classicalBrachistochroneModule = {
  id: 'classical-variational-brachistochrone',
  title: 'Brachistochrone & Tautochrone Curves',
  category: 'Classical Mechanics',
  tags: ['Classic Experiments'],
  integratorLabel: 'RK4 Variational Arc ODE',
  interactionHint: 'Click any track to restart the descent race',
  description:
    'UG/PG Calculus of Variations & Euler-Lagrange Principle: race frictionless beads across a Brachistochrone cycloid, straight ramp, circular arc, and tunable power curve—or test Huygens’ Tautochrone equal-time property.',
  physicalIntuition:
    'The shortest path (straight line) is NOT the fastest descent under gravity. By dropping steeply at first, the Brachistochrone cycloid builds kinetic energy early while avoiding excessive extra path length, solving δ ∫ ds/√(2gy) = 0. Inverted, the same cycloid is a Tautochrone: beads released from any height reach the bottom simultaneously.',
  derivationSummary:
    'Minimizing travel functional T[y] = ∫ √(1 + y′²) / √(2g(H - y)) dx via the Beltrami identity yields the cycloid x = R(θ - sinθ), y = H - R(1 - cosθ). Each bead’s tangential motion ds/dt = v_s, dv_s/dt = -g dy/ds is integrated with RK4.',
  equations: [
    {
      name: 'Brachistochrone Functional & Beltrami Identity',
      latex: String.raw`T[y] = \int_0^X \sqrt{\frac{1 + (y')^2}{2g(H - y)}}\,dx, \qquad (H - y)\big(1 + (y')^2\big) = 2R`,
      legend: [
        { symbol: 'T[y]', meaning: 'Descent time functional minimized by δT = 0', units: 's' },
        { symbol: 'R', meaning: 'Generating circle radius of cycloid', units: 'm' },
        { symbol: 'H, X', meaning: 'Vertical drop & horizontal span', units: 'm' },
      ],
    },
    {
      name: 'Tautochrone Isochronous Arrival Time',
      latex: String.raw`T_{\text{bottom}} = \pi\sqrt{\frac{R}{g}} \quad (\text{independent of starting height } y_0)`,
      legend: [
        { symbol: String.raw`T_{\text{bottom}}`, meaning: 'Universal arrival time at trough', units: 's' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Variational Experiment',
      type: 'select',
      default: 'brachistochrone',
      options: [
        { value: 'brachistochrone', label: 'Brachistochrone 4-Track Race' },
        { value: 'tautochrone', label: 'Tautochrone Equal-Time Bowl' },
      ],
      onChangeReset: true,
    },
    { key: 'spanX', label: 'Horizontal Span X', type: 'range', min: 5.0, max: 11.0, step: 0.5, default: 8.5, unit: 'm', group: 'brachistochrone', onChangeReset: true },
    { key: 'dropH', label: 'Vertical Drop H', type: 'range', min: 2.5, max: 6.0, step: 0.2, default: 4.2, unit: 'm', group: 'brachistochrone', onChangeReset: true },
    { key: 'powerExp', label: 'Test Power Exponent p', type: 'range', min: 0.25, max: 2.5, step: 0.05, default: 0.55, unit: '', group: 'brachistochrone', onChangeReset: true },
    { key: 'cycloidR', label: 'Bowl Radius R', type: 'range', min: 1.0, max: 2.5, step: 0.1, default: 1.6, unit: 'm', group: 'tautochrone', onChangeReset: true },
    { key: 'g', label: 'Gravity g', type: 'range', min: 2.0, max: 20.0, step: 0.2, default: 9.81, unit: 'm/s²' },
  ],
  presets: [
    { name: 'Classic Brachistochrone Race', values: { mode: 'brachistochrone', spanX: 8.5, dropH: 4.2, powerExp: 0.55, g: 9.81 } },
    { name: 'Long-Span Dipping Cycloid', values: { mode: 'brachistochrone', spanX: 10.5, dropH: 3.0, powerExp: 0.45, g: 9.81 } },
    { name: 'Tautochrone Isochronous Drop', values: { mode: 'tautochrone', cycloidR: 1.6, g: 9.81 } },
  ],
  cameraDefaults: {
    iso: { pos: [5.5, 5.5, 11.5], target: [0, 2.0, 0] },
    top: { pos: [0, 15, 0.01], target: [0, 1.5, 0] },
    front: { pos: [0, 2.6, 13.5], target: [0, 2.0, 0] },
    side: { pos: [14, 2.8, 0], target: [0, 2.0, 0] },
  },

  init(scene, context) {
    this.scene = scene;
    this.context = context;
    this.params = context.params;

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.grid = createStudioGrid(22, 22);
    this.root.add(this.grid);

    const colors = [0x38bdf8, 0xa1a1aa, 0xfbbf24, 0xf43f5e];
    this.trackNames = ['Cycloid (Brachistochrone)', 'Straight Line', 'Circular Arc', 'Power Curve'];

    this.trackMeshes = [];
    this.beadMeshes = [];
    for (let i = 0; i < 4; i++) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(121 * 3), 3));
      const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: colors[i] }));
      const bead = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 20, 20),
        new THREE.MeshStandardMaterial({ color: colors[i], emissive: colors[i], emissiveIntensity: 0.6, roughness: 0.2 })
      );
      this.root.add(line, bead);
      this.trackMeshes.push(line);
      this.beadMeshes.push(bead);
    }

    this.scratch = new Float64Array(16);
    this.reset();
  },

  _evalCurve(trackIdx, u) {
    const p = this.params;
    const uClamped = Math.max(0, Math.min(1, u));

    if (p.mode === 'tautochrone') {
      const R = p.cycloidR;
      // Full symmetric cycloid trough from theta=0..2*pi centered at x=0
      const th = uClamped * Math.PI * 2;
      const x = R * (th - Math.sin(th)) - Math.PI * R;
      const y = 2 * R - R * (1 - Math.cos(th)) + 0.35;
      const dxdu = R * (1 - Math.cos(th)) * Math.PI * 2;
      const dydu = -R * Math.sin(th) * Math.PI * 2;
      return { x, y, dxdu, dydu };
    }

    const X = p.spanX;
    const H = p.dropH;
    const xOff = -X * 0.5;
    const yOff = 0.6;

    if (trackIdx === 0) {
      // Cycloid
      const { thetaF, R } = this.cycParams;
      const th = uClamped * thetaF;
      const x = xOff + R * (th - Math.sin(th));
      const y = yOff + H - R * (1 - Math.cos(th));
      const dxdu = R * (1 - Math.cos(th)) * thetaF;
      const dydu = -R * Math.sin(th) * thetaF;
      return { x, y, dxdu, dydu };
    }
    if (trackIdx === 1) {
      // Straight line
      return { x: xOff + X * uClamped, y: yOff + H * (1 - uClamped), dxdu: X, dydu: -H };
    }
    if (trackIdx === 2) {
      // Quarter-ellipse / circular-like arc connecting (0, H) to (X, 0) smoothly with vertical tangent at start
      const phi = uClamped * (Math.PI * 0.5);
      const x = xOff + X * (1 - Math.cos(phi));
      const y = yOff + H * (1 - Math.sin(phi));
      const dxdu = X * Math.sin(phi) * (Math.PI * 0.5);
      const dydu = -H * Math.cos(phi) * (Math.PI * 0.5);
      return { x, y, dxdu, dydu };
    }
    // Power curve y = H * (1 - u^p)
    const exp = p.powerExp;
    const epsU = Math.max(1e-4, uClamped);
    const x = xOff + X * uClamped;
    const y = yOff + H * (1 - Math.pow(uClamped, exp));
    const dxdu = X;
    const dydu = -H * exp * Math.pow(epsU, exp - 1);
    return { x, y, dxdu, dydu };
  },

  reset() {
    const p = this.params;
    this.simTime = 0;
    this.cycParams = solveCycloidThetaEnd(p.spanX, p.dropH);

    // Rebuild 3D curve geometries
    const zOffsets = p.mode === 'tautochrone' ? [0, 0, 0, 0] : [-1.8, -0.6, 0.6, 1.8];
    for (let tIdx = 0; tIdx < 4; tIdx++) {
      const posAttr = this.trackMeshes[tIdx].geometry.attributes.position;
      this.trackMeshes[tIdx].visible = p.mode !== 'tautochrone' || tIdx === 0;
      for (let i = 0; i < posAttr.count; i++) {
        const u = i / (posAttr.count - 1);
        const pt = this._evalCurve(tIdx, u);
        posAttr.setXYZ(i, pt.x, pt.y, zOffsets[tIdx]);
      }
      posAttr.needsUpdate = true;
    }

    // Initialize bead states: [u, v_s]
    if (p.mode === 'tautochrone') {
      const starts = [0.06, 0.16, 0.28, 0.38]; // different heights along left side of cycloid (u=0.5 is bottom)
      this.beads = starts.map((u0, i) => ({
        state: new Float64Array([u0, 0]),
        finished: false,
        finishTime: null,
        z: 0,
        trackIdx: 0,
        label: `Bead ${i + 1}`,
      }));
    } else {
      this.beads = [0, 1, 2, 3].map((tIdx, i) => ({
        state: new Float64Array([0.002, 0]),
        finished: false,
        finishTime: null,
        z: zOffsets[i],
        trackIdx: tIdx,
        label: this.trackNames[i],
      }));
    }

    this.speedHistory = [];
    this._syncVisuals();
  },

  onCanvasClick() {
    this.reset();
  },

  _beadDerivs(trackIdx, y, out) {
    const u = y[0], vs = y[1];
    const pt = this._evalCurve(trackIdx, u);
    const dsdu = Math.max(1e-4, Math.hypot(pt.dxdu, pt.dydu));
    out[0] = vs / dsdu;
    out[1] = -this.params.g * (pt.dydu / dsdu);
  },

  step(dt) {
    const p = this.params;
    const clampedDt = Math.min(dt, 0.05);

    substepLoop(clampedDt, 0.0025, (subDt) => {
      for (const b of this.beads) {
        if (b.finished) continue;
        b.state = rk4Step(b.state, this.simTime, subDt, (y, _t, out) => this._beadDerivs(b.trackIdx, y, out), this.scratch);

        if (p.mode === 'tautochrone') {
          if (b.state[0] >= 0.5 && b.finishTime === null) {
            b.finishTime = this.simTime + subDt;
          }
          if (b.state[0] >= 0.96 || b.state[0] <= 0.04) {
            b.state[1] = -b.state[1] * 0.99;
          }
        } else if (b.state[0] >= 1.0) {
          b.state[0] = 1.0;
          b.finished = true;
          b.finishTime = this.simTime + subDt;
        }
      }
      this.simTime += subDt;
    });

    this.speedHistory.push({
      t: this.simTime,
      v0: this.beads[0].state[1],
      v1: this.beads[1].state[1],
      v3: this.beads[3].state[1],
    });
    if (this.speedHistory.length > 220) this.speedHistory.shift();

    this._syncVisuals();
  },

  _syncVisuals() {
    for (let i = 0; i < 4; i++) {
      const b = this.beads[i];
      const pt = this._evalCurve(b.trackIdx, b.state[0]);
      this.beadMeshes[i].position.set(pt.x, pt.y, b.z);
    }
  },

  getTelemetry() {
    const p = this.params;
    if (p.mode === 'tautochrone') {
      const tTheory = Math.PI * Math.sqrt(p.cycloidR / p.g);
      return {
        metrics: [
          { label: 'Theory T_bottom', value: `${tTheory.toFixed(3)} s`, color: 'text-emerald-400' },
          { label: 'Bead 1 Arrival', value: this.beads[0].finishTime ? `${this.beads[0].finishTime.toFixed(3)} s` : 'Descending...', color: 'text-sky-400' },
          { label: 'Bead 2 Arrival', value: this.beads[1].finishTime ? `${this.beads[1].finishTime.toFixed(3)} s` : 'Descending...' },
          { label: 'Bead 3 Arrival', value: this.beads[2].finishTime ? `${this.beads[2].finishTime.toFixed(3)} s` : 'Descending...', color: 'text-amber-400' },
          { label: 'Bead 4 Arrival', value: this.beads[3].finishTime ? `${this.beads[3].finishTime.toFixed(3)} s` : 'Descending...', color: 'text-rose-400' },
          { label: 'Cycloid Radius R', value: `${p.cycloidR.toFixed(2)} m` },
        ],
        charts: [
          {
            title: 'Tangential Speed v_s(t) — Isochronous Trough',
            xLabel: 'Time t (s)',
            height: 175,
            series: [
              { label: 'High Bead 1', color: '#38BDF8', data: this.speedHistory.map((d) => [d.t, d.v0]), lineWidth: 2 },
              { label: 'Mid Bead 2', color: '#A1A1AA', data: this.speedHistory.map((d) => [d.t, d.v1]), lineWidth: 1.6 },
              { label: 'Low Bead 4', color: '#F43F5E', data: this.speedHistory.map((d) => [d.t, d.v3]), lineWidth: 2 },
            ],
          },
        ],
      };
    }

    const tTheoryCyc = this.cycParams.thetaF * Math.sqrt(this.cycParams.R / p.g);
    const fmt = (b) => (b.finishTime !== null ? `${b.finishTime.toFixed(3)} s` : `${(b.state[0] * 100).toFixed(0)}%`);
    return {
      metrics: [
        { label: 'Cycloid (Theory)', value: `${tTheoryCyc.toFixed(3)} s`, color: 'text-emerald-400' },
        { label: 'Cycloid (Sim)', value: fmt(this.beads[0]), color: 'text-sky-400' },
        { label: 'Straight Line', value: fmt(this.beads[1]) },
        { label: 'Circular Arc', value: fmt(this.beads[2]), color: 'text-amber-400' },
        { label: `Power (p=${p.powerExp})`, value: fmt(this.beads[3]), color: 'text-rose-400' },
        { label: 'Cycloid Radius R', value: `${this.cycParams.R.toFixed(2)} m` },
      ],
      charts: [
        {
          title: 'Tangential Speed v_s(t) Comparison',
          xLabel: 'Time t (s)',
          height: 175,
          yMin: 0,
          series: [
            { label: 'Cycloid', color: '#38BDF8', data: this.speedHistory.map((d) => [d.t, d.v0]), lineWidth: 2.2 },
            { label: 'Straight', color: '#A1A1AA', data: this.speedHistory.map((d) => [d.t, d.v1]), lineWidth: 1.6 },
            { label: 'Power', color: '#F43F5E', data: this.speedHistory.map((d) => [d.t, d.v3]), lineWidth: 1.8 },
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
