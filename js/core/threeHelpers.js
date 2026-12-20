import * as THREE from 'three';

/**
 * Generates a soft radial glow texture on an offscreen canvas.
 * @param {string} innerColor
 * @param {string} outerColor
 * @param {number} size
 */
export function createGlowTexture(innerColor = 'rgba(255,255,255,1)', outerColor = 'rgba(56,189,248,0)', size = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.25, innerColor);
  grad.addColorStop(0.55, outerColor.replace(/[\d.]+\)$/, '0.35)'));
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Physically-motivated spectral wavelength (380nm - 750nm) to RGB [0..1, 0..1, 0..1].
 * Based on Dan Bruton's spectral color approximation with gamma correction.
 * @param {number} wavelengthNm
 * @returns {{ r: number, g: number, b: number, hex: number, css: string }}
 */
export function wavelengthToRGB(wavelengthNm) {
  const w = Math.max(380, Math.min(750, wavelengthNm));
  let r = 0, g = 0, b = 0;

  if (w >= 380 && w < 440) {
    r = -(w - 440) / (440 - 380);
    g = 0;
    b = 1;
  } else if (w >= 440 && w < 490) {
    r = 0;
    g = (w - 440) / (490 - 440);
    b = 1;
  } else if (w >= 490 && w < 510) {
    r = 0;
    g = 1;
    b = -(w - 510) / (510 - 490);
  } else if (w >= 510 && w < 580) {
    r = (w - 510) / (580 - 510);
    g = 1;
    b = 0;
  } else if (w >= 580 && w < 645) {
    r = 1;
    g = -(w - 645) / (645 - 580);
    b = 0;
  } else if (w >= 645 && w <= 750) {
    r = 1;
    g = 0;
    b = 0;
  }

  // Intensity falloff near vision limits
  let factor = 1.0;
  if (w >= 380 && w < 420) {
    factor = 0.3 + 0.7 * (w - 380) / (420 - 380);
  } else if (w > 700 && w <= 750) {
    factor = 0.3 + 0.7 * (750 - w) / (750 - 700);
  }

  const gamma = 0.8;
  const R = r > 0 ? Math.pow(r * factor, gamma) : 0;
  const G = g > 0 ? Math.pow(g * factor, gamma) : 0;
  const B = b > 0 ? Math.pow(b * factor, gamma) : 0;

  const color = new THREE.Color(R, G, B);
  return {
    r: R,
    g: G,
    b: B,
    hex: color.getHex(),
    css: `rgb(${Math.round(R * 255)}, ${Math.round(G * 255)}, ${Math.round(B * 255)})`,
  };
}

/**
 * Smooth, glowing 3D Vector Arrow with zero per-frame geometry allocation.
 */
export class VectorArrow3D {
  /**
   * @param {number} colorHex
   * @param {{ shaftRadius?: number, headRadius?: number, headLength?: number, emissiveIntensity?: number }} opts
   */
  constructor(colorHex = 0x38bdf8, opts = {}) {
    this.group = new THREE.Group();
    this.group.userData.isMathOverlay = true;
    const shaftRadius = opts.shaftRadius ?? 0.045;
    const headRadius = opts.headRadius ?? 0.13;
    this.headLength = opts.headLength ?? 0.34;

    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: opts.emissiveIntensity ?? 0.65,
      roughness: 0.3,
      metalness: 0.1,
    });

    // Unit cylinder along +Y from 0 to 1
    const shaftGeo = new THREE.CylinderGeometry(shaftRadius, shaftRadius, 1, 12);
    shaftGeo.translate(0, 0.5, 0);
    this.shaft = new THREE.Mesh(shaftGeo, mat);

    // Cone along +Y from 0 to headLength
    const headGeo = new THREE.ConeGeometry(headRadius, this.headLength, 14);
    headGeo.translate(0, this.headLength * 0.5, 0);
    this.head = new THREE.Mesh(headGeo, mat);

    this.group.add(this.shaft);
    this.group.add(this.head);

    this._dir = new THREE.Vector3();
    this._up = new THREE.Vector3(0, 1, 0);
    this._quat = new THREE.Quaternion();
  }

  /**
   * Update arrow position and vector direction/length.
   * @param {THREE.Vector3} origin
   * @param {THREE.Vector3} vec
   * @param {number} scale
   * @param {number} maxLen
   */
  setVector(origin, vec, scale = 1.0, maxLen = 6.0) {
    const rawLen = vec.length() * scale;
    if (rawLen < 1e-4) {
      this.group.visible = false;
      return;
    }
    this.group.visible = true;
    const len = Math.min(rawLen, maxLen);
    this._dir.copy(vec).normalize();

    this.group.position.copy(origin);
    this._quat.setFromUnitVectors(this._up, this._dir);
    this.group.quaternion.copy(this._quat);

    const headLen = Math.min(this.headLength, len * 0.45);
    const shaftLen = Math.max(0.001, len - headLen);

    this.shaft.scale.set(1, shaftLen, 1);
    this.head.position.set(0, shaftLen, 0);
    this.head.scale.set(1, headLen / this.headLength, 1);
  }

  setVisible(v) {
    this.group.visible = v;
  }
}

