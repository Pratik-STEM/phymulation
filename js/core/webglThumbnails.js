import * as THREE from 'three';
import { disposeObject3D } from './threeHelpers.js';

const THUMB_WIDTH = 640;
const THUMB_HEIGHT = 360;

const CANVAS2D_ONLY_IDS = new Set([
  'class8-forces-friction',
  'class8-pressure-winds',
  'class8-matter-particles',
  'class8-light-optics',
  'class8-density-floatation',
  'class8-sound-lab',
  'class8-electrostatics',
  'class9-motion-graphs',
  'class9-forces-momentum',
  'class9-work-energy-machines',
  'class9-sound-waves',
  'class9-atomic-models',
  'class9-measurements-pendulum',
  'class9-buoyancy-archimedes',
  'class9-thermal-expansion',
  'class10-light-optics',
  'class10-eye-dispersion',
  'class10-dc-circuits',
  'class10-calorimetry',
  'class10-radioactivity',
  'class11-measurements',
  'class11-kinematics-plane',
  'class11-laws-of-motion',
  'class11-work-energy-collisions',
  'class11-elasticity-solids',
  'class11-fluids-extended',
  'class11-thermal-properties',
  'class11-thermodynamics',
  'class11-kinetic-theory',
  'class11-oscillations-shm',
  'class11-waves-acoustics',
  'class12-potential-capacitance',
  'class12-current-electricity',
  'class12-magnetism-matter',
  'class12-ac-circuits',
  'class12-ray-optics',
  'class12-wave-optics',
  'class12-photoelectric',
  'class12-atoms-spectra',
  'class12-nuclei',
  'class12-semiconductors',
  'jee-constraint-mechanics',
  'jee-rigid-body-advanced',
  'jee-shm-gravity-advanced',
  'jee-fluids-solids-advanced',
  'jee-thermo-advanced',
  'jee-waves-doppler-advanced',
  'jee-electrostatics-advanced',
  'jee-transient-circuits',
  'jee-emf-magnetism-advanced',
  'jee-optics-advanced',
  'jee-modern-physics-advanced',
  'jee-main-electronics-labs',
]);

// Tailored evolution profiles so every dynamic physics simulation advances to its
// complete, recognizable state (full attractors, full orbits, full helix, full vortices)
// while keeping close-up framing centered on the subject.
const WARMUP_PROFILES = {
  'classical-mechanics': { steps: 380, dt: 0.016, zoom: 0.72 },
  'classical-rigid-body-top': { steps: 420, dt: 0.016, zoom: 0.70 },
  'classical-central-force': { steps: 270, dt: 0.018, zoom: 0.76 },
  'classical-three-body-lagrange': { steps: 460, dt: 0.018, zoom: 0.76 },
  'classical-variational-brachistochrone': { steps: 75, dt: 0.016, zoom: 0.74 },
  'classical-coriolis-foucault': { steps: 600, dt: 0.02, zoom: 0.74 },
  'classical-hamiltonian-liouville': { steps: 340, dt: 0.018, zoom: 0.74 },
  'classical-coupled-oscillators': { steps: 180, dt: 0.016, zoom: 0.72 },
  'fluid-bernoulli-venturi': { steps: 220, dt: 0.018, zoom: 0.72 },
  'fluid-karman-vortex': { steps: 240, dt: 0.02, zoom: 0.72 },
  'fluid-magnus-potential': { steps: 200, dt: 0.018, zoom: 0.74 },
  'fluid-shallow-water': { steps: 180, dt: 0.018, zoom: 0.72 },
  'fluid-hydrostatics-torricelli': { steps: 90, dt: 0.016, zoom: 0.74 },
  'fluid-viscous-poiseuille': { steps: 180, dt: 0.016, zoom: 0.72 },
  'electrodynamics-lorentz': { steps: 240, dt: 0.016, zoom: 0.72 },
  'quantum-hydrogen-orbitals': { steps: 45, dt: 0.016, zoom: 0.70 },
  'optics-double-slit': { steps: 160, dt: 0.018, zoom: 0.72 },
  'thermo-ideal-gas': { steps: 150, dt: 0.016, zoom: 0.74 },
  'relativity-spacetime-geodesics': { steps: 650, dt: 0.02, zoom: 0.74 },
  'math-fourier-harmonics': { steps: 260, dt: 0.016, zoom: 0.72 },
  'math-complex-conformal': { steps: 90, dt: 0.016, zoom: 0.74 },
  'math-vector-calculus': { steps: 220, dt: 0.016, zoom: 0.72 },
  'math-special-functions': { steps: 90, dt: 0.016, zoom: 0.70 },
  'math-dynamical-eigensystems': { steps: 950, dt: 0.025, zoom: 0.68 },
  'classical-newton-collisions': { steps: 110, dt: 0.016, zoom: 0.72 },
  'optics-lenses-mirrors': { steps: 10, dt: 0.016, zoom: 0.74 },
  'optics-standing-waves-doppler': { steps: 65, dt: 0.016, zoom: 0.74 },
  'electrodynamics-fields-induction': { steps: 95, dt: 0.016, zoom: 0.74 },
  'class8-electromagnet-heating': { steps: 90, dt: 0.016, zoom: 0.74 },
  'class8-sky-astronomy': { steps: 120, dt: 0.016, zoom: 0.74 },
  'class10-magnetic-effects': { steps: 90, dt: 0.016, zoom: 0.74 },
  'class11-rotational-motion': { steps: 90, dt: 0.016, zoom: 0.74 },
  'class11-gravitation': { steps: 240, dt: 0.016, zoom: 0.76 },
  'class12-electrostatics-gauss': { steps: 60, dt: 0.016, zoom: 0.74 },
  'class12-magnetism-lorentz': { steps: 220, dt: 0.016, zoom: 0.74 },
  'class12-induction-lenz': { steps: 90, dt: 0.016, zoom: 0.74 },
  'class12-em-waves': { steps: 90, dt: 0.016, zoom: 0.74 },
};

