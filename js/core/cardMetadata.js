/**
 * Concise 1-line intuition hooks and accurate curriculum/exam level badges
 * (High School, Class 8–12, JEE Main, JEE Advanced, Undergrad, Grad)
 * for every simulation card in the Phymulation catalog.
 */

export const DIFFICULTY_LEVELS = [
  'All Levels',
  'High School',
  'Class 8',
  'Class 9',
  'Class 10',
  'Class 11',
  'Class 12',
  'JEE Main',
  'JEE Advanced',
  'Undergrad',
  'Grad',
];

export const DIFFICULTY_STYLES = {
  'High School': {
    pillActive: 'bg-emerald-500/20 border-emerald-400 text-emerald-200 font-medium',
    badge: 'text-emerald-300 bg-emerald-500/12 border-emerald-500/30',
  },
  'Class 8': {
    pillActive: 'bg-emerald-500/20 border-emerald-400 text-emerald-200 font-medium',
    badge: 'text-emerald-300 bg-emerald-500/12 border-emerald-500/30',
  },
  'Class 9': {
    pillActive: 'bg-teal-500/20 border-teal-400 text-teal-200 font-medium',
    badge: 'text-teal-300 bg-teal-500/12 border-teal-500/30',
  },
  'Class 10': {
    pillActive: 'bg-cyan-500/20 border-cyan-400 text-cyan-200 font-medium',
    badge: 'text-cyan-300 bg-cyan-500/12 border-cyan-500/30',
  },
  'Class 11': {
    pillActive: 'bg-sky-500/20 border-sky-400 text-sky-200 font-medium',
    badge: 'text-sky-300 bg-sky-500/12 border-sky-500/30',
  },
  'Class 12': {
    pillActive: 'bg-blue-500/20 border-blue-400 text-blue-200 font-medium',
    badge: 'text-blue-300 bg-blue-500/12 border-blue-500/30',
  },
  'JEE Main': {
    pillActive: 'bg-amber-500/20 border-amber-400 text-amber-200 font-medium',
    badge: 'text-amber-300 bg-amber-500/12 border-amber-500/30',
  },
  'JEE Main & Adv': {
    pillActive: 'bg-orange-500/20 border-orange-400 text-orange-200 font-medium',
    badge: 'text-orange-300 bg-orange-500/12 border-orange-500/30',
  },
  'JEE Advanced': {
    pillActive: 'bg-rose-500/20 border-rose-400 text-rose-200 font-medium',
    badge: 'text-rose-300 bg-rose-500/12 border-rose-500/30',
  },
  Undergrad: {
    pillActive: 'bg-[#4f7ef7]/25 border-[#4f7ef7] text-white font-medium',
    badge: 'text-[#93c5fd] bg-[#4f7ef7]/12 border-[#4f7ef7]/30',
  },
  Grad: {
    pillActive: 'bg-violet-500/20 border-violet-400 text-violet-200 font-medium',
    badge: 'text-violet-300 bg-violet-500/12 border-violet-500/30',
  },
};

export function matchesLevelFilter(meta, selectedLevel) {
  if (!selectedLevel || selectedLevel === 'All Levels') return true;
  if (!meta) return selectedLevel === 'Undergrad';
  if (Array.isArray(meta.levels) && meta.levels.includes(selectedLevel)) return true;
  return meta.level === selectedLevel;
}

export function getCardBadgeText(meta) {
  if (!meta) return 'Undergrad';
  return meta.badgeLabel || meta.level || 'Undergrad';
}

export function getShortLevelText(meta) {
  if (!meta) return 'UG';
  if (meta.shortLabel) return meta.shortLabel;
  return meta.level || 'UG';
}

