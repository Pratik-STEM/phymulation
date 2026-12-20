import * as THREE from 'three';
import { VectorArrow3D, ViewportCanvas2D, createStudioGrid } from '../core/threeHelpers.js';
import { substepLoop } from '../core/integrators.js';

const WIRE_PROPS = {
  copper: { label: 'Copper (Low R)', rho: 0.14, meltC: 1085, color: 0xd97706 },
  nichrome: { label: 'Nichrome (Heater)', rho: 1.45, meltC: 1400, color: 0x94a3b8 },
  fuse: { label: 'Thin Tin-Lead Fuse', rho: 0.78, meltC: 232, color: 0xcbd5e1 },
};

const CORE_MU = {
  air: { label: 'Air Core (μ_r = 1)', mu: 1, color: 0x38bdf8, opacity: 0.15 },
  wood: { label: 'Wood Dowel (μ_r = 1)', mu: 1, color: 0xb45309, opacity: 0.9 },
  soft_iron: { label: 'Soft Iron Nail (μ_r = 8)', mu: 8, color: 0x64748b, opacity: 0.98 },
};

export const class8ElectromagnetHeatingModule = {
  id: 'class8-electromagnet-heating',
  title: 'Electricity: Magnetic & Heating Effects',
  category: 'Electrodynamics',
  tags: ['Class 8', 'High School', 'Electromagnet', 'Fuse', 'Joule Heating'],
  integratorLabel: 'RK4 Compass & Thermal ODE',
  description:
    'Interactive 3D electricity lab with switchable Electromagnet + Compass + Paperclips mode and Joule Heating Wire + Melting Fuse mode paired with a live Canvas2D ammeter & thermometer HUD.',
  physicalIntuition:
    'Electric current produces both a magnetic field (deflecting a compass and magnetizing a soft-iron nail) and thermal heat I²R. Reversing battery polarity flips the electromagnet poles without moving the compass, while excessive current heats a thin fuse wire past its melting point to open the circuit.',
  derivationSummary:
    'Models B_coil ∝ μ_r·N·I combined with Earth’s horizontal B_earth via a damped compass oscillator θ̈ = −k sin(θ − θ_target) − c θ̇, and updates wire temperature via dT/dt = α I²R − β(T − T_room) using RK4.',
  equations: [
    {
      name: 'Electromagnet Field & Damped Compass Torque',
      latex: String.raw`B_{\text{coil}} \propto \mu_r N I, \qquad \vec{B}_{\text{net}} = \vec{B}_{\text{earth}} + \vec{B}_{\text{coil}}, \qquad \ddot{\theta} = -k\sin(\theta - \theta_{\text{target}}) - c\dot{\theta}`,
      legend: [
        { symbol: String.raw`\mu_r`, meaning: 'Relative core permeability (1 air/wood, 8 soft iron)', units: '—' },
        { symbol: 'N, I', meaning: 'Coil turns & electric current (V/R)', units: 'turns, A' },
        { symbol: String.raw`\theta`, meaning: 'Compass needle deflection angle from North', units: 'rad' },
      ],
    },
    {
      name: 'Joule Heating & Fuse Cutoff',
      latex: String.raw`R = \rho\frac{L}{A}, \qquad I = \frac{V}{R}, \qquad \frac{dT}{dt} = \alpha I^2 R - \beta(T - T_{\text{room}})`,
      legend: [
        { symbol: 'P = I^2 R', meaning: 'Joule heating rate in wire element', units: 'W' },
        { symbol: 'T_{\\text{melt}}', meaning: 'Fuse melting threshold (232 °C for Tin-Lead)', units: '°C' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Lab Experiment',
      type: 'select',
      default: 'electromagnet',
      onChangeReset: true,
      options: [
        { value: 'electromagnet', label: 'Mode A — Electromagnet & Compass' },
        { value: 'heating', label: 'Mode B — Heating Wire & Fuse' },
      ],
    },
    { key: 'switchOn', label: 'Circuit Switch ON', type: 'toggle', default: true },
    { key: 'cells', label: 'Battery Cells (1.5 V each)', type: 'range', default: 2, min: 1, max: 4, step: 1, unit: 'cells' },
    { key: 'turnsN', label: 'Coil Turns N', type: 'range', default: 40, min: 10, max: 100, step: 5, unit: '', group: 'electromagnet' },
    {
      key: 'coreMaterial',
      label: 'Core Material',
      type: 'select',
      default: 'soft_iron',
      group: 'electromagnet',
      options: [
        { value: 'air', label: 'Air Core (μ_r = 1)' },
        { value: 'wood', label: 'Wood Dowel (μ_r = 1)' },
        { value: 'soft_iron', label: 'Soft Iron Nail (μ_r = 8)' },
      ],
    },
    { key: 'polarityFlip', label: 'Flip Battery Polarity (±)', type: 'toggle', default: false, group: 'electromagnet' },
    {
      key: 'wireMaterial',
      label: 'Wire Material',
      type: 'select',
      default: 'nichrome',
      group: 'heating',
      onChangeReset: true,
      options: [
        { value: 'copper', label: 'Copper Wire' },
        { value: 'nichrome', label: 'Nichrome Heater Coil' },
        { value: 'fuse', label: 'Thin Tin-Lead Fuse' },
      ],
    },
    { key: 'wireThickness', label: 'Wire Thickness', type: 'range', default: 1.0, min: 0.4, max: 2.2, step: 0.1, unit: 'mm', group: 'heating' },
  ],
  presets: [
    { name: 'Soft Iron Magnet (40T)', values: { mode: 'electromagnet', switchOn: true, cells: 2, turnsN: 40, coreMaterial: 'soft_iron', polarityFlip: false } },
    { name: 'Reversed Polarity Test', values: { mode: 'electromagnet', switchOn: true, cells: 3, turnsN: 60, coreMaterial: 'soft_iron', polarityFlip: true } },
    { name: 'Glowing Nichrome Heater', values: { mode: 'heating', switchOn: true, cells: 4, wireMaterial: 'nichrome', wireThickness: 0.8 } },
    { name: 'Overloaded Thin Fuse', values: { mode: 'heating', switchOn: true, cells: 4, wireMaterial: 'fuse', wireThickness: 0.5 } },
  ],
  cameraDefaults: {
    iso: { pos: [0.5, 5.2, 8.8], target: [0, 0.7, 0] },
    top: { pos: [0, 12, 0.01], target: [0, 0.5, 0] },
    front: { pos: [0, 2.2, 10], target: [0, 0.7, 0] },
    side: { pos: [10, 2.5, 0], target: [0, 0.7, 0] },
  },

  init(simRoot, context) {
    this.simRoot = simRoot;
    this.params = context.params;
    this.simTime = 0;

    this.grid = createStudioGrid(20, 20);
    simRoot.add(this.grid);

    // 3D Battery Pack (4 cells visible dynamically)
    this.batteryGroup = new THREE.Group();
    this.batteryGroup.position.set(-4.2, 0.5, 1.8);
    simRoot.add(this.batteryGroup);
    this.cellMeshes = [];
    for (let i = 0; i < 4; i++) {
      const cell = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.28, 0.85, 18),
        new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0xf59e0b : 0x38bdf8, roughness: 0.35 }),
      );
      cell.rotation.z = Math.PI / 2;
      cell.position.set((i - 1.5) * 0.92, 0, 0);
      this.batteryGroup.add(cell);
      this.cellMeshes.push(cell);
    }

    // Circuit Switch Arm
    this.switchGroup = new THREE.Group();
    this.switchGroup.position.set(-1.0, 0.25, 2.4);
    const swBase = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.16, 0.55), new THREE.MeshStandardMaterial({ color: 0x334155 }));
    this.switchArm = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.08, 0.12),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.7, roughness: 0.25 }),
    );
    this.switchArm.position.set(0.35, 0.15, 0);
    this.switchGroup.add(swBase, this.switchArm);
    simRoot.add(this.switchGroup);

    // Mode A Group: Coil + Core + Compass + Paperclips
    this.emGroup = new THREE.Group();
    simRoot.add(this.emGroup);

    this.coreMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.38, 3.8, 24),
      new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.3, transparent: true }),
    );
    this.coreMesh.rotation.z = Math.PI / 2;
    this.coreMesh.position.set(0, 1.1, 0);
    this.emGroup.add(this.coreMesh);

    this.coilLoops = [];
    const copperMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.75, roughness: 0.25 });
    for (let i = 0; i < 24; i++) {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.045, 10, 28), copperMat);
      loop.rotation.y = Math.PI / 2;
      loop.position.set(-1.5 + (i / 23) * 3.0, 1.1, 0);
      this.emGroup.add(loop);
      this.coilLoops.push(loop);
    }

    this.bArrow = new VectorArrow3D(0x22d3ee, { shaftRadius: 0.04, headRadius: 0.12 });
    this.emGroup.add(this.bArrow.group);

    // Compass near coil
    this.compassGroup = new THREE.Group();
    this.compassGroup.position.set(3.2, 0.25, 0.0);
    const dial = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 0.95, 0.14, 32),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 }),
    );
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.05, 12, 36), new THREE.MeshStandardMaterial({ color: 0x64748b }));
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.07;
    this.compassGroup.add(dial, rim);

    this.needleGroup = new THREE.Group();
    this.needleGroup.position.y = 0.16;
    const nHalf = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.75, 8), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
    nHalf.rotation.x = Math.PI / 2;
    nHalf.position.z = 0.37;
    const sHalf = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.75, 8), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
    sHalf.rotation.x = -Math.PI / 2;
    sHalf.position.z = -0.37;
    this.needleGroup.add(nHalf, sHalf);
    this.compassGroup.add(this.needleGroup);
    this.emGroup.add(this.compassGroup);

    // Tray & 15 Paperclips under left pole of electromagnet
    this.clips = [];
    const clipGeo = new THREE.TorusGeometry(0.13, 0.025, 8, 18);
    const clipMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.2 });
    for (let i = 0; i < 15; i++) {
      const c = new THREE.Mesh(clipGeo, clipMat);
      c.userData.restPos = new THREE.Vector3(-2.1 + ((i % 5) - 2) * 0.28, 0.1 + Math.floor(i / 5) * 0.04, ((i % 3) - 1) * 0.28);
      c.position.copy(c.userData.restPos);
      this.emGroup.add(c);
      this.clips.push(c);
    }

    // Mode B Group: Heating Wire & Fuse + Spark Burst
    this.heatGroup = new THREE.Group();
    simRoot.add(this.heatGroup);

    const postMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7 });
    for (const px of [-2.4, 2.4]) {
      const pMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.4, 14), postMat);
      pMesh.position.set(px, 0.7, 0);
      this.heatGroup.add(pMesh);
    }

    this.wireMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, emissive: 0x000000, emissiveIntensity: 0.0, roughness: 0.35 });
    this.wireLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.4, 16), this.wireMat);
    this.wireLeft.rotation.z = Math.PI / 2;
    this.wireLeft.position.set(-1.2, 1.3, 0);
    this.wireRight = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.4, 16), this.wireMat);
    this.wireRight.rotation.z = Math.PI / 2;
    this.wireRight.position.set(1.2, 1.3, 0);
    this.heatGroup.add(this.wireLeft, this.wireRight);

    // Fuse spark particles
    this.sparkCount = 36;
    this.sparkPos = new Float32Array(this.sparkCount * 3);
    this.sparkVel = Array.from({ length: this.sparkCount }, () => [0, 0, 0]);
    this.sparkGeo = new THREE.BufferGeometry();
    this.sparkGeo.setAttribute('position', new THREE.BufferAttribute(this.sparkPos, 3));
    this.sparkPoints = new THREE.Points(
      this.sparkGeo,
      new THREE.PointsMaterial({ color: 0xfbbf24, size: 0.16, transparent: true, opacity: 0.9 }),
    );
    this.sparkPoints.visible = false;
    this.heatGroup.add(this.sparkPoints);

    // Canvas2D Mini-Meter Corner HUD
    this.hud = new ViewportCanvas2D({
      disabled: Boolean(context?.isThumbnail),
      interactive: false,
      pointerEvents: false,
      className: 'absolute top-3 left-3 w-56 h-24 rounded-lg pointer-events-none z-[4]',
    });

    this.tempHistory = [];
    this.reset();
  },

  reset() {
    this.simTime = 0;
    this.compassTheta = 0;
    this.compassOmega = 0;
    this.wireTempC = 24;
    this.fuseBlown = false;
    this.sparkAge = 99;
    this.tempHistory = [];
    this._syncVisuals();
  },

  perturb() {
    if (this.params.mode === 'electromagnet') {
      this.compassOmega += (Math.random() > 0.5 ? 1 : -1) * 5.0;
    } else if (this.fuseBlown) {
      this.fuseBlown = false;
      this.wireTempC = 24;
    } else {
      this.wireTempC = Math.min(800, this.wireTempC + 60);
    }
    this._syncVisuals();
  },

  _evalPhysics() {
    const p = this.params;
    const V = p.switchOn ? p.cells * 1.5 : 0;

    if (p.mode === 'electromagnet') {
      const mu = CORE_MU[p.coreMaterial]?.mu || 1;
      const I = p.switchOn ? V / 1.2 : 0;
      const sign = p.polarityFlip ? -1 : 1;
      const Bcoil = sign * 0.012 * mu * p.turnsN * I;
      const Bearth = 1.0;
      const targetTheta = Math.atan2(Bcoil, Bearth);
      const clipsLifted = Math.min(15, Math.floor(Math.abs(Bcoil) * 3.1));
      return { V, I, mu, Bcoil, targetTheta, clipsLifted };
    }

    const w = WIRE_PROPS[p.wireMaterial] || WIRE_PROPS.nichrome;
    const radiusM = Math.max(0.2, p.wireThickness) * 0.5;
    const area = Math.PI * radiusM * radiusM;
    const R = Math.max(0.15, (w.rho * 2.2) / area);
    const active = p.switchOn && !this.fuseBlown;
    const I = active ? V / R : 0;
    const power = I * I * R;
    return { V, I, R, power, meltC: w.meltC, baseColor: w.color };
  },

  step(dt) {
    const clampedDt = Math.min(dt, 0.05);
    const p = this.params;
    const state = this._evalPhysics();

    if (p.mode === 'electromagnet') {
      const k = 28.0;
      const c = 4.2;
      substepLoop(clampedDt, 0.002, (subDt) => {
        const deriv = (th, om) => -k * Math.sin(th - state.targetTheta) - c * om;
        const k1x = this.compassOmega;
        const k1v = deriv(this.compassTheta, this.compassOmega);
        const k2x = this.compassOmega + 0.5 * subDt * k1v;
        const k2v = deriv(this.compassTheta + 0.5 * subDt * k1x, k2x);
        const k3x = this.compassOmega + 0.5 * subDt * k2v;
        const k3v = deriv(this.compassTheta + 0.5 * subDt * k2x, k3x);
        const k4x = this.compassOmega + subDt * k3v;
        const k4v = deriv(this.compassTheta + subDt * k3x, k4x);
        this.compassTheta += (subDt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
        this.compassOmega += (subDt / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
        this.simTime += subDt;
      });
    } else {
      substepLoop(clampedDt, 0.005, (subDt) => {
        const st = this._evalPhysics();
        const alpha = 11.5;
        const beta = 0.28;
        const dT = alpha * st.power - beta * (this.wireTempC - 24);
        this.wireTempC += dT * subDt;
        if (p.wireMaterial === 'fuse' && !this.fuseBlown && this.wireTempC >= st.meltC) {
          this.fuseBlown = true;
          this.sparkAge = 0;
          for (let i = 0; i < this.sparkCount; i++) {
            this.sparkPos[i * 3] = (Math.random() - 0.5) * 0.2;
            this.sparkPos[i * 3 + 1] = 1.3;
            this.sparkPos[i * 3 + 2] = (Math.random() - 0.5) * 0.2;
            this.sparkVel[i] = [(Math.random() - 0.5) * 4, Math.random() * 4.5, (Math.random() - 0.5) * 4];
          }
        }
        this.simTime += subDt;
      });

      if (this.sparkAge < 1.2) {
        this.sparkAge += clampedDt;
        for (let i = 0; i < this.sparkCount; i++) {
          this.sparkVel[i][1] -= 9.8 * clampedDt;
          this.sparkPos[i * 3] += this.sparkVel[i][0] * clampedDt;
          this.sparkPos[i * 3 + 1] += this.sparkVel[i][1] * clampedDt;
          this.sparkPos[i * 3 + 2] += this.sparkVel[i][2] * clampedDt;
        }
        this.sparkGeo.attributes.position.needsUpdate = true;
      }

      this.tempHistory.push([this.simTime, this.wireTempC]);
      if (this.tempHistory.length > 220) this.tempHistory.shift();
    }

    this._syncVisuals();
  },

  _syncVisuals() {
    const p = this.params;
    const st = this._evalPhysics();
    const isEM = p.mode === 'electromagnet';

    this.emGroup.visible = isEM;
    this.heatGroup.visible = !isEM;

    for (let i = 0; i < 4; i++) {
      this.cellMeshes[i].visible = i < Math.round(p.cells);
    }
    this.switchArm.rotation.z = p.switchOn ? 0 : 0.45;
    this.switchArm.position.y = p.switchOn ? 0.14 : 0.3;

    if (isEM) {
      const cSpec = CORE_MU[p.coreMaterial] || CORE_MU.soft_iron;
      this.coreMesh.material.color.setHex(cSpec.color);
      this.coreMesh.material.opacity = cSpec.opacity;

      const visLoops = Math.max(4, Math.round((p.turnsN / 100) * this.coilLoops.length));
      this.coilLoops.forEach((l, i) => (l.visible = i < visLoops));

      this.bArrow.setVector(
        new THREE.Vector3(0, 2.0, 0),
        new THREE.Vector3(st.Bcoil, 0, 0),
        0.55,
        3.2,
      );
      this.needleGroup.rotation.y = this.compassTheta;

      this.clips.forEach((clip, idx) => {
        if (idx < st.clipsLifted) {
          clip.position.set(-1.9 + (idx % 5) * 0.15, 0.72 - Math.floor(idx / 5) * 0.11, ((idx % 3) - 1) * 0.18);
        } else {
          clip.position.copy(clip.userData.restPos);
        }
      });
    } else {
      const rad = Math.max(0.25, p.wireThickness) * 0.08;
      this.wireLeft.scale.set(rad / 0.08, 1, rad / 0.08);
      this.wireRight.scale.set(rad / 0.08, 1, rad / 0.08);

      const gap = this.fuseBlown ? 0.42 : 0;
      this.wireLeft.position.x = -1.2 - gap;
      this.wireRight.position.x = 1.2 + gap;
      this.sparkPoints.visible = this.sparkAge < 1.2;

      const glowT = Math.max(0, Math.min(1, (this.wireTempC - 60) / 520));
      this.wireMat.color.setHex(st.baseColor);
      if (glowT > 0.02) {
        this.wireMat.emissive.setRGB(glowT, Math.max(0, glowT - 0.35) * 0.85, 0);
        this.wireMat.emissiveIntensity = glowT * 2.2;
      } else {
        this.wireMat.emissiveIntensity = 0;
      }
    }

    this._drawMiniMeterHud(st);
  },

  _drawMiniMeterHud(st) {
    const ctx = this.hud.beginFrame('rgba(5, 8, 15, 0.84)');
    if (!ctx) return;
    const w = this.hud.width;
    const h = this.hud.height;
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.strokeRect(0.5, 0.5, w - 1, h - 1);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 10px "IBM Plex Mono", monospace';
    ctx.fillText(this.params.mode === 'electromagnet' ? 'AMMETER & FIELD HUD' : 'WIRE THERMAL METER', 10, 16);

    ctx.fillStyle = '#38bdf8';
    ctx.font = '700 15px "IBM Plex Mono", monospace';
    ctx.fillText(`I = ${st.I.toFixed(2)} A   V = ${st.V.toFixed(1)} V`, 10, 38);

    if (this.params.mode === 'electromagnet') {
      const deg = (this.compassTheta * 180) / Math.PI;
      ctx.fillStyle = '#34d399';
      ctx.font = '500 11px "IBM Plex Mono", monospace';
      ctx.fillText(`Compass θ = ${deg.toFixed(1)}°`, 10, 58);
      ctx.fillStyle = '#fbbf24';
      ctx.fillText(`Clips lifted: ${st.clipsLifted} / 15`, 10, 76);
    } else {
      ctx.fillStyle = this.fuseBlown ? '#fb7185' : '#fbbf24';
      ctx.font = '600 11px "IBM Plex Mono", monospace';
      ctx.fillText(this.fuseBlown ? 'FUSE MELTED (OPEN CIRCUIT)' : `Wire Temp: ${this.wireTempC.toFixed(0)} °C`, 10, 58);
      const frac = Math.min(1, Math.max(0, (this.wireTempC - 24) / Math.max(80, st.meltC - 24)));
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(10, 68, w - 20, 8);
      ctx.fillStyle = this.fuseBlown ? '#f43f5e' : frac > 0.7 ? '#f97316' : '#38bdf8';
      ctx.fillRect(10, 68, (w - 20) * frac, 8);
    }
    this.hud.endFrame();
  },

  getTelemetry() {
    const p = this.params;
    const st = this._evalPhysics();
    if (p.mode === 'electromagnet') {
      const deg = (this.compassTheta * 180) / Math.PI;
      return {
        metrics: [
          { label: 'Coil Current I', value: `${st.I.toFixed(2)} A`, color: 'text-sky-400' },
          { label: 'Compass Angle θ', value: `${deg.toFixed(1)}°`, color: 'text-emerald-400' },
          { label: 'Rel. Field |B_coil|', value: `${Math.abs(st.Bcoil).toFixed(2)} B₀`, color: 'text-cyan-400' },
          { label: 'Paperclips Lifted', value: `${st.clipsLifted} / 15`, color: 'text-amber-400' },
        ],
        charts: [],
      };
    }

    return {
      metrics: [
        { label: 'Circuit Current I', value: `${st.I.toFixed(2)} A`, color: this.fuseBlown ? 'text-rose-400' : 'text-sky-400' },
        { label: 'Wire Temp T', value: `${this.wireTempC.toFixed(0)} °C`, color: 'text-amber-400' },
        { label: 'Joule Power I²R', value: `${st.power.toFixed(1)} W`, color: 'text-rose-400' },
        { label: 'Fuse Status', value: this.fuseBlown ? 'BLOWN (0 A)' : 'Intact', color: this.fuseBlown ? 'text-rose-400' : 'text-emerald-400' },
      ],
      charts: [
        {
          title: 'Wire Temperature T(t) vs Time',
          xLabel: 't (s)',
          height: 170,
          series: [{ label: 'Temp (°C)', color: '#F97316', data: this.tempHistory, lineWidth: 2 }],
        },
      ],
    };
  },

  dispose() {
    this.hud?.dispose();
  },
};