class WebGLThumbnailStudio {
  constructor() {
    this._cache = new Map();
    this._queue = [];
    this._running = false;
    this._paused = false;
    this._rafId = null;
    this._timerId = null;
    this._idleId = null;
    this._initialDelayDone = false;

    this._hoverState = null;
    this._hoverRafId = null;

    this._renderer = null;
    this._scene = null;
    this._simRoot = null;
    this._camera = null;
  }

  _cancelScheduledWork() {
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    if (this._timerId) {
      clearTimeout(this._timerId);
      this._timerId = null;
    }
    if (this._idleId && typeof cancelIdleCallback === 'function') {
      cancelIdleCallback(this._idleId);
      this._idleId = null;
    }
  }

  _scheduleNext(delayMs = 110) {
    this._cancelScheduledWork();
    if (this._paused || this._hoverState || this._queue.length === 0) {
      this._running = false;
      return;
    }
    this._running = true;
    const wait = this._initialDelayDone ? delayMs : 950;
    this._timerId = setTimeout(() => {
      this._timerId = null;
      this._initialDelayDone = true;
      if (this._paused || this._hoverState || this._queue.length === 0) {
        this._running = false;
        return;
      }
      if (typeof requestIdleCallback === 'function') {
        this._idleId = requestIdleCallback(
          () => {
            this._idleId = null;
            this._processNext();
          },
          { timeout: 1000 },
        );
      } else {
        this._rafId = requestAnimationFrame(() => this._processNext());
      }
    }, wait);
  }

  getCached(simId) {
    return this._cache.get(simId) || null;
  }

  setPaused(paused) {
    this._paused = Boolean(paused);
    if (this._paused) {
      this.stopHoverPreview();
      this._cancelScheduledWork();
      this._running = false;
    }
  }

  clearQueue() {
    this.stopHoverPreview();
    this._queue = [];
    this._cancelScheduledWork();
    this._running = false;
  }

