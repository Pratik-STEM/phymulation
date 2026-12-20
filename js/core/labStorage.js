/**
 * Client-side persistence (localStorage, zero sign-up wall) & URL state serialization:
 * - Shareable URL query parameter encoding/decoding
 * - Lab Notebook (saved custom parameter presets + observation notes)
 * - Upcoming Modules Upvote Board + 1-line topic request submissions
 */

const NOTEBOOK_KEY = 'phymulation_lab_notebook_v1';
const UPCOMING_KEY = 'phymulation_upcoming_board_v1';

const DEFAULT_UPCOMING_MODULES = [
  {
    id: 'up-quantum-tunneling',
    title: 'Quantum Wavepacket Tunneling',
    category: 'Quantum Mechanics',
    summary: 'Gaussian ψ(x,t) hitting finite rectangular barriers with live transmission T & reflection R.',
    votes: 42,
    voted: false,
  },
  {
    id: 'up-band-structure',
    title: 'Solid-State Band Structures (Kronig–Penney)',
    category: 'Quantum Mechanics',
    summary: 'Brillouin zone dispersion E(k), effective mass, and metal vs semiconductor gaps.',
    votes: 35,
    voted: false,
  },
  {
    id: 'up-dipole-radiation',
    title: 'Electromagnetic Dipole Radiation',
    category: 'Electrodynamics',
    summary: 'Oscillating Hertzian dipole radiating 3D E & B field loops and Poynting energy flux.',
    votes: 31,
    voted: false,
  },
  {
    id: 'up-kdv-solitons',
    title: 'Nonlinear KdV Solitons',
    category: 'Fluid Mechanics',
    summary: 'Dispersion-balanced solitary waves colliding cleanly and emerging with phase shift.',
    votes: 27,
    voted: false,
  },
  {
    id: 'up-stern-gerlach',
    title: 'Stern–Gerlach Spin Quantization',
    category: 'Quantum Mechanics',
    summary: 'Sequential inhomogeneous magnetic analyzers demonstrating quantized spin-½ collapse.',
    votes: 24,
    voted: false,
  },
  {
    id: 'up-black-hole-lensing',
    title: 'Schwarzschild Light Bending & Photon Sphere',
    category: 'Relativity & Astrophysics',
    summary: 'Null geodesics grazing an event horizon with gravitational lensing and Einstein rings.',
    votes: 39,
    voted: false,
  },
];

function safeReadJson(key, fallback) {
  try {
    const raw = window.localStorage?.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function safeWriteJson(key, value) {
  try {
    window.localStorage?.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota / privacy mode restrictions
  }
}

export function buildSetupUrl(simId, params, mod, { embed = false } = {}) {
  const url = new URL(window.location.href);
  url.search = '';
  if (embed) url.searchParams.set('embed', '1');

  for (const spec of mod?.parameters || []) {
    if (!(spec.key in params)) continue;
    const val = params[spec.key];
    if (val === undefined || val === null) continue;
    // Skip untouched default values to keep shared URLs concise & readable
    if (val === spec.default) continue;
    url.searchParams.set(spec.key, String(val));
  }

  url.hash = `#sim=${encodeURIComponent(simId)}`;
  return url.toString();
}

export function applyUrlParamsToModule(mod, params) {
  const search = new URLSearchParams(window.location.search);
  const specMap = new Map((mod?.parameters || []).map((p) => [p.key, p]));

  for (const [key, rawVal] of search.entries()) {
    const spec = specMap.get(key);
    if (!spec) continue;
    if (spec.type === 'toggle') {
      params[key] = rawVal === 'true' || rawVal === '1';
    } else if (spec.type === 'select') {
      if ((spec.options || []).some((o) => String(o.value) === rawVal)) {
        params[key] = rawVal;
      }
    } else {
      const num = parseFloat(rawVal);
      if (Number.isFinite(num)) {
        params[key] = Math.max(spec.min ?? -Infinity, Math.min(spec.max ?? Infinity, num));
      }
    }
  }
}

export const labNotebookStore = {
  getAll() {
    const list = safeReadJson(NOTEBOOK_KEY, []);
    return Array.isArray(list) ? list : [];
  },

  add({ simId, simTitle, category, note, params, url }) {
    const entries = this.getAll();
    const item = {
      id: `nb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      simId,
      simTitle,
      category,
      note: String(note || '').trim(),
      params: { ...params },
      url,
      createdAt: Date.now(),
    };
    entries.unshift(item);
    safeWriteJson(NOTEBOOK_KEY, entries.slice(0, 100));
    return item;
  },

  remove(id) {
    const entries = this.getAll().filter((x) => x.id !== id);
    safeWriteJson(NOTEBOOK_KEY, entries);
    return entries;
  },
};

export const upcomingBoardStore = {
  getItems() {
    const saved = safeReadJson(UPCOMING_KEY, null);
    let items;
    if (saved && Array.isArray(saved.items) && saved.items.length > 0) {
      items = saved.items;
    } else {
      items = DEFAULT_UPCOMING_MODULES.map((x) => ({ ...x }));
      safeWriteJson(UPCOMING_KEY, { items });
    }
    return [...items].sort((a, b) => (b.votes || 0) - (a.votes || 0));
  },

  toggleVote(id) {
    const items = this.getItems();
    for (const item of items) {
      if (item.id === id) {
        item.voted = !item.voted;
        item.votes = Math.max(0, (item.votes || 0) + (item.voted ? 1 : -1));
        break;
      }
    }
    safeWriteJson(UPCOMING_KEY, { items });
    return [...items].sort((a, b) => (b.votes || 0) - (a.votes || 0));
  },

  addRequest(title) {
    const clean = String(title || '').trim();
    if (!clean) return this.getItems();
    const items = this.getItems();
    items.unshift({
      id: `req-${Date.now()}`,
      title: clean.slice(0, 110),
      category: 'Community Request',
      summary: 'Suggested by a visitor—upvote to prioritize next.',
      votes: 1,
      voted: true,
      userSubmitted: true,
    });
    safeWriteJson(UPCOMING_KEY, { items });
    return [...items].sort((a, b) => (b.votes || 0) - (a.votes || 0));
  },
};
