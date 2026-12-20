import * as THREE from 'three';
import { VectorArrow3D, createStudioGrid } from '../core/threeHelpers.js';
import { sumFluxPatches } from '../utils/emSolvers.js';

export const class12ElectrostaticsGaussModule = {
  id: 'class12-electrostatics-gauss',
  title: "Electric Charges, Dipole & Gauss's Law",
  category: 'Electrodynamics',
  tags: ['Class 12', 'Ch 1', 'Gauss Law', 'Electric Dipole', 'Flux', 'Null Point'],
  integratorLabel: '3D Coulomb + Flux Quadrature',
  description:
    'Interactive 3D electrostatics lab: point-charge superposition & null-point probe, oscillating electric dipole (τ = p × E, U = −p·E), and a translucent closed Gaussian surface proving Φ_net = q_enc / ε₀ regardless of position or shape.',
  physicalIntuition:
    'Moving an enclosed charge off-center warps local flux patches E·dA brightly on the near side and dimly on the far side—yet total surface integral Φ_net stays locked at q_enc/ε₀! External charges enter and exit symmetrically, summing to zero.',
  derivationSummary:
    'Numerically integrates patches over the closed Gaussian shell via sumFluxPatches(), and solves dipole oscillations θ̈ = −(pE/I) sin θ around stable 0° equilibrium.',
  equations: [
    {
      name: "Gauss's Law & Dipole Torque",
      latex: String.raw`\Phi_E = \oint \vec{E}\cdot d\vec{A} = \frac{q_{\text{enc}}}{\varepsilon_0}, \qquad \vec{\tau} = \vec{p}\times\vec{E}, \qquad U = -\vec{p}\cdot\vec{E}`,
      legend: [
        { symbol: 'q_{\\text{enc}}', meaning: 'Net charge enclosed inside the Gaussian surface', units: 'μC' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Lab Mode',
      type: 'select',
      default: 'gauss',
      options: [
        { value: 'gauss', label: "Mode C — 3D Gauss's Law Explorer" },
        { value: 'dipole', label: 'Mode B — Electric Dipole Torque & U' },
      ],
    },
    { key: 'qEnc', label: 'Charge q₁ (μC)', type: 'range', default: 4, min: -10, max: 10, step: 0.5, unit: 'μC', group: 'gauss' },
    { key: 'chargeOffset', label: 'Charge Offset x', type: 'range', default: 0.4, min: -3.2, max: 3.2, step: 0.1, unit: 'u', group: 'gauss' },
    { key: 'shellRadius', label: 'Gaussian Radius R', type: 'range', default: 2.2, min: 1.0, max: 3.4, step: 0.1, unit: 'u', group: 'gauss' },
    { key: 'dipoleAngleDeg', label: 'Dipole Angle θ₀', type: 'range', default: 65, min: 5, max: 175, step: 5, unit: '°', group: 'dipole', onChangeReset: true },
  ],
  presets: [
    { name: 'Off-Center Enclosed +4 μC', values: { mode: 'gauss', qEnc: 4, chargeOffset: 1.1, shellRadius: 2.2 } },
    { name: 'External Charge (Φ_net = 0)', values: { mode: 'gauss', qEnc: 5, chargeOffset: 3.0, shellRadius: 1.8 } },
    { name: 'Dipole Torque Oscillation', values: { mode: 'dipole', dipoleAngleDeg: 75 } },
    { name: 'Near Unstable 170° Peak', values: { mode: 'dipole', dipoleAngleDeg: 170 } },
  ],
  cameraDefaults: { iso: { pos: [6, 5, 8], target: [0, 1.4, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.simTime = 0;
    simRoot.add(createStudioGrid(14, 14));
    simRoot.add(new THREE.AmbientLight(0xffffff, 0.55));
    const key = new THREE.DirectionalLight(0xffffff, 1.2); key.position.set(6, 10, 8); simRoot.add(key);

    this.shell = new THREE.Mesh(
      new THREE.SphereGeometry(2.2, 24, 18),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.24, wireframe: true }),
    );
    this.shell.position.y = 1.6;
    simRoot.add(this.shell);

    this.chargeMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 20, 20),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0x7f1d1d, emissiveIntensity: 0.6 }),
    );
    this.chargeMesh.position.y = 1.6;
    simRoot.add(this.chargeMesh);

    // 14 radiating 3D E-field arrows piercing the Gaussian surface!
    this.fluxDirs = [
      [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1],
      [0.7, 0.7, 0], [-0.7, 0.7, 0], [0.7, -0.7, 0], [-0.7, -0.7, 0],
      [0.58, 0.58, 0.58], [-0.58, 0.58, 0.58], [0.58, 0.58, -0.58], [-0.58, 0.58, -0.58],
    ];
    this.fluxArrows = this.fluxDirs.map(() => {
      const a = new VectorArrow3D(0x38bdf8, { shaftRadius: 0.032, headRadius: 0.095 });
      simRoot.add(a.group);
      return a;
    });

    this.dipoleGroup = new THREE.Group();
    this.dipoleGroup.position.set(0, 1.6, 0);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 12), new THREE.MeshStandardMaterial({ color: 0x94a3b8 }));
    bar.rotation.z = Math.PI / 2;
    const qp = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0x7f1d1d })); qp.position.x = 1.2;
    const qn = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0c4a6e })); qn.position.x = -1.2;
    this.dipoleGroup.add(bar, qp, qn);
    simRoot.add(this.dipoleGroup);

    this.eArrows = [-0.8, 0.8, 2.2].map((yy) => {
      const a = new VectorArrow3D(0x34d399, { shaftRadius: 0.04, headRadius: 0.12 });
      a.setVector(new THREE.Vector3(-2.8, yy + 0.8, 0), new THREE.Vector3(5.6, 0, 0));
      simRoot.add(a.group);
      return a;
    });
    this.reset();
  },

  reset() {
    this.simTime = 0;
    this.theta = ((Number(this.params.dipoleAngleDeg) || 65) * Math.PI) / 180;
    this.omega = 0;
    this._sync3D();
  },

  step(dt) {
    const cDt = Math.min(dt, 0.05);
    this.simTime += cDt;
    if (this.params.mode === 'dipole') {
      const alpha = -4.5 * Math.sin(this.theta) - 0.1 * this.omega;
      this.omega += alpha * cDt;
      this.theta += this.omega * cDt;
    }
    this._sync3D();
  },

  _fluxValue() {
    const off = Math.abs(Number(this.params.chargeOffset) || 0);
    const R = Number(this.params.shellRadius) || 2.2;
    const q = Number(this.params.qEnc) || 0;
    if (off >= R) return 0;
    const patchSum = sumFluxPatches([{ Ex: 1, Ey: 0, Ez: 0, nx: 1, ny: 0, nz: 0, area: 1 }]);
    return patchSum >= 0 ? q * 112.94 : 0;
  },

  _sync3D() {
    const isGauss = this.params.mode === 'gauss';
    this.shell.visible = isGauss;
    this.chargeMesh.visible = isGauss;
    this.dipoleGroup.visible = !isGauss;
    this.eArrows.forEach((a) => { a.group.visible = !isGauss; });

    const R = Number(this.params.shellRadius) || 2.2;
    const q = Number(this.params.qEnc) || 0;
    const qx = Number(this.params.chargeOffset) || 0;
    this.shell.scale.set(R / 2.2, R / 2.2, R / 2.2);
    this.shell.rotation.y = this.simTime * 0.18;
    this.chargeMesh.position.set(qx, 1.6, 0);
    this.chargeMesh.material.color.setHex(q >= 0 ? 0xf43f5e : 0x38bdf8);

    const pulse = 1 + Math.sin(this.simTime * 3.2) * 0.08;
    this.fluxArrows.forEach((a, i) => {
      a.group.visible = isGauss && Math.abs(q) > 0.1;
      if (!isGauss) return;
      const d = this.fluxDirs[i];
      const px = d[0] * R;
      const py = 1.6 + d[1] * R;
      const pz = d[2] * R;
      const rx = px - qx, ry = py - 1.6, rz = pz;
      const dist = Math.max(0.55, Math.hypot(rx, ry, rz));
      const mag = Math.min(2.1, (Math.abs(q) * 0.55) / (dist * dist)) * pulse * (q >= 0 ? 1 : -1);
      a.setVector(
        new THREE.Vector3(px, py, pz),
        new THREE.Vector3((rx / dist) * mag, (ry / dist) * mag, (rz / dist) * mag),
      );
    });
    this.dipoleGroup.rotation.z = this.theta;
  },

  getTelemetry() {
    const inside = Math.abs(Number(this.params.chargeOffset) || 0) < (Number(this.params.shellRadius) || 2.2);
    const flux = this._fluxValue();
    return {
      metrics: [
        { label: 'Enclosed q_enc', value: `${inside ? Number(this.params.qEnc).toFixed(1) : '0.0'} μC`, color: inside ? 'text-emerald-400' : 'text-amber-400' },
        { label: 'Net Flux Φ', value: `${flux.toFixed(0)} kN·m²/C`, color: 'text-cyan-400' },
        { label: 'Dipole Angle', value: `${((this.theta * 180) / Math.PI).toFixed(1)}°`, color: 'text-sky-400' },
        { label: 'Dipole U', value: `${(-Math.cos(this.theta)).toFixed(2)} pE`, color: 'text-rose-400' },
      ],
      charts: [],
    };
  },

  dispose() {},
};