  /**
   * Queue (mod, imgEl) pairs to receive real 3D WebGL snapshots during browser idle windows
   * so startup motion graphics stay locked at 60 FPS from frame 1.
   */
  enqueue(entries) {
    this.stopHoverPreview();
    const visible = [];
    const offscreen = [];
    const foldY = (window.innerHeight || 900) + 320;
    for (const entry of entries) {
      if (CANVAS2D_ONLY_IDS.has(entry.mod.id)) continue;
      const cached = this._cache.get(entry.mod.id);
      if (cached) {
        this._applyToImage(entry.img, cached);
      } else {
        const rect = entry.img?.getBoundingClientRect?.();
        if (rect && rect.top <= foldY && rect.bottom >= -120) {
          visible.push(entry);
        } else {
          offscreen.push(entry);
        }
      }
    }
    this._queue = [...visible, ...offscreen];

    if (!this._paused && !this._hoverState && this._queue.length > 0 && !this._running) {
      this._scheduleNext(110);
    }
  }

  /**
   * Streams live 3D animated frames directly onto a hovered card's canvas.
   */
  startHoverPreview(mod, targetCanvas, targetImg) {
    if (this._paused || !mod || !targetCanvas || CANVAS2D_ONLY_IDS.has(mod.id)) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (this._hoverState?.mod?.id === mod.id && this._hoverState?.canvas === targetCanvas) return;

    this.stopHoverPreview();
    if (!this._ensureRenderer()) return;

    // Pause snapshot queue cleanly while hovering
    this._cancelScheduledWork();
    this._running = false;

    const profile = WARMUP_PROFILES[mod.id] || { steps: 140, dt: 0.016, zoom: 0.74 };
    const params = {};
    for (const p of mod.parameters || []) {
      params[p.key] = p.default;
    }

    let cameraPreset = mod.cameraDefaults?.iso || { pos: [10, 7.5, 11], target: [0, 0.6, 0] };
    const context = {
      params,
      isThumbnail: true,
      applyCameraPreset: (preset) => {
        if (preset?.pos && preset?.target) cameraPreset = preset;
      },
    };

    try {
      mod.init(this._simRoot, context);
      for (let i = 0; i < profile.steps; i++) {
        mod.step(profile.dt, params);
      }
      const framing = this._computeSubjectFraming(this._simRoot, cameraPreset, profile);
      const offset = framing.pos.clone().sub(framing.target);

      const ctx2d = targetCanvas.getContext('2d');
      if (!ctx2d) {
        this._cleanupActiveScene(mod);
        return;
      }

      if (targetCanvas.width !== THUMB_WIDTH || targetCanvas.height !== THUMB_HEIGHT) {
        targetCanvas.width = THUMB_WIDTH;
        targetCanvas.height = THUMB_HEIGHT;
      }

      this._hoverState = {
        mod,
        params,
        canvas: targetCanvas,
        ctx2d,
        img: targetImg,
        target: framing.target,
        baseOffset: offset,
        startedAt: performance.now(),
        lastTick: performance.now(),
      };

      if (targetImg) {
        targetImg.classList.add('opacity-0');
        targetImg.classList.remove('opacity-100');
      }

      const tick = (now) => {
        if (!this._hoverState || this._paused || !this._hoverState.canvas.isConnected) {
          this.stopHoverPreview();
          return;
        }
        const st = this._hoverState;
        const dt = Math.min(0.033, Math.max(0.008, (now - st.lastTick) / 1000));
        st.lastTick = now;

        try {
          st.mod.step(dt, st.params);
          const elapsed = (now - st.startedAt) / 1000;
          const yaw = Math.sin(elapsed * 0.7) * 0.24;
          const cosY = Math.cos(yaw);
          const sinY = Math.sin(yaw);
          const ox = st.baseOffset.x * cosY - st.baseOffset.z * sinY;
          const oz = st.baseOffset.x * sinY + st.baseOffset.z * cosY;

          this._camera.position.set(
            st.target.x + ox,
            st.target.y + st.baseOffset.y,
            st.target.z + oz,
          );
          this._camera.lookAt(st.target);
          this._camera.updateMatrixWorld();

          this._renderer.render(this._scene, this._camera);
          st.ctx2d.drawImage(this._renderer.domElement, 0, 0, st.canvas.width, st.canvas.height);
        } catch {
          this.stopHoverPreview();
          return;
        }

        this._hoverRafId = requestAnimationFrame(tick);
      };

      this._hoverRafId = requestAnimationFrame(tick);
    } catch {
      this._cleanupActiveScene(mod);
      this._hoverState = null;
    }
  }

