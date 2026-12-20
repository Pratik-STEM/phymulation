import * as THREE from 'three';
import { VectorArrow3D, Trail3D, createStudioGrid } from '../core/threeHelpers.js';
import { substepLoop } from '../core/integrators.js';

export const classicalNewtonCollisionsModule = {
  id: 'classical-newton-collisions',
  title: "Newton's Cradle & 3D Collisions",
  category: 'Classical Mechanics',
  tags: ['High School', 'AP Physics', 'Momentum', 'Collisions'],
  integratorLabel: 'Impulse + RK4 Pendulum Chain',
  description:
    'Interactive 3D momentum conservation lab featuring a 5-sphere Newton’s Cradle pendulum chain, 1D elastic/inelastic collisions, and 2D glancing billiard impacts with live momentum vectors.',
  physicalIntuition:
    'In isolated collisions with zero net external impulse, total linear momentum Σp = Σmv is always conserved—even when kinetic energy drops into heat and sound for restitution e < 1. Watch how equal-mass elastic impacts swap velocities completely through Newton’s Cradle.',
  derivationSummary:
    'Newton’s Cradle integrates 5 rigid pendulum angles via RK4 (dt ≤ 0.002 s) and resolves sequential pairwise normal impulses J = −(1+e)v_rel / (1/m_i + 1/m_j). 1D/2D modes solve exact hard-sphere impulses in 3D.',
  equations: [
    {
      name: 'Conservation of Linear Momentum & Restitution',
      latex: String.raw`\vec{p}_{\text{tot}} = m_1\vec{v}_1 + m_2\vec{v}_2 = \text{const}, \qquad e = -\frac{v_{2n}' - v_{1n}'}{v_{2n} - v_{1n}}`,
      legend: [
        { symbol: String.raw`\vec{p}_i`, meaning: 'Linear momentum of sphere i (cyan/amber arrows)', units: 'kg·m/s' },
        { symbol: 'm_1, m_2', meaning: 'Colliding sphere masses', units: 'kg' },
        { symbol: 'e', meaning: 'Coefficient of restitution (1 = elastic, 0 = sticky)', units: '—' },
      ],
    },
    {
      name: 'Kinetic Energy Loss in Inelastic Collisions',
      latex: String.raw`\Delta K = K_f - K_i = -\frac{1}{2}\mu v_{\text{rel}}^2 (1 - e^2), \qquad \mu = \frac{m_1 m_2}{m_1 + m_2}`,
      legend: [
        { symbol: 'K', meaning: 'Total translational kinetic energy Σ ½mv²', units: 'J' },
        { symbol: String.raw`\mu`, meaning: 'Reduced mass of the colliding pair', units: 'kg' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Experiment Mode',
      type: 'select',
      default: 'cradle',
      onChangeReset: true,
      options: [
        { value: 'cradle', label: "Newton's Cradle (5-Sphere Chain)" },
        { value: 'linear1d', label: '1D Elastic vs Inelastic Impact' },
        { value: 'oblique2d', label: '2D Glancing Billiard Collision' },
      ],
    },
    { key: 'restitution', label: 'Restitution e', type: 'range', default: 1.0, min: 0.0, max: 1.0, step: 0.02, unit: '' },
    { key: 'liftedCount', label: 'Balls Lifted (Cradle)', type: 'range', default: 1, min: 1, max: 4, step: 1, unit: '', group: 'cradle', onChangeReset: true },
    { key: 'mass1', label: 'Mass m₁ (Blue)', type: 'range', default: 2.0, min: 0.5, max: 8.0, step: 0.5, unit: 'kg', onChangeReset: true },
    { key: 'mass2', label: 'Mass m₂ (Amber)', type: 'range', default: 2.0, min: 0.5, max: 8.0, step: 0.5, unit: 'kg', onChangeReset: true },
    { key: 'v0', label: 'Launch Speed v₀', type: 'range', default: 4.5, min: 1.5, max: 8.0, step: 0.1, unit: 'm/s', onChangeReset: true },
    { key: 'impactParam', label: 'Offset b / R (2D)', type: 'range', default: 0.85, min: 0.0, max: 1.8, step: 0.05, unit: '', group: 'oblique2d', onChangeReset: true },
  ],
  presets: [
    { name: "1-Ball Newton's Cradle", values: { mode: 'cradle', restitution: 1.0, liftedCount: 1, mass1: 2.0, mass2: 2.0 } },
    { name: '2-Ball Symmetry Wave', values: { mode: 'cradle', restitution: 1.0, liftedCount: 2, mass1: 2.0, mass2: 2.0 } },
    { name: 'Heavy vs Light Bounce', values: { mode: 'linear1d', restitution: 1.0, mass1: 6.0, mass2: 1.5, v0: 4.5 } },
    { name: '90° Glancing Split', values: { mode: 'oblique2d', restitution: 1.0, mass1: 2.0, mass2: 2.0, v0: 5.0, impactParam: 0.9 } },
  ],
  cameraDefaults: {
    iso: { pos: [0, 4.2, 11.5], target: [0, 1.2, 0] },
    top: { pos: [0, 14, 0.01], target: [0, 0.5, 0] },
    front: { pos: [0, 2.0, 12.5], target: [0, 1.4, 0] },
    side: { pos: [12.5, 2.2, 0], target: [0, 1.4, 0] },
  },

  init(simRoot, context) {
    this.simRoot = simRoot;
    this.params = context.params;
    this.simTime = 0;

    this.grid = createStudioGrid(22, 22);
    simRoot.add(this.grid);

    // Cradle group (5 spheres suspended from dual frame rails)
    this.cradleGroup = new THREE.Group();
    simRoot.add(this.cradleGroup);

    this.pendLen = 3.2;
    this.ballR = 0.42;
    this.anchorY = 3.8;
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.35 });
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 5.2, 12), frameMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, this.anchorY, 0);
    this.cradleGroup.add(bar);

    for (const sx of [-2.5, 2.5]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, this.anchorY, 10), frameMat);
      post.position.set(sx, this.anchorY * 0.5, 0);
      this.cradleGroup.add(post);
    }

    this.cradleBalls = [];
    this.cradleStrings = [];
    const stringMat = new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.6 });
    for (let i = 0; i < 5; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: i === 0 ? 0x38bdf8 : 0xe2e8f0,
        metalness: 0.78,
        roughness: 0.18,
      });
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(this.ballR, 28, 22), mat);
      const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
      const line = new THREE.Line(geo, stringMat);
      this.cradleGroup.add(mesh, line);
      this.cradleBalls.push(mesh);
      this.cradleStrings.push(line);
    }

    // Free 1D/2D Collision group
    this.freeGroup = new THREE.Group();
    simRoot.add(this.freeGroup);

    this.sphere1 = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 28, 22),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.25, roughness: 0.25 }),
    );
    this.sphere2 = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 28, 22),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.25, roughness: 0.25 }),
    );
    this.trail1 = new Trail3D(240, 0x38bdf8, 0.9);
    this.trail2 = new Trail3D(240, 0xf59e0b, 0.9);
    this.pVec1 = new VectorArrow3D(0x38bdf8, { shaftRadius: 0.04, headRadius: 0.11 });
    this.pVec2 = new VectorArrow3D(0xf59e0b, { shaftRadius: 0.04, headRadius: 0.11 });
    this.freeGroup.add(this.sphere1, this.sphere2, this.trail1.line, this.trail2.line, this.pVec1.group, this.pVec2.group);

    this.pVecCradle = new VectorArrow3D(0x34d399, { shaftRadius: 0.038, headRadius: 0.1 });
    this.cradleGroup.add(this.pVecCradle.group);

    this.energyHistory = [];
    this.pHistory = [];
    this.reset();
  },

  reset() {
    this.simTime = 0;
    this.energyHistory = [];
    this.pHistory = [];
    this.trail1.clear();
    this.trail2.clear();
    const p = this.params;

    const lifted = Math.max(1, Math.min(4, Math.round(p.liftedCount || 1)));
    this.cradleTheta = new Float64Array(5);
    this.cradleOmega = new Float64Array(5);
    for (let i = 0; i < lifted; i++) {
      this.cradleTheta[i] = -0.62;
    }

    const r1 = 0.36 + 0.14 * Math.cbrt(p.mass1);
    const r2 = 0.36 + 0.14 * Math.cbrt(p.mass2);
    this.r1 = r1;
    this.r2 = r2;
    this.sphere1.scale.setScalar(r1 / 0.55);
    this.sphere2.scale.setScalar(r2 / 0.55);

    if (p.mode === 'linear1d') {
      this.pos1 = [-5.0, r1, 0];
      this.vel1 = [p.v0, 0, 0];
      this.pos2 = [1.5, r2, 0];
      this.vel2 = [0, 0, 0];
    } else {
      const bOff = (p.impactParam || 0.85) * (r1 + r2) * 0.5;
      this.pos1 = [-5.5, r1, bOff];
      this.vel1 = [p.v0, 0, 0];
      this.pos2 = [0.8, r2, 0];
      this.vel2 = [0, 0, 0];
    }

    this._syncVisuals();
    this._recordSample();
  },

  perturb() {
    const p = this.params;
    if (p.mode === 'cradle') {
      this.cradleOmega[4] -= 1.8;
    } else {
      this.vel1[0] += (Math.random() - 0.5) * 2.0;
      this.vel2[2] += (Math.random() - 0.5) * 1.6;
    }
    this._syncVisuals();
  },

  _stepCradle(subDt) {
    const gOverL = 9.81 / this.pendLen;
    for (let i = 0; i < 5; i++) {
      const th = this.cradleTheta[i];
      const om = this.cradleOmega[i];
      const k1x = om;
      const k1v = -gOverL * Math.sin(th);
      const k2x = om + 0.5 * subDt * k1v;
      const k2v = -gOverL * Math.sin(th + 0.5 * subDt * k1x);
      const k3x = om + 0.5 * subDt * k2v;
      const k3v = -gOverL * Math.sin(th + 0.5 * subDt * k2x);
      const k4x = om + subDt * k3v;
      const k4v = -gOverL * Math.sin(th + subDt * k3x);
      this.cradleTheta[i] = th + (subDt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
      this.cradleOmega[i] = om + (subDt / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
    }

    // Sequential pairwise elastic/inelastic angular momentum collisions
    const e = this.params.restitution;
    const spacing = 2 * this.ballR;
    for (let pass = 0; pass < 4; pass++) {
      for (let i = 0; i < 4; i++) {
        const xA = (i - 2) * spacing + this.pendLen * Math.sin(this.cradleTheta[i]);
        const xB = (i - 1) * spacing + this.pendLen * Math.sin(this.cradleTheta[i + 1]);
        const overlap = xA + this.ballR - (xB - this.ballR);
        if (overlap > 0 && this.cradleOmega[i] > this.cradleOmega[i + 1]) {
          const avg = 0.5 * (this.cradleOmega[i] + this.cradleOmega[i + 1]);
          const diff = this.cradleOmega[i] - this.cradleOmega[i + 1];
          this.cradleOmega[i] = avg - 0.5 * e * diff;
          this.cradleOmega[i + 1] = avg + 0.5 * e * diff;
          const corr = (overlap * 0.5) / this.pendLen;
          this.cradleTheta[i] -= corr;
          this.cradleTheta[i + 1] += corr;
        }
      }
    }
  },

  _stepFree(subDt) {
    const p = this.params;
    const m1 = p.mass1;
    const m2 = p.mass2;

    for (let k = 0; k < 3; k++) {
      this.pos1[k] += this.vel1[k] * subDt;
      this.pos2[k] += this.vel2[k] * subDt;
    }

    // Pairwise 3D sphere impulse collision
    const dx = this.pos2[0] - this.pos1[0];
    const dz = this.pos2[2] - this.pos1[2];
    const dist = Math.hypot(dx, dz);
    const minDist = this.r1 + this.r2;
    if (dist < minDist && dist > 1e-6) {
      const nx = dx / dist;
      const nz = dz / dist;
      const rvx = this.vel2[0] - this.vel1[0];
      const rvz = this.vel2[2] - this.vel1[2];
      const vn = rvx * nx + rvz * nz;
      if (vn < 0) {
        const j = (-(1 + p.restitution) * vn) / (1 / m1 + 1 / m2);
        this.vel1[0] -= (j / m1) * nx;
        this.vel1[2] -= (j / m1) * nz;
        this.vel2[0] += (j / m2) * nx;
        this.vel2[2] += (j / m2) * nz;
      }
      const pen = minDist - dist;
      this.pos1[0] -= nx * pen * 0.5;
      this.pos1[2] -= nz * pen * 0.5;
      this.pos2[0] += nx * pen * 0.5;
      this.pos2[2] += nz * pen * 0.5;
    }

    // Elastic arena boundary walls at ±8.5 m so particles remain on table
    const wall = 8.5;
    if (Math.abs(this.pos1[0]) > wall) { this.pos1[0] = Math.sign(this.pos1[0]) * wall; this.vel1[0] *= -1; }
    if (Math.abs(this.pos1[2]) > wall) { this.pos1[2] = Math.sign(this.pos1[2]) * wall; this.vel1[2] *= -1; }
    if (Math.abs(this.pos2[0]) > wall) { this.pos2[0] = Math.sign(this.pos2[0]) * wall; this.vel2[0] *= -1; }
    if (Math.abs(this.pos2[2]) > wall) { this.pos2[2] = Math.sign(this.pos2[2]) * wall; this.vel2[2] *= -1; }
  },

  step(dt) {
    const clampedDt = Math.min(dt, 0.05);
    const isCradle = this.params.mode === 'cradle';
    substepLoop(clampedDt, 0.002, (subDt) => {
      if (isCradle) this._stepCradle(subDt);
      else this._stepFree(subDt);
      this.simTime += subDt;
    });
    if (!isCradle) {
      const s1 = Math.min(1, Math.hypot(this.vel1[0], this.vel1[2]) / 8);
      const s2 = Math.min(1, Math.hypot(this.vel2[0], this.vel2[2]) / 8);
      this.trail1.push(this.pos1[0], this.pos1[1], this.pos1[2], s1);
      this.trail2.push(this.pos2[0], this.pos2[1], this.pos2[2], s2);
    }
    this._syncVisuals();
    this._recordSample();
  },

  _computeTotals() {
    const p = this.params;
    if (p.mode === 'cradle') {
      let K = 0, px = 0;
      const m = p.mass1;
      for (let i = 0; i < 5; i++) {
        const v = this.pendLen * this.cradleOmega[i];
        K += 0.5 * m * v * v;
        px += m * v * Math.cos(this.cradleTheta[i]);
      }
      return { K, px, pz: 0 };
    }
    const K =
      0.5 * p.mass1 * (this.vel1[0] ** 2 + this.vel1[2] ** 2) +
      0.5 * p.mass2 * (this.vel2[0] ** 2 + this.vel2[2] ** 2);
    const px = p.mass1 * this.vel1[0] + p.mass2 * this.vel2[0];
    const pz = p.mass1 * this.vel1[2] + p.mass2 * this.vel2[2];
    return { K, px, pz };
  },

  _recordSample() {
    const tot = this._computeTotals();
    this.energyHistory.push([this.simTime, tot.K]);
    this.pHistory.push([this.simTime, Math.hypot(tot.px, tot.pz)]);
    if (this.energyHistory.length > 260) {
      this.energyHistory.shift();
      this.pHistory.shift();
    }
  },

  _syncVisuals() {
    const isCradle = this.params.mode === 'cradle';
    this.cradleGroup.visible = isCradle;
    this.freeGroup.visible = !isCradle;

    if (isCradle) {
      const spacing = 2 * this.ballR;
      let netPx = 0;
      for (let i = 0; i < 5; i++) {
        const ax = (i - 2) * spacing;
        const th = this.cradleTheta[i];
        const bx = ax + this.pendLen * Math.sin(th);
        const by = this.anchorY - this.pendLen * Math.cos(th);
        this.cradleBalls[i].position.set(bx, by, 0);
        const posArr = this.cradleStrings[i].geometry.attributes.position.array;
        posArr[0] = ax; posArr[1] = this.anchorY; posArr[2] = 0;
        posArr[3] = bx; posArr[4] = by; posArr[5] = 0;
        this.cradleStrings[i].geometry.attributes.position.needsUpdate = true;
        netPx += this.cradleOmega[i] * this.pendLen * this.params.mass1;
      }
      this.pVecCradle.setVector(new THREE.Vector3(0, 0.25, 0), new THREE.Vector3(netPx, 0, 0), 0.22, 4.5);
    } else {
      this.sphere1.position.set(this.pos1[0], this.pos1[1], this.pos1[2]);
      this.sphere2.position.set(this.pos2[0], this.pos2[1], this.pos2[2]);
      this.pVec1.setVector(
        this.sphere1.position,
        new THREE.Vector3(this.vel1[0] * this.params.mass1, 0, this.vel1[2] * this.params.mass1),
        0.2,
        4.5,
      );
      this.pVec2.setVector(
        this.sphere2.position,
        new THREE.Vector3(this.vel2[0] * this.params.mass2, 0, this.vel2[2] * this.params.mass2),
        0.2,
        4.5,
      );
    }
  },

  getTelemetry() {
    const p = this.params;
    const tot = this._computeTotals();
    const pMag = Math.hypot(tot.px, tot.pz);
    const angleDeg =
      p.mode === 'oblique2d'
        ? (Math.acos(
            Math.max(
              -1,
              Math.min(
                1,
                (this.vel1[0] * this.vel2[0] + this.vel1[2] * this.vel2[2]) /
                  Math.max(1e-5, Math.hypot(this.vel1[0], this.vel1[2]) * Math.hypot(this.vel2[0], this.vel2[2])),
              ),
            ),
          ) *
            180) /
          Math.PI
        : 0;

    return {
      metrics: [
        { label: 'Total Momentum |p|', value: `${pMag.toFixed(2)} kg·m/s`, color: 'text-emerald-400' },
        { label: 'Kinetic Energy K', value: `${tot.K.toFixed(2)} J`, color: 'text-sky-400' },
        { label: 'Restitution e', value: `${p.restitution.toFixed(2)}`, color: 'text-amber-400' },
        {
          label: p.mode === 'oblique2d' ? 'Separation Angle' : 'Mass Ratio m₁/m₂',
          value: p.mode === 'oblique2d' ? `${angleDeg.toFixed(1)}°` : `${(p.mass1 / p.mass2).toFixed(2)}`,
          color: 'text-violet-400',
        },
      ],
      charts: [
        {
          title: 'Momentum & Kinetic Energy vs Time',
          xLabel: 't (s)',
          height: 170,
          series: [
            { label: 'Kinetic K (J)', color: '#38BDF8', data: this.energyHistory, lineWidth: 1.8 },
            { label: 'Total |p|', color: '#34D399', data: this.pHistory, lineWidth: 1.6, dashed: true },
          ],
        },
      ],
    };
  },

  dispose() {},
};