/**
 * High-performance fading 3D Trail using pre-allocated BufferGeometry.
 */
export class Trail3D {
  /**
   * @param {number} maxPoints
   * @param {number} colorHex
   * @param {number} opacity
   */
  constructor(maxPoints = 400, colorHex = 0x38bdf8, opacity = 0.92) {
    this.maxPoints = maxPoints;
    this.positions = new Float32Array(maxPoints * 3);
    this.colors = new Float32Array(maxPoints * 3);
    this.points = [];
    this.scalars = [];
    this.baseColor = new THREE.Color(colorHex);
    this._tmpColor = new THREE.Color();

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geometry.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));
    this.geometry.setDrawRange(0, 0);

    this.material = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.line = new THREE.Line(this.geometry, this.material);
    this.line.frustumCulled = false;
  }

  setColor(colorHex) {
    this.baseColor.setHex(colorHex);
  }

  push(x, y, z, scalarNorm = null) {
    if (this.points.length > 0) {
      const last = this.points[this.points.length - 1];
      const dx = x - last[0];
      const dy = y - last[1];
      const dz = z - last[2];
      if (dx * dx + dy * dy + dz * dz < 1e-6) return;
    }

    this.points.push([x, y, z]);
    this.scalars.push(scalarNorm !== null && Number.isFinite(scalarNorm) ? Math.max(0, Math.min(1, scalarNorm)) : null);
    if (this.points.length > this.maxPoints) {
      this.points.shift();
      this.scalars.shift();
    }
    this._syncBuffers();
  }

  clear() {
    this.points.length = 0;
    this.scalars.length = 0;
    this.geometry.setDrawRange(0, 0);
  }

  _syncBuffers() {
    const count = this.points.length;
    const baseR = this.baseColor.r;
    const baseG = this.baseColor.g;
    const baseB = this.baseColor.b;

    for (let i = 0; i < count; i++) {
      const p = this.points[i];
      const idx = i * 3;
      this.positions[idx] = p[0];
      this.positions[idx + 1] = p[1];
      this.positions[idx + 2] = p[2];

      const ageT = count > 1 ? i / (count - 1) : 1;
      const fade = 0.04 + 0.96 * Math.pow(ageT, 2.2);
      const tipBoost = Math.pow(ageT, 6) * 0.42;

      const q = this.scalars[i];
      let r = baseR;
      let g = baseG;
      let b = baseB;
      if (q !== null && q !== undefined) {
        // Cool sapphire (0.62) -> cyan -> amber -> rose-hot (0.02)
        this._tmpColor.setHSL(0.62 - 0.58 * q, 0.9, 0.56);
        r = this._tmpColor.r;
        g = this._tmpColor.g;
        b = this._tmpColor.b;
      }

      this.colors[idx] = Math.min(1, r * fade + tipBoost);
      this.colors[idx + 1] = Math.min(1, g * fade + tipBoost);
      this.colors[idx + 2] = Math.min(1, b * fade + tipBoost);
    }

    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.color.needsUpdate = true;
    this.geometry.setDrawRange(0, count);
  }
}

/**
 * Creates a subtle scientific coordinate reference grid on the XZ plane.
 */
export function createStudioGrid(size = 24, divisions = 24) {
  const grid = new THREE.GridHelper(size, divisions, 0x27272a, 0x141418);
  grid.userData.isMathOverlay = true;
  grid.material.transparent = true;
  grid.material.opacity = 0.6;
  grid.position.y = -0.002;
  return grid;
}

