/**
 * Ambient Particle Physics Collider & Cursor Lorentz Magnetic Field Motion Graphics
 * - Charged particles (e⁻, e⁺, μ⁻, π⁺, K⁻, W±, f) experience an exact energy-conserving
 *   Lorentz force rotation v' = R(q·Bz·dt)·v around the cursor's local Gaussian B-field.
 * - Neutral particles (γ, Z⁰, π⁰) have q = 0 and fly straight through the field.
 * - Colliding particles trigger fusion/fission shockwaves and curved/boson daughter sprays.
 */

const SPECIES = [
  { id: 'electron', sym: 'e⁻', role: 'fermion', color: '56, 189, 248', q: -1.55, curve: 0.16, neutral: false, r: 2.1 },
  { id: 'positron', sym: 'e⁺', role: 'fermion', color: '244, 63, 94', q: 1.55, curve: -0.16, neutral: false, r: 2.1 },
  { id: 'muon', sym: 'μ⁻', role: 'fermion', color: '79, 126, 247', q: -0.82, curve: 0.09, neutral: false, r: 2.6 },
  { id: 'pion', sym: 'π⁺', role: 'meson', color: '45, 212, 191', q: 0.72, curve: -0.08, neutral: false, r: 2.7 },
  { id: 'pion0', sym: 'π⁰', role: 'meson', color: '52, 211, 153', q: 0.0, curve: 0.0, neutral: true, r: 2.4 },
  { id: 'kaon', sym: 'K⁻', role: 'meson', color: '16, 185, 129', q: -0.58, curve: 0.07, neutral: false, r: 2.8 },
  { id: 'photon', sym: 'γ', role: 'boson', color: '251, 191, 36', q: 0.0, curve: 0.0, neutral: true, boson: true, r: 2.2 },
  { id: 'wboson', sym: 'W±', role: 'boson', color: '245, 158, 11', q: 0.52, curve: -0.05, neutral: false, boson: true, r: 2.8 },
  { id: 'zboson', sym: 'Z⁰', role: 'boson', color: '250, 204, 21', q: 0.0, curve: 0.0, neutral: true, boson: true, r: 2.8 },
  { id: 'fermion', sym: 'f', role: 'fermion', color: '167, 139, 250', q: 1.05, curve: 0.11, neutral: false, r: 2.4 },
];

function resolveReactionProducts(a, b) {
  const pair = `${a.id}+${b.id}`;
  const rev = `${b.id}+${a.id}`;
  const match = (k1, k2) => pair === `${k1}+${k2}` || rev === `${k1}+${k2}`;

  if (match('electron', 'positron')) return Math.random() < 0.55 ? ['photon', 'photon'] : ['muon', 'fermion', 'zboson'];
  if (match('photon', 'photon')) return ['electron', 'positron'];
  if (match('electron', 'photon') || match('positron', 'photon')) return [a.id === 'photon' ? b.id : a.id, 'photon'];
  if (match('muon', 'positron') || match('muon', 'electron')) return ['electron', 'zboson', 'fermion'];
  if (match('pion', 'pion0') || match('pion', 'pion')) return ['muon', 'photon', 'pion0'];
  if (match('pion0', 'photon') || match('pion0', 'zboson')) return ['photon', 'photon'];
  if (match('kaon', 'pion') || match('kaon', 'pion0')) return ['pion', 'pion0', 'photon'];
  if (a.role === 'meson' || b.role === 'meson') return ['pion', 'muon', 'photon'];
  if (a.role === 'boson' || b.role === 'boson') return ['electron', 'positron', 'photon'];
  return ['muon', 'pion', 'photon'];
}

