import * as THREE from 'three';
import { createStudioGrid } from '../core/threeHelpers.js';

export const opticsLensesMirrorsModule = {
  id: 'optics-lenses-mirrors',
  title: 'Thin Lenses, Mirrors & Snell Refraction',
  category: 'Optics & Waves',
  tags: ['High School', 'AP Physics', 'Geometric Optics', 'Snell'],
  integratorLabel: 'Gaussian Ray Tracing + Snell',
  description:
    'Interactive 3D optical bench tracing principal light rays through converging/diverging thin lenses, concave spherical mirrors, and a glass refractive block exhibiting Snell’s Law and Total Internal Reflection.',
  physicalIntuition:
    'A thin lens bends parallel rays through its focal point F; moving an object closer than F flips an inverted real image into an upright magnified virtual image. In refraction, light crossing into lower-index medium bends away from the normal until reaching the critical angle θ_c.',
  derivationSummary:
    'Evaluates thin-lens / spherical-mirror Gaussian imaging 1/d_o + 1/d_i = 1/f with magnification M = −d_i/d_o, and exact Snell interface deflection n₁ sinθ₁ = n₂ sinθ₂.',
  equations: [
    {
      name: 'Thin-Lens & Mirror Imaging Equation',
      latex: String.raw`\frac{1}{d_o} + \frac{1}{d_i} = \frac{1}{f}, \qquad M = -\frac{d_i}{d_o} = \frac{h_i}{h_o}`,
      legend: [
        { symbol: 'd_o, d_i', meaning: 'Object distance & image distance from vertex', units: 'm' },
        { symbol: 'f', meaning: 'Focal length (+ converging, − diverging)', units: 'm' },
        { symbol: 'M', meaning: 'Lateral magnification (< 0 inverted, > 0 upright)', units: '—' },
      ],
    },
    {
      name: "Snell's Law & Critical Angle",
      latex: String.raw`n_1 \sin\theta_1 = n_2 \sin\theta_2, \qquad \theta_c = \arcsin\left(\frac{n_2}{n_1}\right)`,
      legend: [
        { symbol: 'n_1, n_2', meaning: 'Refractive indices across optical interface', units: '—' },
        { symbol: String.raw`\theta_c`, meaning: 'Total internal reflection threshold (n₁ > n₂)', units: 'deg' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Optical Element',
      type: 'select',
      default: 'converging',
      options: [
        { value: 'converging', label: 'Converging Convex Lens (f > 0)' },
        { value: 'diverging', label: 'Diverging Concave Lens (f < 0)' },
        { value: 'mirror', label: 'Concave Spherical Mirror' },
        { value: 'snell', label: "Glass Block Snell's Law & TIR" },
      ],
    },
    { key: 'objectDist', label: 'Object Distance d₀', type: 'range', default: 4.6, min: 1.0, max: 7.5, step: 0.1, unit: 'm' },
    { key: 'focalMag', label: 'Focal Length |f|', type: 'range', default: 2.2, min: 1.0, max: 4.5, step: 0.1, unit: 'm' },
    { key: 'objectHeight', label: 'Object Height h₀', type: 'range', default: 1.4, min: 0.5, max: 2.2, step: 0.1, unit: 'm' },
    { key: 'incidentDeg', label: 'Incident Angle θ₁', type: 'range', default: 36, min: 2, max: 78, step: 1, unit: '°', group: 'snell' },
    { key: 'glassN', label: 'Refractive Index n₂', type: 'range', default: 1.52, min: 1.0, max: 2.42, step: 0.02, unit: '', group: 'snell' },
  ],
  presets: [
    { name: 'Real Inverted Camera (d₀ > 2f)', values: { mode: 'converging', objectDist: 5.5, focalMag: 2.0, objectHeight: 1.4 } },
    { name: 'Magnifying Glass (Virtual d₀ < f)', values: { mode: 'converging', objectDist: 1.3, focalMag: 2.4, objectHeight: 1.2 } },
    { name: 'Diverging Lens Virtual', values: { mode: 'diverging', objectDist: 4.2, focalMag: 2.2, objectHeight: 1.5 } },
    { name: 'Diamond TIR (n=2.42, 42°)', values: { mode: 'snell', glassN: 2.42, incidentDeg: 42 } },
  ],
  cameraDefaults: {
    iso: { pos: [3.2, 4.6, 10.5], target: [0, 0.8, 0] },
    top: { pos: [0, 14, 0.01], target: [0, 0, 0] },
    front: { pos: [0, 1.5, 11.5], target: [0, 0.8, 0] },
    side: { pos: [12, 2, 0], target: [0, 0.8, 0] },
  },

  init(simRoot, context) {
    this.simRoot = simRoot;
    this.params = context.params;
    this.simTime = 0;

    this.grid = createStudioGrid(22, 22);
    simRoot.add(this.grid);

    // Optical Axis line
    const axisGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-9, 0, 0), new THREE.Vector3(9, 0, 0)]);
    this.axisLine = new THREE.Line(axisGeo, new THREE.LineBasicMaterial({ color: 0x475569 }));
    this.axisLine.userData.isMathOverlay = true;
    simRoot.add(this.axisLine);

    // Focal point F1, F2 landmark spheres
    const fGeo = new THREE.SphereGeometry(0.11, 16, 12);
    const fMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });
    this.focalL = new THREE.Mesh(fGeo, fMat);
    this.focalR = new THREE.Mesh(fGeo, fMat);
    this.focalL.userData.isMathOverlay = true;
    this.focalR.userData.isMathOverlay = true;
    simRoot.add(this.focalL, this.focalR);

    // Lenses & Mirror & Snell glass block
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.34,
      roughness: 0.08,
      metalness: 0.05,
      transmission: 0.3,
    });
    this.convexLens = new THREE.Mesh(new THREE.SphereGeometry(2.4, 32, 24), glassMat);
    this.convexLens.scale.set(0.14, 1.0, 1.0);
    this.concaveLens = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.32, 32, 1, false), glassMat);
    this.concaveLens.rotation.z = Math.PI / 2;
    this.mirrorDisk = new THREE.Mesh(
      new THREE.CylinderGeometry(2.3, 2.3, 0.14, 32),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.92, roughness: 0.12 }),
    );
    this.mirrorDisk.rotation.z = Math.PI / 2;
    this.snellBlock = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.6, 3.2), glassMat);
    this.snellBlock.position.set(2.1, 0.5, 0);
    simRoot.add(this.convexLens, this.concaveLens, this.mirrorDisk, this.snellBlock);

    // Object and Image Arrows (simple glowing shaft + cone)
    const makePostArrow = (hex) => {
      const grp = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.45 });
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 12), mat);
      shaft.position.y = 0.5;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.36, 14), mat);
      tip.position.y = 1.15;
      grp.add(shaft, tip);
      return grp;
    };
    this.objArrow = makePostArrow(0xf59e0b);
    this.imgArrow = makePostArrow(0x38bdf8);
    simRoot.add(this.objArrow, this.imgArrow);

    // Pre-allocated ray lines (3 solid principal rays + 3 virtual extension dashed rays)
    this.rayLines = [];
    const rayCols = [0xf43f5e, 0xfbbf24, 0x38bdf8];
    for (let i = 0; i < 3; i++) {
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]),
        new THREE.LineBasicMaterial({ color: rayCols[i], transparent: true, opacity: 0.95 }),
      );
      simRoot.add(line);
      this.rayLines.push(line);
    }
    this.virtualLines = [];
    for (let i = 0; i < 3; i++) {
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
        new THREE.LineDashedMaterial({ color: rayCols[i], dashSize: 0.22, gapSize: 0.14, transparent: true, opacity: 0.65 }),
      );
      line.userData.isMathOverlay = true;
      simRoot.add(line);
      this.virtualLines.push(line);
    }

    this._syncVisuals();
  },

  reset() {
    this.simTime = 0;
    this._syncVisuals();
  },

  perturb() {
    const p = this.params;
    if (p.mode === 'snell') {
      p.incidentDeg = Math.min(76, Math.max(8, p.incidentDeg + (Math.random() > 0.5 ? 7 : -7)));
    } else {
      p.objectDist = Number(Math.max(1.1, Math.min(7.2, p.objectDist + (Math.random() - 0.5) * 1.4)).toFixed(1));
    }
    this._syncVisuals();
  },

  step(dt) {
    this.simTime += Math.min(dt, 0.05);
  },

  _computeOptics() {
    const p = this.params;
    if (p.mode === 'snell') {
      const th1 = (p.incidentDeg * Math.PI) / 180;
      const sinTh2 = (1.0 / p.glassN) * Math.sin(th1);
      const th2 = Math.asin(Math.min(1, sinTh2));
      const critGlassToAir = (Math.asin(Math.min(1, 1.0 / p.glassN)) * 180) / Math.PI;
      // Check internal reflection at back/top exit face (90 - th2)
      const backInc = Math.PI * 0.5 - th2;
      const backSin = p.glassN * Math.sin(backInc);
      const tir = backSin > 1.0;
      return { isSnell: true, th1, th2, critDeg: critGlassToAir, tir };
    }

    const f = p.mode === 'diverging' ? -p.focalMag : p.focalMag;
    const doVal = p.objectDist;
    const denom = 1 / f - 1 / doVal;
    const di = Math.abs(denom) < 1e-4 ? 1e4 : 1 / denom;
    const M = -di / doVal;
    const hi = M * p.objectHeight;
    return { isSnell: false, f, doVal, di, M, hi, isVirtual: di < 0 };
  },

  _setRay3(line, pts) {
    const arr = line.geometry.attributes.position.array;
    for (let i = 0; i < pts.length; i++) {
      arr[i * 3] = pts[i].x;
      arr[i * 3 + 1] = pts[i].y;
      arr[i * 3 + 2] = pts[i].z;
    }
    line.geometry.attributes.position.needsUpdate = true;
    line.geometry.computeLineDistances?.();
  },

  _syncVisuals() {
    const res = this._computeOptics();
    const p = this.params;

    this.convexLens.visible = p.mode === 'converging';
    this.concaveLens.visible = p.mode === 'diverging';
    this.mirrorDisk.visible = p.mode === 'mirror';
    this.snellBlock.visible = p.mode === 'snell';
    this.objArrow.visible = !res.isSnell;
    this.imgArrow.visible = !res.isSnell && Math.abs(res.di) < 30;
    this.focalL.visible = !res.isSnell;
    this.focalR.visible = !res.isSnell && p.mode !== 'mirror';

    if (res.isSnell) {
      // Trace air -> glass -> exit/TIR
      const hitY = 0.5;
      const inLen = 5.0;
      const pStart = new THREE.Vector3(-inLen * Math.cos(res.th1), hitY + inLen * Math.sin(res.th1), 0);
      const pHit = new THREE.Vector3(0, hitY, 0);
      const dxGlass = 4.2;
      const exitY = hitY - dxGlass * Math.tan(res.th2);
      const pExit = new THREE.Vector3(dxGlass, Math.max(-1.2, exitY), 0);

      this.rayLines[0].visible = true;
      this.rayLines[1].visible = true;
      this.rayLines[2].visible = false;
      this.virtualLines.forEach((v) => (v.visible = false));

      this._setRay3(this.rayLines[0], [pStart, pHit, pExit]);
      const reflOrOut = res.tir
        ? new THREE.Vector3(dxGlass - 3.5 * Math.cos(res.th2), pExit.y + 3.5 * Math.sin(res.th2), 0)
        : new THREE.Vector3(dxGlass + 4.0 * Math.cos(res.th1), pExit.y - 4.0 * Math.sin(res.th1), 0);
      this._setRay3(this.rayLines[1], [pHit, pExit, reflOrOut]);
      return;
    }

    const doX = -res.doVal;
    const ho = p.objectHeight;
    this.objArrow.position.set(doX, 0, 0);
    this.objArrow.scale.set(1, ho, 1);

    this.focalL.position.set(-Math.abs(res.f), 0, 0);
    this.focalR.position.set(Math.abs(res.f), 0, 0);

    const imgX = p.mode === 'mirror' ? -Math.max(-9, Math.min(9, res.di)) : Math.max(-9, Math.min(9, res.di));
    const hiClamped = Math.max(-4.5, Math.min(4.5, res.hi));
    this.imgArrow.position.set(imgX, 0, 0);
    this.imgArrow.scale.set(1, Math.abs(hiClamped), 1);
    this.imgArrow.rotation.z = hiClamped < 0 ? Math.PI : 0;

    const objTop = new THREE.Vector3(doX, ho, 0);
    const lensTop = new THREE.Vector3(0, ho, 0);
    const origin = new THREE.Vector3(0, 0, 0);
    const imgTop = new THREE.Vector3(imgX, hiClamped, 0);

    this.rayLines.forEach((r) => (r.visible = true));
    if (p.mode === 'mirror') {
      const fX = -Math.abs(res.f);
      const slope1 = (0 - ho) / (fX - 0);
      const end1 = res.isVirtual
        ? new THREE.Vector3(-7, ho + slope1 * -7, 0)
        : imgTop;
      this._setRay3(this.rayLines[0], [objTop, lensTop, end1]);
      this._setRay3(this.rayLines[1], [objTop, origin, res.isVirtual ? new THREE.Vector3(-7, -ho * (7 / res.doVal), 0) : imgTop]);
      this.rayLines[2].visible = false;

      this.virtualLines.forEach((v, idx) => (v.visible = res.isVirtual && idx < 2));
      if (res.isVirtual) {
        this._setRay3(this.virtualLines[0], [lensTop, imgTop]);
        this._setRay3(this.virtualLines[1], [origin, imgTop]);
      }
    } else {
      const farX = 8.5;
      if (res.isVirtual) {
        const slope1 = (imgTop.y - lensTop.y) / (imgTop.x - 0 || -0.01);
        const slope2 = ho / (-doX || 0.01);
        this._setRay3(this.rayLines[0], [objTop, lensTop, new THREE.Vector3(farX, lensTop.y + slope1 * farX, 0)]);
        this._setRay3(this.rayLines[1], [objTop, origin, new THREE.Vector3(farX, -slope2 * farX, 0)]);
        this.rayLines[2].visible = false;
        this.virtualLines[0].visible = true;
        this.virtualLines[1].visible = true;
        this.virtualLines[2].visible = false;
        this._setRay3(this.virtualLines[0], [lensTop, imgTop]);
        this._setRay3(this.virtualLines[1], [origin, imgTop]);
      } else {
        this._setRay3(this.rayLines[0], [objTop, lensTop, imgTop]);
        this._setRay3(this.rayLines[1], [objTop, origin, imgTop]);
        const lensLow = new THREE.Vector3(0, hiClamped, 0);
        this._setRay3(this.rayLines[2], [objTop, lensLow, imgTop]);
        this.virtualLines.forEach((v) => (v.visible = false));
      }
    }
  },

  getTelemetry() {
    const res = this._computeOptics();
    const p = this.params;
    if (res.isSnell) {
      const th2Deg = (res.th2 * 180) / Math.PI;
      const angles = [];
      const refrs = [];
      for (let a = 5; a <= 80; a += 5) {
        const s2 = (1.0 / p.glassN) * Math.sin((a * Math.PI) / 180);
        angles.push([a, (Math.asin(Math.min(1, s2)) * 180) / Math.PI]);
        refrs.push([a, a]);
      }
      return {
        metrics: [
          { label: 'Incident θ₁', value: `${p.incidentDeg.toFixed(0)}°`, color: 'text-rose-400' },
          { label: 'Refracted θ₂', value: `${th2Deg.toFixed(1)}°`, color: 'text-sky-400' },
          { label: 'Glass→Air θ_c', value: `${res.critDeg.toFixed(1)}°`, color: 'text-emerald-400' },
          { label: 'Exit Status', value: res.tir ? 'Total Internal Reflection' : 'Transmitted', color: res.tir ? 'text-amber-400' : 'text-sky-400' },
        ],
        charts: [
          {
            title: "Snell's Law Curve θ₂(θ₁)",
            xLabel: 'Incident θ₁ (deg)',
            height: 170,
            series: [
              { label: `n = ${p.glassN.toFixed(2)}`, color: '#38BDF8', data: angles, lineWidth: 2 },
              { label: 'θ₂ = θ₁ (n=1)', color: '#64748B', data: refrs, dashed: true, lineWidth: 1.2 },
            ],
            markers: [{ x: p.incidentDeg, y: th2Deg, color: '#F43F5E' }],
          },
        ],
      };
    }

    const curve = [];
    for (let d = 0.6; d <= 7.5; d += 0.15) {
      const den = 1 / res.f - 1 / d;
      if (Math.abs(den) > 0.08) {
        const diV = 1 / den;
        if (Math.abs(diV) < 12) curve.push([d, diV]);
      }
    }

    return {
      metrics: [
        { label: 'Image Distance d_i', value: Math.abs(res.di) > 500 ? '∞ m' : `${res.di.toFixed(2)} m`, color: 'text-sky-400' },
        { label: 'Magnification M', value: `${res.M.toFixed(2)}×`, color: 'text-amber-400' },
        { label: 'Image Type', value: res.isVirtual ? 'Virtual Upright' : 'Real Inverted', color: res.isVirtual ? 'text-violet-400' : 'text-emerald-400' },
        { label: 'Image Height h_i', value: `${res.hi.toFixed(2)} m`, color: 'text-rose-400' },
      ],
      charts: [
        {
          title: 'Image Distance d_i vs Object Distance d₀',
          xLabel: 'd₀ (m)',
          height: 170,
          series: [{ label: 'd_i(d₀)', color: '#38BDF8', data: curve, lineWidth: 1.9 }],
          markers: Math.abs(res.di) < 12 ? [{ x: p.objectDist, y: res.di, color: '#F59E0B' }] : [],
        },
      ],
    };
  },

  dispose() {},
};
