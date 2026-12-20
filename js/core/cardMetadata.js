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
  'class8-electromagnet-heating': {
    hook: 'Lift paperclips with an iron-core electromagnet, flip compass poles, and blow thin fuses.',
    level: 'Intro',
  },
  'class8-forces-friction': {
    hook: 'Push a crate over ice, wood, or carpet, zoom into surface bumps, and test wrench torque.',
    level: 'Intro',
  },
  'class8-pressure-winds': {
    hook: 'Indent foam with P = F/A, compare 3 tank jets, and spin up a Coriolis tropical cyclone.',
    level: 'Intro',
  },
  'class8-matter-particles': {
    hook: 'Heat crystals from solid to gas, compress a piston, and release dye to watch diffusion.',
    level: 'Intro',
  },
  'class8-light-optics': {
    hook: 'Drag a candle across mirrors and lenses to trace real, virtual, and protractor rays.',
    level: 'Intro',
  },
  'class8-sky-astronomy': {
    hook: 'Orbit a tilted Earth and inclined Moon with live Moon Phase and Sundial shadow HUDs.',
    level: 'Intro',
  },
  'class8-density-floatation': {
    hook: 'Drop wood, ice, stone, or iron into a Eureka can or cylinder to measure ΔV and ρ = m/V.',
    level: 'Intro',
  },
  'class8-sound-lab': {
    hook: 'Pluck a string or strike a drum with an oscilloscope, air-dot tube, dB meter, and Web Audio.',
    level: 'Intro',
  },
  'class8-electrostatics': {
    hook: 'Rub glass or ebonite rods, test electroscope induction vs. conduction, and ground lightning.',
    level: 'Intro',
  },
  'class9-motion-graphs': {
    hook: 'Drive a cart leaving 0.5 s breadcrumbs beside live x–t, v–t, a–t graphs or cut a UCM string.',
    level: 'Intro',
  },
  'class9-forces-momentum': {
    hook: 'Collide gliders with flat total momentum, test impulse Δt, bus-brake inertia, and planet weight.',
    level: 'Intro',
  },
  'class9-work-energy-machines': {
    hook: 'Track K/U/Eth on a rollercoaster, rotate work vector θ, and build levers, pulleys & ramps.',
    level: 'Intro',
  },
  'class9-sound-waves': {
    hook: 'Watch 240 air molecules & pressure ΔP shift 90°, test Vacuum, Web Audio timbre, and SONAR.',
    level: 'Intro',
  },
  'class9-atomic-models': {
    hook: 'Fire α-particles at Thomson vs. Rutherford atoms or build K/L/M/N Bohr isotopes (Z = 1–20).',
    level: 'Intro',
  },
  'class9-measurements-pendulum': {
    hook: 'Read Vernier Callipers & Screw Gauge with zero error and plot pendulum T² vs. L.',
    level: 'Intro',
  },
  'class9-buoyancy-archimedes': {
    hook: 'Lower iron or copper into oil, water, brine, or mercury and match weight loss to upthrust.',
    level: 'Intro',
  },
  'class9-thermal-expansion': {
    hook: 'Bend a bimetallic strip, test ball-and-ring expansion, and see 4 °C water save frozen lakes.',
    level: 'Intro',
  },
  'class10-light-optics': {
    hook: 'Master lens/mirror sign rules, slab lateral shift, coin apparent depth, and TIR prisms.',
    level: 'Intro',
  },
  'class10-eye-dispersion': {
    hook: 'Correct myopia & hypermetropia with spectacles, split white light into 7 bands, and scatter blue skies.',
    level: 'Intro',
  },
  'class10-dc-circuits': {
    hook: 'Solve DC series/parallel circuits via MNA, plot V–I curves, and trip a 220 V domestic MCB.',
    level: 'Intro',
  },
  'class10-magnetic-effects': {
    hook: 'Explore 3D Biot–Savart fields, Fleming left-hand wire force, DC motors, AC generators & transformers.',
    level: 'Intro',
  },
  'class10-calorimetry': {
    hook: 'Mix heated metal cubes in a calorimeter and trace flat 0 °C & 100 °C latent-heat plateaus.',
    level: 'Intro',
  },
  'class10-radioactivity': {
    hook: 'Shield α/β/γ rays with paper/Al/lead, decay 200 nuclei live, and compare fission vs. fusion.',
    level: 'Intro',
  },
  'class11-measurements': {
    hook: 'Vernier & Screw Gauge with 3× loupe, zero error, quiz mode, and error propagation bars.',
    level: 'UG',
  },
  'class11-kinematics-plane': {
    hook: 'Compare vacuum vs. drag projectiles, integrate a(t)→v→x, and tilt rain in man frame.',
    level: 'UG',
  },
  'class11-laws-of-motion': {
    hook: 'Banked road v_min/v₀/v_max bounds, angle of repose friction curve, and elevator −ma.',
    level: 'UG',
  },
  'class11-work-energy-collisions': {
    hook: 'Explore U(x) wells, vertical-circle string slack, and 90° elastic 2D collisions.',
    level: 'UG',
  },
  'class11-rotational-motion': {
    hook: '3D Rolling Race (sphere beats ring!) plus spinning skater L = Iω conservation.',
    level: 'UG',
  },
  'class11-gravitation': {
    hook: 'Symplectic Velocity Verlet orbits sweeping circular, elliptical & escape trajectories.',
    level: 'UG',
  },
  'class11-elasticity-solids': {
    hook: 'Virtual UTM dog-bone tensile test with Poisson thinning and live stress–strain plot.',
    level: 'UG',
  },
  'class11-fluids-extended': {
    hook: 'Stokes terminal velocity, soap bubble excess-pressure paradox, and capillary rise.',
    level: 'UG',
  },
  'class11-thermal-properties': {
    hook: '80-node composite rod heat PDE, Planck blackbody color/Wien peak, and Newton cooling.',
    level: 'UG',
  },
  'class11-thermodynamics': {
    hook: 'Animated gas piston synced to Carnot, Otto & rectangular P–V loops with adiabatic slope.',
    level: 'UG',
  },
  'class11-kinetic-theory': {
    hook: 'Switch He/N₂/CO₂ atomicity and watch Maxwell–Boltzmann speeds, C_V, and γ shift live.',
    level: 'UG',
  },
  'class11-oscillations-shm': {
    hook: 'SHM phase-space portrait (x, v), damped spiral regimes, and forced resonance curve A(ω_d).',
    level: 'UG',
  },
  'class11-waves-acoustics': {
    hook: 'Acoustic beats envelope, organ-pipe harmonics, and supersonic Mach shock cones.',
    level: 'UG',
  },
  'class12-electrostatics-gauss': {
    hook: '3D Gaussian flux shells (Φ = q_enc/ε₀) and oscillating electric dipole τ = p × E.',
    level: 'UG',
  },
  'class12-potential-capacitance': {
    hook: 'Equipotential contours perpendicular to E and dielectric slabs in V-const vs Q-const.',
    level: 'UG',
  },
  'class12-current-electricity': {
    hook: 'Drude lattice drift, V = ε − Ir max power curve, 100 cm Meter Bridge, and RC charging.',
    level: 'UG',
  },
  'class12-magnetism-lorentz': {
    hook: 'Symplectic Boris Pusher helices, circles, and E×B cycloids with zero energy drift.',
    level: 'UG',
  },
  'class12-magnetism-matter': {
    hook: '2D domain alignment with Curie disorder (770°C) and soft-iron vs steel B–H hysteresis.',
    level: 'UG',
  },
  'class12-induction-lenz': {
    hook: '3D Faraday–Lenz plunging magnet, eddy-current tube braking, and LR current growth.',
    level: 'UG',
  },
  'class12-ac-circuits': {
    hook: 'Rotating LCR phasors, impedance Z, cos φ power factor, resonance curve & Q-factor.',
    level: 'UG',
  },
  'class12-em-waves': {
    hook: '3D transverse E ⊥ B plane wave, Poynting flux S, and circular polarization in dielectrics.',
    level: 'UG',
  },
  'class12-ray-optics': {
    hook: 'Watch a glass convex lens flip diverging in CS₂, prism δ–i curve, and telescope M.',
    level: 'UG',
  },
  'class12-wave-optics': {
    hook: 'YDSE + single-slit missing orders and 3-polarizer Malus transmission through crossed filters.',
    level: 'UG',
  },
  'class12-photoelectric': {
    hook: 'Lenard–Einstein emission thresholds, stopping potential K_max–ν, and de Broglie λ_e.',
    level: 'UG',
  },
  'class12-atoms-spectra': {
    hook: 'Rydberg hydrogen line spectra (Lyman/Balmer/Paschen) and 2πr = nλ standing waves.',
    level: 'UG',
  },
  'class12-nuclei': {
    hook: 'Measured BE/A curve (Fe-56 peak), Cadmium control rods (k), and exponential decay.',
    level: 'UG',
  },
  'class12-semiconductors': {
    hook: 'Shockley diode I–V, smoothed Full-Wave Bridge rectifier, and Boolean logic gates.',
    level: 'UG',
  },
  'jee-constraint-mechanics': {
    hook: '[Main+Adv] Movable wedge recoil, stacked friction breakaway, and sliding table chains.',
    level: 'PG',
  },
  'jee-rigid-body-advanced': {
    hook: '[Adv Heavy] Slipping vs toppling, instant rolling sweet spot, and center of percussion.',
    level: 'PG',
  },
  'jee-shm-gravity-advanced': {
    hook: '[Main+Adv] Cut-spring t=0⁺ snap, reduced mass ω = √(k/μ), and uniform gravity cavities.',
    level: 'PG',
  },
  'jee-fluids-solids-advanced': {
    hook: '[Main+Adv] Rotating paraboloid z(r), accelerating tank tilt, and self-weight rod stretch.',
    level: 'PG',
  },
  'jee-thermo-advanced': {
    hook: '[Main+Adv] Straight-line P–V heat flip V* and bi-directional P–V ↔ V–T ↔ P–T converter.',
    level: 'PG',
  },
  'jee-waves-doppler-advanced': {
    hook: '[Main+Adv] Composite string junction, end-correction pipe, and oblique Doppler S-curve.',
    level: 'PG',
  },
  'jee-electrostatics-advanced': {
    hook: '[Adv Heavy] Method of Images plate force, conducting cavities, and capacitor heat loss.',
    level: 'PG',
  },
  'jee-transient-circuits': {
    hook: '[Main+Adv] RLC damped energy oscillator and 3D resistor cube symmetry (5R/6, 3R/4, 7R/12).',
    level: 'PG',
  },
  'jee-emf-magnetism-advanced': {
    hook: '[Main+Adv] Iconic R/C/L sliding-rail triad, Boris B-strip reflection, and induced E_ind.',
    level: 'PG',
  },
  'jee-optics-advanced': {
    hook: '[Main+Adv] Slab-shifted YDSE, silvered lens P_eq = 2P_L + P_M, and moving mirror −m²v_O.',
    level: 'PG',
  },
  'jee-modern-physics-advanced': {
    hook: '[Adv Only] Coolidge X-ray λ_min + K_α spikes and Bateman sequential decay peak t_max.',
    level: 'PG',
  },
  'jee-main-electronics-labs': {
    hook: '[Main Only] Zener regulator burnout, logic timing waveforms & tricky 10 VSD = 11 MSD Vernier.',
    level: 'UG',
  },
};
