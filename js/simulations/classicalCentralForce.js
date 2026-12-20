import * as THREE from 'three';
import { velocityVerletStep3D, substepLoop } from '../core/integrators.js';
import { Trail3D, createStudioGrid, createGlowTexture, disposeObject3D } from '../core/threeHelpers.js';

export const classicalCentralForceModule = {
  id: 'classical-central-force',
  title: 'Central Forces & Rutherford Scattering',
  category: 'Classical Mechanics',
  tags: ['Classic Experiments'],
  integratorLabel: 'Velocity Verlet (Symplectic)',
  interactionHint: 'Click anywhere on the plane to launch a particle at that impact parameter b',
  description:
    'UG/PG Central-Force Mechanics & Bertrand’s Theorem: explore repulsive 1/r Rutherford α-scattering beams, closed 1/r Kepler and r² isotropic harmonic orbits, and screened Yukawa potentials using the effective potential V_eff(r).',
  physicalIntuition:
    'Conservation of angular momentum L reduces any 3D central-force problem to 1D radial motion in an effective potential V_eff(r) = V(r) + L²/(2mr²). By Bertrand’s theorem, only 1/r and r² power laws produce closed bound orbits for all initial conditions; Yukawa screening breaks closure and causes orbital precession.',
  derivationSummary:
    'Particles advance in the orbital plane via symplectic Velocity Verlet under F(r) = -dV/dr r̂. In scattering mode, an incident parallel beam spans impact parameters b ∈ [-b_max, +b_max] to reveal the hyperbolic Rutherford shadow cone.',
  equations: [
    {
      name: 'Radial Effective Potential & Equation of Motion',
      latex: String.raw`m\ddot{r} = -\frac{d V_{\text{eff}}}{dr}, \qquad V_{\text{eff}}(r) = V(r) + \frac{L^2}{2 m r^2}`,
      legend: [
        { symbol: String.raw`V_{\text{eff}}(r)`, meaning: 'Effective 1D radial potential', units: 'J' },
        { symbol: 'L', meaning: 'Conserved angular momentum |r × p|', units: 'kg·m²/s' },
        { symbol: 'b', meaning: 'Incident impact parameter', units: 'm' },
      ],
    },
    {
      name: 'Rutherford Scattering Angle',
      latex: String.raw`\tan\left(\frac{\Theta}{2}\right) = \frac{k}{2 E b}, \qquad \frac{d\sigma}{d\Omega} = \left(\frac{k}{4 E \sin^2(\Theta/2)}\right)^2`,
      legend: [
        { symbol: String.raw`\Theta`, meaning: 'Asymptotic deflection angle', units: 'rad' },
        { symbol: 'E', meaning: 'Total conserved mechanical energy', units: 'J' },
        { symbol: 'k', meaning: 'Potential coupling strength', units: 'J·m' },
      ],
    },
  ],
  parameters: [
    {
      key: 'potentialType',
      label: 'Potential V(r)',
      type: 'select',
      default: 'rutherford',
      options: [
        { value: 'rutherford', label: 'Repulsive +k/r (Rutherford Scattering)' },
        { value: 'kepler', label: 'Attractive −k/r (Bertrand Kepler)' },
        { value: 'harmonic', label: 'Isotropic ½kr² (Bertrand Harmonic)' },
        { value: 'yukawa', label: 'Screened Yukawa −(k/r)e^{−r/λ}' },
      ],
      onChangeReset: true,
    },
    { key: 'k', label: 'Coupling k', type: 'range', min: 4, max: 40, step: 1, default: 18, unit: '' },
    { key: 'v0', label: 'Initial Speed v₀', type: 'range', min: 1.5, max: 7.0, step: 0.2, default: 3.4, unit: 'm/s', onChangeReset: true },
    { key: 'impactB', label: 'Impact Parameter b', type: 'range', min: 0.3, max: 5.5, step: 0.1, default: 2.2, unit: 'm', onChangeReset: true },
    { key: 'beamFan', label: 'Multi-Beam Scattering Fan', type: 'toggle', default: true, onChangeReset: true },
    { key: 'lambda', label: 'Yukawa Range λ', type: 'range', min: 1.5, max: 10.0, step: 0.5, default: 4.5, unit: 'm' },
  ],
  presets: [
    { name: 'Rutherford α-Scattering Beam', values: { potentialType: 'rutherford', k: 18, v0: 3.4, impactB: 2.2, beamFan: true } },
    { name: 'Closed Kepler Ellipse (−k/r)', values: { potentialType: 'kepler', k: 24, v0: 2.6, impactB: 3.0, beamFan: false } },
    { name: 'Bertrand Isotropic Oscillator (r²)', values: { potentialType: 'harmonic', k: 2.2, v0: 4.0, impactB: 2.5, beamFan: false } },
    { name: 'Yukawa Precessing Rosette', values: { potentialType: 'yukawa', k: 28, v0: 2.4, impactB: 2.5, beamFan: false, lambda: 4.0 } },
  ],
  cameraDefaults: {
    iso: { pos: [0, 11.5, 11.5], target: [0, 0, 0] },
    top: { pos: [0, 18, 0.01], target: [0, 0, 0] },
    front: { pos: [0, 3, 15], target: [0, 0, 0] },
    side: { pos: [15, 3, 0], target: [0, 0, 0] },
  },

  init(scene, context) {
    this.scene = scene;
    this.context = context;
    this.params = context.params;

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.grid = createStudioGrid(24, 24);
    this.root.add(this.grid);

    this.glowTex = createGlowTexture('rgba(255,255,255,1)', 'rgba(245,158,11,0)');

    // Central force source
    this.centerMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.38, 24, 24),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 1.0 })
    );
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: this.glowTex, color: 0xf59e0b, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    halo.scale.set(2.4, 2.4, 1);
    this.centerMesh.add(halo);
    this.root.add(this.centerMesh);

    // Clickable invisible ground plane
    this.clickPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.clickPlane.rotation.x = -Math.PI / 2;
    this.root.add(this.clickPlane);

    // Particle pool (up to 11 beams)
    this.maxBeams = 11;
    this.particles = [];
    for (let i = 0; i < this.maxBeams; i++) {
      const color = i === 0 ? 0x38bdf8 : 0x7dd3fc;
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(i === 0 ? 0.2 : 0.14, 16, 16),
        new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.7 })
      );
      const trail = new Trail3D(550, color, i === 0 ? 0.95 : 0.65);
      this.root.add(mesh, trail.line);
      this.particles.push({
        mesh,
        trail,
        pos: [0, 0, 0],
        vel: [0, 0, 0],
        acc: [0, 0, 0],
        active: false,
      });
    }

    this.reset();
  },

  _potentialAndForce(r) {
    const p = this.params;
    const rSafe = Math.max(0.35, r);
    const kEff = p.potentialType === 'harmonic' ? p.k * 0.15 : p.k;

    if (p.potentialType === 'rutherford') {
      return { V: kEff / rSafe, fRad: kEff / (rSafe * rSafe) }; // repulsive outward
    }
    if (p.potentialType === 'kepler') {
      return { V: -kEff / rSafe, fRad: -kEff / (rSafe * rSafe) }; // attractive inward
    }
    if (p.potentialType === 'harmonic') {
      return { V: 0.5 * kEff * rSafe * rSafe, fRad: -kEff * rSafe };
    }
    // Yukawa attractive screened
    const lam = p.lambda;
    const exp = Math.exp(-rSafe / lam);
    return {
      V: -(kEff / rSafe) * exp,
      fRad: -kEff * exp * (1 / (rSafe * rSafe) + 1 / (rSafe * lam)),
    };
  },

  _computeAccel(pos, _vel, outAcc) {
    const x = pos[0], z = pos[2];
    const r = Math.hypot(x, z);
    if (r < 1e-6) {
      outAcc[0] = 0; outAcc[1] = 0; outAcc[2] = 0;
      return;
    }
    const { fRad } = this._potentialAndForce(r);
    outAcc[0] = (fRad / r) * x;
    outAcc[1] = 0;
    outAcc[2] = (fRad / r) * z;
  },

  reset() {
    const p = this.params;
    this.simTime = 0;
    const isScattering = p.potentialType === 'rutherford' || p.beamFan;
    const count = p.beamFan ? this.maxBeams : 1;

    for (let i = 0; i < this.maxBeams; i++) {
      const pt = this.particles[i];
      pt.trail.clear();
      if (i >= count) {
        pt.active = false;
        pt.mesh.visible = false;
        pt.trail.line.visible = false;
        continue;
      }
      pt.active = true;
      pt.mesh.visible = true;
      pt.trail.line.visible = true;

      if (p.beamFan) {
        const frac = (i / (count - 1)) * 2 - 1; // -1..1
        const b = frac * Math.max(1.2, p.impactB * 1.6);
        pt.pos = [-9.5, 0, Math.abs(b) < 0.08 ? 0.12 : b];
        pt.vel = [p.v0, 0, 0];
      } else if (isScattering) {
        pt.pos = [-9.5, 0, p.impactB];
        pt.vel = [p.v0, 0, 0];
      } else {
        // Bound orbital start at (r = impactB + 1.5, z = 0) with tangential v0
        const rStart = Math.max(1.5, p.impactB + 1.2);
        pt.pos = [rStart, 0, 0];
        pt.vel = [0, 0, p.v0];
      }
      pt.acc = [0, 0, 0];
      this._computeAccel(pt.pos, pt.vel, pt.acc);
    }

    this._syncVisuals();
  },

  onCanvasClick(raycaster) {
    const hits = raycaster.intersectObject(this.clickPlane, false);
    if (hits.length > 0) {
      const pt = hits[0].point;
      const p0 = this.particles[0];
      p0.trail.clear();
      p0.pos = [pt.x, 0, pt.z];
      p0.vel = [this.params.v0, 0, 0];
      p0.acc = [0, 0, 0];
      this._computeAccel(p0.pos, p0.vel, p0.acc);
      p0.active = true;
      p0.mesh.visible = true;
      p0.trail.line.visible = true;
    }
  },

  step(dt) {
    const clampedDt = Math.min(dt, 0.05);
    substepLoop(clampedDt, 0.0025, (subDt) => {
      for (const pt of this.particles) {
        if (!pt.active) continue;
        velocityVerletStep3D(pt.pos, pt.vel, pt.acc, subDt, (pos, vel, outAcc) =>
          this._computeAccel(pos, vel, outAcc)
        );
        // Respawn scattering particles once far outside chamber
        if (this.params.beamFan && Math.hypot(pt.pos[0], pt.pos[2]) > 13.5) {
          pt.trail.clear();
          pt.pos[0] = -9.5;
          pt.vel = [this.params.v0, 0, 0];
          this._computeAccel(pt.pos, pt.vel, pt.acc);
        }
      }
      this.simTime += subDt;
    });

    this._syncVisuals();
  },

  _syncVisuals() {
    for (const pt of this.particles) {
      if (!pt.active) continue;
      pt.mesh.position.set(pt.pos[0], 0.12, pt.pos[2]);
      pt.trail.push(pt.pos[0], 0.12, pt.pos[2]);
    }
  },

  getTelemetry() {
    const p = this.params;
    const p0 = this.particles[0];
    const r = Math.hypot(p0.pos[0], p0.pos[2]);
    const v2 = p0.vel[0] ** 2 + p0.vel[2] ** 2;
    const L = Math.abs(p0.pos[0] * p0.vel[2] - p0.pos[2] * p0.vel[0]);
    const { V } = this._potentialAndForce(r);
    const E = 0.5 * v2 + V;

    const thetaRad = Math.atan2(p0.vel[2], p0.vel[0]);
    const thetaDeg = (thetaRad * 180) / Math.PI;
    const ruthTheoryDeg =
      p.potentialType === 'rutherford'
        ? (2 * Math.atan(p.k / Math.max(1e-4, 2 * Math.max(0.1, E) * p.impactB)) * 180) / Math.PI
        : null;

    // Effective Potential Curve V_eff(r)
    const vEffCurve = [];
    const rMin = 0.8;
    const rMax = 8.5;
    for (let i = 0; i <= 100; i++) {
      const rr = rMin + (i / 100) * (rMax - rMin);
      const val = this._potentialAndForce(rr).V + (L * L) / (2 * rr * rr);
      vEffCurve.push([rr, Math.max(-25, Math.min(25, val))]);
    }

    return {
      metrics: [
        { label: 'Lead Radius r', value: `${r.toFixed(2)} m`, color: 'text-sky-400' },
        { label: 'Total Energy E', value: `${E.toFixed(2)} J`, color: 'text-emerald-400' },
        { label: 'Angular Mom. L', value: `${L.toFixed(2)} kg·m²/s`, color: 'text-amber-400' },
        { label: 'Deflection Angle θ', value: `${thetaDeg.toFixed(1)}°`, color: 'text-rose-400' },
        { label: 'Rutherford Theory Θ', value: ruthTheoryDeg !== null ? `${ruthTheoryDeg.toFixed(1)}°` : 'Bound / N/A' },
        { label: 'Lead Speed |v|', value: `${Math.sqrt(v2).toFixed(2)} m/s` },
      ],
      charts: [
        {
          title: 'Effective Potential V_eff(r) & Energy E',
          xLabel: 'Radius r (m)',
          height: 185,
          series: [
            { label: 'V_eff(r)', color: '#F59E0B', data: vEffCurve, lineWidth: 2 },
            { label: 'Energy E', color: '#34D399', dashed: true, data: [[rMin, E], [rMax, E]], lineWidth: 1.4 },
          ],
          markers: [{ x: Math.min(rMax, Math.max(rMin, r)), y: E, color: '#F43F5E' }],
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
