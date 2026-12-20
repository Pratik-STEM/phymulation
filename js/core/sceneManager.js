import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export class SceneManager {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {HTMLElement} container
   * @param {HTMLCanvasElement} gizmoCanvas
   */
  constructor(canvas, container, gizmoCanvas) {
    this.canvas = canvas;
    this.container = container;
    this.gizmoCanvas = gizmoCanvas;

    // Defer WebGLRenderer & gizmoRenderer creation until the first simulation opens
    // so the Home gallery runs with only a single WebGL context for zero startup stall.
    this._initialized = false;
    this.renderer = null;
    this.controls = null;
    this.gizmoRenderer = null;
    this.gizmoScene = null;
    this.gizmoCamera = null;
    this.gizmoGroup = null;
    this._resizeObserver = null;

    // Lightweight JS scene graph & camera (zero GPU allocation)
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x000000);
    this.scene.fog = new THREE.FogExp2(0x000000, 0.0075);

    // Simulation Root Group (cleared & disposed on module switch)
    this.simRoot = new THREE.Group();
    this.scene.add(this.simRoot);

    const width = Math.max(1, container?.clientWidth || 1);
    const height = Math.max(1, container?.clientHeight || 1);
    this.camera = new THREE.PerspectiveCamera(45, width / height, 0.05, 500);
    this.camera.position.set(10, 7.5, 11);

    this._setupLighting();

    // Smooth camera preset transition state
    this._camTransition = null;
    this._raycaster = new THREE.Raycaster();
    this._clickHandler = null;
    this._highlightRestore = [];
  }

  ensureInitialized() {
    if (this._initialized) return;
    this._initialized = true;

    // Main Renderer
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setClearColor(0x000000, 1);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.maxDistance = 120;
    this.controls.minDistance = 1.2;
    this.controls.autoRotate = false;
    this.controls.autoRotateSpeed = 1.2;

    this._setupGizmo();
    this._bindCanvasClick();

    // Responsive ResizeObserver
    this._resizeObserver = new ResizeObserver(() => this.resize());
    this._resizeObserver.observe(this.container);
    this.resize();
  }

  _setupLighting() {
    const hemi = new THREE.HemisphereLight(0xcbd5e1, 0x0f172a, 0.75);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.8);
    keyLight.position.set(12, 18, 14);
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.9);
    rimLight.position.set(-14, 8, -12);
    this.scene.add(rimLight);

    const warmFill = new THREE.DirectionalLight(0xf59e0b, 0.35);
    warmFill.position.set(8, -6, -10);
    this.scene.add(warmFill);
  }

  _setupGizmo() {
    if (!this.gizmoCanvas) return;
    this.gizmoRenderer = new THREE.WebGLRenderer({
      canvas: this.gizmoCanvas,
      antialias: true,
      alpha: true,
    });
    this.gizmoRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.gizmoRenderer.setSize(78, 78, false);
    this.gizmoRenderer.setClearColor(0x000000, 0);

    this.gizmoScene = new THREE.Scene();
    this.gizmoCamera = new THREE.PerspectiveCamera(40, 1, 0.1, 20);
    this.gizmoCamera.position.set(0, 0, 4.4);

    const makeAxis = (dir, colorHex, label) => {
      const group = new THREE.Group();
      const len = 1.05;
      const mat = new THREE.MeshBasicMaterial({ color: colorHex });
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, len, 8), mat);
      shaft.position.copy(dir).multiplyScalar(len * 0.5);
      shaft.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      group.add(shaft);

      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), mat);
      tip.position.copy(dir).multiplyScalar(len + 0.08);
      group.add(tip);

      // Sprite label
      const c = document.createElement('canvas');
      c.width = 64;
      c.height = 64;
      const ctx = c.getContext('2d');
      ctx.font = 'bold 38px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = `#${colorHex.toString(16).padStart(6, '0')}`;
      ctx.fillText(label, 32, 32);
      const spriteMat = new THREE.SpriteMaterial({
        map: new THREE.CanvasTexture(c),
        transparent: true,
        depthTest: false,
      });
      const sprite = new THREE.Sprite(spriteMat);
      sprite.scale.set(0.58, 0.58, 1);
      sprite.position.copy(dir).multiplyScalar(len + 0.44);
      group.add(sprite);

      return group;
    };

    this.gizmoGroup = new THREE.Group();
    this.gizmoGroup.add(makeAxis(new THREE.Vector3(1, 0, 0), 0xf87171, 'X'));
    this.gizmoGroup.add(makeAxis(new THREE.Vector3(0, 1, 0), 0x4ade80, 'Y'));
    this.gizmoGroup.add(makeAxis(new THREE.Vector3(0, 0, 1), 0x38bdf8, 'Z'));

    const originDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0x94a3b8 })
    );
    this.gizmoGroup.add(originDot);
    this.gizmoScene.add(this.gizmoGroup);
  }

  resize() {
    if (!this._initialized || !this.renderer) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  setCanvasClickHandler(handler) {
    this._clickHandler = handler;
  }

  _bindCanvasClick() {
    let downX = 0;
    let downY = 0;
    this.canvas.addEventListener('pointerdown', (e) => {
      downX = e.clientX;
      downY = e.clientY;
    });
    this.canvas.addEventListener('pointerup', (e) => {
      if (e.button !== 0 || !this._clickHandler) return;
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 5) return; // Ignore OrbitControls drag

      const rect = this.canvas.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      this._raycaster.setFromCamera(ndc, this.camera);
      this._clickHandler(this._raycaster, ndc, e);
    });
  }

  setAutoOrbit(enabled) {
    if (!this.controls) return;
    this.controls.autoRotate = Boolean(enabled);
  }

  /**
   * Toggle visibility of geometric math landmarks (vector arrows, grids, dashed guides, reference axes).
   */
  setMathOverlaysVisible(enabled) {
    if (!this.simRoot) return;
    const show = Boolean(enabled);

    this.simRoot.traverse((obj) => {
      if (obj === this.simRoot) return;
      const isTwoPartArrow =
        obj.isGroup &&
        obj.children?.length === 2 &&
        obj.children[0]?.geometry?.type === 'CylinderGeometry' &&
        obj.children[1]?.geometry?.type === 'ConeGeometry';
      const isLandmark =
        Boolean(obj.userData?.isMathOverlay) ||
        Boolean(obj.isGridHelper) ||
        obj.type === 'ArrowHelper' ||
        isTwoPartArrow ||
        Boolean(obj.material?.isLineDashedMaterial);

      if (!isLandmark) return;

      if (!show) {
        if (obj.userData._overlayOrigVisible === undefined) {
          obj.userData._overlayOrigVisible = obj.visible;
        }
        obj.visible = false;
      } else if (obj.userData._overlayOrigVisible !== undefined) {
        obj.visible = obj.userData._overlayOrigVisible;
        delete obj.userData._overlayOrigVisible;
      }
    });
  }

  /**
   * Smoothly transition camera to a preset { pos: [x,y,z], target: [x,y,z] }.
   */
  applyCameraPreset(preset, immediate = false) {
    if (!preset) return;
    if (!this.controls) return;
    const targetPos = new THREE.Vector3(...preset.pos);
    const targetLook = new THREE.Vector3(...(preset.target || [0, 0, 0]));

    if (immediate) {
      this.camera.position.copy(targetPos);
      this.controls.target.copy(targetLook);
      this.controls.update();
      this._camTransition = null;
      return;
    }

    this._camTransition = {
      startPos: this.camera.position.clone(),
      startTarget: this.controls.target.clone(),
      endPos: targetPos,
      endTarget: targetLook,
      progress: 0,
    };
  }

  render(frameDt = 0.016) {
    if (!this._initialized || !this.renderer || !this.controls) return;
    if (this._camTransition) {
      this._camTransition.progress = Math.min(1, this._camTransition.progress + frameDt * 4.5);
      const t = 1 - Math.pow(1 - this._camTransition.progress, 3);
      this.camera.position.lerpVectors(this._camTransition.startPos, this._camTransition.endPos, t);
      this.controls.target.lerpVectors(this._camTransition.startTarget, this._camTransition.endTarget, t);
      if (this._camTransition.progress >= 1) {
        this._camTransition = null;
      }
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);

    if (this.gizmoRenderer && this.gizmoGroup) {
      // Sync gizmo orientation with inverse camera rotation
      this.gizmoGroup.quaternion.copy(this.camera.quaternion).invert();
      this.gizmoRenderer.render(this.gizmoScene, this.gizmoCamera);
    }
  }

  clearHighlight() {
    for (const rec of this._highlightRestore) {
      const mat = rec.mat;
      if ('emissiveIntensity' in rec && mat.emissiveIntensity !== undefined) {
        mat.emissiveIntensity = rec.emissiveIntensity;
      }
      if (rec.emissive && mat.emissive) {
        mat.emissive.copy(rec.emissive);
      }
      if ('opacity' in rec && mat.opacity !== undefined) {
        mat.opacity = rec.opacity;
      }
    }
    this._highlightRestore.length = 0;
  }

  /**
   * Temporarily emphasizes matching 3D scene objects (vectors, lines, points, meshes)
   * when the user hovers over an equation term or legend entry.
   */
  highlightObjectsByRole(role = 'all') {
    this.clearHighlight();
    if (!this.simRoot) return;

    const seenMats = new Set();
    const saveMat = (mat) => {
      if (!mat || seenMats.has(mat)) return null;
      seenMats.add(mat);
      const rec = { mat };
      if (mat.emissiveIntensity !== undefined) rec.emissiveIntensity = mat.emissiveIntensity;
      if (mat.emissive) rec.emissive = mat.emissive.clone();
      if (mat.opacity !== undefined) rec.opacity = mat.opacity;
      this._highlightRestore.push(rec);
      return mat;
    };

    this.simRoot.traverse((obj) => {
      if (!obj.visible || obj.isGridHelper) return;
      const mat = obj.material;
      if (!mat || mat.visible === false) return;

      const isLine = Boolean(obj.isLine);
      const isPts = Boolean(obj.isPoints || obj.isInstancedMesh);
      const isMesh = Boolean(obj.isMesh && !obj.isInstancedMesh);
      const looksLikeArrowPart =
        isMesh &&
        (obj.geometry?.type === 'ConeGeometry' ||
          (obj.geometry?.type === 'CylinderGeometry' && obj.parent?.children?.length === 2));

      let match = false;
      if (role === 'vectors') match = looksLikeArrowPart || isLine;
      else if (role === 'lines') match = isLine;
      else if (role === 'points') match = isPts;
      else if (role === 'meshes') match = isMesh && !looksLikeArrowPart;
      else match = !obj.isGridHelper;

      if (!match) return;

      const m = saveMat(mat);
      if (!m) return;
      if (m.opacity !== undefined && m.transparent) {
        m.opacity = Math.min(1, Math.max(0.88, m.opacity * 1.45));
      }
      if (m.emissive && m.emissiveIntensity !== undefined) {
        if (m.emissive.getHex() === 0x000000) {
          m.emissive.setHex(0x38bdf8);
          m.emissiveIntensity = 0.65;
        } else {
          m.emissiveIntensity = Math.max(1.35, m.emissiveIntensity * 1.8);
        }
      }
    });
  }

  dispose() {
    this.clearHighlight();
    this._resizeObserver?.disconnect();
    this.controls?.dispose();
    this.renderer?.dispose();
    if (this.gizmoRenderer) this.gizmoRenderer.dispose();
  }
}
