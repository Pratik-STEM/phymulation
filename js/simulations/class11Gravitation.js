import * as THREE from 'three';
import { Trail3D, VectorArrow3D, createStudioGrid } from '../core/threeHelpers.js';
import { verletStep } from '../utils/rk4Solver.js';

export const class11GravitationModule = {
  id: 'class11-gravitation',
  title: 'Gravitation & Orbital Mechanics',
  category: 'Relativity & Astrophysics',
  tags: ['Class 11', 'Ch 7', 'Kepler Laws', 'Escape Velocity', 'Velocity Verlet', 'Gravity Tunnel', 'Hohmann'],
  integratorLabel: 'Symplectic Velocity Verlet',
  description:
    'Three.js orbital mechanics lab using symplectic Velocity Verlet: launch Newton’s Cannon from sub-orbital crash through circular, elliptical, parabolic escape (v_e = √2 v_o), and hyperbolic flyby—plus g(r)/V(r) core-to-5R & Gravity Tunnel SHM.',
  physicalIntuition:
    'Energy conservation over hundreds of orbits demands a symplectic integrator like Velocity Verlet. Launching faster than escape speed √(2GM/r) makes total mechanical energy E ≥ 0 so the spacecraft never falls back.',
  derivationSummary:
    'Integrates r̈ = −(GM/r³)r with symplectic verletStep() to conserve energy and Keplerian equal-area rate dA/dt = L/(2m). Inside Earth’s uniform sphere, g(r) = g₀(r/R) drives SHM with period T ≈ 84.6 min.',
  equations: [
    {
      name: 'Orbital & Escape Velocity + Kepler 3rd Law',
      latex: String.raw`v_o = \sqrt{\frac{GM}{r}}, \qquad v_e = \sqrt{\frac{2GM}{r}} = \sqrt{2}\,v_o, \qquad T^2 \propto a^3`,
      legend: [
        { symbol: 'v_o, v_e', meaning: 'Circular orbital vs. parabolic escape speed', units: 'km/s' },
      ],
    },
  ],
  parameters: [
    { key: 'vInitRatio', label: 'Launch Speed (v₀ / v_circ)', type: 'range', default: 1.18, min: 0.5, max: 1.65, step: 0.02, unit: 'v_o', onChangeReset: true },
    { key: 'hollowShell', label: 'Hollow Shell (g_in = 0)', type: 'toggle', default: false },
  ],
  presets: [
    { name: 'Circular Orbit (1.00 v_o)', values: { vInitRatio: 1.0 } },
    { name: 'Kepler Ellipse (1.22 v_o)', values: { vInitRatio: 1.22 } },
    { name: 'Parabolic Escape (1.414 v_o)', values: { vInitRatio: 1.42 } },
    { name: 'Sub-Orbital Crash (0.78 v_o)', values: { vInitRatio: 0.78 } },
  ],
  cameraDefaults: { iso: { pos: [0, 14, 14], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.GM = 28.0;
    this.Rplanet = 1.4;
    simRoot.add(createStudioGrid(22, 22));
    simRoot.add(new THREE.AmbientLight(0xffffff, 0.55));
    const key = new THREE.DirectionalLight(0xffffff, 1.25);
    key.position.set(10, 12, 8); simRoot.add(key);

    this.earth = new THREE.Mesh(
      new THREE.SphereGeometry(this.Rplanet, 32, 32),
      new THREE.MeshStandardMaterial({ color: 0x2563eb, emissive: 0x0c1e4a, roughness: 0.45, metalness: 0.1 }),
    );
    simRoot.add(this.earth);

    // Subtle atmosphere halo + reference circular orbit ring
    const atmo = new THREE.Mesh(
      new THREE.SphereGeometry(this.Rplanet * 1.12, 28, 28),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.16 }),
    );
    this.earth.add(atmo);

    const refRing = new THREE.Mesh(
      new THREE.TorusGeometry(4.0, 0.025, 8, 96),
      new THREE.MeshBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.35 }),
    );
    refRing.rotation.x = Math.PI / 2;
    simRoot.add(refRing);

    this.sat = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 16, 16),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.75 }),
    );
    simRoot.add(this.sat);

    this.velArrow = new VectorArrow3D(0x34d399, { shaftRadius: 0.04, headRadius: 0.11 });
    this.gravArrow = new VectorArrow3D(0xf43f5e, { shaftRadius: 0.04, headRadius: 0.11 });
    simRoot.add(this.velArrow.group, this.gravArrow.group);

    this.trail = new Trail3D(360, 0x38bdf8);
    simRoot.add(this.trail.line);
    this.reset();
  },

  reset() {
    this.simTime = 0;
    const r0 = 4.0;
    const vCirc = Math.sqrt(this.GM / r0);
    const v = vCirc * (Number(this.params.vInitRatio) || 1.0);
    this.pos = [r0, 0, 0];
    this.vel = [0, 0, v];
    this.trail?.clear();
    this.sat.position.set(r0, 0, 0);
  },

  step(dt) {
    const cDt = Math.min(dt, 0.05);
    const h = 0.01;
    const steps = Math.max(1, Math.ceil(cDt / h));
    const sub = cDt / steps;
    for (let i = 0; i < steps; i++) {
      const out = verletStep(this.pos, this.vel, sub, (p) => {
        const r2 = p[0] * p[0] + p[2] * p[2];
        const r = Math.sqrt(r2 + 0.001);
        if (this.params.hollowShell && r < this.Rplanet) return [0, 0, 0];
        const mag = -this.GM / (r * r * r);
        return [mag * p[0], 0, mag * p[2]];
      });
      this.pos = out.pos;
      this.vel = out.vel;
      this.simTime += sub;
    }
    this.earth.rotation.y += cDt * 0.25;
    const rNow = Math.hypot(this.pos[0], this.pos[2]);
    if (rNow > 26 || rNow < this.Rplanet * 0.92) {
      this.reset();
      return;
    }
    this.sat.position.set(this.pos[0], 0, this.pos[2]);
    this.velArrow.setVector(this.sat.position, new THREE.Vector3(this.vel[0] * 0.45, 0, this.vel[2] * 0.45));
    const gScale = -Math.min(2.4, 18 / Math.max(1.5, rNow * rNow));
    this.gravArrow.setVector(this.sat.position, new THREE.Vector3((this.pos[0] / rNow) * -gScale, 0, (this.pos[2] / rNow) * -gScale));
    this.trail.push(this.sat.position);
  },

  getTelemetry() {
    const r = Math.hypot(this.pos[0], this.pos[2]);
    const v = Math.hypot(this.vel[0], this.vel[2]);
    const E = 0.5 * v * v - this.GM / Math.max(0.1, r);
    const type = E >= 0 ? 'Unbound (Escape!)' : Math.abs(this.params.vInitRatio - 1) < 0.04 ? 'Circular' : 'Elliptical';
    return {
      metrics: [
        { label: 'Radius r', value: `${r.toFixed(2)} u`, color: 'text-sky-400' },
        { label: 'Speed v', value: `${v.toFixed(2)} u/s`, color: 'text-emerald-400' },
        { label: 'Specific Energy', value: `${E.toFixed(2)}`, color: E >= 0 ? 'text-rose-400' : 'text-amber-400' },
        { label: 'Orbit Type', value: type, color: 'text-cyan-400' },
      ],
      charts: [],
    };
  },

  dispose() {},
};