  stopHoverPreview() {
    if (this._hoverRafId) {
      cancelAnimationFrame(this._hoverRafId);
      this._hoverRafId = null;
    }
    if (this._hoverState) {
      const { mod, img } = this._hoverState;
      if (img && img.isConnected) {
        if (!this._cache.has(mod.id) && this._renderer) {
          try {
            const url = this._renderer.domElement.toDataURL('image/jpeg', 0.91);
            this._cache.set(mod.id, url);
            img.src = url;
          } catch {
            // Ignore capture error
          }
        }
        if (this._cache.has(mod.id)) {
          img.classList.remove('opacity-0');
          img.classList.add('opacity-100');
        }
      }
      this._cleanupActiveScene(mod);
      this._hoverState = null;
    }

    if (!this._paused && this._queue.length > 0 && !this._running) {
      this._scheduleNext(110);
    }
  }

  _cleanupActiveScene(mod) {
    try {
      mod?.dispose?.();
    } catch {
      // Ignore cleanup noise
    }
    if (this._simRoot) {
      disposeObject3D(this._simRoot);
      this._simRoot.clear();
    }
  }

  _ensureRenderer() {
    if (this._renderer) return true;
    try {
      const offscreenCanvas = document.createElement('canvas');
      offscreenCanvas.width = THUMB_WIDTH;
      offscreenCanvas.height = THUMB_HEIGHT;

      this._renderer = new THREE.WebGLRenderer({
        canvas: offscreenCanvas,
        antialias: true,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      });
      this._renderer.setPixelRatio(1);
      this._renderer.setSize(THUMB_WIDTH, THUMB_HEIGHT, false);
      this._renderer.setClearColor(0x05070c, 1);
      this._renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this._renderer.toneMappingExposure = 1.24;

      this._scene = new THREE.Scene();
      this._scene.background = new THREE.Color(0x05070c);
      this._scene.fog = new THREE.FogExp2(0x05070c, 0.0055);

      const hemi = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 0.9);
      this._scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xffffff, 1.95);
      keyLight.position.set(12, 18, 14);
      this._scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.15);
      rimLight.position.set(-14, 8, -12);
      this._scene.add(rimLight);

      const warmFill = new THREE.DirectionalLight(0xf59e0b, 0.45);
      warmFill.position.set(8, -6, -10);
      this._scene.add(warmFill);

      // Subtle distant starfield for depth
      const starGeo = new THREE.BufferGeometry();
      const count = 180;
      const positions = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        const theta = ((i * 137.508) % 360) * (Math.PI / 180);
        const phi = Math.acos(1 - 2 * ((i * 0.6180339887) % 1));
        const r = 42 + (i % 17) * 2.4;
        positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = r * Math.cos(phi);
        positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      }
      starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const starMat = new THREE.PointsMaterial({
        color: 0x94a3b8,
        size: 0.16,
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
      });
      this._scene.add(new THREE.Points(starGeo, starMat));

      this._simRoot = new THREE.Group();
      this._scene.add(this._simRoot);

      this._camera = new THREE.PerspectiveCamera(42, THUMB_WIDTH / THUMB_HEIGHT, 0.05, 450);
      return true;
    } catch (err) {
      console.warn('WebGL thumbnail renderer unavailable, keeping 2D previews:', err);
      this._renderer = null;
      return false;
    }
  }

  _processNext() {
    this._rafId = null;
    if (this._paused || this._hoverState || this._queue.length === 0) {
      this._running = false;
      return;
    }

    if (!this._ensureRenderer()) {
      this._queue = [];
      this._running = false;
      return;
    }

    const { mod, img } = this._queue.shift();
    let dataUrl = this._cache.get(mod.id);

    if (!dataUrl) {
      dataUrl = this._captureModuleSnapshot(mod);
      if (dataUrl) {
        this._cache.set(mod.id, dataUrl);
      }
    }

    if (dataUrl && img && img.isConnected) {
      this._applyToImage(img, dataUrl);
    }

    if (!this._paused && !this._hoverState && this._queue.length > 0) {
      this._scheduleNext(110);
    } else {
      this._running = false;
    }
  }

  /**
   * Centers the camera target squarely on the visible simulation subject's bounding box
   * while preserving the close-up isometric distance scale.
   */
  _computeSubjectFraming(root, cameraPreset, profile) {
    root.updateMatrixWorld(true);
    const box = new THREE.Box3();
    const tmpBox = new THREE.Box3();
    const v = new THREE.Vector3();
    const m = new THREE.Matrix4();

    root.traverse((obj) => {
      if (!obj.visible || obj.isGridHelper) return;
      if (obj.material && obj.material.visible === false) return;

      if (obj.isInstancedMesh && obj.count > 0) {
        const limit = Math.min(obj.count, 4000);
        for (let i = 0; i < limit; i++) {
          obj.getMatrixAt(i, m);
          v.setFromMatrixPosition(m).applyMatrix4(obj.matrixWorld);
          if (Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z)) {
            box.expandByPoint(v);
          }
        }
        return;
      }

      if ((obj.isLine || obj.isPoints) && obj.geometry?.attributes?.position) {
        const posAttr = obj.geometry.attributes.position;
        const drawCount =
          obj.geometry.drawRange && Number.isFinite(obj.geometry.drawRange.count)
            ? Math.min(obj.geometry.drawRange.count, posAttr.count)
            : posAttr.count;
        if (drawCount <= 0) return;
        const stride = Math.max(1, Math.floor(drawCount / 600));
        for (let i = 0; i < drawCount; i += stride) {
          v.fromBufferAttribute(posAttr, i).applyMatrix4(obj.matrixWorld);
          if (Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z)) {
            box.expandByPoint(v);
          }
        }
        return;
      }

      if (obj.isMesh && obj.geometry) {
        if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
        if (obj.geometry.boundingBox) {
          tmpBox.copy(obj.geometry.boundingBox).applyMatrix4(obj.matrixWorld);
          const sz = tmpBox.getSize(v);
          if (sz.y < 0.05 && Math.max(sz.x, sz.z) > 18) return;
          box.union(tmpBox);
        }
      }
    });

    const fallbackTarget = new THREE.Vector3(...(cameraPreset.target || [0, 0, 0]));
    const fallbackPos = new THREE.Vector3(...(cameraPreset.pos || [10, 7.5, 11]));

    const viewDir = fallbackPos.clone().sub(fallbackTarget);
    if (viewDir.lengthSq() < 1e-6) viewDir.set(1, 0.7, 1);
    viewDir.normalize();

    const center = box.isEmpty() ? fallbackTarget.clone() : box.getCenter(new THREE.Vector3());
    const baseDist = Math.max(4.0, fallbackPos.distanceTo(fallbackTarget) * (profile.zoom || 0.74));

    return {
      target: center,
      pos: center.clone().addScaledVector(viewDir, baseDist),
    };
  }

  _captureModuleSnapshot(mod) {
    const profile = WARMUP_PROFILES[mod.id] || { steps: 140, dt: 0.016, zoom: 0.74 };
    const params = {};
    for (const p of mod.parameters || []) {
      params[p.key] = p.default;
    }

    let cameraPreset = mod.cameraDefaults?.iso || { pos: [10, 7.5, 11], target: [0, 0.6, 0] };

    const context = {
      params,
      isThumbnail: true,
      applyCameraPreset: (preset) => {
        if (preset?.pos && preset?.target) {
          cameraPreset = preset;
        }
      },
    };

    try {
      mod.init(this._simRoot, context);

      for (let i = 0; i < profile.steps; i++) {
        mod.step(profile.dt, params);
      }

      const framing = this._computeSubjectFraming(this._simRoot, cameraPreset, profile);
      this._camera.position.copy(framing.pos);
      this._camera.lookAt(framing.target);
      this._camera.updateMatrixWorld();

      this._renderer.render(this._scene, this._camera);
      return this._renderer.domElement.toDataURL('image/jpeg', 0.91);
    } catch (err) {
      console.warn(`WebGL thumbnail snapshot skipped for ${mod.id}:`, err);
      return null;
    } finally {
      this._cleanupActiveScene(mod);
    }
  }

  _applyToImage(img, dataUrl) {
    if (!img || !dataUrl) return;
    img.src = dataUrl;
    img.classList.remove('opacity-0');
    img.classList.add('opacity-100');
  }
}

export const webglThumbnailStudio = new WebGLThumbnailStudio();
