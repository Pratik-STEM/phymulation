import * as THREE from 'three';
import { ViewportCanvas2D, drawArrow2D } from '../core/threeHelpers.js';

const SPEED_PRESETS = {
  pause: 0,
  hour: 1 / 24, // 1 hr/s = 1/24 day/s
  day: 1.0, // 1 day/s
  month: 15.0, // ~0.5 month/s (30 days / 2s for readable motion)
};

function getMoonPhaseName(synodicFrac) {
  const f = ((synodicFrac % 1) + 1) % 1;
  if (f < 0.06 || f > 0.94) return 'New Moon';
  if (f < 0.22) return 'Waxing Crescent';
  if (f < 0.28) return 'First Quarter';
  if (f < 0.44) return 'Waxing Gibbous';
  if (f < 0.56) return 'Full Moon';
  if (f < 0.72) return 'Waning Gibbous';
  if (f < 0.78) return 'Third Quarter';
  return 'Waning Crescent';
}

export const class8SkyAstronomyModule = {
  id: 'class8-sky-astronomy',
  title: 'Keeping Time with the Skies',
  category: 'Relativity & Astrophysics',
  tags: ['Class 8', 'High School', 'Astronomy', 'Moon Phases', 'Sundial', 'Seasons', 'Eclipse'],
  integratorLabel: 'Solar Ephemeris & 3D Orbit Model',
  description:
    'Classroom-scale 3D Sun–Earth–Moon observatory featuring 23.5° axial tilt, 5.1° lunar orbital inclination, observer pin, live Moon Phase corner inset, and a live solar-altitude Sundial compass HUD.',
  physicalIntuition:
    'Seasons happen because Earth’s 23.5° tilted axis stays fixed as it revolves around the Sun—tilting your hemisphere toward the Sun in summer and away in winter. Moon phases cycle every 29.53 days as we view different sunlit fractions of the Moon’s sphere.',
  derivationSummary:
    'Integrates synodic lunar phase θ_M = 2π·day/29.53 (tilted 5.14°) and Earth orbital angle θ_E = 2π·day/365.25, while evaluating solar declination δ = 23.44° sin(2π(day−81)/365) and solar altitude sin α = sin φ sin δ + cos φ cos δ cos H for the gnomon sundial.',
  equations: [
    {
      name: 'Solar Altitude & Seasonal Declination',
      latex: String.raw`\sin\alpha = \sin\phi\sin\delta + \cos\phi\cos\delta\cos H, \qquad \delta \approx 23.44^\circ \sin\!\left(\frac{2\pi(\text{day}-81)}{365}\right)`,
      legend: [
        { symbol: String.raw`\alpha`, meaning: 'Solar altitude angle above local horizon', units: 'deg' },
        { symbol: String.raw`\phi, H`, meaning: 'Observer latitude & local solar hour angle', units: 'deg' },
        { symbol: String.raw`\delta`, meaning: 'Seasonal solar declination driven by Earth axial tilt', units: 'deg' },
      ],
    },
    {
      name: 'Synodic Lunar Phase & Calendar Cycles',
      latex: String.raw`\theta_E = \frac{2\pi\,\text{day}}{365.25}, \qquad \theta_M = \frac{2\pi\,\text{day}}{29.53}`,
      legend: [
        { symbol: '29.53\text{ d}', meaning: 'Synodic lunar month (New Moon to New Moon)', units: 'days' },
      ],
    },
  ],
  parameters: [
    {
      key: 'timeRate',
      label: 'Simulation Speed',
      type: 'select',
      default: 'day',
      options: [
        { value: 'hour', label: '1 hr / sec (Watch Sundial & Day/Night)' },
        { value: 'day', label: '1 day / sec (Moon Phases & Orbit)' },
        { value: 'month', label: 'Fast Seasons (~15 days / sec)' },
        { value: 'pause', label: 'Paused (Manual Day Scrubber)' },
      ],
    },
    { key: 'dayOfYear', label: 'Day of Year (1–365)', type: 'range', default: 172, min: 1, max: 365, step: 0.25, unit: 'd' },
    { key: 'latDeg', label: 'Observer Latitude φ', type: 'range', default: 22.6, min: -85, max: 89, step: 0.5, unit: '°' },
    { key: 'earthTiltOn', label: 'Earth Axial Tilt (23.5° ↔ 0°)', type: 'toggle', default: true },
  ],
  presets: [
    { name: 'Summer Solstice (Day 172)', values: { dayOfYear: 172, latDeg: 22.6, earthTiltOn: true, timeRate: 'hour' } },
    { name: 'Solar Eclipse Alignment', values: { dayOfYear: 88.59, latDeg: 22.6, earthTiltOn: true, timeRate: 'pause' } },
    { name: 'Full Moon / Lunar Eclipse', values: { dayOfYear: 103.35, latDeg: 22.6, earthTiltOn: true, timeRate: 'pause' } },
    { name: 'Kolkata Sundial Sweep', values: { dayOfYear: 81, latDeg: 22.6, earthTiltOn: true, timeRate: 'hour' } },
  ],
  cameraDefaults: {
    iso: { pos: [0, 8.5, 13.5], target: [0, 0, 0] },
    top: { pos: [0, 18, 0.01], target: [0, 0, 0] },
    front: { pos: [0, 2.5, 15], target: [0, 0, 0] },
    side: { pos: [15, 2.5, 0], target: [0, 0, 0] },
  },

  init(simRoot, context) {
    this.simRoot = simRoot;
    this.params = context.params;
    this.simTime = 0;

    // Sun at origin with radial point light illuminating Earth/Moon halves
    this.sunMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1.45, 32, 24),
      new THREE.MeshBasicMaterial({ color: 0xfde047 }),
    );
    this.sunLight = new THREE.PointLight(0xfffbeb, 55, 80, 1.2);
    simRoot.add(this.sunMesh, this.sunLight);

    // Subtle Earth Orbit Ring
    const earthRingPts = Array.from({ length: 129 }, (_, i) => {
      const a = (i / 128) * Math.PI * 2;
      return new THREE.Vector3(Math.cos(a) * 6.8, 0, Math.sin(a) * 6.8);
    });
    this.earthOrbitRing = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(earthRingPts),
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.3 }),
    );
    this.earthOrbitRing.userData.isMathOverlay = true;
    simRoot.add(this.earthOrbitRing);

    // Earth Assembly (Orbit pivot -> Tilt group -> Spin sphere)
    this.earthOrbitPivot = new THREE.Group();
    simRoot.add(this.earthOrbitPivot);

    this.earthTiltGroup = new THREE.Group();
    this.earthOrbitPivot.add(this.earthTiltGroup);

    this.earthMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.85, 32, 24),
      new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.65, metalness: 0.05 }),
    );
    this.earthTiltGroup.add(this.earthMesh);

    // Equator Ring + Axial Rod + Observer City Pin
    const eqRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.88, 0.02, 8, 48),
      new THREE.MeshBasicMaterial({ color: 0x34d399 }),
    );
    eqRing.rotation.x = Math.PI / 2;
    eqRing.userData.isMathOverlay = true;
    const axisRod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 2.35, 10),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24 }),
    );
    axisRod.userData.isMathOverlay = true;
    this.observerPin = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e }),
    );
    this.earthMesh.add(eqRing, axisRod, this.observerPin);

    // Moon Orbit (tilted 5.14 deg) + Moon Mesh
    this.moonTiltPivot = new THREE.Group();
    this.moonTiltPivot.rotation.x = (5.14 * Math.PI) / 180;
    this.earthOrbitPivot.add(this.moonTiltPivot);

    const moonRingPts = Array.from({ length: 65 }, (_, i) => {
      const a = (i / 64) * Math.PI * 2;
      return new THREE.Vector3(Math.cos(a) * 2.15, 0, Math.sin(a) * 2.15);
    });
    this.moonOrbitRing = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(moonRingPts),
      new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.45 }),
    );
    this.moonOrbitRing.userData.isMathOverlay = true;
    this.moonTiltPivot.add(this.moonOrbitRing);

    this.moonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 24, 18),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.85 }),
    );
    this.moonTiltPivot.add(this.moonMesh);

    // Two Split Corner HUDs (Moon Phase Inset + Sundial Compass Inset)
    this.hud = new ViewportCanvas2D({
      disabled: Boolean(context?.isThumbnail),
      interactive: false,
      pointerEvents: false,
      className: 'absolute inset-0 w-full h-full pointer-events-none z-[4]',
    });

    this.altHistory = [];
    this.reset();
  },

  reset() {
    this.simTime = 0;
    this.altHistory = [];
    this._syncVisuals();
  },

  perturb() {
    // Jump by ~3.7 days to advance moon phase clearly
    this.params.dayOfYear = Number((((this.params.dayOfYear + 3.7) % 365) || 1).toFixed(2));
    this._syncVisuals();
  },

  step(dt) {
    const clampedDt = Math.min(dt, 0.05);
    this.simTime += clampedDt;
    const rate = SPEED_PRESETS[this.params.timeRate] ?? 1.0;
    if (rate > 0) {
      this.params.dayOfYear = ((this.params.dayOfYear + rate * clampedDt - 1) % 365) + 1;
    }
    this._syncVisuals();
  },

  _evalSolarAndLunar() {
    const p = this.params;
    const day = p.dayOfYear;
    const tiltDeg = p.earthTiltOn ? 23.44 : 0;
    const phi = (p.latDeg * Math.PI) / 180;
    const decl = ((tiltDeg * Math.PI) / 180) * Math.sin(((2 * Math.PI) * (day - 81)) / 365);
    const localHour = ((day % 1) * 24 + 12) % 24;
    const H = ((localHour - 12) * 15 * Math.PI) / 180;

    const sinAlt = Math.sin(phi) * Math.sin(decl) + Math.cos(phi) * Math.cos(decl) * Math.cos(H);
    const altRad = Math.asin(Math.max(-1, Math.min(1, sinAlt)));
    const cosAlt = Math.max(1e-4, Math.cos(altRad));
    const cosAz = (Math.sin(decl) - Math.sin(phi) * sinAlt) / (Math.cos(phi) * cosAlt);
    let azRad = Math.acos(Math.max(-1, Math.min(1, cosAz)));
    if (Math.sin(H) > 0) azRad = 2 * Math.PI - azRad;

    const synodicFrac = ((day % 29.53) + 29.53) % 29.53 / 29.53;
    const lunarDay = synodicFrac * 29.53;
    const phaseName = getMoonPhaseName(synodicFrac);
    return { day, tiltDeg, declDeg: (decl * 180) / Math.PI, localHour, altDeg: (altRad * 180) / Math.PI, azRad, synodicFrac, lunarDay, phaseName };
  },

  _syncVisuals() {
    const p = this.params;
    const info = this._evalSolarAndLunar();

    const earthAngle = (2 * Math.PI * p.dayOfYear) / 365.25;
    this.earthOrbitPivot.position.set(Math.cos(earthAngle) * 6.8, 0, Math.sin(earthAngle) * 6.8);

    this.earthTiltGroup.rotation.z = (info.tiltDeg * Math.PI) / 180;
    this.earthMesh.rotation.y = (p.dayOfYear % 1) * Math.PI * 2;

    const latRad = (p.latDeg * Math.PI) / 180;
    this.observerPin.position.set(0.87 * Math.cos(latRad), 0.87 * Math.sin(latRad), 0);

    // Moon phase angle relative to Sun-Earth line
    const moonAngle = earthAngle + Math.PI - info.synodicFrac * Math.PI * 2;
    this.moonMesh.position.set(Math.cos(moonAngle) * 2.15, 0, Math.sin(moonAngle) * 2.15);

    this.altHistory.push([info.day, info.altDeg]);
    if (this.altHistory.length > 180) this.altHistory.shift();

    this._drawCornerHuds(info);
  },

  _drawCornerHuds(info) {
    const ctx = this.hud.beginFrame(null);
    if (!ctx) return;
    const w = this.hud.width;
    const h = this.hud.height;

    // Top-left Scale disclaimer + Moon Phase PiP
    ctx.fillStyle = 'rgba(5,8,15,0.86)';
    ctx.fillRect(12, 12, 198, 108);
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.strokeRect(12, 12, 198, 108);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 9.5px "IBM Plex Mono", monospace';
    ctx.fillText('MOON PHASE (NOT TO SCALE)', 20, 26);

    const mx = 48, my = 66, mr = 24;
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();

    // Lit portion approximation across synodic fraction 0..1
    const illum = 0.5 * (1 - Math.cos(info.synodicFrac * Math.PI * 2));
    const waxing = info.synodicFrac < 0.5;
    ctx.save();
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(waxing ? mx + mr * (1 - 2 * illum) : mx - mr, my - mr, mr * 2 * illum + mr, mr * 2);
    ctx.restore();

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 11px "IBM Plex Mono", monospace';
    ctx.fillText(info.phaseName, 84, 58);
    ctx.fillStyle = '#38bdf8';
    ctx.font = '500 10px "IBM Plex Mono", monospace';
    ctx.fillText(`Day ${info.lunarDay.toFixed(1)} / 29.5`, 84, 76);
    ctx.fillText(`${(illum * 100).toFixed(0)}% lit`, 84, 92);

    // Bottom-left Ground Sundial Compass PiP (above dock)
    const sx = 110, sy = h - 108, sr = 42;
    ctx.fillStyle = 'rgba(5,8,15,0.86)';
    ctx.fillRect(12, sy - 58, 198, 114);
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.strokeRect(12, sy - 58, 198, 114);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 9.5px "IBM Plex Mono", monospace';
    ctx.fillText(`SUNDIAL (${info.localHour.toFixed(1)}h · φ=${this.params.latDeg.toFixed(0)}°)`, 20, sy - 44);

    ctx.strokeStyle = 'rgba(148,163,184,0.35)';
    ctx.beginPath();
    ctx.arc(sx, sy + 6, sr, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#64748b';
    ctx.font = '600 9px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('N', sx, sy - sr + 16);
    ctx.fillText('S', sx, sy + sr + 12);
    ctx.fillText('E', sx + sr + 8, sy + 9);
    ctx.fillText('W', sx - sr - 8, sy + 9);

    if (info.altDeg > 1) {
      const shadLen = Math.min(sr - 4, Math.max(6, 22 / Math.tan((info.altDeg * Math.PI) / 180)));
      const shadAz = info.azRad + Math.PI;
      drawArrow2D(ctx, sx, sy + 6, sx + Math.sin(shadAz) * shadLen, sy + 6 - Math.cos(shadAz) * shadLen, '#fbbf24', 3.0);
    } else {
      ctx.fillStyle = '#64748b';
      ctx.fillText('Nighttime', sx, sy + 10);
    }
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(sx, sy + 6, 3.5, 0, Math.PI * 2);
    ctx.fill();

    this.hud.endFrame();
  },

  getTelemetry() {
    const info = this._evalSolarAndLunar();
    return {
      metrics: [
        { label: 'Lunar Phase', value: info.phaseName, color: 'text-sky-400' },
        { label: 'Solar Altitude α', value: info.altDeg > 0 ? `${info.altDeg.toFixed(1)}°` : 'Below Horizon', color: 'text-amber-400' },
        { label: 'Solar Declination δ', value: `${info.declDeg >= 0 ? '+' : ''}${info.declDeg.toFixed(1)}°`, color: 'text-emerald-400' },
        { label: 'Calendar Day', value: `Day ${Math.floor(info.day)} / 365`, color: 'text-violet-400' },
      ],
      charts: [
        {
          title: 'Solar Altitude α(day)',
          xLabel: 'Day',
          height: 155,
          series: [{ label: 'Altitude (°)', color: '#FBBF24', data: this.altHistory, lineWidth: 2 }],
        },
      ],
    };
  },

  dispose() {
    this.hud?.dispose();
  },
};
