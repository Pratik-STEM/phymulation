/**
 * Concise 1-line intuition hooks and pedagogical difficulty levels
 * for every simulation card in the Phymulation catalog.
 */

export const DIFFICULTY_LEVELS = ['All Levels', 'Intro', 'Undergrad', 'Grad'];

export const DIFFICULTY_STYLES = {
  Intro: {
    pillActive: 'bg-emerald-500/20 border-emerald-400 text-emerald-200 font-medium',
    badge: 'text-emerald-300/90 bg-emerald-500/10 border-emerald-500/25',
  },
  Undergrad: {
    pillActive: 'bg-[#4f7ef7]/25 border-[#4f7ef7] text-white font-medium',
    badge: 'text-[#93c5fd] bg-[#4f7ef7]/12 border-[#4f7ef7]/30',
  },
  Grad: {
    pillActive: 'bg-violet-500/20 border-violet-400 text-violet-200 font-medium',
    badge: 'text-violet-300/90 bg-violet-500/10 border-violet-500/25',
  },
};

export const CARD_METADATA = {
  'math-fourier-harmonics': {
    hook: 'Build any wave out of spinning circles and watch drum membranes ring.',
    level: 'Intro',
  },
  'math-complex-conformal': {
    hook: 'Watch analytic functions bend grids while keeping every angle intact.',
    level: 'Undergrad',
  },
  'math-vector-calculus': {
    hook: 'See why a tiny paddlewheel spins in a fluid and trace flux through any surface.',
    level: 'Intro',
  },
  'math-special-functions': {
    hook: 'Sculpt 3D atomic harmonics, probability lobes, and quantum wave barriers.',
    level: 'Grad',
  },
  'math-dynamical-eigensystems': {
    hook: 'Watch tiny nudges split trajectories on the Lorenz butterfly attractor.',
    level: 'Undergrad',
  },
  'classical-mechanics': {
    hook: 'See deterministic chaos unfold in a double pendulum and drag-warped arcs.',
    level: 'Intro',
  },
  'classical-rigid-body-top': {
    hook: 'Watch spinning tops precess and flip mid-air via the Dzhanibekov effect.',
    level: 'Grad',
  },
  'classical-central-force': {
    hook: 'Fire α-particle beams at a nucleus and trace closed vs precessing orbits.',
    level: 'Undergrad',
  },
  'classical-three-body-lagrange': {
    hook: 'Chase figure-eight orbits and Trojan balance points between three suns.',
    level: 'Undergrad',
  },
  'classical-variational-brachistochrone': {
    hook: 'Race sliding beads to see why a curved cycloid beats a straight line.',
    level: 'Intro',
  },
  'classical-coriolis-foucault': {
    hook: 'Watch Earth’s rotation twist a pendulum’s swinging plane into a star.',
    level: 'Undergrad',
  },
  'classical-hamiltonian-liouville': {
    hook: 'See phase-space clouds stretch and swirl without ever losing area.',
    level: 'Grad',
  },
  'classical-coupled-oscillators': {
    hook: 'Watch energy trade back and forth between coupled springs and pendulums.',
    level: 'Intro',
  },
  'fluid-bernoulli-venturi': {
    hook: 'Squeeze fluid through a narrow throat and watch pressure trade for speed.',
    level: 'Intro',
  },
  'fluid-karman-vortex': {
    hook: 'Watch alternating whirlpools peel off a cylinder in a live wind tunnel.',
    level: 'Grad',
  },
  'fluid-magnus-potential': {
    hook: 'See how spin bends incoming streamlines and creates lift on a cylinder.',
    level: 'Undergrad',
  },
  'fluid-shallow-water': {
    hook: 'Send ripples over submerged reefs to watch waves refract and interfere.',
    level: 'Undergrad',
  },
  'fluid-hydrostatics-torricelli': {
    hook: 'Drain a tank and balance buoyant blocks to see pressure head in action.',
    level: 'Intro',
  },
  'fluid-viscous-poiseuille': {
    hook: 'Shear fluid between plates or drive pipe flow to see parabolic velocity profiles.',
    level: 'Undergrad',
  },
  'electrodynamics-lorentz': {
    hook: 'Fire a charge into crossed electric and magnetic fields to spiral it in 3D.',
    level: 'Intro',
  },
  'quantum-hydrogen-orbitals': {
    hook: 'Explore 3D electron clouds where wavefunctions peak and phases flip.',
    level: 'Undergrad',
  },
  'optics-double-slit': {
    hook: 'Send waves through twin slits to watch bright interference fringes emerge.',
    level: 'Intro',
  },
  'thermo-ideal-gas': {
    hook: 'Heat and compress colliding 3D spheres to see Maxwell-Boltzmann speeds emerge.',
    level: 'Intro',
  },
  'relativity-spacetime-geodesics': {
    hook: 'Drop stars onto warped spacetime and build custom multi-planet orbits.',
    level: 'Grad',
  },
  'classical-newton-collisions': {
    hook: "Swing Newton's Cradle balls and collide 3D spheres to test momentum conservation.",
    level: 'Intro',
  },
  'optics-lenses-mirrors': {
    hook: 'Trace light rays through lenses, mirrors, and glass blocks to watch images flip.',
    level: 'Intro',
  },
  'optics-standing-waves-doppler': {
    hook: 'Pluck string harmonics and speed up wave emitters into supersonic Mach cones.',
    level: 'Intro',
  },
  'electrodynamics-fields-induction': {
    hook: 'Plunge a bar magnet through a coil to induce Faraday voltage and Lenz currents.',
    level: 'Intro',
  },
};
