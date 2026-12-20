import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { disposeObject3D, Trail3D, createStudioGrid } from './threeHelpers.js';

const DAILY_SCENES = [
  {
    key: 'lorenz',
    title: 'Lorenz Strange Attractor',
    tag: 'Chaos · RK4',
    simId: 'math-dynamical-eigensystems',
    camPos: [8.8, 6.2, 9.6],
    target: [0, 2.0, 0],
  },
  {
    key: 'threebody',
    title: 'Three-Body Choreography',
    tag: 'Gravity · N-Body',
    simId: 'classical-three-body-lagrange',
    camPos: [0, 7.6, 9.4],
    target: [0, 0, 0],
  },
  {
    key: 'lorentz',
    title: 'Lorentz Cyclotron Helix',
    tag: 'Electrodynamics · RK4',
    simId: 'electrodynamics-lorentz',
    camPos: [8.2, 6.2, 9.4],
    target: [0, 2.4, 0],
  },
  {
    key: 'spacetime',
    title: 'Spacetime Curvature & Geodesics',
    tag: 'Relativity · Verlet',
    simId: 'relativity-spacetime-geodesics',
    camPos: [8.2, 6.8, 9.0],
    target: [0, -0.4, 0],
  },
];

export function initHeroSandbox({ onOpenSimulation } = {}) {
  const canvas = document.getElementById('hero-sandbox-canvas');
  const wrap = document.getElementById('hero-sandbox-wrap');
  const titleEl = document.getElementById('hero-sandbox-title');
  const tagEl = document.getElementById('hero-sandbox-tag');
  const openBtn = document.getElementById('hero-sandbox-open');
  const nextBtn = document.getElementById('hero-sandbox-next');

  if (!canvas || !wrap) return null;

  let renderer = null;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: true,
    });
  } catch {
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setClearColor(0x05070c, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05070c);
  scene.fog = new THREE.FogExp2(0x05070c, 0.012);

  scene.add(new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 0.9));
  const key = new THREE.DirectionalLight(0xffffff, 1.9);
  key.position.set(10, 14, 12);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x38bdf8, 1.1);
  rim.position.set(-12, 8, -10);
  scene.add(rim);

  const root = new THREE.Group();
  scene.add(root);

  const camera = new THREE.PerspectiveCamera(42, 16 / 10, 0.1, 200);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.enableZoom = false; // Keep page scrolling smooth
  controls.enablePan = false;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.75;

  // Deterministic "Simulation of the Day" (defaults to Lorenz on day index 0 offset)
  const dayIndex = Math.floor(Date.now() / 86400000);
  let activeIdx = dayIndex % DAILY_SCENES.length;
  let activeSim = null;
  let isActive = true;
  let isInViewport = true;
  let rafId = null;

  const syncRunning = () => {
    const shouldRun = isActive && isInViewport;
    if (shouldRun && !rafId) {
      last = performance.now();
      syncResize();
      rafId = requestAnimationFrame(animate);
    } else if (!shouldRun && rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  };

  const syncResize = () => {
    const w = Math.max(1, wrap.clientWidth);
    const h = Math.max(1, wrap.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };

  const ro = new ResizeObserver(syncResize);
  ro.observe(wrap);
  syncResize();

  const buildScene = (idx) => {
    disposeObject3D(root);
    root.clear();
    const spec = DAILY_SCENES[idx];
    if (titleEl) titleEl.textContent = spec.title;
    if (tagEl) tagEl.textContent = spec.tag;

    camera.position.set(...spec.camPos);
    controls.target.set(...spec.target);
    controls.update();

    const grid = createStudioGrid(16, 16);
    grid.position.y = spec.key === 'spacetime' ? -2.2 : spec.key === 'lorenz' ? -1.4 : -0.8;
    root.add(grid);

    if (spec.key === 'lorenz') {
      const sA = [1.0, 1.0, 1.0];
      const sB = [1.005, 1.0, 1.0];
      const headA = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 14), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      const headB = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 14), new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
      const trailA = new Trail3D(950, 0x38bdf8, 0.95);
      const trailB = new Trail3D(950, 0xf43f5e, 0.72);
      root.add(headA, headB, trailA.line, trailB.line);

      const stepL = (st, h) => {
        const [x, y, z] = st;
        const dx = 10 * (y - x);
        const dy = x * (28 - z) - y;
        const dz = x * y - (8 / 3) * z;
        st[0] += dx * h;
        st[1] += dy * h;
        st[2] += dz * h;
      };

      // Warm up full butterfly attractor immediately
      for (let i = 0; i < 820; i++) {
        for (let k = 0; k < 4; k++) {
          stepL(sA, 0.0045);
          stepL(sB, 0.0045);
        }
        trailA.push(sA[0] * 0.2, sA[2] * 0.16 - 1.2, sA[1] * 0.2);
        trailB.push(sB[0] * 0.2, sB[2] * 0.16 - 1.2, sB[1] * 0.2);
      }

      activeSim = {
        step(dt) {
          const sub = 4;
          const h = Math.min(dt, 0.03) * 0.75 / sub;
          for (let k = 0; k < sub; k++) {
            stepL(sA, h);
            stepL(sB, h);
          }
          headA.position.set(sA[0] * 0.2, sA[2] * 0.16 - 1.2, sA[1] * 0.2);
          headB.position.set(sB[0] * 0.2, sB[2] * 0.16 - 1.2, sB[1] * 0.2);
          trailA.push(headA.position.x, headA.position.y, headA.position.z);
          trailB.push(headB.position.x, headB.position.y, headB.position.z);
        },
      };
      return;
    }

    if (spec.key === 'threebody') {
      const L = 2.8;
      const vS = 1 / Math.sqrt(L);
      const x1 = 0.97000436 * L;
      const z1 = -0.24308753 * L;
      const vx3 = 0.93240737 * vS;
      const vz3 = 0.86473146 * vS;
      const pos = [[x1, 0, z1], [-x1, 0, -z1], [0, 0, 0]];
      const vel = [[-0.5 * vx3, 0, -0.5 * vz3], [-0.5 * vx3, 0, -0.5 * vz3], [vx3, 0, vz3]];
      const cols = [0x38bdf8, 0xf43f5e, 0xfbbf24];
      const meshes = [];
      const trails = [];
      for (let i = 0; i < 3; i++) {
        const m = new THREE.Mesh(
          new THREE.SphereGeometry(0.24, 18, 18),
          new THREE.MeshStandardMaterial({ color: cols[i], emissive: cols[i], emissiveIntensity: 0.75 }),
        );
        const tr = new Trail3D(520, cols[i], 0.9);
        root.add(m, tr.line);
        meshes.push(m);
        trails.push(tr);
      }

      const advance = (h) => {
        const acc = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
        for (let i = 0; i < 3; i++) {
          for (let j = i + 1; j < 3; j++) {
            const dx = pos[j][0] - pos[i][0];
            const dz = pos[j][2] - pos[i][2];
            const r2 = dx * dx + dz * dz + 0.01;
            const inv = 1 / (r2 * Math.sqrt(r2));
            acc[i][0] += dx * inv; acc[i][2] += dz * inv;
            acc[j][0] -= dx * inv; acc[j][2] -= dz * inv;
          }
        }
        for (let i = 0; i < 3; i++) {
          vel[i][0] += acc[i][0] * h;
          vel[i][2] += acc[i][2] * h;
          pos[i][0] += vel[i][0] * h;
          pos[i][2] += vel[i][2] * h;
        }
      };

      for (let s = 0; s < 360; s++) {
        for (let k = 0; k < 6; k++) advance(0.003);
        for (let i = 0; i < 3; i++) trails[i].push(pos[i][0], 0, pos[i][2]);
      }

      activeSim = {
        step(dt) {
          const sub = 6;
          const h = Math.min(dt, 0.03) / sub;
          for (let k = 0; k < sub; k++) advance(h);
          for (let i = 0; i < 3; i++) {
            meshes[i].position.set(pos[i][0], 0, pos[i][2]);
            trails[i].push(pos[i][0], 0, pos[i][2]);
          }
        },
      };
      return;
    }

    if (spec.key === 'lorentz') {
      const boxEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(10, 8, 10));
      const chamber = new THREE.LineSegments(boxEdges, new THREE.LineBasicMaterial({ color: 0x1e293b, transparent: true, opacity: 0.55 }));
      chamber.position.y = 2.6;
      root.add(chamber);

      const particle = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 18, 18),
        new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xf43f5e, emissiveIntensity: 0.8 }),
      );
      const trail = new Trail3D(550, 0x38bdf8, 0.95);
      root.add(particle, trail.line);

      let t = 0;
      const evalHelix = (tau) => {
        const ang = tau * 3.1;
        const r = 2.3;
        return [r * Math.cos(ang), -0.6 + ((tau * 0.85) % 6.2), r * Math.sin(ang)];
      };
      for (let i = 0; i < 240; i++) {
        t += 0.025;
        const [hx, hy, hz] = evalHelix(t);
        if (hy < -0.5) trail.clear();
        trail.push(hx, hy, hz);
      }

      activeSim = {
        step(dt) {
          const prevY = evalHelix(t)[1];
          t += Math.min(dt, 0.03) * 1.1;
          const [hx, hy, hz] = evalHelix(t);
          if (hy < prevY) trail.clear();
          particle.position.set(hx, hy, hz);
          trail.push(hx, hy, hz);
        },
      };
      return;
    }

    // Spacetime Curvature & Geodesics
    const planeGeo = new THREE.PlaneGeometry(12, 12, 36, 36);
    planeGeo.rotateX(-Math.PI / 2);
    const pPos = planeGeo.attributes.position;
    for (let i = 0; i < pPos.count; i++) {
      const x = pPos.getX(i);
      const z = pPos.getZ(i);
      const r = Math.hypot(x, z);
      pPos.setY(i, -2.4 / Math.sqrt(r * r + 0.8));
    }
    planeGeo.computeVertexNormals();
    const funnel = new THREE.Mesh(
      planeGeo,
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.25 }),
    );
    const star = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 22, 22),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 1.0 }),
    );
    star.position.y = 0.25;
    const planet = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 18, 18),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.6 }),
    );
    const orbitTrail = new Trail3D(500, 0xf43f5e, 0.9);
    root.add(funnel, star, planet, orbitTrail.line);

    let theta = 0;
    const evalOrbit = (th) => {
      const r = 3.2 / (1 + 0.38 * Math.cos(th * 0.88)); // relativistic perihelion shift
      const x = r * Math.cos(th);
      const z = r * Math.sin(th);
      const y = -2.4 / Math.sqrt(x * x + z * z + 0.8) + 0.35;
      return [x, y, z];
    };
    for (let i = 0; i < 360; i++) {
      theta += 0.045;
      const [ox, oy, oz] = evalOrbit(theta);
      orbitTrail.push(ox, oy, oz);
    }

    activeSim = {
      step(dt) {
        theta += Math.min(dt, 0.03) * 1.4;
        const [ox, oy, oz] = evalOrbit(theta);
        planet.position.set(ox, oy, oz);
        orbitTrail.push(ox, oy, oz);
      },
    };
  };

  buildScene(activeIdx);

  openBtn?.addEventListener('click', () => {
    const spec = DAILY_SCENES[activeIdx];
    if (spec?.simId) onOpenSimulation?.(spec.simId);
  });

  nextBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    activeIdx = (activeIdx + 1) % DAILY_SCENES.length;
    buildScene(activeIdx);
  });

  let last = performance.now();
  const animate = (now) => {
    rafId = null;
    if (!isActive || !isInViewport) return;
    const dt = Math.min(0.04, Math.max(0.004, (now - last) / 1000));
    last = now;

    activeSim?.step(dt);
    controls.update();
    renderer.render(scene, camera);
    rafId = requestAnimationFrame(animate);
  };

  if ('IntersectionObserver' in window) {
    const homeRoot = document.getElementById('home-gallery-view') || null;
    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        isInViewport = entry.isIntersecting;
        syncRunning();
      },
      { root: homeRoot, threshold: 0.02 },
    );
    io.observe(wrap);
  }

  rafId = requestAnimationFrame(animate);

  return {
    setActive(next) {
      const val = Boolean(next);
      if (val === isActive) return;
      isActive = val;
      syncRunning();
    },
  };
}