export const CARD_METADATA = {
  // === CORE MATHEMATICAL PHYSICS, CLASSICAL, FLUID, EM, QUANTUM, OPTICS, THERMO, RELATIVITY ===
  'math-fourier-harmonics': {
    hook: 'Build any wave out of spinning circles and watch drum membranes ring.',
    level: 'Undergrad',
    badgeLabel: 'High School / UG',
    shortLabel: 'HS / UG',
    levels: ['High School', 'Undergrad'],
  },
  'math-complex-conformal': {
    hook: 'Watch analytic functions bend grids while keeping every angle intact.',
    level: 'Undergrad',
    badgeLabel: 'Undergrad',
    shortLabel: 'UG',
    levels: ['Undergrad'],
  },
  'math-vector-calculus': {
    hook: 'See why a tiny paddlewheel spins in a fluid and trace flux through any surface.',
    level: 'Undergrad',
    badgeLabel: 'High School / UG',
    shortLabel: 'HS / UG',
    levels: ['High School', 'Undergrad'],
  },
  'math-special-functions': {
    hook: 'Sculpt 3D atomic harmonics, probability lobes, and quantum wave barriers.',
    level: 'Grad',
    badgeLabel: 'Grad / Research',
    shortLabel: 'Grad',
    levels: ['Grad'],
  },
  'math-dynamical-eigensystems': {
    hook: 'Watch tiny nudges split trajectories on the Lorenz butterfly attractor.',
    level: 'Undergrad',
    badgeLabel: 'Undergrad',
    shortLabel: 'UG',
    levels: ['Undergrad'],
  },
  'classical-mechanics': {
    hook: 'See deterministic chaos unfold in a double pendulum and drag-warped arcs.',
    level: 'Undergrad',
    badgeLabel: 'High School / UG',
    shortLabel: 'HS / UG',
    levels: ['High School', 'Undergrad'],
  },
  'classical-rigid-body-top': {
    hook: 'Watch spinning tops precess and flip mid-air via the Dzhanibekov effect.',
    level: 'Grad',
    badgeLabel: 'Grad / Research',
    shortLabel: 'Grad',
    levels: ['Grad'],
  },
  'classical-central-force': {
    hook: 'Fire α-particle beams at a nucleus and trace closed vs precessing orbits.',
    level: 'Undergrad',
    badgeLabel: 'Undergrad',
    shortLabel: 'UG',
    levels: ['Undergrad'],
  },
  'classical-three-body-lagrange': {
    hook: 'Chase figure-eight orbits and Trojan balance points between three suns.',
    level: 'Undergrad',
    badgeLabel: 'Undergrad',
    shortLabel: 'UG',
    levels: ['Undergrad'],
  },
  'classical-variational-brachistochrone': {
    hook: 'Race sliding beads to see why a curved cycloid beats a straight line.',
    level: 'Undergrad',
    badgeLabel: 'High School / UG',
    shortLabel: 'HS / UG',
    levels: ['High School', 'Undergrad'],
  },
  'classical-coriolis-foucault': {
    hook: 'Watch Earth’s rotation twist a pendulum’s swinging plane into a star.',
    level: 'Undergrad',
    badgeLabel: 'Undergrad',
    shortLabel: 'UG',
    levels: ['Undergrad'],
  },
  'classical-hamiltonian-liouville': {
    hook: 'See phase-space clouds stretch and swirl without ever losing area.',
    level: 'Grad',
    badgeLabel: 'Grad / Research',
    shortLabel: 'Grad',
    levels: ['Grad'],
  },
  'classical-coupled-oscillators': {
    hook: 'Watch energy trade back and forth between coupled springs and pendulums.',
    level: 'Undergrad',
    badgeLabel: 'High School / UG',
    shortLabel: 'HS / UG',
    levels: ['High School', 'Undergrad'],
  },
  'fluid-bernoulli-venturi': {
    hook: 'Squeeze fluid through a narrow throat and watch pressure trade for speed.',
    level: 'Undergrad',
    badgeLabel: 'High School / UG',
    shortLabel: 'HS / UG',
    levels: ['High School', 'Class 11', 'Undergrad'],
  },
  'fluid-karman-vortex': {
    hook: 'Watch alternating whirlpools peel off a cylinder in a live wind tunnel.',
    level: 'Grad',
    badgeLabel: 'Grad / Research',
    shortLabel: 'Grad',
    levels: ['Grad'],
  },
  'fluid-magnus-potential': {
    hook: 'See how spin bends incoming streamlines and creates lift on a cylinder.',
    level: 'Undergrad',
    badgeLabel: 'Undergrad',
    shortLabel: 'UG',
    levels: ['Undergrad'],
  },
  'fluid-shallow-water': {
    hook: 'Send ripples over submerged reefs to watch waves refract and interfere.',
    level: 'Undergrad',
    badgeLabel: 'Undergrad',
    shortLabel: 'UG',
    levels: ['Undergrad'],
  },
  'fluid-hydrostatics-torricelli': {
    hook: 'Drain a tank and balance buoyant blocks to see pressure head in action.',
    level: 'Undergrad',
    badgeLabel: 'High School / UG',
    shortLabel: 'HS / UG',
    levels: ['High School', 'Class 11', 'Undergrad'],
  },
  'fluid-viscous-poiseuille': {
    hook: 'Shear fluid between plates or drive pipe flow to see parabolic velocity profiles.',
    level: 'Undergrad',
    badgeLabel: 'Undergrad',
    shortLabel: 'UG',
    levels: ['Undergrad'],
  },
  'electrodynamics-lorentz': {
    hook: 'Fire a charge into crossed electric and magnetic fields to spiral it in 3D.',
    level: 'Undergrad',
    badgeLabel: 'High School / UG',
    shortLabel: 'HS / UG',
    levels: ['High School', 'Class 12', 'Undergrad'],
  },
  'quantum-hydrogen-orbitals': {
    hook: 'Explore 3D electron clouds where wavefunctions peak and phases flip.',
    level: 'Undergrad',
    badgeLabel: 'Undergrad',
    shortLabel: 'UG',
    levels: ['Undergrad'],
  },
  'optics-double-slit': {
    hook: 'Send waves through twin slits to watch bright interference fringes emerge.',
    level: 'Undergrad',
    badgeLabel: 'High School / UG',
    shortLabel: 'HS / UG',
    levels: ['High School', 'Class 12', 'Undergrad'],
  },
  'thermo-ideal-gas': {
    hook: 'Heat and compress colliding 3D spheres to see Maxwell-Boltzmann speeds emerge.',
    level: 'Undergrad',
    badgeLabel: 'High School / UG',
    shortLabel: 'HS / UG',
    levels: ['High School', 'Class 11', 'Undergrad'],
  },
  'relativity-spacetime-geodesics': {
    hook: 'Drop stars onto warped spacetime and build custom multi-planet orbits.',
    level: 'Grad',
    badgeLabel: 'Grad / Research',
    shortLabel: 'Grad',
    levels: ['Grad'],
  },
  'classical-newton-collisions': {
    hook: "Swing Newton's Cradle balls and collide 3D spheres to test momentum conservation.",
    level: 'High School',
    badgeLabel: 'High School',
    shortLabel: 'HS',
    levels: ['High School', 'Class 9', 'Class 11'],
  },
  'optics-lenses-mirrors': {
    hook: 'Trace light rays through lenses, mirrors, and glass blocks to watch images flip.',
    level: 'High School',
    badgeLabel: 'High School',
    shortLabel: 'HS',
    levels: ['High School', 'Class 10', 'Class 12'],
  },
  'optics-standing-waves-doppler': {
    hook: 'Pluck string harmonics and speed up wave emitters into supersonic Mach cones.',
    level: 'High School',
    badgeLabel: 'High School',
    shortLabel: 'HS',
    levels: ['High School', 'Class 11'],
  },
  'electrodynamics-fields-induction': {
    hook: 'Plunge a bar magnet through a coil to induce Faraday voltage and Lenz currents.',
    level: 'High School',
    badgeLabel: 'High School',
    shortLabel: 'HS',
    levels: ['High School', 'Class 10', 'Class 12'],
  },

  // === HIGH SCHOOL — CLASS 8 (9 MODULES) ===
  'class8-electromagnet-heating': {
    hook: 'Lift paperclips with an iron-core electromagnet, flip compass poles, and blow thin fuses.',
    level: 'Class 8',
    badgeLabel: 'High School · Class 8',
    shortLabel: 'Class 8',
    levels: ['High School', 'Class 8'],
  },
  'class8-forces-friction': {
    hook: 'Push a crate over ice, wood, or carpet, zoom into surface bumps, and test wrench torque.',
    level: 'Class 8',
    badgeLabel: 'High School · Class 8',
    shortLabel: 'Class 8',
    levels: ['High School', 'Class 8'],
  },
  'class8-pressure-winds': {
    hook: 'Indent foam with P = F/A, compare 3 tank jets, and spin up a Coriolis tropical cyclone.',
    level: 'Class 8',
    badgeLabel: 'High School · Class 8',
    shortLabel: 'Class 8',
    levels: ['High School', 'Class 8'],
  },
  'class8-matter-particles': {
    hook: 'Heat crystals from solid to gas, compress a piston, and release dye to watch diffusion.',
    level: 'Class 8',
    badgeLabel: 'High School · Class 8',
    shortLabel: 'Class 8',
    levels: ['High School', 'Class 8'],
  },
  'class8-light-optics': {
    hook: 'Drag a candle across mirrors and lenses to trace real, virtual, and protractor rays.',
    level: 'Class 8',
    badgeLabel: 'High School · Class 8',
    shortLabel: 'Class 8',
    levels: ['High School', 'Class 8'],
  },
  'class8-sky-astronomy': {
    hook: 'Orbit a tilted Earth and inclined Moon with live Moon Phase and Sundial shadow HUDs.',
    level: 'Class 8',
    badgeLabel: 'High School · Class 8',
    shortLabel: 'Class 8',
    levels: ['High School', 'Class 8'],
  },
  'class8-density-floatation': {
    hook: 'Drop wood, ice, stone, or iron into a Eureka can or cylinder to measure ΔV and ρ = m/V.',
    level: 'Class 8',
    badgeLabel: 'High School · Class 8',
    shortLabel: 'Class 8',
    levels: ['High School', 'Class 8'],
  },
  'class8-sound-lab': {
    hook: 'Pluck a string or strike a drum with an oscilloscope, air-dot tube, dB meter, and Web Audio.',
    level: 'Class 8',
    badgeLabel: 'High School · Class 8',
    shortLabel: 'Class 8',
    levels: ['High School', 'Class 8'],
  },
  'class8-electrostatics': {
    hook: 'Rub glass or ebonite rods, test electroscope induction vs. conduction, and ground lightning.',
    level: 'Class 8',
    badgeLabel: 'High School · Class 8',
    shortLabel: 'Class 8',
    levels: ['High School', 'Class 8'],
  },

  // === HIGH SCHOOL — CLASS 9 (8 MODULES) ===
  'class9-motion-graphs': {
    hook: 'Drive a cart leaving 0.5 s breadcrumbs beside live x–t, v–t, a–t graphs or cut a UCM string.',
    level: 'Class 9',
    badgeLabel: 'High School · Class 9',
    shortLabel: 'Class 9',
    levels: ['High School', 'Class 9'],
  },
  'class9-forces-momentum': {
    hook: 'Collide gliders with flat total momentum, test impulse Δt, bus-brake inertia, and planet weight.',
    level: 'Class 9',
    badgeLabel: 'High School · Class 9',
    shortLabel: 'Class 9',
    levels: ['High School', 'Class 9'],
  },
  'class9-work-energy-machines': {
    hook: 'Track K/U/Eth on a rollercoaster, rotate work vector θ, and build levers, pulleys & ramps.',
    level: 'Class 9',
    badgeLabel: 'High School · Class 9',
    shortLabel: 'Class 9 / 10',
    levels: ['High School', 'Class 9', 'Class 10'],
  },
  'class9-sound-waves': {
    hook: 'Watch 240 air molecules & pressure ΔP shift 90°, test Vacuum, Web Audio timbre, and SONAR.',
    level: 'Class 9',
    badgeLabel: 'High School · Class 9',
    shortLabel: 'Class 9',
    levels: ['High School', 'Class 9'],
  },
  'class9-atomic-models': {
    hook: 'Fire α-particles at Thomson vs. Rutherford atoms or build K/L/M/N Bohr isotopes (Z = 1–20).',
    level: 'Class 9',
    badgeLabel: 'High School · Class 9',
    shortLabel: 'Class 9',
    levels: ['High School', 'Class 9'],
  },
  'class9-measurements-pendulum': {
    hook: 'Read Vernier Callipers & Screw Gauge with zero error and plot pendulum T² vs. L.',
    level: 'Class 9',
    badgeLabel: 'High School · Class 9',
    shortLabel: 'Class 9',
    levels: ['High School', 'Class 9'],
  },
  'class9-buoyancy-archimedes': {
    hook: 'Lower iron or copper into oil, water, brine, or mercury and match weight loss to upthrust.',
    level: 'Class 9',
    badgeLabel: 'High School · Class 9',
    shortLabel: 'Class 9',
    levels: ['High School', 'Class 9'],
  },
  'class9-thermal-expansion': {
    hook: 'Bend a bimetallic strip, test ball-and-ring expansion, and see 4 °C water save frozen lakes.',
    level: 'Class 9',
    badgeLabel: 'High School · Class 9',
    shortLabel: 'Class 9',
    levels: ['High School', 'Class 9'],
  },

  // === HIGH SCHOOL — CLASS 10 (6 MODULES) ===
  'class10-light-optics': {
    hook: 'Master lens/mirror sign rules, slab lateral shift, coin apparent depth, and TIR prisms.',
    level: 'Class 10',
    badgeLabel: 'High School · Class 10',
    shortLabel: 'Class 10',
    levels: ['High School', 'Class 10'],
  },
  'class10-eye-dispersion': {
    hook: 'Correct myopia & hypermetropia with spectacles, split white light into 7 bands, and scatter blue skies.',
    level: 'Class 10',
    badgeLabel: 'High School · Class 10',
    shortLabel: 'Class 10',
    levels: ['High School', 'Class 10'],
  },
  'class10-dc-circuits': {
    hook: 'Solve DC series/parallel circuits via MNA, plot V–I curves, and trip a 220 V domestic MCB.',
    level: 'Class 10',
    badgeLabel: 'High School · Class 10',
    shortLabel: 'Class 10',
    levels: ['High School', 'Class 10'],
  },
  'class10-magnetic-effects': {
    hook: 'Explore 3D Biot–Savart fields, Fleming left-hand wire force, DC motors, AC generators & transformers.',
    level: 'Class 10',
    badgeLabel: 'High School · Class 10',
    shortLabel: 'Class 10',
    levels: ['High School', 'Class 10'],
  },
  'class10-calorimetry': {
    hook: 'Mix heated metal cubes in a calorimeter and trace flat 0 °C & 100 °C latent-heat plateaus.',
    level: 'Class 10',
    badgeLabel: 'High School · Class 10',
    shortLabel: 'Class 10',
    levels: ['High School', 'Class 10'],
  },
  'class10-radioactivity': {
    hook: 'Shield α/β/γ rays with paper/Al/lead, decay 200 nuclei live, and compare fission vs. fusion.',
    level: 'Class 10',
    badgeLabel: 'High School · Class 10',
    shortLabel: 'Class 10',
    levels: ['High School', 'Class 10'],
  },

  // === HIGH SCHOOL — CLASS 11 (13 MODULES) ===
  'class11-measurements': {
    hook: 'Vernier & Screw Gauge with 3× loupe, zero error, quiz mode, and error propagation bars.',
    level: 'Class 11',
    badgeLabel: 'High School · Class 11',
    shortLabel: 'Class 11',
    levels: ['High School', 'Class 11'],
  },
  'class11-kinematics-plane': {
    hook: 'Compare vacuum vs. drag projectiles, integrate a(t)→v→x, and tilt rain in man frame.',
    level: 'Class 11',
    badgeLabel: 'High School · Class 11',
    shortLabel: 'Class 11',
    levels: ['High School', 'Class 11'],
  },
  'class11-laws-of-motion': {
    hook: 'Banked road v_min/v₀/v_max bounds, angle of repose friction curve, and elevator −ma.',
    level: 'Class 11',
    badgeLabel: 'High School · Class 11',
    shortLabel: 'Class 11',
    levels: ['High School', 'Class 11'],
  },
  'class11-work-energy-collisions': {
    hook: 'Explore U(x) wells, vertical-circle string slack, and 90° elastic 2D collisions.',
    level: 'Class 11',
    badgeLabel: 'High School · Class 11',
    shortLabel: 'Class 11',
    levels: ['High School', 'Class 11'],
  },
  'class11-rotational-motion': {
    hook: '3D Rolling Race (sphere beats ring!) plus spinning skater L = Iω conservation.',
    level: 'Class 11',
    badgeLabel: 'High School · Class 11',
    shortLabel: 'Class 11',
    levels: ['High School', 'Class 11'],
  },
  'class11-gravitation': {
    hook: 'Symplectic Velocity Verlet orbits sweeping circular, elliptical & escape trajectories.',
    level: 'Class 11',
    badgeLabel: 'High School · Class 11',
    shortLabel: 'Class 11',
    levels: ['High School', 'Class 11'],
  },
  'class11-elasticity-solids': {
    hook: 'Virtual UTM dog-bone tensile test with Poisson thinning and live stress–strain plot.',
    level: 'Class 11',
    badgeLabel: 'High School · Class 11',
    shortLabel: 'Class 11',
    levels: ['High School', 'Class 11'],
  },
  'class11-fluids-extended': {
    hook: 'Stokes terminal velocity, soap bubble excess-pressure paradox, and capillary rise.',
    level: 'Class 11',
    badgeLabel: 'High School · Class 11',
    shortLabel: 'Class 11',
    levels: ['High School', 'Class 11'],
  },
  'class11-thermal-properties': {
    hook: '80-node composite rod heat PDE, Planck blackbody color/Wien peak, and Newton cooling.',
    level: 'Class 11',
    badgeLabel: 'High School · Class 11',
    shortLabel: 'Class 11',
    levels: ['High School', 'Class 11'],
  },
  'class11-thermodynamics': {
    hook: 'Animated gas piston synced to Carnot, Otto & rectangular P–V loops with adiabatic slope.',
    level: 'Class 11',
    badgeLabel: 'High School · Class 11',
    shortLabel: 'Class 11',
    levels: ['High School', 'Class 11'],
  },
  'class11-kinetic-theory': {
    hook: 'Switch He/N₂/CO₂ atomicity and watch Maxwell–Boltzmann speeds, C_V, and γ shift live.',
    level: 'Class 11',
    badgeLabel: 'High School · Class 11',
    shortLabel: 'Class 11',
    levels: ['High School', 'Class 11'],
  },
  'class11-oscillations-shm': {
    hook: 'SHM phase-space portrait (x, v), damped spiral regimes, and forced resonance curve A(ω_d).',
    level: 'Class 11',
    badgeLabel: 'High School · Class 11',
    shortLabel: 'Class 11',
    levels: ['High School', 'Class 11'],
  },
  'class11-waves-acoustics': {
    hook: 'Acoustic beats envelope, organ-pipe harmonics, and supersonic Mach shock cones.',
    level: 'Class 11',
    badgeLabel: 'High School · Class 11',
    shortLabel: 'Class 11',
    levels: ['High School', 'Class 11'],
  },

  // === HIGH SCHOOL — CLASS 12 (14 MODULES) ===
  'class12-electrostatics-gauss': {
    hook: '3D Gaussian flux shells (Φ = q_enc/ε₀) and oscillating electric dipole τ = p × E.',
    level: 'Class 12',
    badgeLabel: 'High School · Class 12',
    shortLabel: 'Class 12',
    levels: ['High School', 'Class 12'],
  },
  'class12-potential-capacitance': {
    hook: 'Equipotential contours perpendicular to E and dielectric slabs in V-const vs Q-const.',
    level: 'Class 12',
    badgeLabel: 'High School · Class 12',
    shortLabel: 'Class 12',
    levels: ['High School', 'Class 12'],
  },
  'class12-current-electricity': {
    hook: 'Drude lattice drift, V = ε − Ir max power curve, 100 cm Meter Bridge, and RC charging.',
    level: 'Class 12',
    badgeLabel: 'High School · Class 12',
    shortLabel: 'Class 12',
    levels: ['High School', 'Class 12'],
  },
  'class12-magnetism-lorentz': {
    hook: 'Symplectic Boris Pusher helices, circles, and E×B cycloids with zero energy drift.',
    level: 'Class 12',
    badgeLabel: 'High School · Class 12',
    shortLabel: 'Class 12',
    levels: ['High School', 'Class 12'],
  },
  'class12-magnetism-matter': {
    hook: '2D domain alignment with Curie disorder (770°C) and soft-iron vs steel B–H hysteresis.',
    level: 'Class 12',
    badgeLabel: 'High School · Class 12',
    shortLabel: 'Class 12',
    levels: ['High School', 'Class 12'],
  },
  'class12-induction-lenz': {
    hook: '3D Faraday–Lenz plunging magnet, eddy-current tube braking, and LR current growth.',
    level: 'Class 12',
    badgeLabel: 'High School · Class 12',
    shortLabel: 'Class 12',
    levels: ['High School', 'Class 12'],
  },
  'class12-ac-circuits': {
    hook: 'Rotating LCR phasors, impedance Z, cos φ power factor, resonance curve & Q-factor.',
    level: 'Class 12',
    badgeLabel: 'High School · Class 12',
    shortLabel: 'Class 12',
    levels: ['High School', 'Class 12'],
  },
  'class12-em-waves': {
    hook: '3D transverse E ⊥ B plane wave, Poynting flux S, and circular polarization in dielectrics.',
    level: 'Class 12',
    badgeLabel: 'High School · Class 12',
    shortLabel: 'Class 12',
    levels: ['High School', 'Class 12'],
  },
  'class12-ray-optics': {
    hook: 'Watch a glass convex lens flip diverging in CS₂, prism δ–i curve, and telescope M.',
    level: 'Class 12',
    badgeLabel: 'High School · Class 12',
    shortLabel: 'Class 12',
    levels: ['High School', 'Class 12'],
  },
  'class12-wave-optics': {
    hook: 'YDSE + single-slit missing orders and 3-polarizer Malus transmission through crossed filters.',
    level: 'Class 12',
    badgeLabel: 'High School · Class 12',
    shortLabel: 'Class 12',
    levels: ['High School', 'Class 12'],
  },
  'class12-photoelectric': {
    hook: 'Lenard–Einstein emission thresholds, stopping potential K_max–ν, and de Broglie λ_e.',
    level: 'Class 12',
    badgeLabel: 'High School · Class 12',
    shortLabel: 'Class 12',
    levels: ['High School', 'Class 12'],
  },
  'class12-atoms-spectra': {
    hook: 'Rydberg hydrogen line spectra (Lyman/Balmer/Paschen) and 2πr = nλ standing waves.',
    level: 'Class 12',
    badgeLabel: 'High School · Class 12',
    shortLabel: 'Class 12',
    levels: ['High School', 'Class 12'],
  },
  'class12-nuclei': {
    hook: 'Measured BE/A curve (Fe-56 peak), Cadmium control rods (k), and exponential decay.',
    level: 'Class 12',
    badgeLabel: 'High School · Class 12',
    shortLabel: 'Class 12',
    levels: ['High School', 'Class 12'],
  },
  'class12-semiconductors': {
    hook: 'Shockley diode I–V, smoothed Full-Wave Bridge rectifier, and Boolean logic gates.',
    level: 'Class 12',
    badgeLabel: 'High School · Class 12',
    shortLabel: 'Class 12',
    levels: ['High School', 'Class 12'],
  },

  // === JEE MAIN & JEE ADVANCED (12 MODULES) ===
  'jee-constraint-mechanics': {
    hook: '[Main+Adv] Movable wedge recoil, stacked friction breakaway, and sliding table chains.',
    level: 'JEE Main & Adv',
    badgeLabel: 'JEE Main & Adv',
    shortLabel: 'JEE Main+Adv',
    levels: ['JEE Main', 'JEE Advanced'],
  },
  'jee-rigid-body-advanced': {
    hook: '[Adv Heavy] Slipping vs toppling, instant rolling sweet spot, and center of percussion.',
    level: 'JEE Advanced',
    badgeLabel: 'JEE Advanced',
    shortLabel: 'JEE Adv',
    levels: ['JEE Advanced'],
  },
  'jee-shm-gravity-advanced': {
    hook: '[Main+Adv] Cut-spring t=0⁺ snap, reduced mass ω = √(k/μ), and uniform gravity cavities.',
    level: 'JEE Main & Adv',
    badgeLabel: 'JEE Main & Adv',
    shortLabel: 'JEE Main+Adv',
    levels: ['JEE Main', 'JEE Advanced'],
  },
  'jee-fluids-solids-advanced': {
    hook: '[Main+Adv] Rotating paraboloid z(r), accelerating tank tilt, and self-weight rod stretch.',
    level: 'JEE Main & Adv',
    badgeLabel: 'JEE Main & Adv',
    shortLabel: 'JEE Main+Adv',
    levels: ['JEE Main', 'JEE Advanced'],
  },
  'jee-thermo-advanced': {
    hook: '[Main+Adv] Straight-line P–V heat flip V* and bi-directional P–V ↔ V–T ↔ P–T converter.',
    level: 'JEE Main & Adv',
    badgeLabel: 'JEE Main & Adv',
    shortLabel: 'JEE Main+Adv',
    levels: ['JEE Main', 'JEE Advanced'],
  },
  'jee-waves-doppler-advanced': {
    hook: '[Main+Adv] Composite string junction, end-correction pipe, and oblique Doppler S-curve.',
    level: 'JEE Main & Adv',
    badgeLabel: 'JEE Main & Adv',
    shortLabel: 'JEE Main+Adv',
    levels: ['JEE Main', 'JEE Advanced'],
  },
  'jee-electrostatics-advanced': {
    hook: '[Adv Heavy] Method of Images plate force, conducting cavities, and capacitor heat loss.',
    level: 'JEE Advanced',
    badgeLabel: 'JEE Advanced',
    shortLabel: 'JEE Adv',
    levels: ['JEE Advanced'],
  },
  'jee-transient-circuits': {
    hook: '[Main+Adv] RLC damped energy oscillator and 3D resistor cube symmetry (5R/6, 3R/4, 7R/12).',
    level: 'JEE Main & Adv',
    badgeLabel: 'JEE Main & Adv',
    shortLabel: 'JEE Main+Adv',
    levels: ['JEE Main', 'JEE Advanced'],
  },
  'jee-emf-magnetism-advanced': {
    hook: '[Main+Adv] Iconic R/C/L sliding-rail triad, Boris B-strip reflection, and induced E_ind.',
    level: 'JEE Main & Adv',
    badgeLabel: 'JEE Main & Adv',
    shortLabel: 'JEE Main+Adv',
    levels: ['JEE Main', 'JEE Advanced'],
  },
  'jee-optics-advanced': {
    hook: '[Main+Adv] Slab-shifted YDSE, silvered lens P_eq = 2P_L + P_M, and moving mirror −m²v_O.',
    level: 'JEE Main & Adv',
    badgeLabel: 'JEE Main & Adv',
    shortLabel: 'JEE Main+Adv',
    levels: ['JEE Main', 'JEE Advanced'],
  },
  'jee-modern-physics-advanced': {
    hook: '[Adv Only] Coolidge X-ray λ_min + K_α spikes and Bateman sequential decay peak t_max.',
    level: 'JEE Advanced',
    badgeLabel: 'JEE Advanced',
    shortLabel: 'JEE Adv',
    levels: ['JEE Advanced'],
  },
  'jee-main-electronics-labs': {
    hook: '[Main Only] Zener regulator burnout, logic timing waveforms & tricky 10 VSD = 11 MSD Vernier.',
    level: 'JEE Main',
    badgeLabel: 'JEE Main Only',
    shortLabel: 'JEE Main',
    levels: ['JEE Main'],
  },
};