/**
 * Recursively disposes geometries, materials, and textures in a Three.js subtree.
 * Prevents GPU memory leaks when switching simulations.
 * @param {THREE.Object3D} root
 */
export function disposeObject3D(root) {
  if (!root) return;
  root.traverse((obj) => {
    if (obj.geometry) {
      obj.geometry.dispose();
    }
    if (obj.material) {
      const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of materials) {
        if (!mat) continue;
        for (const key of Object.keys(mat)) {
          const val = mat[key];
          if (val && typeof val === 'object' && val.isTexture) {
            val.dispose();
          }
        }
        mat.dispose();
      }
    }
  });
}

/**
 * Shared Retina-sharp Canvas2D viewport overlay helper for 2D physics labs and 3D corner HUD insets.
 * Automatically ignores DOM calls in non-DOM test harnesses and removes its element on dispose().
 */
export class ViewportCanvas2D {
  constructor(opts = {}) {
    this.interactive = opts.interactive !== false;
    this.pointerEvents = opts.pointerEvents !== undefined ? opts.pointerEvents : this.interactive;
    this.className = opts.className || 'absolute inset-0 w-full h-full block z-[2]';
    this.canvas = null;
    this.ctx = null;
    this.width = 900;
    this.height = 560;
    this.dpr = 1;
    this._onResize = null;
    this._handlers = [];

    if (opts.disabled || typeof document === 'undefined') return;
    const container = document.getElementById('viewport-container');
    if (!container) return;

    const canvas = document.createElement('canvas');
    canvas.className = this.className;
    if (!this.pointerEvents) canvas.style.pointerEvents = 'none';
    container.appendChild(canvas);
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');

    this._syncSize();
    if (typeof ResizeObserver !== 'undefined') {
      this._ro = new ResizeObserver(() => this._syncSize());
      this._ro.observe(container);
    }
    this._onResize = () => this._syncSize();
    window.addEventListener('resize', this._onResize);
  }

  _syncSize() {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(240, Math.round(rect.width || 900));
    const h = Math.max(180, Math.round(rect.height || 560));
    const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);
    if (this.width !== w || this.height !== h || this.dpr !== dpr || this.canvas.width !== Math.round(w * dpr)) {
      this.width = w;
      this.height = h;
      this.dpr = dpr;
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
    }
  }

  beginFrame(bgColor = '#03050a') {
    if (!this.ctx) return null;
    this._syncSize();
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    if (bgColor) {
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, this.width, this.height);
    } else {
      ctx.clearRect(0, 0, this.width, this.height);
    }
    return ctx;
  }

  endFrame() {
    if (this.ctx) this.ctx.restore();
  }

  on(evt, fn) {
    if (!this.canvas) return;
    this.canvas.addEventListener(evt, fn);
    this._handlers.push([evt, fn]);
  }

  localPos(e) {
    if (!this.canvas) return { x: 0, y: 0 };
    const r = this.canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  dispose() {
    if (this._ro) this._ro.disconnect();
    if (this._onResize && typeof window !== 'undefined') {
      window.removeEventListener('resize', this._onResize);
    }
    if (this.canvas) {
      for (const [evt, fn] of this._handlers) {
        this.canvas.removeEventListener(evt, fn);
      }
      this.canvas.remove();
      this.canvas = null;
      this.ctx = null;
    }
    this._handlers = [];
  }
}

export function drawArrow2D(ctx, x1, y1, x2, y2, color = '#38bdf8', width = 2.4, label = '') {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 3) return;
  const ang = Math.atan2(dy, dx);
  const head = Math.min(11, Math.max(6, len * 0.25));

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - head * Math.cos(ang - 0.42), y2 - head * Math.sin(ang - 0.42));
  ctx.lineTo(x2 - head * Math.cos(ang + 0.42), y2 - head * Math.sin(ang + 0.42));
  ctx.closePath();
  ctx.fill();

  if (label) {
    ctx.font = '600 11px "IBM Plex Mono", monospace';
    ctx.textBaseline = 'bottom';
    ctx.textAlign = dx >= 0 ? 'left' : 'right';
    ctx.fillText(label, x2 + (dx >= 0 ? 5 : -5), y2 - 4);
  }
  ctx.restore();
}