function getSpecies(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

export function initAmbientMotion() {
  const prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const canvas = document.getElementById('ambient-bg-canvas');
  const homeView = document.getElementById('home-gallery-view');
  if (!canvas || !homeView) return null;

  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  let width = window.innerWidth || 1280;
  let height = window.innerHeight || 720;
  let dpr = 1;
  let rafId = null;
  let active = true;

  const cursor = { x: width * 0.5, y: height * 0.4, inside: false, strength: 0 };
  const B_FIELD_RADIUS = 165;
  const B_FIELD_MAX = 9.5;

  const MAX_SHOCKWAVES = 12;
  const MAX_SPARKS = 130;
  const PARTICLE_COUNT = 28;

  const shockwaves = [];
  const sparks = [];
  const particles = [];

  const spawnParticle = (i) => {
    const sp = SPECIES[i % SPECIES.length];
    const angle = ((i * 2.399963) % (Math.PI * 2)) + (Math.random() - 0.5) * 0.45;
    const speed = sp.boson ? 155 + Math.random() * 110 : 100 + Math.random() * 125;
    return {
      ...sp,
      x: Math.random() * width,
      y: Math.random() * height,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      cooldown: 0,
      trail: [],
    };
  };

  // Pre-rendered radial glow sprites (eliminates 28 createRadialGradient calls per frame)
  const haloSprites = new Map();
  const getHaloSprite = (color, r) => {
    const key = `${color}|${r}`;
    let sprite = haloSprites.get(key);
    if (sprite) return sprite;
    const radius = r * 4.2;
    const size = Math.max(8, Math.ceil(radius * 2) + 2);
    const off = document.createElement('canvas');
    off.width = size;
    off.height = size;
    const octx = off.getContext('2d');
    const c = size * 0.5;
    const grad = octx.createRadialGradient(c, c, 0, c, c, radius);
    grad.addColorStop(0, `rgba(${color}, 0.30)`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    octx.fillStyle = grad;
    octx.beginPath();
    octx.arc(c, c, radius, 0, Math.PI * 2);
    octx.fill();
    sprite = { canvas: off, half: c };
    haloSprites.set(key, sprite);
    return sprite;
  };

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = canvas.clientWidth || window.innerWidth;
    height = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
  };

  resize();
  window.addEventListener('resize', resize, { passive: true });

  window.addEventListener(
    'mousemove',
    (e) => {
      cursor.x = e.clientX;
      cursor.y = e.clientY;
      cursor.inside = true;
    },
    { passive: true },
  );
  window.addEventListener('mouseleave', () => {
    cursor.inside = false;
  });

  // Click interaction: trigger collision blast on clicked particle(s) + Lorentz/radial impulse
  window.addEventListener(
    'pointerdown',
    (e) => {
      if (!active || prefersReduced) return;
      // Skip interactive controls/cards so UI clicks aren't treated as collider hits if inside a button/input
      const interactive = e.target?.closest?.('button, a, input, select, #hero-sandbox-wrap, .sim-card, #clips-vault-modal');
      if (interactive) return;

      const cx = e.clientX;
      const cy = e.clientY;
      let hitParticle = null;
      let bestD2 = 58 * 58;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const dx = p.x - cx;
        const dy = p.y - cy;
        const d2 = dx * dx + dy * dy;
        if (d2 < bestD2) {
          bestD2 = d2;
          hitParticle = p;
        }
        // Apply tangential/radial electromagnetic kick to nearby charged particles
        if (d2 < 240 * 240 && d2 > 1) {
          const d = Math.sqrt(d2);
          const falloff = 1 - d / 240;
          const nx = dx / d;
          const ny = dy / d;
          if (!p.neutral && p.q !== 0) {
            // Tangential cyclotron swirl + slight outward push proportional to q
            const swirl = p.q * 155 * falloff;
            p.vx += -ny * swirl + nx * 70 * falloff;
            p.vy += nx * swirl + ny * 70 * falloff;
            // Clamp speed to keep tracks smooth
            const spd = Math.hypot(p.vx, p.vy);
            if (spd > 320) {
              p.vx = (p.vx / spd) * 320;
              p.vy = (p.vy / spd) * 320;
            }
          }
        }
      }

      if (hitParticle) {
        const partner = SPECIES[(particles.indexOf(hitParticle) + 1) % SPECIES.length];
        triggerReactionBlast(hitParticle.x, hitParticle.y, hitParticle, partner);
        hitParticle.cooldown = 0.45;
      } else {
        const spA = SPECIES[Math.floor(Math.random() * SPECIES.length)];
        const spB = SPECIES[Math.floor(Math.random() * SPECIES.length)];
        triggerReactionBlast(cx, cy, spA, spB);
      }
      timeSinceBlast = 0;
    },
    { passive: true },
  );

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    particles.push(spawnParticle(i));
  }

  const triggerReactionBlast = (x, y, spA, spB) => {
    const products = resolveReactionProducts(spA, spB);

    if (shockwaves.length < MAX_SHOCKWAVES) {
      shockwaves.push({
        x,
        y,
        r: 2,
        maxR: 46 + Math.random() * 38,
        life: 0,
        duration: 0.65 + Math.random() * 0.25,
        color: spA.color,
        colorB: spB.color,
      });
    }

    const count = 8 + Math.floor(Math.random() * 4);
    const baseAngle = Math.random() * Math.PI * 2;
    for (let k = 0; k < count; k++) {
      if (sparks.length >= MAX_SPARKS) sparks.shift();
      const prodSp = getSpecies(products[k % products.length]);
      const a = baseAngle + (k / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const spd = (prodSp.boson ? 175 : 120) + Math.random() * 175;
      sparks.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        q: prodSp.q,
        spin: prodSp.neutral ? 0 : prodSp.curve * (4.5 + Math.random() * 4),
        boson: Boolean(prodSp.boson),
        life: 0,
        maxLife: 0.55 + Math.random() * 0.42,
        size: prodSp.r * 0.58,
        color: prodSp.color,
        trail: [{ x, y }],
      });
    }
  };

  if (prefersReduced) {
    triggerReactionBlast(width * 0.72, height * 0.34, SPECIES[0], SPECIES[1]);
    triggerReactionBlast(width * 0.28, height * 0.68, SPECIES[2], SPECIES[3]);
  }

  let lastTime = performance.now();
  let timeSinceBlast = 0;

  const rotateVel = (obj, angle) => {
    if (angle === 0) return;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const nvx = obj.vx * cosA - obj.vy * sinA;
    const nvy = obj.vx * sinA + obj.vy * cosA;
    obj.vx = nvx;
    obj.vy = nvy;
  };

  const stepPhysics = (dt) => {
    timeSinceBlast += dt;
    const targetStrength = cursor.inside ? 1 : 0;
    cursor.strength += (targetStrength - cursor.strength) * Math.min(1, dt * 8);

    const r2Inv = 1 / (B_FIELD_RADIUS * B_FIELD_RADIUS);

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (p.cooldown > 0) p.cooldown = Math.max(0, p.cooldown - dt);

      // Ambient drift curvature + cursor Lorentz magnetic field (neutral particles stay straight)
      if (!p.neutral && p.q !== 0) {
        let dTheta = p.curve * dt;
        if (cursor.strength > 0.02) {
          const dx = p.x - cursor.x;
          const dy = p.y - cursor.y;
          const r2 = dx * dx + dy * dy;
          if (r2 < B_FIELD_RADIUS * B_FIELD_RADIUS * 2.2) {
            const bz = B_FIELD_MAX * cursor.strength * Math.exp(-r2 * r2Inv);
            dTheta += p.q * bz * dt;
          }
        }
        rotateVel(p, dTheta);
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      let wrapped = false;
      const margin = 42;
      if (p.x < -margin) { p.x = width + margin; wrapped = true; }
      else if (p.x > width + margin) { p.x = -margin; wrapped = true; }
      if (p.y < -margin) { p.y = height + margin; wrapped = true; }
      else if (p.y > height + margin) { p.y = -margin; wrapped = true; }

      if (wrapped) {
        p.trail.length = 0;
      } else {
        p.trail.push({ x: p.x, y: p.y });
        if (p.trail.length > 18) p.trail.shift();
      }
    }

    for (let i = 0; i < particles.length; i++) {
      const a = particles[i];
      if (a.cooldown > 0) continue;

      for (let j = i + 1; j < particles.length; j++) {
        const b = particles[j];
        if (b.cooldown > 0) continue;

        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const hitDist = a.r + b.r + 12;
        const d2 = dx * dx + dy * dy;

        if (d2 < hitDist * hitDist && d2 > 0.01) {
          const d = Math.sqrt(d2);
          const nx = dx / d;
          const ny = dy / d;

          const dvx = a.vx - b.vx;
          const dvy = a.vy - b.vy;
          const relN = dvx * nx + dvy * ny;
          if (relN > 0) {
            a.vx -= relN * nx;
            a.vy -= relN * ny;
            b.vx += relN * nx;
            b.vy += relN * ny;
          }

          const overlap = (hitDist - d) * 0.5;
          a.x -= nx * overlap;
          a.y -= ny * overlap;
          b.x += nx * overlap;
          b.y += ny * overlap;
          a.cooldown = 0.75;
          b.cooldown = 0.75;

          triggerReactionBlast((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, a, b);
          timeSinceBlast = 0;
          break;
        }
      }
    }

    if (timeSinceBlast > 1.8 && particles.length >= 2) {
      const idx = Math.floor(Math.random() * particles.length);
      const a = particles[idx];
      const b = particles[(idx + 3) % particles.length];
      triggerReactionBlast(a.x, a.y, a, b);
      timeSinceBlast = 0;
    }

    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.life += dt;
      if (sw.life >= sw.duration) {
        shockwaves.splice(i, 1);
      } else {
        const u = sw.life / sw.duration;
        sw.r = 3 + sw.maxR * (1 - Math.pow(1 - u, 2.2));
      }
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const sp = sparks[i];
      sp.life += dt;
      if (sp.life >= sp.maxLife) {
        sparks.splice(i, 1);
        continue;
      }
      if (sp.q !== 0) {
        let dTheta = sp.spin * dt;
        if (cursor.strength > 0.02) {
          const dx = sp.x - cursor.x;
          const dy = sp.y - cursor.y;
          const r2 = dx * dx + dy * dy;
          if (r2 < B_FIELD_RADIUS * B_FIELD_RADIUS * 2.0) {
            dTheta += sp.q * B_FIELD_MAX * cursor.strength * Math.exp(-r2 * r2Inv) * dt;
          }
        }
        rotateVel(sp, dTheta);
        sp.vx *= 0.985;
        sp.vy *= 0.985;
      } else {
        sp.vx *= 0.992;
        sp.vy *= 0.992;
      }
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.trail.push({ x: sp.x, y: sp.y });
      if (sp.trail.length > 10) sp.trail.shift();
    }
  };

  const renderFrame = (now) => {
    rafId = null;
    if (!active) return;

    const dt = Math.min(0.04, Math.max(0.004, (now - lastTime) / 1000));
    lastTime = now;

    if (!prefersReduced) {
      stepPhysics(dt);
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    ctx.font = '500 9.5px "IBM Plex Mono", monospace';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (p.trail.length > 1) {
        if (p.boson) {
          ctx.save();
          ctx.setLineDash([4, 3]);
          ctx.strokeStyle = `rgba(${p.color}, 0.25)`;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(p.trail[0].x, p.trail[0].y);
          for (let k = 1; k < p.trail.length; k++) {
            ctx.lineTo(p.trail[k].x, p.trail[k].y);
          }
          ctx.stroke();
          ctx.restore();
        } else {
          // Batch trail into 3 smooth tapered bands (~6x fewer Canvas2D stroke calls per frame)
          const len = p.trail.length;
          const b1 = Math.max(1, Math.floor(len * 0.35));
          const b2 = Math.max(b1, Math.floor(len * 0.7));
          const bands = [
            { start: 1, end: b1, alpha: 0.08, lw: p.r * 0.3 },
            { start: b1, end: b2, alpha: 0.16, lw: p.r * 0.55 },
            { start: b2, end: len, alpha: 0.25, lw: p.r * 0.82 },
          ];
          for (let bi = 0; bi < bands.length; bi++) {
            const bd = bands[bi];
            if (bd.end <= bd.start) continue;
            ctx.strokeStyle = `rgba(${p.color}, ${bd.alpha})`;
            ctx.lineWidth = bd.lw;
            ctx.beginPath();
            ctx.moveTo(p.trail[bd.start - 1].x, p.trail[bd.start - 1].y);
            for (let k = bd.start; k < bd.end; k++) {
              ctx.lineTo(p.trail[k].x, p.trail[k].y);
            }
            ctx.stroke();
          }
        }
      }

      const halo = getHaloSprite(p.color, p.r);
      ctx.drawImage(halo.canvas, p.x - halo.half, p.y - halo.half);

      ctx.fillStyle = `rgba(${p.color}, 0.62)`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(${p.color}, 0.44)`;
      ctx.fillText(p.sym, p.x + p.r + 4, p.y);
    }

    for (let i = 0; i < shockwaves.length; i++) {
      const sw = shockwaves[i];
      const u = sw.life / sw.duration;
      const fade = (1 - u) * (1 - u);

      if (u < 0.35) {
        const fAlpha = (1 - u / 0.35) * 0.28;
        const flashGrad = ctx.createRadialGradient(sw.x, sw.y, 0, sw.x, sw.y, 26);
        flashGrad.addColorStop(0, `rgba(255, 255, 255, ${fAlpha.toFixed(3)})`);
        flashGrad.addColorStop(0.45, `rgba(${sw.color}, ${(fAlpha * 0.7).toFixed(3)})`);
        flashGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = flashGrad;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, 26, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = `rgba(${sw.color}, ${(fade * 0.35).toFixed(3)})`;
      ctx.lineWidth = 1.5 * (1 - u * 0.5);
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();

      if (sw.r > 10) {
        ctx.strokeStyle = `rgba(${sw.colorB}, ${(fade * 0.22).toFixed(3)})`;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r * 0.65, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    for (let i = 0; i < sparks.length; i++) {
      const sp = sparks[i];
      const fade = 1 - sp.life / sp.maxLife;
      if (sp.trail.length > 1) {
        ctx.save();
        if (sp.boson) ctx.setLineDash([3, 3]);
        ctx.strokeStyle = `rgba(${sp.color}, ${(fade * 0.34).toFixed(3)})`;
        ctx.lineWidth = sp.size;
        ctx.beginPath();
        ctx.moveTo(sp.trail[0].x, sp.trail[0].y);
        for (let k = 1; k < sp.trail.length; k++) {
          ctx.lineTo(sp.trail[k].x, sp.trail[k].y);
        }
        ctx.stroke();
        ctx.restore();
      }

      ctx.fillStyle = `rgba(${sp.color}, ${(fade * 0.62).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.size * 1.1, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    if (!prefersReduced && active) {
      rafId = requestAnimationFrame(renderFrame);
    }
  };

  if (prefersReduced) {
    renderFrame(performance.now());
  } else {
    rafId = requestAnimationFrame(renderFrame);
  }

  return {
    setActive(isActive) {
      const next = Boolean(isActive);
      if (next === active) return;
      active = next;
      if (active && !prefersReduced && !rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(renderFrame);
      } else if (!active && rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    },
  };
}
