/**
 * Simulation Registry Architecture
 * Allows independent physics modules to register themselves cleanly with
 * validated metadata, KaTeX equations, parameters, presets, and lifecycle hooks.
 */

export const PHYSICS_CATEGORIES = [
  'Mathematical Physics',
  'Classical Mechanics',
  'Fluid Mechanics',
  'Electrodynamics',
  'Quantum Mechanics',
  'Optics & Waves',
  'Thermodynamics & Stat Mech',
  'Relativity & Astrophysics',
];

const REQUIRED_FIELDS = ['id', 'title', 'category', 'description', 'physicalIntuition'];
const REQUIRED_METHODS = ['init', 'step', 'reset', 'dispose', 'getTelemetry'];

export class SimulationRegistry {
  constructor() {
    /** @type {Map<string, object>} */
    this.modules = new Map();
    /** @type {string[]} */
    this.order = [];
  }

  /**
   * Register a simulation module.
   * @param {object} mod
   */
  register(mod) {
    if (!mod || typeof mod !== 'object') {
      throw new Error('Simulation module must be an object.');
    }
    for (const field of REQUIRED_FIELDS) {
      if (!mod[field]) {
        throw new Error(`Simulation module "${mod.id || 'unknown'}" is missing required field "${field}".`);
      }
    }
    for (const method of REQUIRED_METHODS) {
      if (typeof mod[method] !== 'function') {
        throw new Error(`Simulation module "${mod.id}" must implement "${method}()".`);
      }
    }
    if (!Array.isArray(mod.equations)) {
      throw new Error(`Simulation module "${mod.id}" must provide an equations array.`);
    }
    if (!Array.isArray(mod.parameters)) {
      throw new Error(`Simulation module "${mod.id}" must provide a parameters array.`);
    }

    if (this.modules.has(mod.id)) {
      throw new Error(`Duplicate simulation module id: "${mod.id}".`);
    }

    // Normalize optional properties
    const normalized = {
      tags: [],
      presets: [],
      integratorLabel: 'RK4',
      cameraDefaults: {
        iso: { pos: [10, 7.5, 11], target: [0, 0, 0] },
        top: { pos: [0, 15, 0.01], target: [0, 0, 0] },
        front: { pos: [0, 2, 15], target: [0, 0, 0] },
        side: { pos: [15, 2, 0], target: [0, 0, 0] },
      },
      ...mod,
    };

    this.modules.set(normalized.id, normalized);
    this.order.push(normalized.id);
    return normalized;
  }

  /**
   * Retrieve a simulation module by ID.
   * @param {string} id
   */
  get(id) {
    return this.modules.get(id) || null;
  }

  /**
   * List all registered modules in registration order.
   */
  getAll() {
    return this.order.map((id) => this.modules.get(id));
  }

  /**
   * Group modules by category (including cross-listed tags matching PHYSICS_CATEGORIES).
   * @param {string} searchQuery
   */
  getGrouped(searchQuery = '') {
    const q = searchQuery.trim().toLowerCase();
    const all = this.getAll().filter((mod) => {
      if (!q) return true;
      const haystack = [
        mod.title,
        mod.category,
        mod.description,
        mod.physicalIntuition,
        ...(mod.tags || []),
        ...(mod.equations || []).map((e) => e.name),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });

    const groups = new Map();
    for (const cat of PHYSICS_CATEGORIES) {
      groups.set(cat, []);
    }

    for (const mod of all) {
      if (!groups.has(mod.category)) {
        groups.set(mod.category, []);
      }
      groups.get(mod.category).push(mod);

      // Cross-list if tagged with another active category
      if (Array.isArray(mod.tags)) {
        for (const tag of mod.tags) {
          if (tag !== mod.category && groups.has(tag)) {
            groups.get(tag).push(mod);
          }
        }
      }
    }

    return Array.from(groups.entries()).map(([category, items]) => ({
      category,
      items,
    }));
  }
}

export const registry = new SimulationRegistry();
