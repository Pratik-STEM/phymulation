/**
 * Active-Learning Metadata for all 24 Phymulation Modules:
 * 1. PRESET_EXPLANATIONS: 1-sentence physical explanations ("Try This" cards)
 * 2. LAB_CHALLENGES: Live verifiable mini-challenges per module
 * 3. EQUATION_LINKS: Bidirectional equation-term <-> 3D scene object & slider links
 */

const clamp01 = (x) => Math.max(0, Math.min(1, Number.isFinite(x) ? x : 0));

export const PRESET_EXPLANATIONS = {
  'classical-mechanics': {
    'Chaotic High-Energy Swing': 'Because double-pendulum energy allows full inversions, an initial 0.001° twin offset grows exponentially—revealing deterministic chaos.',
    'Small-Angle Quasi-Periodic': 'At small angles nonlinear couplings stay weak, so both pendulums exchange energy smoothly in nearly closed Lissajous beats.',
    '45° Drag vs Vacuum': 'Quadratic air resistance continuously removes mechanical energy, shortening range and curving the descent steeper than the vacuum parabola.',
    'Heavy Cannonball (Low Drag)': 'With a high mass-to-drag ratio, inertial momentum dominates air resistance, keeping the trajectory close to the ideal vacuum curve.',
  },
  'classical-rigid-body-top': {
    'Cuspidal Nutation + Precession': 'Releasing the top from zero azimuthal velocity forces it to dip downward first, converting gravitational potential into looping nutation cusps.',
    'Smooth Steady Precession': 'Matching initial precession rate Ω to mgL/(I₃ω₃) balances the gyroscopic torque smoothly with almost no vertical nodding.',
    'Dzhanibekov Intermediate Axis Flip': 'In torque-free space, rotation about the middle principal inertia axis I₂ is linearly unstable, causing periodic 180° flips.',
  },
  'classical-central-force': {
    'Rutherford α-Scattering Beam': 'Repulsive 1/r² Coulomb forces bend close-impact α-particles into hyperbolas while distant beams skim past nearly undeflected.',
    'Closed Kepler Ellipse (−k/r)': 'An exact −k/r potential satisfies Bertrand’s theorem and preserves the Laplace-Runge-Lenz vector, locking every orbit into a closed ellipse.',
    'Bertrand Isotropic Oscillator (r²)': 'A linear restoring force F = −kr also closes every bound orbit, forming symmetric centered ellipses with period independent of amplitude.',
    'Yukawa Precessing Rosette': 'Screening the 1/r potential with exp(−r/λ) breaks the hidden symmetry of Kepler’s problem, causing the periapsis to precess every revolution.',
  },
  'classical-three-body-lagrange': {
    'Figure-8 Choreography': 'Three equal masses chase each other along a single zero-angular-momentum figure-eight curve discovered numerically by Moore and Chenciner-Montgomery.',
    'Lagrange L₄ Trojan Orbit': 'At the 60° equilateral triangle vertex, combined gravity and centrifugal forces balance, letting a light third body co-orbit stably.',
    '3D Inclined Triple System': 'Tilting the outer perturber’s orbital plane drives Kozai-Lidov oscillations that trade eccentricity for inclination in 3D.',
    'Chaotic Binary Slingshot': 'Close three-body encounters lack analytic integrals of motion, violently ejecting the lightest star via gravitational slingshot.',
  },
  'classical-variational-brachistochrone': {
    'Classic Brachistochrone Race': 'An inverted cycloid trades an early steep drop for high speed across the middle, beating even the shortest straight-line path.',
    'Long-Span Dipping Cycloid': 'Over wide horizontal spans, the optimal cycloid dips below the target altitude before climbing back up to minimize total transit time.',
    'Tautochrone Isochronous Drop': 'Along a cycloid bowl, gravity’s tangential restoring force scales linearly with arc length s, making all release heights arrive in identical time.',
  },
  'classical-coriolis-foucault': {
    'Paris Foucault (λ = 49° N)': 'Earth’s vertical spin component Ω sin λ twists the Foucault pendulum’s plane clockwise by roughly 11.3° per hour without touching its pivot.',
    'North Pole Max Precession (λ = 90°)': 'Directly above the spin axis, the inertial frame rotates underneath at full Ω, precessing the swing plane through 360° every sidereal day.',
    'Equator Zero Precession (λ = 0°)': 'At the equator Earth’s rotation vector lies purely horizontal (sin λ = 0), so a Foucault pendulum never precesses.',
    'Coriolis Puck Deflection': 'Moving radially outward across a spinning turntable forces the free puck to curve sideways under −2m(ω × v) in the rotating frame.',
  },
  'classical-hamiltonian-liouville': {
    'Pendulum Separatrix Saddle Shear': 'Near the unstable upright saddle point, Hamiltonian flow stretches a compact phase patch into thin filaments while conserving exact area.',
    'Pendulum Trapped Libration': 'Inside the separatrix energy contour, orbits remain permanently trapped in closed clockwise oscillations around equilibrium.',
    'Double-Well Homoclinic Loop': 'A small kick pushes trajectories across the central barrier between symmetric potential wells along the homoclinic figure-eight.',
    'Anharmonic Differential Twist': 'Because oscillation frequency depends on amplitude, outer parts of the patch lag behind inner parts and wind into a spiral.',
  },
  'classical-coupled-oscillators': {
    'Beat Phenomenon (Energy Transfer)': 'Weak coupling splits normal-mode frequencies slightly, making total energy slosh periodically back and forth between the two masses.',
    'Symmetric Normal Mode (q₊)': 'Displacing both masses equally leaves the center spring unstretched, so the system oscillates cleanly at a single lower frequency √(k/m).',
    'Antisymmetric Normal Mode (q₋)': 'Moving the masses oppositely compresses the center coupling spring maximally, raising the normal frequency to √((k+2k_c)/m).',
    'Driven Resonance (ω_d ≈ ω₊)': 'Pumping energy near a natural eigenfrequency overwhelms light damping and drives huge steady-state amplitude growth.',
  },
  'fluid-bernoulli-venturi': {
    'Inviscid Water Venturi': 'Mass conservation (A₁v₁ = A₂v₂) accelerates water in the throat, dropping static pressure proportionally to ½ρ(v₂² − v₁²).',
    'Cavitation-Threshold Throat': 'Extreme constriction speeds up the flow until static throat pressure plunges toward vapor pressure, risking boiling cavitation bubbles.',
    'High-Viscosity Lossy Diffuser': 'Adding viscous head loss drains total mechanical pressure downstream so pressure never fully recovers back to P₁.',
  },
  'fluid-hydrostatics-torricelli': {
    'Wood Block Floating + Mid Orifice': 'Archimedes’ buoyancy floats the lighter block at submerged fraction ρ_obj/ρ_f while the open orifice shoots a parabolic jet at v = √(2gΔh).',
    'Iceberg (92% Submerged) Sealed': 'With 90% of seawater’s density, roughly 90% of the iceberg sits below the waterline while the sealed tank maintains constant head.',
    'Heavy Steel Sinks in Water': 'Because block density exceeds fluid density, weight overwhelms maximum displaced buoyancy and drives the block straight to the tank floor.',
    'Max-Range Torricelli (h_o = h/2)': 'Setting the orifice at half the water depth maximizes the horizontal parabolic landing range R = 2√(h_o(h − h_o)) = h.',
  },
  'fluid-karman-vortex': {
    'Classic Vortex Street (Re = 140)': 'Above Re ≈ 47, shear layers behind the cylinder destabilize into alternating clockwise and counterclockwise Kármán vortices.',
    'Steady Laminar Twin Eddies (Re = 25)': 'Viscous diffusion dominates inertia at low Reynolds number, locking two symmetric stationary recirculation bubbles behind the cylinder.',
    'High-Re Energetic Wake (Re = 240)': 'Higher inflow inertia sharpens vortex roll-up and increases the Strouhal shedding frequency f ≈ 0.21 U/D.',
    'Velocity Magnitude Map': 'Coloring speed highlights the fast boundary-layer acceleration squeezing around the top and bottom shoulders of the cylinder.',
  },
  'fluid-magnus-potential': {
    'Standard Upward Magnus Lift': 'Clockwise circulation speeds up airflow over the top and slows it underneath, lowering top pressure to generate upward Kutta-Joukowski lift.',
    'Zero Spin Symmetric Potential Flow': 'Without circulation Γ = 0, front-rear and top-bottom pressures cancel symmetrically—producing zero net lift (d’Alembert’s paradox).',
    'Critical Merged Stagnation (Γ = 4πRU)': 'At critical spin Γ = 4πRU, both stagnation points coalesce at the cylinder’s bottom pole; faster spin detaches them into the fluid.',
    'Reverse Downforce Spin (−Γ)': 'Reversing spin circulation flips the pressure asymmetry, pushing the cylinder downward like a Formula-1 front wing or topspin ball.',
  },
  'fluid-shallow-water': {
    'Shoaling Waves over Reef': 'Because shallow-water wave speed c = √(gH) slows over the submerged reef, crests bunch together and grow taller.',
    'Circular Wave Interference': 'Twin periodic sources radiate concentric ripples whose crests reinforce along hyperbolic constructive-interference fringes.',
    'Sloshing Basin Seiche': 'Driving near the fundamental basin mode sets up a standing seiche slosh with nodes in the middle and maximum amplitude at the walls.',
  },
  'fluid-viscous-poiseuille': {
    'Pipe Parabolic Laminar': 'Balancing pressure gradient against radial viscous shear yields Poiseuille’s exact parabolic flow profile with zero slip at the walls.',
    'Pure Couette Linear Shear': 'Zero pressure gradient with a moving upper plate produces constant shear stress and a clean linear velocity ramp.',
    'Adverse Pressure Backflow': 'An opposing pressure gradient pushes slow fluid near the stationary bottom wall backward while the top plate drags upper layers forward.',
    'Combined Poiseuille + Couette': 'Superposing wall shear and pressure drive shifts the peak velocity smoothly away from the centerline.',
  },
  'electrodynamics-lorentz': {
    'Pure Helical Cyclotron': 'A uniform magnetic field does zero work on the charge, bending perpendicular velocity into a circle while parallel speed glides along B.',
    'E × B Cycloid Drift': 'Crossed E and B fields accelerate and decelerate the charge asymmetrically each cycle, generating steady E×B drift perpendicular to both.',
    'Tilted B-Field Helix': 'Tilting the magnetic field vector tilts the entire cyclotron axis in 3D, with gyration spiraling strictly around B̂.',
    'Negative Charge (−q) Reversal': 'Flipping charge sign reverses both Lorentz gyration handedness and the electric-field acceleration direction.',
  },
  'quantum-hydrogen-orbitals': {
    '3d_z² Torus & Lobes (3,2,0)': 'The n=3, l=2, m=0 harmonic concentrates electron probability along ±z lobes ringed by an opposite-phase equatorial torus.',
    '1s Ground State (1,0,0)': 'With zero angular or radial nodes, the hydrogen ground state forms a spherically symmetric exponential probability cloud.',
    '2p_z Dumbbell (2,1,0)': 'Angular node cos θ = 0 splits the 2p_z wavefunction across the xy-plane into two opposite-phase lobes.',
    '3s Concentric Nodes (Cutaway)': 'Slicing open 3s reveals two spherical radial nodes where ψ crosses zero between concentric probability shells.',
    '3d_{x²-y²} Clover (3,2,2)': 'Superposing m = ±2 spherical harmonics produces a four-leaf clover with alternating wavefunction signs every 90°.',
    '4f Ring Multipole (4,3,1) Complex': 'Complex azimuthal eigenstates exp(imφ) carry quantized orbital angular momentum ħm, visible as a smooth phase rainbow around z.',
  },
  'optics-double-slit': {
    '532 nm Green Laser (Classic)': 'Monochromatic green waves diffract through twin slits and superpose into crisp Young fringes modulated by single-slit diffraction.',
    '633 nm Red HeNe Wide Fringes': 'Longer red wavelengths widen the path-difference angle λ/d, spreading the interference fringes farther apart on the screen.',
    '405 nm Violet Fine Fringes': 'Short violet wavelengths combined with wide slit separation d pack dozens of sharp high-frequency fringes across the detector.',
    'Wide Slit Diffraction Dominated': 'Widening each slit narrows its sinc²(β) diffraction envelope, extinguishing higher-order interference peaks early.',
  },
  'thermo-ideal-gas': {
    'Room Temp Argon (300 K)': 'Elastic 3D hard-sphere collisions rapidly relax particle speeds onto the theoretical Maxwell-Boltzmann curve at 300 K.',
    'Hot Fast Gas (1200 K)': 'Raising T fourfold doubles the root-mean-square speed √(3k_B T/m), flattening and broadening the velocity distribution.',
    'Cryogenic Slow Gas (80 K)': 'Cooling to 80 K compresses speeds into a sharp, narrow low-velocity peak near the left side of the histogram.',
    'Adiabatic Compression Ready': 'Lower the piston slowly with isothermal mode off to watch PV^γ = const work heat the gas particles in real time.',
  },
  'relativity-spacetime-geodesics': {
    'GR Rosette Precession': 'Einstein’s −3GM L²/(c²r⁴) spacetime curvature correction advances the perihelion each orbit, weaving an open precessing rosette.',
    'Newtonian Closed Ellipse': 'Turning GR off restores exact inverse-square gravity, locking the planet back onto a non-precessing closed Kepler ellipse.',
    'Planet + Natural Satellite (Moon)': 'Live N-body Verlet integration captures a moon orbiting its host planet even as both sweep together around the central star.',
    'Binary Stars + Orbiting Planet': 'Two orbiting massive stars dynamically warp the spacetime funnel beneath an outer circumbinary planet.',
    'Multi-Planet System (3 Planets)': 'Inner, middle, and outer worlds carve nested wells while precessing faster the closer they orbit to the central star.',
  },
  'math-fourier-harmonics': {
    'Square Wave Gibbs Phenomenon (N=15)': 'Summing odd harmonics sharpens jump discontinuities, yet a persistent ~9% Gibbs overshoot remains beside every step.',
    'Lanczos σ-Filtered Square Wave': 'Multiplying each Fourier coefficient by sinc(k/N) damps ringing ripples cleanly at the expense of slightly softer corners.',
    'Sawtooth Spectral Waterfall (N=12)': 'A sawtooth wave contains every integer harmonic decaying as 1/n, visible as cascading amplitudes down the frequency axis.',
    'Bessel Drumhead Mode (m=2, n=2)': 'Circular membrane standing waves follow J_m(α_{mn} r/R) cos(mθ), creating concentric radial and diametric nodal lines.',
    'Symmetric Radial Mode (m=0, n=3)': 'With angular index m = 0, the drumhead vibrates azimuthally symmetrically with three circular zero-displacement rings.',
  },
  'math-complex-conformal': {
    'Domain-Colored z² Surface': 'Mapping w = z² doubles every polar angle and halves domain angles, creating a saddle sheet with a branch zero at the origin.',
    '1/z Pole Singularity': 'Complex inversion sends the origin to infinity—towering as a 1/r pole spike while wrapping phase colors tightly around zero.',
    'Riemann Surface Helicoid ln(z)': 'Plotting Im(ln z) = arg(z) reveals the multi-valued spiral staircase winding endlessly around the branch point at z = 0.',
    'Joukowski Conformal Grid Morph': 'Watch z + a²/z continuously morph concentric circles into a cambered aerodynamic Joukowski airfoil.',
  },
  'math-vector-calculus': {
    'Pure Vortex (Max Curl, Zero Div)': 'Particles circulate cleanly around the axis while fluid neither piles up nor escapes—spinning the paddlewheel with zero net flux.',
    'Radial Source (Max Div, Zero Curl)': 'Fluid pours radially outward through the closed Gaussian surface (positive flux/divergence) without twisting the paddlewheel.',
    'Beltrami Eigenfield (∇×F = F)': 'In a helical Beltrami flow, curl lines run parallel to velocity everywhere, driving helical streamlines across 3D space.',
    'Hyperbolic Saddle Shear': 'Inflow along one axis squeezes into outflow along the perpendicular axis, producing pure deformation with zero net rotation or divergence.',
  },
  'math-special-functions': {
    'Octupole Harmonic Y₃² (l=3, m=2)': 'Degree l=3, order m=2 carves two polar nodal cones and four azimuthal sign petals across the 3D harmonic surface.',
    'Quadrupole Zonal Y₂⁰ (l=2, m=0)': 'Axially symmetric P₂(cos θ) = ½(3cos²θ − 1) stretches the poles positively and pinches the equator negatively.',
    'Complex Multipole Y₄³ (l=4, m=3)': 'Complex harmonics encode azimuthal winding phase exp(imφ) in color around the polar axis.',
    'High-Order Sectoral Y₆⁴ (l=6, m=4)': 'Higher indices increase radial and angular zero crossings, sculpting intricate quantum/multipole lobes.',
  },
  'math-dynamical-eigensystems': {
    'Lorenz Butterfly (ρ = 28)': 'Two trajectories starting just 0.001 apart spiral identically at first before jumping unpredictably between opposite butterfly wings.',
    'Rössler Chaos Band (c = 5.7)': 'Rössler trajectories spiral outward on a plane and fold smoothly back onto a Mobius-like chaotic band.',
    '3D Spiral Sink (σ<0, λ₃<0)': 'With all eigenvalues having negative real parts, every 3D trajectory spirals inexorably inward toward the origin.',
    '3D Saddle-Focus (σ<0, λ₃>0)': 'Negative planar real part σ attracts horizontally while positive λ₃ ejects trajectories vertically along the unstable Y-eigenvector.',
  },
  'classical-newton-collisions': {
    "1-Ball Newton's Cradle": 'Momentum transfers sequentially down the equal-mass chain so 1 incoming sphere pops exactly 1 outgoing sphere off the far end.',
    '2-Ball Symmetry Wave': 'Dropping 2 balls transfers twice the momentum and kinetic energy, forcing exactly 2 balls out so both Σmv and Σ½mv² stay satisfied.',
    'Heavy vs Light Bounce': 'When a heavy mass hits a lighter stationary mass elastically, the lighter sphere shoots ahead at nearly twice the incoming speed.',
    '90° Glancing Split': 'In an elastic off-center collision between equal masses, the two outgoing velocity vectors separate at exactly 90°.',
  },
  'optics-lenses-mirrors': {
    'Real Inverted Camera (d₀ > 2f)': 'Placing the object beyond 2f forms a smaller, inverted real image between f and 2f—just like a camera lens.',
    'Magnifying Glass (Virtual d₀ < f)': 'Bringing an object inside the focal length prevents rays from converging, producing an enlarged upright virtual image.',
    'Diverging Lens Virtual': 'A concave diverging lens always spreads incoming light, forming a reduced upright virtual image on the object side.',
    'Diamond TIR (n=2.42, 42°)': 'Diamond’s high index n = 2.42 gives a tiny 24.4° critical angle, trapping rays internally via Total Internal Reflection.',
  },
  'optics-standing-waves-doppler': {
    '3rd Harmonic (4 Nodes)': 'Three vibrating loops resonate between four zero-motion nodal points at frequency f₃ = 3f₁.',
    'Fundamental n = 1': 'The fundamental mode oscillates in a single loop with wavelength λ₁ = 2L equal to twice the string length.',
    'Subsonic Doppler (0.6 M)': 'Wavefronts compress ahead of the moving source (higher perceived pitch) and stretch apart behind it.',
    'Supersonic Mach Cone (1.4 M)': 'Moving faster than the waves leaves trailing wavefronts overlapping along a conical Mach shock boundary.',
  },
  'electrodynamics-fields-induction': {
    'Electric Dipole (+q / −q)': 'Field lines and the free positive test charge arc cleanly out of the +q source and curve straight into −q.',
    'Like Charge Repulsion (+ / +)': 'Two same-sign charges repel along field lines that bend away from the zero-field symmetry plane between them.',
    'Slow Coil Dip (Low EMF)': 'Moving the magnet slowly gives gentle dΦ_B/dt, generating modest alternating voltage across the solenoid.',
    'Fast High-N Surge (Lenz)': 'Multiplying coil turns N and oscillation speed sharply amplifies induced voltage E = −N dΦ_B/dt.',
  },
  'class8-electromagnet-heating': {
    'Soft Iron Magnet (40T)': 'Soft iron core boosts magnetic field strength by μ_r ≈ 8, deflecting the compass sharply and lifting paperclips.',
    'Reversed Polarity Test': 'Flipping battery polarity reverses coil current direction—swinging the compass needle cleanly to the opposite angle.',
    'Glowing Nichrome Heater': 'High-resistivity Nichrome heats rapidly under I²R power, glowing dull red to bright orange without melting.',
    'Overloaded Thin Fuse': 'Thin Tin-Lead fuse wire heats past its 232 °C melting point, snapping open with sparks to protect the circuit.',
  },
  'class8-forces-friction': {
    'Balanced Static Lock': 'When net push stays below f_s,max = μ_s mg, interlocking surface bumps lock the crate at zero acceleration.',
    'Break Static Threshold': 'Pushing past μ_s mg breaks static friction so weaker kinetic friction μ_k takes over and speeds up the crate.',
    'Ice Zero-Drag Glide': 'Smooth ice lowers μ_s to 0.08, allowing small forces to accelerate the crate effortlessly.',
    'Long Wrench High Torque': 'Doubling lever arm d doubles turning torque τ = F·d on the nut or door hinge.',
  },
  'class8-pressure-winds': {
    'Sharp Nail High Pressure': 'Concentrating 80 N onto a tiny 1.5 cm² tip skyrockets pressure P = F/A and sinks deep into the foam.',
    'Wide vs Upright Brick': 'Spreading the same brick weight over its wide 180 cm² face cuts pressure to one-third compared to upright.',
    'Middle Hole Max Range': 'Torricelli jets satisfy R = 2√(h(H−h)), peaking symmetrically when the hole sits halfway down the tank.',
    'Spinning Tropical Cyclone': 'Coriolis deflection twists radial inflow toward the warm Low-Pressure eye into a rotating vortex.',
  },
  'class8-matter-particles': {
    'Vibrating Solid Crystal (-12°C)': 'Lennard-Jones cohesion locks cold particles into an ordered hexagonal crystal vibrating gently in place.',
    'Flowing Liquid Pool (36°C)': 'Warming gives particles enough energy to slide freely over neighbors while pooling near the bottom.',
    'Hot Gas Expansion (130°C)': 'High thermal speeds break interparticle attraction, filling the entire chamber up to the piston.',
    'Compressed Gas Piston': 'Large empty spaces between gas particles let the piston compress easily compared to dense liquids or solids.',
  },
  'class8-light-optics': {
    'Convex Lens Real Inverted': 'Light from outside focal length f converges on the far side into an inverted real image captured on a screen.',
    'Magnifying Virtual Image': 'Placing the candle closer than f makes rays diverge, producing an enlarged upright virtual image.',
    'Concave Mirror Focus': 'Parallel rays reflect through focal point F while spherical mirror curvature forms a real inverted focus.',
    'Plane Mirror Laser Protractor': 'Incident laser rays always satisfy ∠i = ∠r while plane mirrors laterally invert virtual images.',
  },
  'class8-sky-astronomy': {
    'Summer Solstice (Day 172)': 'Northern hemisphere tilts maximally toward the Sun (+23.4° declination), bringing high noon sun and long days.',
    'Solar Eclipse Alignment': 'Moon sits directly between Earth and Sun along the synodic New Moon alignment.',
    'Full Moon / Lunar Eclipse': 'Earth sits between Sun and Moon, lighting 100% of the Moon’s Earth-facing hemisphere.',
    'Kolkata Sundial Sweep': 'Track the vertical gnomon shadow sweeping clockwise across N-E-S-W from sunrise to sunset at 22.6° N.',
  },
  'class8-density-floatation': {
    'Wood Floats (52% Sub)': 'Pine wood (520 kg/m³) displaces just 52% of its volume in fresh water before buoyant force balances weight.',
    'Stone Displaces Eureka': 'Denser irregular stone sinks completely, overflowing an exact volume ΔV equal to its own size into the beaker.',
    'Rubber Floats in Saltwater': 'Dissolved salt raises liquid density to 1150 kg/m³, floating rubber (1120 kg/m³) that sinks in fresh water.',
    'Iceberg Tip (92% Sub)': 'Ice sits slightly below water density (917 kg/m³), keeping ~92% hidden beneath the surface.',
  },
  'class8-sound-lab': {
    'Middle C Guitar (262 Hz)': 'Fundamental plucked string tone at 262 Hz with soft triangle overtones and λ ≈ 1.31 m.',
    'High Pitch Whistle (740 Hz)': 'Nearly triples frequency, crowding oscilloscope crests and compressions tightly together.',
    'Deep Loud Drum (120 Hz)': 'Large membrane amplitude drives wide air-dot swings and high decibel loudness at low pitch.',
    'Soft Whisper Wave': 'Tiny vibration amplitude keeps frequency identical while lowering decibels dramatically.',
  },
  'class8-electrostatics': {
    'Glass Rod Induction (+)': 'Positive glass rod held near pulls (−) electrons up to the cap, leaving (+) charges repelling both gold leaves.',
    'Ebonite Conduction (−)': 'Direct contact shares excess (−) charge onto the electroscope so leaves remain permanently diverged.',
    'Protected Lightning Rod': 'Sharp grounded copper spike safely channels thundercloud discharge straight to Earth.',
    'Unprotected Roof Strike': 'Without a conductor, induced (+) charge builds on the roof edge creating severe strike risk.',
  },
  'class9-motion-graphs': {
    'Zero Disp, 40m Distance': 'Car slows, reverses past start, and accumulates distance while displacement returns near zero.',
    'Constant Speed Cruise': 'Zero acceleration produces uniform breadcrumb spacing and a flat horizontal v–t graph.',
    'High-a Drag Launch': 'Constant +6 m/s² widens breadcrumb gaps quadratically while x–t curves upward steeply.',
    'UCM Centripetal Arena': 'Velocity vector stays tangent while inward a_c turns it—cut the string to fly straight!',
  },
  'class9-forces-momentum': {
    'Elastic Head-On': 'Restitution e = 1 conserves both total momentum and kinetic energy across the collision.',
    'Sticky Inelastic Crash': 'e = 0 locks both gliders together after impact while total momentum stays perfectly conserved.',
    'Cannon Recoil (p₀ = 0)': 'Press Fire to launch the light projectile forward while the heavy cannon recoils backward.',
    'Moon vs Earth Weight': 'Mass stays 10 kg invariant on the beam balance while weight drops 6× on the Moon.',
  },
  'class9-work-energy-machines': {
    'Frictionless Coaster Swap': 'Zero friction keeps K + U strictly constant across hills and valleys of the track.',
    'Negative Work (θ = 140°)': 'Pulling backward past 90° makes cos θ < 0 so the force removes energy from the crate.',
    'Class 2 Wheelbarrow Lever': 'Load sits between fulcrum and effort, giving mechanical advantage MA > 1.',
    '6-Pulley Block & Tackle': 'VR = 6 divides required effort sharply while pulling six times more rope length.',
  },
  'class9-sound-waves': {
    'Air Compression Wave': 'Watch red tracer particles oscillate back and forth in place while yellow compressions travel right.',
    'Vacuum (Zero Sound!)': 'Removing all air molecules halts sound propagation completely (v = 0 m/s).',
    'Too Close for Echo (10m)': 'Round-trip arrives under 100 ms so the human ear merges echo with the original shout.',
    'Deep Ocean SONAR (240m)': 'Seawater sound travels 4.3× faster than air, measuring seafloor depth accurately via d = vt/2.',
  },
  'class9-atomic-models': {
    'Head-On 180° Backscatter': 'Impact parameter b = 0 sends α-particles straight back toward the emitter off the nucleus.',
    'Thomson Plum Pudding': 'Diffuse positive charge causes only tiny < 1° jiggles with zero backscattering.',
    'Carbon-14 Isotope': 'Same atomic number Z = 6 (Carbon) with 2 extra neutrons raising mass number A = 14.',
    'Sodium Ion (Na⁺)': 'Removing 1 outer M-shell electron leaves a stable octet and net +1 e charge.',
  },
  'class9-measurements-pendulum': {
    'Small Angle 1 m Pendulum': 'Near 15° initial angle, T ≈ 2.01 s matches T = 2π√(L/g) closely.',
    'Large Nonlinear Swing (70°)': 'Beyond 45°, the nonlinear sin θ restoring torque noticeably lengthens the period.',
    'Vernier +0.1mm Zero Error': 'Subtracting positive zero error e₀ removes systematic over-reading.',
    'Screw Gauge Thin Wire': 'Micrometer thimble resolves 0.01 mm steps for accurate wire gauge measurement.',
  },
  'class9-buoyancy-archimedes': {
    'Iron Sinks in Water': 'Iron (7870 kg/m³) far exceeds water density so it sinks while shedding displaced fluid weight.',
    'Iron Floats in Mercury!': 'Liquid mercury (13,600 kg/m³) is denser than iron, buoying the solid block cleanly.',
    'Half-Submerged Copper': 'Half volume dipped creates half upthrust and half the maximum spring-balance drop.',
    'Aluminum in Oil': 'Lower oil density reduces buoyant upthrust compared to fresh water or brine.',
  },
  'class9-thermal-expansion': {
    'Winter Frozen Lake (-2°C)': '0°C ice floats on top while dense 4°C water rests at the bottom keeping fish alive.',
    'Spring Mixing (4°C Peak)': 'Warming ice surface toward 4°C increases density and overturns lake layers.',
    'Hot Brass-Steel Strip': 'Higher brass α forces the heated bimetallic strip to curve downward toward steel.',
    'Heated Ball Stuck in Ring': 'Thermal expansion widens the heated sphere until it can no longer fit through the ring.',
  },
  'class10-light-optics': {
    'Convex Lens (u > 2F)': 'Forms a real, inverted, diminished image between F and 2F.',
    'Magnifying Glass (u < F)': 'Placing object inside focal length generates an enlarged upright virtual image.',
    'Glass Slab Lateral Shift': 'Emergent ray stays parallel to incident ray, shifted sideways by d = t sin(i−r)/cos r.',
    'Diamond TIR (θ_c = 24.4°)': 'High refractive index (2.42) gives tiny critical angle 24.4°, trapping light inside.',
  },
  'class10-eye-dispersion': {
    'Myopia Corrected (−1.25 D)': 'Concave lens diverges rays slightly so focus lands back squarely on the retina.',
    'Hypermetropia (+2.0 D)': 'Convex lens adds converging power to pull focus forward onto the retina.',
    'White Light Prism Rainbow': 'Cauchy dispersion splits white light into 7 spectral bands with violet bending most.',
    'Rayleigh Blue Sky Scatter': 'Short wavelengths scatter as λ⁻⁴, illuminating the daytime sky blue.',
  },
  'class10-dc-circuits': {
    'Parallel Load Sharing': 'Both resistors see full 12 V supply while currents split inversely with R.',
    'Series Voltage Divider': 'Single current flows through both resistors, dividing supply voltage across them.',
    'Tungsten Non-Ohmic V–I': 'Heating raises filament resistance, bending the V–I curve downward from linearity.',
    'Overload Trips 15A MCB!': 'Simultaneous AC + Heater + Fridge pulls >15 A and safely trips the MCB cutoff.',
  },
  'class10-magnetic-effects': {
    'Biot–Savart Circular Loop': '32-segment Biot–Savart sum shows concentric magnetic rings wrapping the copper loop.',
    'Fleming Left-Hand Kick': 'Orthogonal F, B, I triad shows Lorentz force swinging the wire perpendicular to field.',
    'DC Split-Ring Motor': 'Split-ring commutator flips current every half-turn so torque keeps spinning one way.',
    'Step-Up Transformer': 'Raising N_s > N_p steps 220 V AC up proportionally to V_s = V_p (N_s / N_p).',
  },
  'class10-calorimetry': {
    'Aluminum High c Jump': 'High specific heat (900 J/kg·K) lifts equilibrium water temperature strongly.',
    'Lead Low c Drop': 'Low specific heat (128 J/kg·K) stores little thermal energy per degree.',
    '0°C Melting Plateau': 'Incoming heat melts ice at constant 0 °C before temperature can rise.',
    '100°C Boiling Plateau': 'Latent heat of vaporization holds boiling water flat at 100 °C.',
  },
  'class10-radioactivity': {
    'Aluminum Stops α & β': 'Paper halts α, aluminum foil blocks both α and β, while γ penetrates through.',
    'Rapid Decay (T½ = 3 s)': 'Half of remaining radioactive nuclei decay every 3 seconds.',
    'U-235 Fission Split': 'Thermal neutron splits Uranium-235 into Ba-141, Kr-92, neutrons, and energy.',
    'D–T Solar Fusion': 'Fusing Deuterium and Tritium yields Helium-4, a neutron, and 17.6 MeV.',
  },
  'class11-measurements': {
    'Vernier +0.02 cm Zero Error': 'Subtract systematic positive zero error before finalizing length.',
    'Screw Gauge Wire (0.246 cm)': 'High-precision 0.001 cm least count resolves thin wire diameter cleanly.',
    'Error: P = a³b²/(√c·d)': 'Cubed exponent a³ magnifies uncertainty three times as fast as d.',
    'Young Modulus d² Sensitivity': 'Squaring diameter d doubles its fractional error contribution to Y.',
  },
  'class11-kinematics-plane': {
    'Vacuum vs Quad Drag': 'Quadratic air drag shortens range dramatically and steepens the descent curve.',
    'Uphill Incline Launch (20°)': 'Exact ground-line intersection handles tilted uphill landing cleanly.',
    'Sinusoidal a(t) Integration': 'Numerical integration transforms sinusoidal acceleration into v(t) and x(t).',
    'Rain Tilts in Man Frame': 'Moving into the man’s reference frame tilts vertical rain backward.',
  },
  'class11-laws-of-motion': {
    'Optimum Zero-Friction Bank': 'Normal force tilts inward to provide full centripetal acceleration with f = 0.',
    'Skid Outward (v > v_max)': 'Exceeding upper static grip bound pushes the car off the outer shoulder.',
    'Angle of Repose Drop': 'Static friction drops sharply to weaker kinetic friction past tan⁻¹(μ_s).',
    'Free-Fall Weightless (a=-g)': 'Upward pseudo-force cancels mg, reading near zero on the elevator scale.',
  },
  'class11-work-energy-collisions': {
    'String Slackens Mid-Loop!': 'Tension hits zero past the horizontal, sending the bob into free-fall parabola.',
    'Full Taut Loop (u > √5gR)': 'Excess bottom kinetic energy sustains positive tension all around the top.',
    'Double Well Tunnel Barrier': 'Lower E traps the particle inside one valley; raising E connects both wells.',
    '90° Equal-Mass Elastic Hit': 'Equal-mass oblique elastic collision splits outgoing tracks at 90°.',
  },
  'class11-rotational-motion': {
    'Rolling Race (25° Ramp)': 'Solid sphere wins because its small β = 0.4 puts more energy into forward speed.',
    'Skater Pulls Arms In!': 'Shrinking radius r slashes inertia I and spikes spin speed ω = L/I.',
    'Skater Wide Arms': 'Extended weights raise I dramatically, slowing spin while L stays constant.',
    'Steep 42° Sprint': 'Higher ramp slope scales every racer’s acceleration proportionally.',
  },
  'class11-gravitation': {
    'Circular Orbit (1.00 v_o)': 'Exact circular speed keeps radius constant under Velocity Verlet.',
    'Kepler Ellipse (1.22 v_o)': 'Bound orbit sweeps equal areas in equal times around central mass.',
    'Parabolic Escape (1.414 v_o)': 'Total mechanical energy crosses zero, escaping gravitational pull forever.',
    'Sub-Orbital Crash (0.78 v_o)': 'Insufficient tangential speed curves directly back into planet surface.',
  },
  'class11-elasticity-solids': {
    'Steel Elastic Region': 'Linear reversible Hookean stretch before plastic yielding begins.',
    'Steel Necking Near Snap': 'Past yield stress, plastic thinning accelerates until fracture.',
    'Brittle Glass Fracture': 'Breaks abruptly with negligible plastic deformation warning.',
    'Rubber High Strain': 'Large reversible stretch with high Poisson lateral thinning.',
  },
  'class11-fluids-extended': {
    'Steel in Thick Glycerin': 'Viscous drag grows quickly until flattening velocity at terminal v_T.',
    'Smaller Bubble Inflates Big!': 'Smaller radius produces higher excess pressure 4T/r, emptying into big bubble.',
    'Water Capillary Rise (0°)': 'Wetting concave meniscus climbs narrow glass tubes following Jurin’s law.',
    'Mercury Depression (135°)': 'Non-wetting convex meniscus pushes liquid level below the reservoir surface.',
  },
  'class11-thermal-properties': {
    'Sun Photosphere (5800 K)': 'Wien peak sits right inside the visible yellow-green band (~500 nm).',
    'Blue Supergiant (11000 K)': 'Hotter stars shift peak into UV and emit dramatically higher σT⁴ flux.',
    'Copper–Iron Junction PDE': 'Poorer conductor iron sustains the much steeper steady temperature slope.',
    'Rapid Coffee Cooling': 'Higher Newton cooling constant k drives faster exponential decay to T_env.',
  },
  'class11-thermodynamics': {
    'Carnot Engine (650K / 300K)': 'Maximum possible efficiency η = 1 − 300/650 ≈ 53.8%.',
    'Monoatomic Otto (γ=1.67)': 'Higher heat-capacity ratio boosts theoretical Otto compression efficiency.',
    'Rectangular Work Loop': 'Easy visual verification of net work W = ΔP·ΔV.',
    'Adiabatic vs Isothermal γ': 'Adiabatic pressure drops steeply as V^(−γ), γ× steeper than isothermal.',
  },
  'class11-kinetic-theory': {
    'Helium Fast Distribution': 'Tiny molar mass launches helium speeds far higher than N₂ or CO₂.',
    'Room Temp Nitrogen (300 K)': 'Classic diatomic gas (f=5, γ=1.40) at room temperature.',
    'Hot CO₂ (800 K)': 'High temperature stretches the distribution tail while keeping f=6.',
    'Cryogenic N₂ (120 K)': 'Cooling sharpens and shifts Maxwell–Boltzmann speeds sharply left.',
  },
  'class11-oscillations-shm': {
    'Pure SHM Ellipse': 'Undamped energy exchange traces a closed ellipse in (x, v) phase space.',
    'Underdamped Spiral': 'Weak damping shrinks amplitude smoothly, spiraling inward to rest.',
    'Critically Damped (ζ=1)': 'Returns fastest to equilibrium with zero wasted overshoot.',
    'Resonance Peak (ω_d=ω₀)': 'Matching driving frequency spikes steady-state amplitude.',
  },
  'class11-waves-acoustics': {
    'Subsonic Doppler (0.65 M)': 'Wavefronts bunch tightly ahead of the moving source and stretch behind.',
    'Supersonic Mach Cone (1.4 M)': 'Source outruns its own waves, forging a Mach shock cone (θ = arcsin 1/M).',
    '6 Hz Acoustic Beats': '256 Hz + 262 Hz produce clear 6 Hz amplitude pulsing.',
    'Closed Pipe 3rd Harmonic': 'Closed boundary allows only odd standing harmonics (1, 3, 5…).',
  },
  'class12-electrostatics-gauss': {
    'Off-Center Enclosed +4 μC': 'Moving +4 μC off-center alters local flux density while keeping Φ_net locked.',
    'External Charge (Φ_net = 0)': 'Field lines entering one side exit the opposite side, summing net flux to zero.',
    'Dipole Torque Oscillation': 'Restoring torque τ = p × E oscillates dipole about stable 0° alignment.',
    'Near Unstable 170° Peak': 'Potential energy U = −p·E peaks near 180° before tipping sharply.',
  },
  'class12-potential-capacitance': {
    'Constant V + Dielectric In': 'Extra charge flows in from battery, boosting capacitance and stored energy U.',
    'Isolated Q + Dielectric In': 'Locked charge forces voltage V and energy U = Q²/2C down by factor K.',
    'Empty Air Capacitor': 'Baseline air gap capacitance with K = 1.',
    'Dipole Equipotential Map': 'Perpendicular E = −∇V field lines cross closed equipotential rings.',
  },
  'class12-current-electricity': {
    'Balanced Bridge (l=40cm)': 'Ratio l/(100−l) matches R/S, dropping galvanometer needle to zero.',
    'Hot Metal High Resistance': 'Violent ion vibrations slash τ and slow electron drift velocity.',
    'Max Power Transfer (R=r)': 'Load power peaks when external resistance matches cell internal resistance r.',
    'RC Charging Curve': 'Reaches 63.2% of full charge at one time constant τ = RC.',
  },
  'class12-magnetism-lorentz': {
    'Pure Magnetic Helix': 'Symplectic Boris Pusher maintains exact kinetic energy across every turn.',
    'Closed Circle (90°)': 'Perpendicular entry traces a closed Larmor circle with zero pitch.',
    'E×B Cycloid Drift': 'Crossed E and B fields superimpose steady E/B drift perpendicular to both.',
    'Antimatter Reverse Curve': 'Flipping sign of q/m curves the helix opposite under the same B field.',
  },
  'class12-magnetism-matter': {
    'Aligned Ferromagnet': 'Microscopic domains snap parallel to external field H below T_C.',
    'Above Curie Temp (Disorder!)': 'Thermal agitation above 770°C destroys ferromagnetic domain alignment.',
    'Soft Iron Transformer Core': 'Narrow B–H hysteresis loop minimizes AC heat loss per cycle.',
    'Hard Steel Permanent Magnet': 'Wide loop provides strong retentivity and coercivity.',
  },
  'class12-induction-lenz': {
    'Rapid Lenz Repulsion': 'Faster plunging speed drives larger opposing EMF ε = −N dΦ/dt.',
    'Gentle Flux Sweep': 'Slow magnet motion induces weak smooth voltage.',
    'High-Turn Solenoid': 'Doubling coil turns N doubles induced Faraday EMF.',
    'Plastic Tube Free Drop': 'Non-conductive plastic produces zero eddy-current braking.',
  },
  'class12-ac-circuits': {
    'Exact LCR Resonance (cos φ=1)': 'X_L cancels X_C so impedance hits R and power factor equals 1.',
    'Inductive Lagging (XL > XC)': 'Current lags behind voltage phasor at high drive frequency.',
    'Capacitive Leading (XC > XL)': 'Current leads ahead of voltage phasor at low drive frequency.',
    'Sharp High-Q Resonance': 'Low resistance creates a tall, narrow resonance peak.',
  },
  'class12-em-waves': {
    'Vacuum Linear Polarized': 'E and B oscillate orthogonally in phase carrying Poynting flux S.',
    'Circularly Polarized Helix': '90°-shifted Ey and Ez trace a rotating helical field envelope.',
    'Slowed in Glass (n = 1.5)': 'Speed slows to c/1.5 and wavelength compresses proportionally.',
    'Diamond Compression (n = 2.2)': 'Dense medium cuts wave speed under half of vacuum c.',
  },
  'class12-ray-optics': {
    'Glass Lens in Air (f > 0)': 'Standard converging behavior when n_lens > n_air.',
    'Glass in CS₂ (Flips Diverging!)': 'Higher surrounding index inverts Lens Maker sign to concave.',
    '60° Prism δ_m U-Curve': 'Minimum deviation occurs symmetrically when i = e.',
    'High-Power Telescope (18×)': 'Long objective f_o divided by short eyepiece f_e yields 18× magnification.',
  },
  'class12-wave-optics': {
    'Missing Order (d/a = 3)': 'Every 3rd bright fringe vanishes under single-slit diffraction zeros.',
    'Single-Slit Diffraction': 'Wide central maximum flanked by decaying secondary bands.',
    '45° Polarizer Restores Light!': 'Inserting 45° middle polarizer between crossed filters unlocks 12.5% light.',
    'Crossed Blocked (θ₂ = 0°)': 'Orthogonal polarizers extinguish transmitted intensity completely.',
  },
  'class12-photoelectric': {
    'UV on Cesium (High K_max)': 'Short UV photons far exceed Cesium’s 2.14 eV work function.',
    'Red Light Below Threshold': 'Zero electrons escape zinc regardless of intensity when hν < φ₀.',
    'Sodium Visible Emission': 'Violet/blue photons easily liberate electrons from sodium.',
    '100 V Electron (1.23 Å)': 'Accelerated electron exhibits X-ray scale de Broglie wavelength.',
  },
  'class12-atoms-spectra': {
    'Balmer H-α Red (3 → 2)': 'Famous visible red emission line near 656 nm.',
    'Balmer H-β Cyan (4 → 2)': 'Visible cyan-blue spectral transition near 486 nm.',
    'Lyman UV Jump (2 → 1)': 'High-energy ultraviolet drop down to ground state.',
    'Quantized n = 4 Standing Wave': 'Exact integer 4 cycles constructively reinforce around 2πr.',
  },
  'class12-nuclei': {
    'Iron-56 Stability Peak': 'Highest measured BE/A = 8.79 MeV divides fusion and fission zones.',
    'Critical Steady Core (k=1)': 'Control rods absorb excess neutrons to sustain steady power.',
    'Supercritical Surge!': 'Withdrawing rods pushes k > 1 for growing chain reactions.',
    '400-Nuclei Exponential Decay': 'Follows N₀e^(−λt) with constant half-life T½ = ln 2 / λ.',
  },
  'class12-semiconductors': {
    'Silicon Forward Surge (0.8 V)': 'Past 0.7 V knee voltage, Shockley current rises exponentially.',
    'Reverse Bias Depletion (−3 V)': 'Reverse bias widens barrier and blocks majority carriers.',
    'Smoothed Full-Wave Bridge': 'Filter capacitor bridges rectified half-cycles into low-ripple DC.',
    'XOR Digital Gate': 'Outputs HIGH whenever inputs A and B differ.',
  },
  'jee-constraint-mechanics': {
    'Equal-Mass Recoiling Wedge': 'Lighter wedge recoils strongly left as block accelerates down.',
    'Heavy Fixed-Like Wedge': 'Large M/m ratio approaches fixed-incline behavior.',
    'Smooth Chain Drop (μ=0)': 'Acceleration climbs linearly with hanging fraction x/L.',
    'Stacked Block Breakaway': 'Interface breaks static lock right at critical force F_c1.',
  },
  'jee-rigid-body-advanced': {
    'Topples Before Slipping!': 'High push line exceeds h = b/2μ_s so corner tips first.',
    'Slips Safely Flat': 'Low push keeps normal reaction safely inside base footprint.',
    'Sweet Spot y = 2L/3 (J_h=0)': 'Center of percussion completely eliminates horizontal hinge jerk.',
    'Sphere Sweet Spot (0.4 R)': 'Strikes solid sphere at I/mR for zero-friction pure rolling.',
  },
  'jee-shm-gravity-advanced': {
    'Uniform Cavity Field': 'Superposition cancels position terms leaving strictly constant g inside.',
    'Instant t=0⁺ Cut String': 'Top mass snaps upward while cut string drops tension instantaneously.',
    'Reduced Mass ω': 'Both blocks oscillate about COM with effective inertia μ = m₁m₂/(m₁+m₂).',
    'Equal-Mass System': 'Symmetrical μ = m/2 doubles ω² relative to single fixed block.',
  },
  'jee-fluids-solids-advanced': {
    'Fast Vortex Paraboloid': 'Centrifugal head lifts outer rim sharply as ω²r²/2g.',
    '45° Tilt (a = g)': 'Equal horizontal and vertical g tilt free water surface to exact 45°.',
    'Clamped Thermal Stress': 'Prevented thermal expansion builds huge compressive stress YαΔT.',
    'Long Heavy Cable': 'Quadratic L² scaling boosts self-weight stretch rapidly.',
  },
  'jee-thermo-advanced': {
    'Monoatomic Straight Line': 'Pins exact heat-reversal volume V* = (5/8)(P₀/α).',
    'Diatomic Heat Flip V*': 'Finds tangent adiabat crossing at V* = (7/12)(P₀/α).',
    'Cycle P–V ↔ V–T ↔ P–T': 'Watch identical thermodynamic states transform across all three planes.',
    'Negative Heat Cap (1<n<γ)': 'Gas cools even while absorbing work in intermediate polytropic leg.',
  },
  'jee-waves-doppler-advanced': {
    'Into Denser Rope (Inverted!)': 'Reflected pulse flips upside down with π phase reversal.',
    'Into Lighter Rope (Upright)': 'Entering faster string keeps reflected amplitude positive.',
    'Lab End Correction (1.25 cm)': 'Accounts for pressure node lying outside the physical rim.',
    'Fast Oblique Doppler Pass': 'Smooth S-curve sweeps from high approach pitch to low recession.',
  },
  'jee-electrostatics-advanced': {
    'Near-Plate Image Pull': 'Virtual image −q attracts +q with exact inverse-square force kq²/4d².',
    'Reverse Polarity Heat Spark!': 'Opposing plates maximize wasted redistribution energy H.',
    'Grounded Cavity Shielding': 'Earthing outer shell clears σ_out to zero completely.',
    'Isolated Outer Shell (+q)': 'Uniform outer charge distribution hides cavity offset completely.',
  },
  'jee-transient-circuits': {
    'Lossless LC Sloshing': 'Zero resistance exchanges E and B energy forever.',
    'Underdamped RLC Ringing': 'Exponentially decaying oscillations drain into resistor heat.',
    '12 Ω Resistor Cube': 'Body = 10 Ω, Face = 9 Ω, Edge = 7 Ω by symmetry.',
    '24 Ω Resistor Cube': 'Body = 20 Ω, Face = 18 Ω, Edge = 14 Ω by symmetry.',
  },
  'jee-emf-magnetism-advanced': {
    'Inductor Rail SHM!': 'Lossless inductor turns applied constant force into pure SHM!',
    'Capacitor Effective Mass': 'Inductive back-EMF acts as extra mass B²l²C.',
    'B-Strip Reflect (d > R)': 'Charge executes full semicircle back out the entry boundary.',
    'Cylinder Induced E_ind': 'Closed circular electric lines peak at boundary r = R.',
  },
  'jee-optics-advanced': {
    'Slab Shifts 3 Fringes': 'Optical path (μ−1)t translates central maximum toward slab side.',
    'Silvered Plano-Convex': 'Double refraction plus mirror reflection yields P_eq = 2P_L + P_M.',
    'Magnified Moving Image': 'Axial velocity scales sharply as −m² times object velocity.',
    'Thick High-Index Slab': 'Greater optical path shifts bright fringes farther across screen.',
  },
  'jee-modern-physics-advanced': {
    '40 kV X-Ray (0.31 Å Cutoff)': 'Sharp Duane–Hunt cutoff sits at 12400/40000 = 0.31 Å.',
    '80 kV Hard X-Ray (0.155 Å)': 'Doubling tube voltage halves λ_min and strengthens K spikes.',
    'Bateman Daughter Peak': 'Daughter B peaks cleanly at exact analytical t_max.',
    'Slow Daughter Accumulation': 'Slow decay λ₂ holds elevated daughter population longer.',
  },
  'jee-main-electronics-labs': {
    'Regulated at 6.0 V OK': 'Zener clamps load steadily within safe power rating.',
    'Zener Burnout Warning!': 'Excess input pushes I_Z V_Z past 500 mW safety limit!',
    'NAND Timing Diagram': 'Output drops LOW only when both input waves overlap HIGH.',
    '10 VSD = 11 MSD Puzzle': 'Negative-coincidence scale yields LC = 0.1 mm.',
  },
};

function parseNum(str) {
  if (typeof str === 'number') return str;
  const m = String(str || '').replace(/,/g, '').match(/-?\d+(?:\.\d+)?/);
  return m ? parseFloat(m[0]) : NaN;
}

function getMetricNum(telemetry, labelSubstring) {
  const m = (telemetry?.metrics || []).find((x) => x.label.toLowerCase().includes(labelSubstring.toLowerCase()));
  return m ? parseNum(m.value) : NaN;
}

export const LAB_CHALLENGES = {
  'classical-mechanics': {
    title: 'Small-Angle Synchronization',
    goal: 'Switch to Pendulum, turn damping to 0, and set both initial angles below 20° (|θ₁|, |θ₂| ≤ 20°) for calm quasi-periodic oscillation.',
    check(params) {
      const ok = params.mode === 'pendulum' && Math.abs(params.damping) < 0.01 && Math.abs(params.theta1Deg) <= 20 && Math.abs(params.theta2Deg) <= 20;
      const maxAng = Math.max(Math.abs(params.theta1Deg), Math.abs(params.theta2Deg));
      const progress = params.mode === 'pendulum' ? clamp01(1 - Math.max(0, maxAng - 20) / 140) * (params.damping < 0.01 ? 1 : 0.6) : 0.1;
      return { passed: ok, statusText: `Max |θ| = ${maxAng.toFixed(0)}° · γ = ${Number(params.damping).toFixed(2)}`, progress };
    },
  },
  'classical-rigid-body-top': {
    title: 'Stabilize Smooth Precession',
    goal: 'In Lagrange Top mode, spin the top fast (ω₃ ≥ 22 rad/s) and match initial precession ≥ 1.2 rad/s to suppress cuspidal nodding.',
    check(params) {
      const ok = params.mode === 'lagrange_top' && params.spinRate >= 22 && params.precessInit >= 1.2;
      const progress = params.mode === 'lagrange_top' ? clamp01((params.spinRate / 22) * 0.5 + (params.precessInit / 1.2) * 0.5) : 0.1;
      return { passed: ok, statusText: `ω₃ = ${params.spinRate} rad/s · Ω₀ = ${params.precessInit} rad/s`, progress };
    },
  },
  'classical-central-force': {
    title: 'Close the Kepler Orbit',
    goal: 'Disable multi-beam fan, pick Kepler (−k/r), and tune speed & k so eccentricity stays bound (0 < e < 0.45).',
    check(params, telemetry) {
      const ecc = getMetricNum(telemetry, 'eccentricity');
      const ok = params.potentialType === 'kepler' && !params.beamFan && Number.isFinite(ecc) && ecc < 0.45;
      const progress = params.potentialType === 'kepler' && !params.beamFan && Number.isFinite(ecc) ? clamp01(1 - Math.max(0, ecc - 0.45)) : 0.15;
      return { passed: ok, statusText: Number.isFinite(ecc) ? `Eccentricity e = ${ecc.toFixed(3)}` : `Mode: ${params.potentialType}`, progress };
    },
  },
  'classical-three-body-lagrange': {
    title: 'Equilateral Trojan Balance',
    goal: 'Select Lagrange L₄ Trojan configuration with small softening (ε ≤ 0.10) to sustain stable 3-body co-orbital motion.',
    check(params) {
      const ok = params.scenario === 'lagrange_l4' && params.softening <= 0.10;
      return { passed: ok, statusText: `Scenario: ${params.scenario} · ε = ${params.softening}`, progress: ok ? 1 : params.scenario === 'lagrange_l4' ? 0.65 : 0.2 };
    },
  },
  'classical-variational-brachistochrone': {
    title: 'Steepest Cycloid Advantage',
    goal: 'In Brachistochrone mode, tune Span X ≥ 9.5 m and Drop H ≤ 3.5 m to force the cycloid to dip below the finish level.',
    check(params) {
      const ok = params.mode === 'brachistochrone' && params.spanX >= 9.5 && params.dropH <= 3.5;
      const progress = params.mode === 'brachistochrone' ? clamp01((params.spanX / 9.5) * 0.5 + ((6.0 - params.dropH) / 2.5) * 0.5) : 0.1;
      return { passed: ok, statusText: `X = ${params.spanX} m · H = ${params.dropH} m`, progress };
    },
  },
  'classical-coriolis-foucault': {
    title: 'Silence the Coriolis Twist',
    goal: 'In Foucault mode, move the pendulum to the Equator (|λ| ≤ 5°) so Earth’s vertical spin Ω sin λ drops to ~0.',
    check(params) {
      const ok = params.mode === 'foucault' && Math.abs(params.latitudeDeg) <= 5;
      const progress = params.mode === 'foucault' ? clamp01(1 - Math.abs(params.latitudeDeg) / 90) : 0.1;
      return { passed: ok, statusText: `Latitude λ = ${params.latitudeDeg}°`, progress };
    },
  },
  'classical-hamiltonian-liouville': {
    title: 'Trap the Phase Patch',
    goal: 'In Pendulum mode, place (q₀, p₀) well inside the separatrix (|q₀| ≤ 1.2 and |p₀| ≤ 0.4) to preserve closed libration.',
    check(params) {
      const ok = params.system === 'pendulum' && Math.abs(params.q0) <= 1.2 && Math.abs(params.p0) <= 0.4;
      const progress = params.system === 'pendulum' ? clamp01(1 - (Math.abs(params.q0) + Math.abs(params.p0)) / 5) : 0.15;
      return { passed: ok, statusText: `q₀ = ${params.q0}, p₀ = ${params.p0}`, progress };
    },
  },
  'classical-coupled-oscillators': {
    title: 'Hit Exact Driven Resonance',
    goal: 'With damping c ≤ 0.25 and drive amplitude ≥ 2.0 N, tune drive frequency ω_d within 0.25 rad/s of √(k/m).',
    check(params) {
      const nat = Math.sqrt(params.k / params.m);
      const diff = Math.abs(params.driveOmega - nat);
      const ok = params.driveAmp >= 2.0 && params.c <= 0.25 && diff <= 0.25;
      const progress = clamp01(1 - diff / 4.0) * (params.driveAmp >= 2.0 ? 1 : 0.5);
      return { passed: ok, statusText: `ω_d = ${params.driveOmega.toFixed(2)} vs ω₀ = ${nat.toFixed(2)} rad/s`, progress };
    },
  },
  'fluid-bernoulli-venturi': {
    title: 'Double Throat Velocity',
    goal: 'Adjust D₁ and D₂ so fluid speed at the narrow throat reaches at least 4× the inlet speed (v₂ ≥ 4 v₁).',
    check(params) {
      const ratio = Math.pow(params.D1 / params.D2, 2);
      const ok = ratio >= 4.0;
      return { passed: ok, statusText: `Speed amplification v₂/v₁ = ${ratio.toFixed(2)}× (target ≥ 4.0×)`, progress: clamp01(ratio / 4.0) };
    },
  },
  'fluid-hydrostatics-torricelli': {
    title: 'Maximize Jet Range (h_o = h/2)',
    goal: 'Open the drain orifice and set orifice height h_o within 0.25 m of half the initial water height (h₀ / 2).',
    check(params) {
      const target = params.h0 * 0.5;
      const diff = Math.abs(params.holeH - target);
      const ok = Boolean(params.orificeOpen) && diff <= 0.25;
      return { passed: ok, statusText: `h_o = ${params.holeH.toFixed(2)} m (target ${target.toFixed(2)} m)`, progress: params.orificeOpen ? clamp01(1 - diff / 2.5) : 0.1 };
    },
  },
  'fluid-karman-vortex': {
    title: 'Enter Steady Laminar Flow',
    goal: 'Lower Reynolds number below the vortex-shedding threshold (Re ≤ 35) to freeze two symmetric twin eddies.',
    check(params) {
      const ok = params.reynolds <= 35;
      return { passed: ok, statusText: `Re = ${params.reynolds} (target ≤ 35)`, progress: clamp01((240 - params.reynolds) / 205) };
    },
  },
  'fluid-magnus-potential': {
    title: 'Merge the Stagnation Points',
    goal: 'Tune circulation Γ within 2.5 units of the critical merging threshold Γ_crit = 4π R U∞.',
    check(params) {
      const gCrit = 4 * Math.PI * params.radius * params.uInf;
      const diff = Math.abs(Math.abs(params.gamma) - gCrit);
      const ok = diff <= 2.5;
      return { passed: ok, statusText: `|Γ| = ${Math.abs(params.gamma).toFixed(1)} vs 4πRU = ${gCrit.toFixed(1)}`, progress: clamp01(1 - diff / Math.max(1, gCrit)) };
    },
  },
  'fluid-shallow-water': {
    title: 'Slow Waves Over a Reef',
    goal: 'Switch to Plane Wave mode and raise Reef Height ≥ 0.75 m (with depth ≥ 1.6 m) to visibly refract and steepen crests.',
    check(params) {
      const ok = params.waveMode === 'plane' && params.reefHeight >= 0.75;
      return { passed: ok, statusText: `Reef = ${params.reefHeight.toFixed(2)} m · Mode: ${params.waveMode}`, progress: params.waveMode === 'plane' ? clamp01(params.reefHeight / 0.75) : 0.15 };
    },
  },
  'fluid-viscous-poiseuille': {
    title: 'Zero Wall Shear (Backflow Balance)',
    goal: 'In Combined mode, set plate speed ≥ 2.5 m/s with an opposing pressure gradient (dP/dx ≥ 4 Pa/m) to create S-shaped backflow.',
    check(params) {
      const ok = params.mode === 'combined' && params.plateSpeed >= 2.5 && params.dpDx >= 4.0;
      return { passed: ok, statusText: `U = ${params.plateSpeed} · dP/dx = ${params.dpDx}`, progress: params.mode === 'combined' ? clamp01((params.plateSpeed / 2.5) * 0.5 + (params.dpDx / 4) * 0.5) : 0.1 };
    },
  },
  'electrodynamics-lorentz': {
    title: 'Wien Velocity Filter (Zero Vertical Drift)',
    goal: 'Cross E along X (|Ex| ≥ 1.5) with B along Y (|By| ≥ 1.5) and match initial v_z so F_E and F_B balance into E×B drift.',
    check(params) {
      const hasFields = Math.abs(params.Ex) >= 1.5 && Math.abs(params.By) >= 1.5;
      const vDrift = Math.abs(params.By) > 0.1 ? -params.Ex / params.By : 0;
      const diff = Math.abs(params.vz0 - vDrift);
      const ok = hasFields && diff <= 0.45;
      return { passed: ok, statusText: hasFields ? `v_z = ${params.vz0.toFixed(1)} vs E/B = ${vDrift.toFixed(1)} m/s` : 'Set |Ex| ≥ 1.5 and |By| ≥ 1.5', progress: hasFields ? clamp01(1 - diff / 4.0) : 0.25 };
    },
  },
  'quantum-hydrogen-orbitals': {
    title: 'Slice Radial Nodes Open',
    goal: 'Select n ≥ 3, l = 0 (an s-orbital with spherical nodes), and enable Cutaway to expose its concentric zero-probability shells.',
    check(params) {
      const ok = params.n >= 3 && params.l === 0 && Boolean(params.cutaway);
      return { passed: ok, statusText: `(n=${params.n}, l=${params.l}, m=${params.m}) · Cutaway: ${params.cutaway ? 'On' : 'Off'}`, progress: clamp01((params.n >= 3 ? 0.35 : 0.1) + (params.l === 0 ? 0.35 : 0) + (params.cutaway ? 0.3 : 0)) };
    },
  },
  'optics-double-slit': {
    title: 'Broaden Fringes > 15 cm',
    goal: 'Tune wavelength λ, slit separation d, and screen distance L so fringe spacing Δy = λL/d reaches at least 15 cm (0.15 m).',
    check(params) {
      const dyCm = ((params.lambdaNm * 1e-9) * params.screenDistM / (params.slitSepUm * 1e-6)) * 100;
      const ok = dyCm >= 15.0;
      return { passed: ok, statusText: `Fringe spacing Δy = ${dyCm.toFixed(1)} cm (target ≥ 15.0 cm)`, progress: clamp01(dyCm / 15.0) };
    },
  },
  'thermo-ideal-gas': {
    title: 'Double the Thermal Speed',
    goal: 'Raise temperature T ≥ 1000 K and lower molecular mass ≤ 20 amu to push RMS molecular speed past 1100 m/s.',
    check(params) {
      const vRms = Math.sqrt((3 * 8.31446 * params.temperatureK) / (params.massAmu * 1e-3));
      const ok = vRms >= 1100;
      return { passed: ok, statusText: `v_rms = ${vRms.toFixed(0)} m/s (target ≥ 1100 m/s)`, progress: clamp01(vRms / 1100) };
    },
  },
  'relativity-spacetime-geodesics': {
    title: 'Strong GR Precession Rosette',
    goal: 'Enable GR Curvature with relStrength ≥ 0.32 and eccentric orbit (v₀/v_circ ≤ 0.72) to produce strong perihelion shift.',
    check(params) {
      const ok = Boolean(params.relativityOn) && params.relStrength >= 0.32 && params.v0Factor <= 0.72;
      const progress = params.relativityOn ? clamp01((params.relStrength / 0.32) * 0.5 + ((1.0 - params.v0Factor) / 0.28) * 0.5) : 0.1;
      return { passed: ok, statusText: `GR=${params.relativityOn ? 'On' : 'Off'} · rel=${params.relStrength.toFixed(2)} · v₀=${params.v0Factor.toFixed(2)}`, progress };
    },
  },
  'math-fourier-harmonics': {
    title: 'Tame the Gibbs Overshoot',
    goal: 'In Waterfall mode with Sawtooth or Square wave and N ≥ 12 harmonics, toggle Lanczos σ-Filtering ON to damp Gibbs ringing.',
    check(params) {
      const ok = params.mode === 'waterfall' && params.harmonics >= 12 && Boolean(params.sigmaFactor);
      return { passed: ok, statusText: `Mode=${params.mode} · N=${params.harmonics} · σ-Filter=${params.sigmaFactor ? 'On' : 'Off'}`, progress: clamp01((params.mode === 'waterfall' ? 0.35 : 0) + (params.harmonics >= 12 ? 0.35 : 0.1) + (params.sigmaFactor ? 0.3 : 0)) };
    },
  },
  'math-complex-conformal': {
    title: 'Sculpt the Airfoil Wing',
    goal: 'Select Joukowski transform (z + a²/z) and drag Morph Parameter t ≥ 0.85 to turn the circle grid into a cambered wing.',
    check(params) {
      const ok = params.func === 'joukowski' && params.morphT >= 0.85;
      return { passed: ok, statusText: `Map=${params.func} · morph t=${params.morphT.toFixed(2)}`, progress: params.func === 'joukowski' ? clamp01(params.morphT / 0.85) : 0.15 };
    },
  },
  'math-vector-calculus': {
    title: 'Cancel Divergence at the Origin',
    goal: 'Switch to Pure Vortex or Beltrami so Divergence ∇·F = 0 while keeping non-zero Curl spinning the paddlewheel.',
    check(params, telemetry) {
      const div = Math.abs(getMetricNum(telemetry, 'div'));
      const curl = Math.abs(getMetricNum(telemetry, 'curl'));
      const ok = Number.isFinite(div) && Number.isFinite(curl) && div < 0.05 && curl > 0.4;
      return { passed: ok, statusText: Number.isFinite(div) ? `∇·F = ${div.toFixed(2)} · |∇×F| = ${curl.toFixed(2)}` : `Field: ${params.fieldType}`, progress: Number.isFinite(div) ? clamp01((1 - Math.min(1, div)) * (curl > 0.4 ? 1 : 0.5)) : 0.2 };
    },
  },
  'math-special-functions': {
    title: 'Pure Zonal Multipole',
    goal: 'Set degree l ≥ 4 and azimuthal order m = 0 to construct a pure axially symmetric zonal spherical harmonic.',
    check(params) {
      const ok = params.l >= 4 && params.m === 0;
      return { passed: ok, statusText: `Y_${params.l}^${params.m}`, progress: clamp01((params.l >= 4 ? 0.5 : params.l / 8) + (params.m === 0 ? 0.5 : 0.15)) };
    },
  },
  'math-dynamical-eigensystems': {
    title: 'Create a 3D Saddle-Focus',
    goal: 'Switch to Linear Eigensystem ẋ = Ax and set σ < −0.1 (planar inward spiral) with λ₃ > +0.2 (vertical ejection).',
    check(params) {
      const ok = params.mode === 'linear' && params.sigma < -0.1 && params.lambda3 > 0.2;
      return { passed: ok, statusText: params.mode === 'linear' ? `σ = ${params.sigma.toFixed(2)} · λ₃ = ${params.lambda3.toFixed(2)}` : `Mode: ${params.mode}`, progress: params.mode === 'linear' ? clamp01((params.sigma < -0.1 ? 0.5 : 0.1) + (params.lambda3 > 0.2 ? 0.5 : 0.1)) : 0.15 };
    },
  },
  'classical-newton-collisions': {
    title: 'Observe Perfectly Inelastic Capture',
    goal: 'Switch to 1D Impact and set restitution e = 0.00 so colliding masses stick together while conserving total momentum.',
    check(params) {
      const ok = params.mode === 'linear1d' && params.restitution <= 0.02;
      return { passed: ok, statusText: `Mode=${params.mode} · e=${params.restitution.toFixed(2)}`, progress: clamp01((params.mode === 'linear1d' ? 0.4 : 0.1) + (1 - params.restitution) * 0.6) };
    },
  },
  'optics-lenses-mirrors': {
    title: 'Build a 2× Magnifying Glass',
    goal: 'In Converging Lens mode, slide d₀ inside focal length f until upright virtual magnification M ≥ +2.0×.',
    check(params, telemetry) {
      const m = getMetricNum(telemetry, /magnification/i);
      const ok = params.mode === 'converging' && Number.isFinite(m) && m >= 2.0;
      return { passed: ok, statusText: Number.isFinite(m) ? `M = ${m.toFixed(2)}× (target ≥ +2.0×)` : `Mode: ${params.mode}`, progress: params.mode === 'converging' && Number.isFinite(m) && m > 0 ? clamp01(m / 2.0) : 0.15 };
    },
  },
  'optics-standing-waves-doppler': {
    title: 'Break the Sound Barrier (Mach > 1.3)',
    goal: 'Switch to Doppler Wavefronts and accelerate source speed v_s / v ≥ 1.30 to form a crisp Mach shock cone.',
    check(params) {
      const ok = params.mode === 'doppler' && params.machRatio >= 1.3;
      return { passed: ok, statusText: params.mode === 'doppler' ? `M = ${params.machRatio.toFixed(2)}` : 'Mode: Standing', progress: params.mode === 'doppler' ? clamp01(params.machRatio / 1.3) : 0.1 };
    },
  },
  'electrodynamics-fields-induction': {
    title: 'Peak Faraday EMF > 25 V',
    goal: 'In Faraday mode, tune Coil Turns N ≥ 12 and Magnet Speed ω ≥ 3.5 rad/s to surge peak induced voltage.',
    check(params) {
      const est = params.coilTurns * params.magnetSpeed * params.magnetStrength * 0.72;
      const ok = params.mode === 'faraday' && params.coilTurns >= 12 && params.magnetSpeed >= 3.5;
      return { passed: ok, statusText: params.mode === 'faraday' ? `N=${params.coilTurns} · ω=${params.magnetSpeed.toFixed(1)}` : 'Mode: E-Field', progress: params.mode === 'faraday' ? clamp01(est / 42) : 0.1 };
    },
  },
  'class8-electromagnet-heating': {
    title: 'Flip Compass or Blow Thin Fuse',
    goal: 'Either flip battery polarity with Switch ON (Mode A) or find minimum cells needed to melt Thin Tin-Lead Fuse (Mode B).',
    check(params, telemetry) {
      if (params.mode === 'electromagnet') {
        const ok = Boolean(params.switchOn) && Boolean(params.polarityFlip) && params.turnsN >= 30;
        return { passed: ok, statusText: `Polarity=${params.polarityFlip ? 'Flipped (−)' : 'Normal (+)'}`, progress: ok ? 1 : (params.switchOn ? 0.45 : 0.1) };
      }
      const blown = (telemetry?.metrics || []).some((m) => String(m.value).includes('BLOWN'));
      const ok = params.wireMaterial === 'fuse' && blown;
      return { passed: ok, statusText: ok ? `Fuse blown at ${params.cells} cells` : 'Use Thin Tin-Lead Fuse', progress: ok ? 1 : params.wireMaterial === 'fuse' ? 0.5 : 0.15 };
    },
  },
  'class8-forces-friction': {
    title: 'Break Static Friction on Carpet',
    goal: 'Select Rough Carpet (μ_s = 0.65) with mass ≥ 6 kg and push hard enough to break static lock.',
    check(params, telemetry) {
      const acc = Math.abs(getMetricNum(telemetry, /acceleration/i));
      const ok = params.surface === 'carpet' && params.massKg >= 6 && Number.isFinite(acc) && acc > 0.2;
      return { passed: ok, statusText: `Surface=${params.surface} · a=${Number.isFinite(acc) ? acc.toFixed(2) : 0} m/s²`, progress: ok ? 1 : params.surface === 'carpet' ? 0.45 : 0.15 };
    },
  },
  'class8-pressure-winds': {
    title: 'Spin Up a Cyclone Eye',
    goal: 'Open Tab 3 (Wind), enable Top-Down Cyclone View, and set ΔT ≥ 20 °C between Left & Right ground pads.',
    check(params) {
      const dT = Math.abs(params.tempRight - params.tempLeft);
      const ok = params.mode === 'wind' && Boolean(params.cycloneView) && dT >= 20;
      return { passed: ok, statusText: `Cyclone=${params.cycloneView ? 'On' : 'Off'} · ΔT=${dT}°C`, progress: params.mode === 'wind' ? clamp01((params.cycloneView ? 0.5 : 0.1) + Math.min(0.5, dT / 40)) : 0.1 };
    },
  },
  'class8-matter-particles': {
    title: 'Boil Water Above 110 °C',
    goal: 'Heat the Water model from solid (< 0 °C) past 110 °C to transition into an energetic expanding gas.',
    check(params) {
      const ok = params.substance === 'water' && params.tempC >= 110;
      return { passed: ok, statusText: `T = ${params.tempC} °C (target ≥ 110 °C)`, progress: clamp01((params.tempC + 20) / 130) };
    },
  },
  'class8-light-optics': {
    title: 'Capture a Real Magnified Image',
    goal: 'Choose Convex Lens and tune |u| between f and 2f so a Real Inverted image forms with |m| > 1.2.',
    check(params, telemetry) {
      const m = Math.abs(getMetricNum(telemetry, /magnification/i));
      const isReal = (telemetry?.metrics || []).some((x) => String(x.value).includes('Real'));
      const ok = params.element === 'convex_lens' && isReal && Number.isFinite(m) && m > 1.2;
      return { passed: ok, statusText: Number.isFinite(m) ? `|m|=${m.toFixed(2)}× · ${isReal ? 'Real' : 'Virtual'}` : 'Convex Lens', progress: params.element === 'convex_lens' && isReal ? clamp01(m / 1.2) : 0.2 };
    },
  },
  'class8-sky-astronomy': {
    title: 'Inspect Solstice vs Zero Tilt',
    goal: 'Set Day 172 (Summer Solstice) and compare solar altitude at your latitude with Earth Axial Tilt toggled.',
    check(params) {
      const ok = Math.abs(params.dayOfYear - 172) < 12;
      return { passed: ok, statusText: `Day ${Math.floor(params.dayOfYear)} · Tilt ${params.earthTiltOn ? '23.5°' : '0°'}`, progress: clamp01(1 - Math.abs(params.dayOfYear - 172) / 180) };
    },
  },
  'class8-density-floatation': {
    title: 'Float Rubber Using Saltwater',
    goal: 'Select Rubber Stopper (1120 kg/m³) and switch Liquid Medium to Saltwater (1150) or Glycerin (1260) so it floats.',
    check(params, telemetry) {
      const isFloating = (telemetry?.metrics || []).some((m) => m.label === 'State' && String(m.value).includes('Floating'));
      const ok = params.material === 'rubber' && isFloating;
      return { passed: ok, statusText: `${params.material} in ${params.fluid}`, progress: ok ? 1 : params.material === 'rubber' ? 0.5 : 0.15 };
    },
  },
  'class8-sound-lab': {
    title: 'High Pitch + Loud Decibel',
    goal: 'Raise Frequency above 600 Hz and push Amplitude ≥ 0.80 so the oscilloscope packs crests tightly above 85 dB.',
    check(params) {
      const ok = Number(params.frequencyHz) >= 600 && Number(params.amplitude) >= 0.8;
      const pF = clamp01((Number(params.frequencyHz) - 110) / 490);
      const pA = clamp01(Number(params.amplitude) / 0.8);
      return { passed: ok, statusText: `f=${Math.round(params.frequencyHz)} Hz · A=${Number(params.amplitude).toFixed(2)}`, progress: 0.5 * (pF + pA) };
    },
  },
  'class8-electrostatics': {
    title: 'Diverge Leaves Past 35°',
    goal: 'Rub the charged rod and hold near (induction) or touch (conduction) the electroscope cap until θ ≥ 35°.',
    check(params, telemetry) {
      const ang = getMetricNum(telemetry, /angle/i);
      const ok = params.mode === 'electroscope' && Number.isFinite(ang) && ang >= 35;
      return { passed: ok, statusText: Number.isFinite(ang) ? `θ = ${ang.toFixed(1)}° (target ≥ 35°)` : 'Switch to Electroscope', progress: params.mode === 'electroscope' && Number.isFinite(ang) ? clamp01(ang / 35) : 0.1 };
    },
  },
  'class9-motion-graphs': {
    title: 'Cut UCM String or Test Zero Disp.',
    goal: 'Run "Zero Disp, 40m Distance" preset or cut the string in UCM mode to watch tangent inertia.',
    check(params, telemetry) {
      const d = getMetricNum(telemetry, /distance/i);
      const ok = (params.mode === 'ucm' && String(telemetry?.metrics?.[3]?.value || '').includes('CUT')) || (Number.isFinite(d) && d >= 35);
      return { passed: ok, statusText: params.mode === 'ucm' ? 'Cut the String' : `d = ${Number.isFinite(d) ? d.toFixed(1) : 0} m`, progress: ok ? 1 : 0.3 };
    },
  },
  'class9-forces-momentum': {
    title: 'Halve Peak Force Using Δt',
    goal: 'Increase Impact Duration Δt ≥ 0.40 s to cushion peak collision force F = Δp/Δt.',
    check(params) {
      const ok = params.tab === 'momentum' && Number(params.impactDt) >= 0.4;
      return { passed: ok, statusText: `Δt = ${Number(params.impactDt).toFixed(2)} s`, progress: clamp01(Number(params.impactDt) / 0.4) };
    },
  },
  'class9-work-energy-machines': {
    title: 'Build a Class 2 Lever (MA > 1)',
    goal: 'Switch to Lever mode and place Load between Fulcrum and Effort so it auto-detects Class 2.',
    check(params, telemetry) {
      const cls = String(telemetry?.metrics?.[0]?.value || '');
      const ok = params.labMode === 'lever' && cls.includes('Class 2');
      return { passed: ok, statusText: params.labMode === 'lever' ? cls : 'Open Lever Mode', progress: ok ? 1 : 0.25 };
    },
  },
  'class9-sound-waves': {
    title: 'Silence Sound in Vacuum',
    goal: 'Switch Medium to Vacuum and verify Wave Speed drops to 0 m/s.',
    check(params) {
      const ok = params.medium === 'vacuum';
      return { passed: ok, statusText: `Medium: ${params.medium}`, progress: ok ? 1 : 0.2 };
    },
  },
  'class9-atomic-models': {
    title: 'Achieve 180° α-Backscatter',
    goal: 'In Rutherford mode, set |b| ≤ 0.15 u to bounce α-particles back past 90°.',
    check(params) {
      const ok = params.mode === 'rutherford' && params.atomModel === 'rutherford' && Math.abs(Number(params.impactB)) <= 0.15;
      return { passed: ok, statusText: `|b| = ${Math.abs(Number(params.impactB)).toFixed(2)} u`, progress: ok ? 1 : 0.3 };
    },
  },
  'class9-measurements-pendulum': {
    title: 'Correct Positive Zero Error',
    goal: 'Use Vernier or Screw Gauge with non-zero e₀ to verify corrected reading.',
    check(params) {
      const ok = params.mode !== 'pendulum' && Math.abs(Number(params.zeroErrorMm)) >= 0.04;
      return { passed: ok, statusText: `e₀ = ${Number(params.zeroErrorMm).toFixed(2)} mm`, progress: ok ? 1 : 0.25 };
    },
  },
  'class9-buoyancy-archimedes': {
    title: 'Float Iron on Mercury',
    goal: 'Keep Iron selected and switch liquid to Mercury (13,600 kg/m³) so it floats!',
    check(params) {
      const ok = params.objectMat === 'iron' && params.fluid === 'mercury';
      return { passed: ok, statusText: `${params.objectMat} in ${params.fluid}`, progress: ok ? 1 : 0.3 };
    },
  },
  'class9-thermal-expansion': {
    title: 'Freeze Lake Top Below 0 °C',
    goal: 'Lower air temperature below 0 °C and confirm lake bottom stays at 4 °C.',
    check(params) {
      const ok = params.mode === 'lake' && Number(params.surfaceTempC) <= 0;
      return { passed: ok, statusText: `T = ${Number(params.surfaceTempC).toFixed(1)} °C`, progress: ok ? 1 : 0.35 };
    },
  },
  'class10-light-optics': {
    title: 'Trigger Total Internal Reflection',
    goal: 'In TIR mode with n₁ > n₂, push ∠i past critical angle θ_c so ray reflects cleanly.',
    check(params) {
      const n1 = Number(params.n1) || 1.52, n2 = Number(params.n2) || 1;
      const crit = n1 > n2 ? (Math.asin(n2 / n1) * 180) / Math.PI : 90;
      const ok = params.mode === 'tir' && n1 > n2 && Number(params.incidentDeg) >= crit;
      return { passed: ok, statusText: `∠i=${params.incidentDeg}° vs θ_c=${crit.toFixed(1)}°`, progress: ok ? 1 : 0.35 };
    },
  },
  'class10-eye-dispersion': {
    title: 'Correct Myopia With Spectacles',
    goal: 'Select Myopia and turn on Corrective Lens to land focus directly on the retina.',
    check(params) {
      const ok = params.mode === 'eye' && params.defect === 'myopia' && Boolean(params.spectaclesOn);
      return { passed: ok, statusText: ok ? 'Focused on Retina' : 'Enable Spectacles', progress: ok ? 1 : 0.3 };
    },
  },
  'class10-dc-circuits': {
    title: 'Trip the 15 A Domestic MCB',
    goal: 'Open Home Appliances mode and switch on AC + Heater together to exceed 15 A.',
    check(params, telemetry) {
      const tripped = (telemetry?.metrics || []).some((m) => String(m.value).includes('TRIPPED'));
      return { passed: params.mode === 'home' && tripped, statusText: tripped ? 'MCB Tripped!' : 'Load Normal', progress: params.mode === 'home' && tripped ? 1 : 0.25 };
    },
  },
  'class10-magnetic-effects': {
    title: 'Build a Step-Up Transformer > 400 V',
    goal: 'In Transformer mode with AC ON, raise N_s so secondary output exceeds 400 V.',
    check(params, telemetry) {
      const vs = getMetricNum(telemetry, /transformer/i);
      const ok = params.mode === 'transformer' && Boolean(params.acInput) && Number.isFinite(vs) && vs > 400;
      return { passed: ok, statusText: `V_s = ${Number.isFinite(vs) ? vs.toFixed(0) : 0} V`, progress: ok ? 1 : 0.3 };
    },
  },
  'class10-calorimetry': {
    title: 'Hit the 100 °C Boiling Plateau',
    goal: 'Open Heating Curve mode and tune Q between 800 kJ and 3000 kJ to observe flat 100 °C boiling.',
    check(params) {
      const q = Number(params.heatAddedKj) || 0;
      const ok = params.mode === 'heating' && q >= 800 && q <= 3000;
      return { passed: ok, statusText: `Q = ${q} kJ`, progress: ok ? 1 : 0.3 };
    },
  },
  'class10-radioactivity': {
    title: 'Shield β Rays With Aluminum',
    goal: 'Select Aluminum Foil or Thick Lead barrier to stop both α and β beams.',
    check(params) {
      const ok = params.mode === 'deflection' && (params.barrier === 'aluminum' || params.barrier === 'lead');
      return { passed: ok, statusText: `Barrier: ${params.barrier}`, progress: ok ? 1 : 0.3 };
    },
  },
  'class11-measurements': { title: 'Test Zero-Error Quiz', goal: 'Enable Test Me mode to practice reading without hints.', check(p) { return { passed: Boolean(p.testMe), statusText: p.testMe ? 'Quiz ON' : 'Enable Test Me', progress: p.testMe ? 1 : 0.25 }; } },
  'class11-kinematics-plane': { title: 'Test Uphill Dragged Shot', goal: 'Set Incline β ≥ 15° with Quadratic Drag active.', check(p) { const ok = p.mode === 'projectile' && p.inclineDeg >= 15 && p.dragQuad > 0; return { passed: ok, statusText: `β=${p.inclineDeg}°`, progress: ok ? 1 : 0.3 }; } },
  'class11-laws-of-motion': { title: 'Push Car Past v_max', goal: 'Increase car speed until outward skidding triggers.', check(p, t) { const ok = String(t?.metrics?.[3]?.value || '').includes('SKID'); return { passed: ok, statusText: ok ? 'Skidding!' : 'Raise Speed v', progress: ok ? 1 : 0.3 }; } },
  'class11-work-energy-collisions': { title: 'Make Vertical String Slacken', goal: 'Tune launch speed between √2gR and √5gR so tension hits 0.', check(p, t) { const ok = String(t?.metrics?.[1]?.value || '').includes('Slack'); return { passed: ok, statusText: ok ? 'Slackened!' : 'Try u = 10.6 m/s', progress: ok ? 1 : 0.3 }; } },
  'class11-rotational-motion': { title: 'Spike Skater Spin ω', goal: 'Switch to Skater mode and pull dumbbell radius ≤ 0.8 m.', check(p) { const ok = p.mode === 'skater' && p.armRadius <= 0.8; return { passed: ok, statusText: `r=${p.armRadius} m`, progress: ok ? 1 : 0.3 }; } },
  'class11-gravitation': { title: 'Achieve Escape Trajectory', goal: 'Raise v₀ ratio past √2 (1.42 v_o) so orbit becomes unbound.', check(p) { const ok = p.vInitRatio >= 1.42; return { passed: ok, statusText: `v=${p.vInitRatio.toFixed(2)} v_o`, progress: clamp01(p.vInitRatio / 1.42) }; } },
  'class11-elasticity-solids': { title: 'Fracture Brittle Glass', goal: 'Select Glass and pull strain past 0.16%.', check(p) { const ok = p.material === 'glass' && p.strainPct > 0.16; return { passed: ok, statusText: `ε=${p.strainPct.toFixed(2)}%`, progress: ok ? 1 : 0.3 }; } },
  'class11-fluids-extended': { title: 'Observe Soap Bubble Paradox', goal: 'Open the stopcock valve in Bubble mode.', check(p) { const ok = p.mode === 'bubbles' && Boolean(p.valveOpen); return { passed: ok, statusText: ok ? 'Valve Open!' : 'Open Valve', progress: ok ? 1 : 0.25 }; } },
  'class11-thermal-properties': { title: 'Heat Star Past 9000 K', goal: 'Slide Blackbody temperature past 9000 K to shift peak toward blue/UV.', check(p) { const ok = p.mode === 'blackbody' && p.tempK >= 9000; return { passed: ok, statusText: `T=${p.tempK} K`, progress: clamp01(p.tempK / 9000) }; } },
  'class11-thermodynamics': { title: 'Push Carnot Efficiency > 60%', goal: 'Raise T_H and lower T_C until η > 60%.', check(p, t) { const eta = getMetricNum(t, /efficiency/i); const ok = Number.isFinite(eta) && eta > 60; return { passed: ok, statusText: `η=${Number.isFinite(eta) ? eta.toFixed(1) : 0}%`, progress: clamp01((eta || 0) / 60) }; } },
  'class11-kinetic-theory': { title: 'Push He v_rms Past 1400 m/s', goal: 'Select Monoatomic He and heat above 400 K.', check(p, t) { const v = getMetricNum(t, /rms/i); const ok = Number.isFinite(v) && v >= 1400; return { passed: ok, statusText: `v_rms=${Number.isFinite(v) ? v.toFixed(0) : 0}`, progress: clamp01((v || 0) / 1400) }; } },
  'class11-oscillations-shm': { title: 'Hit Critical Damping (ζ ≈ 1)', goal: 'In Damped mode tune b ≈ 2√(mk) (around 8.0 for k=16, m=1).', check(p, t) { const z = getMetricNum(t, /damping/i); const ok = Number.isFinite(z) && Math.abs(z - 1) <= 0.12; return { passed: ok, statusText: `ζ=${Number.isFinite(z) ? z.toFixed(2) : 0}`, progress: ok ? 1 : 0.3 }; } },
  'class11-waves-acoustics': { title: 'Break the Sound Barrier (M > 1)', goal: 'Push Doppler source speed past Mach 1.0 to form a shock cone.', check(p) { const ok = p.mode === 'doppler' && p.machRatio > 1.0; return { passed: ok, statusText: `M=${p.machRatio.toFixed(2)}`, progress: clamp01(p.machRatio / 1.0) }; } },
  'class12-electrostatics-gauss': { title: 'Zero Net Flux (Outside Charge)', goal: 'Slide charge offset beyond shell radius R to verify Φ_net = 0.', check(p) { const ok = p.mode === 'gauss' && Math.abs(p.chargeOffset) >= p.shellRadius; return { passed: ok, statusText: ok ? 'Outside (Φ=0)' : 'Move Charge Out', progress: ok ? 1 : 0.3 }; } },
  'class12-potential-capacitance': { title: 'Drop Energy With Dielectric', goal: 'Disconnect battery (Q fixed) and slide dielectric slab inside.', check(p) { const ok = !p.batteryConnected && p.insertFrac >= 0.8 && p.dielectricK >= 3; return { passed: ok, statusText: ok ? 'U Dropped!' : 'Disconnect & Slide In', progress: ok ? 1 : 0.3 }; } },
  'class12-current-electricity': { title: 'Zero the Meter Bridge', goal: 'Slide jockey l until galvanometer reads ZERO (Null).', check(p, t) { const ok = String(t?.metrics?.[1]?.value || '').includes('ZERO'); return { passed: ok, statusText: ok ? 'Balanced!' : 'Adjust Jockey l', progress: ok ? 1 : 0.35 }; } },
  'class12-magnetism-lorentz': { title: 'Trace an E×B Cycloid', goal: 'Set non-zero E_z with 90° pitch angle to drift sideways.', check(p) { const ok = Math.abs(p.fieldE) >= 0.4 && p.pitchDeg >= 85; return { passed: ok, statusText: `E=${p.fieldE}`, progress: ok ? 1 : 0.3 }; } },
  'class12-magnetism-matter': { title: 'Cross Curie Temperature', goal: 'Heat above 770°C to scramble magnetic domains.', check(p) { const ok = p.tempC >= 770; return { passed: ok, statusText: `T=${p.tempC}°C`, progress: clamp01(p.tempC / 770) }; } },
  'class12-induction-lenz': { title: 'Spike Induced EMF > 10 V', goal: 'Raise turns N and speed ω to generate strong Lenz opposition.', check(p, t) { const e = Math.abs(getMetricNum(t, /emf/i)); const ok = Number.isFinite(e) && e >= 10; return { passed: ok, statusText: `|ε|=${Number.isFinite(e) ? e.toFixed(1) : 0} V`, progress: clamp01((e || 0) / 10) }; } },
  'class12-ac-circuits': { title: 'Hit Unity Power Factor', goal: 'Tune f, L, C until cos φ ≥ 0.98 (exact resonance).', check(p, t) { const pf = getMetricNum(t, /power factor/i); const ok = Number.isFinite(pf) && pf >= 0.98; return { passed: ok, statusText: `cos φ=${Number.isFinite(pf) ? pf.toFixed(2) : 0}`, progress: clamp01(pf || 0) }; } },
  'class12-em-waves': { title: 'Circularly Polarize in Glass', goal: 'Enable Circular Polarization and raise n ≥ 1.5.', check(p) { const ok = Boolean(p.circularPol) && p.refractiveN >= 1.5; return { passed: ok, statusText: `n=${p.refractiveN}`, progress: ok ? 1 : 0.35 }; } },
  'class12-ray-optics': { title: 'Flip Convex Lens Diverging', goal: 'Raise n_med above n_lens so focal length f turns negative!', check(p, t) { const ok = String(t?.metrics?.[1]?.value || '').includes('Diverging'); return { passed: ok, statusText: ok ? 'Diverging!' : 'Set n_med > n_lens', progress: ok ? 1 : 0.3 }; } },
  'class12-wave-optics': { title: 'Restore Light With 45° Filter', goal: 'Open Malus mode and angle middle polarizer to 45°.', check(p) { const ok = p.mode === 'malus' && Math.abs(p.midAngleDeg - 45) <= 5; return { passed: ok, statusText: `θ₂=${p.midAngleDeg}°`, progress: ok ? 1 : 0.3 }; } },
  'class12-photoelectric': { title: 'Exceed Work Function φ₀', goal: 'Shorten λ until electrons eject with K_max > 1.5 eV.', check(p, t) { const k = getMetricNum(t, /k_max/i); const ok = Number.isFinite(k) && k > 1.5; return { passed: ok, statusText: `K_max=${Number.isFinite(k) ? k.toFixed(2) : 0} eV`, progress: clamp01((k || 0) / 1.5) }; } },
  'class12-atoms-spectra': { title: 'Emit Visible Balmer Line', goal: 'Set n_f = 2 and n_i ≥ 3 to emit a visible photon.', check(p) { const ok = p.mode === 'spectra' && p.nFinal === 2 && p.nInit >= 3; return { passed: ok, statusText: `${p.nInit}→${p.nFinal}`, progress: ok ? 1 : 0.3 }; } },
  'class12-nuclei': { title: 'Hold Reactor Critical (k≈1)', goal: 'Adjust control rods so multiplication factor sits near 1.0.', check(p, t) { const k = getMetricNum(t, /reactor/i); const ok = Number.isFinite(k) && Math.abs(k - 1) <= 0.08; return { passed: ok, statusText: `k=${Number.isFinite(k) ? k.toFixed(2) : 0}`, progress: ok ? 1 : 0.3 }; } },
  'class12-semiconductors': { title: 'Forward-Bias Past Knee', goal: 'Slide bias voltage past 0.7 V (Si) to trigger exponential surge.', check(p) { const ok = p.mode === 'iv' && p.biasV >= 0.75; return { passed: ok, statusText: `V=${p.biasV.toFixed(2)} V`, progress: clamp01((p.biasV + 1) / 1.75) }; } },
  'jee-constraint-mechanics': { title: 'Equal-Mass Wedge Recoil', goal: 'Set M/m = 1.0 to maximize horizontal wedge recoil.', check(p) { return { passed: p.mode === 'wedge' && p.massRatio <= 1.5, statusText: `M/m=${p.massRatio}`, progress: clamp01(1.5 / Math.max(1, p.massRatio)) }; } },
  'jee-rigid-body-advanced': { title: 'Hit Center of Percussion', goal: 'Set impact y/L between 0.64 and 0.70 so hinge impulse ≈ 0.', check(p) { return { passed: p.mode === 'percussion' && Math.abs(p.hitRatio - 0.67) <= 0.03, statusText: `y/L=${p.hitRatio.toFixed(2)}`, progress: Math.abs(p.hitRatio - 0.67) <= 0.03 ? 1 : 0.35 }; } },
  'jee-shm-gravity-advanced': { title: 'Inspect Uniform Cavity', goal: 'Open Spherical Gravity Cavity mode.', check(p) { return { passed: p.mode === 'cavity', statusText: p.mode, progress: p.mode === 'cavity' ? 1 : 0.3 }; } },
  'jee-fluids-solids-advanced': { title: 'Tilt Surface Past 40°', goal: 'Set tank acceleration a ≥ 8.0 m/s².', check(p) { return { passed: p.mode === 'accel_tank' && Math.abs(p.tankAccel) >= 8, statusText: `a=${p.tankAccel}`, progress: clamp01(Math.abs(p.tankAccel) / 8) }; } },
  'jee-thermo-advanced': { title: 'View All 3 Thermo Planes', goal: 'Switch to Bi-Directional P–V ↔ V–T ↔ P–T converter.', check(p) { return { passed: p.mode === 'convert', statusText: p.mode, progress: p.mode === 'convert' ? 1 : 0.3 }; } },
  'jee-waves-doppler-advanced': { title: 'Invert Reflected Pulse', goal: 'Set v₂/v₁ ≤ 0.5 to trigger π phase inversion.', check(p) { return { passed: p.mode === 'junction' && p.vRatio <= 0.5, statusText: `v₂/v₁=${p.vRatio}`, progress: p.vRatio <= 0.5 ? 1 : 0.35 }; } },
  'jee-electrostatics-advanced': { title: 'Trigger Reverse Heat Spark', goal: 'Set opposite polarity voltages in Capacitor Switching mode.', check(p) { return { passed: p.mode === 'caploss' && p.v1 * p.v2 < 0, statusText: `${p.v1}V / ${p.v2}V`, progress: p.mode === 'caploss' && p.v1 * p.v2 < 0 ? 1 : 0.3 }; } },
  'jee-transient-circuits': { title: 'Solve 3D Resistor Cube', goal: 'Open Resistor Cube Symmetry mode.', check(p) { return { passed: p.mode === 'cube', statusText: p.mode, progress: p.mode === 'cube' ? 1 : 0.3 }; } },
  'jee-emf-magnetism-advanced': { title: 'Reflect Particle in B-Strip', goal: 'Set d/R ≥ 1.0 in B-Strip mode.', check(p) { return { passed: p.mode === 'bstrip' && p.stripRatio >= 1.0, statusText: `d/R=${p.stripRatio}`, progress: clamp01(p.stripRatio) }; } },
  'jee-optics-advanced': { title: 'Shift 3+ YDSE Fringes', goal: 'Raise μ and thickness t until fringe shift N ≥ 3.', check(p, t) { const n = getMetricNum(t, /shift/i); return { passed: Number.isFinite(n) && n >= 3, statusText: `N=${Number.isFinite(n) ? n.toFixed(1) : 0}`, progress: clamp01((n || 0) / 3) }; } },
  'jee-modern-physics-advanced': { title: 'Excite K_α X-Ray Spikes', goal: 'Push Coolidge tube voltage ≥ 40 kV.', check(p) { return { passed: p.mode === 'xray' && p.tubeKv >= 40, statusText: `${p.tubeKv} kV`, progress: clamp01(p.tubeKv / 40) }; } },
  'jee-main-electronics-labs': { title: 'Detect Zener Burnout', goal: 'Raise V_in or lower R_s until burnout warning triggers.', check(p, t) { const b = String(t?.metrics?.[3]?.value || '').includes('BURNOUT'); return { passed: b, statusText: b ? 'Burnout!' : 'Safe', progress: b ? 1 : 0.3 }; } },
};

/**
 * Interactive equation term tags shown as hoverable/clickable chips beneath the live pinned equation
 * and synced to 3D visual object types + parameter sliders.
 */
export function buildInteractiveTerms(mod, equation = mod?.equations?.[0]) {
  const legend = equation?.legend || mod?.equations?.[0]?.legend || [];
  const terms = [];

  for (const item of legend) {
    const raw = String(item.symbol || '');
    const meaning = String(item.meaning || '').toLowerCase();

    let role = 'all';
    if (/arrow|vector|velocity|force|curl|vorticity|b|e|field|torque|lift|omega/i.test(meaning + raw)) {
      role = 'vectors';
    } else if (/trail|orbit|path|trajectory|wave|slit|curve|line|contour|branch/i.test(meaning + raw)) {
      role = 'lines';
    } else if (/cloud|particle|electron|probability|density|tracer|charge/i.test(meaning + raw)) {
      role = 'points';
    } else if (/mass|body|bob|pendulum|sphere|planet|star|cylinder|tank|block|surface|grid/i.test(meaning + raw)) {
      role = 'meshes';
    }

    // Heuristic match of parameter keys to this equation symbol
    const matchedParams = [];
    const tokens = (raw + ' ' + meaning).toLowerCase().replace(/[^a-z0-9_ ]/g, ' ').split(/\s+/).filter(Boolean);
    for (const p of mod.parameters || []) {
      const pKeyL = p.key.toLowerCase();
      const pLblL = p.label.toLowerCase();
      if (
        tokens.some((tok) => tok.length >= 2 && (pKeyL.includes(tok) || pLblL.includes(tok))) ||
        (raw.includes('E') && /^e[xyz]$/i.test(p.key)) ||
        (raw.includes('B') && /^b[xyz]$/i.test(p.key)) ||
        (raw.includes('g') && p.key === 'g') ||
        (raw.includes('T') && p.key === 'temperatureK') ||
        (raw.includes('lambda') && /lambda/i.test(p.key)) ||
        (raw.includes('theta') && /theta/i.test(p.key)) ||
        (raw.includes('Re') && p.key === 'reynolds') ||
        (raw.includes('Gamma') && /gamma|circulation|spin/i.test(pKeyL))
      ) {
        matchedParams.push(p.key);
      }
    }

    terms.push({
      symbol: item.symbol,
      meaning: item.meaning,
      units: item.units || '—',
      role,
      matchedParams,
    });
  }

  return terms;
}

/**
 * Resolves the active governing equation + mode label for the currently running mode/preset.
 */
export function getActiveEquationSpec(mod, params = {}) {
  const eqs = mod?.equations || [];
  const base = eqs[0] || null;
  if (!mod || !base) return { key: 'none', modeLabel: 'Model', equation: null };

  const id = mod.id;
  if (id === 'classical-mechanics') {
    const isProj = params.mode === 'projectile';
    return {
      key: isProj ? 'projectile' : 'pendulum',
      modeLabel: isProj ? 'Quadratic Drag' : 'Double Pendulum',
      equation: isProj && eqs[1] ? eqs[1] : base,
    };
  }
  if (id === 'classical-variational-brachistochrone') {
    const isTaut = params.mode === 'tautochrone';
    return {
      key: isTaut ? 'tautochrone' : 'brachistochrone',
      modeLabel: isTaut ? 'Tautochrone' : 'Brachistochrone',
      equation: isTaut && eqs[1] ? eqs[1] : base,
    };
  }
  if (id === 'classical-central-force') {
    const pot = params.potentialType || 'kepler';
    if (pot === 'rutherford' && eqs[1]) {
      return { key: 'rutherford', modeLabel: 'Rutherford Scattering', equation: eqs[1] };
    }
    if (pot === 'harmonic') {
      return {
        key: 'harmonic',
        modeLabel: 'Isotropic Harmonic',
        equation: {
          name: 'Isotropic Harmonic Orbit',
          latex: String.raw`V_{\text{eff}}(r) = \frac{1}{2}kr^2 + \frac{L^2}{2mr^2}, \qquad \ddot{\vec{r}} = -\frac{k}{m}\vec{r}`,
          legend: base.legend,
        },
      };
    }
    if (pot === 'yukawa') {
      return {
        key: 'yukawa',
        modeLabel: 'Yukawa Screened',
        equation: {
          name: 'Yukawa Screened Rosette',
          latex: String.raw`V(r) = -\frac{k}{r} e^{-r/\lambda_{\text{screen}}}, \qquad \dot{\theta} = \frac{L}{mr^2}`,
          legend: base.legend,
        },
      };
    }
    return { key: 'kepler', modeLabel: 'Kepler −k/r', equation: base };
  }
  if (id === 'classical-coriolis-foucault') {
    const isFoucault = (params.mode || 'foucault') === 'foucault';
    return {
      key: isFoucault ? 'foucault' : 'turntable',
      modeLabel: isFoucault ? 'Foucault Precession' : 'Coriolis Turntable',
      equation: isFoucault && eqs[1] ? eqs[1] : base,
    };
  }
  if (id === 'classical-rigid-body-top') {
    const isDz = params.mode === 'dzhanibekov';
    return {
      key: isDz ? 'dzhanibekov' : 'lagrange_top',
      modeLabel: isDz ? 'Dzhanibekov Flip' : 'Lagrange Top',
      equation: isDz || !eqs[1] ? base : eqs[1],
    };
  }
  if (id === 'classical-coupled-oscillators') {
    const isDriven = (params.driveAmp || 0) > 0.05;
    if (isDriven) {
      return {
        key: 'driven',
        modeLabel: 'Driven Resonance',
        equation: {
          name: 'Driven Damped Oscillator',
          latex: String.raw`m\ddot{x}_1 + c\dot{x}_1 + k x_1 - k_c(x_2 - x_1) = F_0\cos(\omega_d t)`,
          legend: base.legend,
        },
      };
    }
    const showModes = (params.kc || 0) > 0 && eqs[1];
    return {
      key: showModes ? 'modes' : 'coupled',
      modeLabel: showModes ? 'Normal Modes' : 'Coupled EOM',
      equation: showModes ? eqs[1] : base,
    };
  }
  if (id === 'electrodynamics-lorentz') {
    const hasE = Math.abs(params.ex || 0) > 0.05 || Math.abs(params.ey || 0) > 0.05 || Math.abs(params.ez || 0) > 0.05;
    if (hasE && eqs[2]) {
      return { key: 'exb', modeLabel: 'E × B Drift', equation: eqs[2] };
    }
    return { key: 'lorentz', modeLabel: 'Cyclotron Helix', equation: eqs[1] || base };
  }
  if (id === 'fluid-hydrostatics-torricelli') {
    const jetOn = Boolean(params.orificeOpen);
    return {
      key: jetOn ? 'torricelli' : 'buoyancy',
      modeLabel: jetOn ? 'Torricelli Jet' : 'Archimedes Buoyancy',
      equation: jetOn && eqs[1] ? eqs[1] : base,
    };
  }
  if (id === 'fluid-viscous-poiseuille') {
    const isCouette = params.mode === 'couette';
    return {
      key: isCouette ? 'couette' : 'poiseuille',
      modeLabel: isCouette ? 'Couette Shear' : 'Poiseuille Pipe',
      equation: isCouette && eqs[1] ? eqs[1] : base,
    };
  }
  if (id === 'math-complex-conformal') {
    const fn = params.func || 'log';
    const mapExprs = {
      z2: { label: 'w = z²', latex: String.raw`w(z) = z^2 = (x^2 - y^2) + i(2xy), \qquad f'(z) = 2z` },
      inv_z: { label: 'w = 1/z', latex: String.raw`w(z) = \frac{1}{z} = \frac{x - iy}{x^2 + y^2}, \qquad \text{pole at } z = 0` },
      sin: { label: 'w = sin z', latex: String.raw`w(z) = \sin(x+iy) = \sin x\cosh y + i\cos x\sinh y` },
      exp: { label: 'w = e^z', latex: String.raw`w(z) = e^{x+iy} = e^x(\cos y + i\sin y)` },
      log: { label: 'Riemann ln(z)', latex: String.raw`w(z) = \ln z = \ln|z| + i(\arg z + 2\pi k),\quad k\in\mathbb{Z}` },
    };
    if (fn === 'joukowski' && eqs[1]) {
      return { key: 'joukowski', modeLabel: 'Joukowski Airfoil', equation: eqs[1] };
    }
    const spec = mapExprs[fn];
    if (spec) {
      return {
        key: fn,
        modeLabel: spec.label,
        equation: { name: `Complex Map ${spec.label}`, latex: spec.latex, legend: base.legend },
      };
    }
    return { key: fn, modeLabel: 'Cauchy–Riemann', equation: base };
  }
  if (id === 'math-dynamical-eigensystems') {
    const m = params.mode || 'lorenz';
    if (m === 'lorenz' && eqs[1]) {
      return { key: 'lorenz', modeLabel: 'Lorenz System', equation: eqs[1] };
    }
    if (m === 'rossler') {
      return {
        key: 'rossler',
        modeLabel: 'Rössler Attractor',
        equation: {
          name: 'Rössler Chaotic Flow',
          latex: String.raw`\dot{x} = -y - z,\quad \dot{y} = x + ay,\quad \dot{z} = b + z(x - c)`,
          legend: eqs[1]?.legend || base.legend,
        },
      };
    }
    return { key: 'linear', modeLabel: '3D Linear ẋ = Ax', equation: base };
  }
  if (id === 'math-fourier-harmonics') {
    const isMembrane = params.mode === 'membrane';
    return {
      key: isMembrane ? 'membrane' : (params.mode || 'fourier'),
      modeLabel: isMembrane ? 'Helmholtz Drumhead' : 'Fourier Synthesis',
      equation: isMembrane && eqs[1] ? eqs[1] : base,
    };
  }
  if (id === 'math-vector-calculus') {
    const ft = params.fieldType || 'vortex';
    if (ft === 'source' && eqs[1]) {
      return { key: 'source', modeLabel: "Gauss' Divergence", equation: eqs[1] };
    }
    if (ft === 'beltrami') {
      return {
        key: 'beltrami',
        modeLabel: 'Beltrami ∇×F = F',
        equation: {
          name: 'Beltrami Helical Eigenfield',
          latex: String.raw`\nabla \times \vec{F} = \vec{F}, \qquad \nabla \cdot \vec{F} = 0`,
          legend: base.legend,
        },
      };
    }
    return { key: ft, modeLabel: ft === 'saddle' ? 'Hyperbolic Shear' : "Stokes' Curl", equation: base };
  }
  if (id === 'quantum-hydrogen-orbitals') {
    const complexBasis = params.basis === 'complex';
    return {
      key: complexBasis ? 'complex' : 'real',
      modeLabel: complexBasis ? 'Complex Eigenstates' : `Orbital (${params.n || 1},${params.l || 0},${params.m || 0})`,
      equation: params.cutaway && params.l === 0 && eqs[1] ? eqs[1] : base,
    };
  }
  if (id === 'thermo-ideal-gas') {
    const iso = params.isothermal !== false;
    return {
      key: iso ? 'isothermal' : 'adiabatic',
      modeLabel: iso ? 'Maxwell–Boltzmann' : 'Adiabatic Compression',
      equation: !iso && eqs[1] ? eqs[1] : base,
    };
  }
  if (id === 'relativity-spacetime-geodesics') {
    const gr = Boolean(params.relativityOn);
    if (!gr) {
      return {
        key: 'newtonian',
        modeLabel: 'Newtonian Kepler',
        equation: {
          name: 'Newtonian N-Body Gravity',
          latex: String.raw`\ddot{\vec{r}}_i = -\sum_{j \ne i} \frac{GM_j (\vec{r}_i - \vec{r}_j)}{|\vec{r}_i - \vec{r}_j|^3}`,
          legend: base.legend,
        },
      };
    }
    return { key: 'gr', modeLabel: 'GR Precession', equation: base };
  }
  if (id === 'classical-newton-collisions') {
    const isInelastic = (params.restitution ?? 1) < 0.98 && eqs[1];
    return {
      key: isInelastic ? 'inelastic' : (params.mode || 'cradle'),
      modeLabel: isInelastic ? 'Inelastic Energy Loss' : params.mode === 'oblique2d' ? '2D Glancing Split' : "Newton's Cradle",
      equation: isInelastic ? eqs[1] : base,
    };
  }
  if (id === 'optics-lenses-mirrors') {
    const isSnell = params.mode === 'snell' && eqs[1];
    return {
      key: params.mode || 'converging',
      modeLabel: isSnell ? "Snell's Law & TIR" : params.mode === 'mirror' ? 'Concave Mirror' : 'Thin Lens Formula',
      equation: isSnell ? eqs[1] : base,
    };
  }
  if (id === 'optics-standing-waves-doppler') {
    const isDop = params.mode === 'doppler' && eqs[1];
    return {
      key: isDop ? 'doppler' : 'standing',
      modeLabel: isDop ? 'Doppler & Mach Cone' : 'Standing Harmonics',
      equation: isDop ? eqs[1] : base,
    };
  }
  if (id === 'electrodynamics-fields-induction') {
    const isFar = params.mode === 'faraday' && eqs[1];
    return {
      key: isFar ? 'faraday' : 'efield',
      modeLabel: isFar ? "Faraday & Lenz's Law" : "Coulomb's Electric Field",
      equation: isFar ? eqs[1] : base,
    };
  }
  if (id === 'class8-electromagnet-heating') {
    const isHeat = params.mode === 'heating' && eqs[1];
    return { key: isHeat ? 'heating' : 'electromagnet', modeLabel: isHeat ? 'Joule Heating & Fuse' : 'Electromagnet & Compass', equation: isHeat ? eqs[1] : base };
  }
  if (id === 'class8-forces-friction') {
    const isT = params.sceneMode === 'torque' && eqs[1];
    return { key: isT ? 'torque' : 'track', modeLabel: isT ? 'Torque τ = F·d' : 'Static & Kinetic Friction', equation: isT ? eqs[1] : base };
  }
  if (id === 'class8-pressure-winds') {
    const isW = params.mode === 'wind' && eqs[1];
    return { key: params.mode || 'solid', modeLabel: isW ? 'Winds & Cyclone' : params.mode === 'liquid' ? 'Liquid Pressure & Jets' : 'Solid Pressure P = F/A', equation: isW ? eqs[1] : base };
  }
  if (id === 'class8-light-optics') {
    const isPl = params.element === 'plane_mirror' && eqs[1];
    return { key: params.element || 'convex_lens', modeLabel: isPl ? 'Law of Reflection' : 'Mirror & Lens Formula', equation: isPl ? eqs[1] : base };
  }
  if (id === 'class8-sky-astronomy') {
    const isDay = params.timeRate === 'hour';
    return { key: isDay ? 'sundial' : 'orbit', modeLabel: isDay ? 'Sundial & Solar Altitude' : 'Sun–Earth–Moon Orbits', equation: isDay || !eqs[1] ? base : eqs[1] };
  }
  if (id === 'class8-density-floatation') {
    const isCyl = params.vesselMode === 'cylinder';
    return { key: isCyl ? 'cylinder' : 'eureka', modeLabel: isCyl ? 'Measuring Cylinder (ΔV)' : 'Eureka Overflow Can', equation: isCyl && eqs[1] ? eqs[1] : base };
  }
  if (id === 'class8-sound-lab') {
    const isDrum = params.instrument === 'drum';
    return { key: isDrum ? 'drum' : 'string', modeLabel: isDrum ? 'Vibrating Drum & dB' : 'String Pitch & Longitudinal Wave', equation: base };
  }
  if (id === 'class8-electrostatics') {
    const isL = params.mode === 'lightning' && eqs[1];
    return { key: isL ? 'lightning' : 'electroscope', modeLabel: isL ? 'Thundercloud & Lightning Rod' : 'Gold-Leaf Electroscope', equation: isL ? eqs[1] : base };
  }

  return { key: 'default', modeLabel: eqs[0].name, equation: base };
}

/**
 * Semantic color coding for key sliders to match 3D visuals (vectors, fields, heat, orbits, waves).
 */
export function getParamVisualAccent(modId, pSpec) {
  const k = String(pSpec?.key || '').toLowerCase();
  const l = String(pSpec?.label || '').toLowerCase();
  if (modId === 'optics-double-slit' && k.includes('lambda')) {
    const nm = Number(pSpec.default) || 532;
    if (nm < 480) return '#a855f7';
    if (nm < 580) return '#22c55e';
    return '#ef4444';
  }
  if (/^(ex|ey|ez)$/.test(k) || /electric|voltage|temp|heat|drag|damping|pressure/.test(k + l)) {
    return '#f43f5e'; // Rose-red (E-field / thermal energy / dissipative drag)
  }
  if (/^(bx|by|bz)$/.test(k) || /magnetic|spin|omega|vorticity|curl|gamma|circulation/.test(k + l)) {
    return '#22d3ee'; // Cyan (B-field / rotation / vorticity)
  }
  if (/mass|gravity|^g$|len|pendulum|body|star|radius|ecc/.test(k + l)) {
    return '#f59e0b'; // Amber (mass / geometry / gravitational central well)
  }
  if (/phase|quantum|harmonics|rel|curv|sigma|rho|morph/.test(k + l) || /^(n|l|m)$/.test(k)) {
    return '#a78bfa'; // Violet (quantum numbers / chaos / conformal curvature)
  }
  if (/vel|speed|^v0|reynolds|flow|freq|drive/.test(k + l)) {
    return '#34d399'; // Emerald (velocity / flow / driving wave)
  }
  return '#4f7ef7';
}

const TAILWIND_TEXT_TO_HEX = {
  'text-sky-400': '#38bdf8',
  'text-cyan-400': '#22d3ee',
  'text-amber-400': '#fbbf24',
  'text-emerald-400': '#34d399',
  'text-rose-400': '#fb7185',
  'text-violet-400': '#a78bfa',
  'text-orange-400': '#fb923c',
  'text-pink-400': '#f472b6',
};

/**
 * Matches each KPI card's accent hex color to the exact 3D curve/vector/particle it measures.
 */
export function resolveKpiAccentHex(metric, charts = [], idx = 0) {
  if (metric?.accent) return metric.accent;
  if (metric?.color && TAILWIND_TEXT_TO_HEX[metric.color]) {
    return TAILWIND_TEXT_TO_HEX[metric.color];
  }

  const labelL = String(metric?.label || '').toLowerCase();
  for (const ch of charts || []) {
    for (const s of ch.series || []) {
      const sLbl = String(s.label || '').toLowerCase();
      if (sLbl && (labelL.includes(sLbl) || sLbl.split(/\s+/).some((w) => w.length > 2 && labelL.includes(w)))) {
        if (s.color) return s.color;
      }
    }
  }

  if (/kinetic|velocity|speed|flow|reynolds|blue|primary/.test(labelL)) return '#38bdf8';
  if (/potential|mass|bob|amber|torque|orbit|kep/.test(labelL)) return '#fbbf24';
  if (/total|conserv|area|liouville|lift|circulation|efficiency/.test(labelL)) return '#34d399';
  if (/drift|drag|loss|heat|temp|twin|div|error|shock/.test(labelL)) return '#fb7185';
  if (/phase|quantum|mode|spectral|wavelength|harm|rel/.test(labelL)) return '#a78bfa';

  const palette = ['#38bdf8', '#fbbf24', '#34d399', '#a78bfa', '#fb7185', '#22d3ee'];
  return palette[idx % palette.length];
}

/**
 * Dynamic 1-line Live Regime / Insight footer reacting directly to active math & telemetry.
 */
export function computeLiveRegimeInsight(mod, params = {}, telemetry = null) {
  if (!mod) return { text: 'Simulation active.', tone: 'sky' };
  const id = mod.id;

  const findMetric = (pattern) => (telemetry?.metrics || []).find((m) => pattern.test(m.label || ''));
  const numOf = (pattern) => {
    const m = findMetric(pattern);
    if (!m) return NaN;
    const match = String(m.value || '').match(/-?\d+(\.\d+)?/);
    return match ? parseFloat(match[0]) : NaN;
  };

  if (id === 'classical-mechanics') {
    if (params.mode === 'projectile') {
      return (params.dragCoeff || 0) > 0.08
        ? { text: 'Quadratic drag dominant — peak height & range suppressed below vacuum arc.', tone: 'amber' }
        : { text: 'Low-drag flight — trajectory closely follows ideal vacuum parabola.', tone: 'sky' };
    }
    const drift = Math.abs(numOf(/drift/i));
    const twin = numOf(/twin/i);
    if (Number.isFinite(twin) && twin > 0.35) {
      return { text: 'Chaotic divergence active — infinitesimal perturbation amplifying exponentially.', tone: 'rose' };
    }
    if (Number.isFinite(drift) && drift < 0.02) {
      return { text: `RK4 symplectic stability: Energy drift ${drift.toFixed(4)}% (< 0.02%).`, tone: 'emerald' };
    }
    return { text: 'Nonlinear coupled double-pendulum integration running.', tone: 'sky' };
  }

  if (id === 'classical-coupled-oscillators') {
    const m = Math.max(0.1, params.mass || 1);
    const k = Math.max(0.1, params.k || 10);
    const c = params.damping || 0;
    const zeta = c / (2 * Math.sqrt(k * m));
    if (Math.abs(zeta - 1) < 0.12) return { text: `Critical damping reached (ζ ≈ ${zeta.toFixed(2)}) — fastest non-oscillatory return.`, tone: 'emerald' };
    if (zeta > 1.12) return { text: `Overdamped exponential decay (ζ = ${zeta.toFixed(2)} > 1).`, tone: 'amber' };
    if ((params.driveAmp || 0) > 0.05) return { text: 'Driven steady-state oscillation tracking resonant forcing frequency.', tone: 'violet' };
    return { text: `Underdamped normal-mode energy exchange (ζ = ${zeta.toFixed(3)}).`, tone: 'sky' };
  }

  if (id === 'classical-rigid-body-top') {
    return params.mode === 'dzhanibekov'
      ? { text: 'Intermediate-axis instability (I₁ < I₂ < I₃) — periodic 180° flips.', tone: 'violet' }
      : { text: 'Gyroscopic precession conserved · angular momentum L steady.', tone: 'emerald' };
  }

  if (id === 'classical-central-force') {
    if (params.potentialType === 'kepler') return { text: 'Bertrand closed Kepler ellipse — Laplace–Runge–Lenz vector conserved.', tone: 'emerald' };
    if (params.potentialType === 'rutherford') return { text: 'Repulsive 1/r² Coulomb beam scattering along hyperbolic asymptotes.', tone: 'amber' };
    if (params.potentialType === 'yukawa') return { text: 'Screened Yukawa potential breaking 1/r symmetry — rosette precession.', tone: 'violet' };
    return { text: 'Central force effective potential governing radial turning points.', tone: 'sky' };
  }

  if (id === 'classical-three-body-lagrange') {
    return params.scenario === 'chaotic'
      ? { text: 'Unbound three-body resonance — gravitational slingshot exchange likely.', tone: 'rose' }
      : { text: 'Three-body RK4 orbit tracking Jacobi constant & virial energy balance.', tone: 'emerald' };
  }

  if (id === 'classical-variational-brachistochrone') {
    return params.mode === 'tautochrone'
      ? { text: 'Isochronous cycloid: all release heights reach the bottom simultaneously.', tone: 'emerald' }
      : { text: 'Euler–Lagrange cycloid achieves shortest descent time vs linear & parabolic tracks.', tone: 'emerald' };
  }

  if (id === 'classical-coriolis-foucault') {
    const lat = Math.abs(params.latitudeDeg || 0);
    if (lat < 5) return { text: 'Near equator (sin φ ≈ 0) — Foucault pendulum precession vanishes.', tone: 'amber' };
    return { text: `Coriolis precession rate Ω sin(${lat.toFixed(0)}°) twisting oscillation plane.`, tone: 'sky' };
  }

  if (id === 'classical-hamiltonian-liouville') {
    return { text: 'Liouville theorem exact: phase-space volume invariant (∇·X_H = 0).', tone: 'emerald' };
  }

  if (id === 'fluid-bernoulli-venturi') {
    return { text: 'Steady continuity A₁v₁ = A₂v₂: throat speed rise drops static pressure.', tone: 'sky' };
  }

  if (id === 'fluid-karman-vortex') {
    const re = params.reynolds || 140;
    if (re < 47) return { text: `Steady subcritical laminar wake (Re = ${re.toFixed(0)} < 47) — twin eddies attached.`, tone: 'emerald' };
    return { text: `Unsteady Kármán vortex street shedding (Re = ${re.toFixed(0)}, St ≈ 0.21).`, tone: 'sky' };
  }

  if (id === 'fluid-magnus-potential') {
    const gamma = Math.abs(params.circulation || 0);
    if (gamma < 0.05) return { text: "Symmetric potential flow (Γ ≈ 0) — zero lift (d'Alembert paradox).", tone: 'amber' };
    return { text: 'Kutta–Joukowski circulation breaking top-bottom symmetry to generate lift.', tone: 'emerald' };
  }

  if (id === 'fluid-viscous-poiseuille') {
    return params.mode === 'couette'
      ? { text: 'Viscous Couette–Poiseuille shear — linear + parabolic boundary stress.', tone: 'sky' }
      : { text: 'Hagen–Poiseuille laminar flow — parabolic profile with no-slip walls.', tone: 'emerald' };
  }

  if (id === 'fluid-hydrostatics-torricelli') {
    return params.orificeOpen
      ? { text: 'Torricelli efflux v = √(2gh) draining proportional to √head.', tone: 'sky' }
      : { text: 'Hydrostatic equilibrium: upward buoyancy balances displaced weight.', tone: 'emerald' };
  }

  if (id === 'fluid-shallow-water') {
    return { text: 'Shallow-water wave speed c = √(gH) refracting over variable depth.', tone: 'sky' };
  }

  if (id === 'electrodynamics-lorentz') {
    const hasE = Math.abs(params.ex || 0) > 0.05 || Math.abs(params.ey || 0) > 0.05 || Math.abs(params.ez || 0) > 0.05;
    return hasE
      ? { text: 'Crossed E × B cycloidal guiding-center drift perpendicular to both fields.', tone: 'violet' }
      : { text: 'Pure Lorentz cyclotron motion — magnetic force does zero work (v² = const).', tone: 'emerald' };
  }

  if (id === 'quantum-hydrogen-orbitals') {
    const n = params.n || 1;
    const l = params.l || 0;
    const nodes = Math.max(0, n - l - 1);
    return { text: `Eigenstate (${n},${l},${params.m || 0}) · ${nodes} radial node${nodes === 1 ? '' : 's'} · ${l} angular nodal surface${l === 1 ? '' : 's'}.`, tone: 'violet' };
  }

  if (id === 'optics-double-slit') {
    return { text: `Coherent λ = ${params.lambdaNm || 532} nm fringes modulated by sinc²(β) single-slit envelope.`, tone: 'emerald' };
  }

  if (id === 'thermo-ideal-gas') {
    return params.isothermal === false
      ? { text: 'Adiabatic chamber: piston compression heats gas via PV^γ = const work.', tone: 'rose' }
      : { text: `Isothermal bath (T = ${params.temperatureK || 300} K) relaxing onto Maxwell–Boltzmann curve.`, tone: 'emerald' };
  }

  if (id === 'relativity-spacetime-geodesics') {
    return params.relativityOn
      ? { text: 'Schwarzschild −3GML²/(c²r⁴) correction advancing orbital perihelion per cycle.', tone: 'violet' }
      : { text: 'Classical Newtonian limit — bound orbits close cleanly without relativistic shift.', tone: 'emerald' };
  }

  if (id === 'math-vector-calculus') {
    const div = numOf(/div/i);
    const curl = numOf(/curl/i);
    if (Number.isFinite(div) && Math.abs(div) < 0.05 && Number.isFinite(curl) && Math.abs(curl) > 0.2) {
      return { text: `Incompressible rotational flow: div F ≈ 0 while |curl F| = ${Math.abs(curl).toFixed(2)}.`, tone: 'sky' };
    }
    if (Number.isFinite(div) && Math.abs(div) > 0.2 && (!Number.isFinite(curl) || Math.abs(curl) < 0.05)) {
      return { text: `Irrotational source field: curl F ≈ 0 while div F = ${div.toFixed(2)}.`, tone: 'amber' };
    }
    return { text: 'Stokes circulation ∮ F·dr matching integrated curl flux ∬ (∇×F)·dA.', tone: 'emerald' };
  }

  if (id === 'math-dynamical-eigensystems') {
    if (params.mode === 'lorenz' || params.mode === 'rossler') {
      const divRate = params.mode === 'lorenz' ? -((params.sigma || 10) + 1 + (params.beta || 2.667)) : -0.1;
      return { text: `Phase volume contracting (∇·f = ${divRate.toFixed(2)} < 0) onto strange attractor.`, tone: 'violet' };
    }
    const tr = 2 * (params.sigma || 0) + (params.lambda3 || 0);
    return tr < 0
      ? { text: `Phase volume contracting (∇·f = tr A = ${tr.toFixed(2)} < 0).`, tone: 'emerald' }
      : tr > 0
        ? { text: `Expanding phase flow (∇·f = tr A = +${tr.toFixed(2)} > 0).`, tone: 'rose' }
        : { text: 'Volume-preserving conservative flow (tr A = 0).', tone: 'sky' };
  }

  if (id === 'math-complex-conformal') {
    return params.func === 'log'
      ? { text: 'Multi-sheeted Riemann helicoid ln(z) — each 2π loop climbs to next branch.', tone: 'violet' }
      : { text: 'Holomorphic Cauchy–Riemann satisfied — intersecting grid curves stay 90° orthogonal.', tone: 'emerald' };
  }

  if (id === 'math-fourier-harmonics') {
    return params.mode === 'membrane'
      ? { text: '2D Bessel eigenmode J_m(α_{mn} r) standing wave oscillating on clamped drum.', tone: 'violet' }
      : { text: `Synthesizing target waveform with N = ${params.harmonics || 8} harmonics (Parseval energy converged).`, tone: 'sky' };
  }

  if (id === 'math-special-functions') {
    return { text: `Orthogonal basis Y_${params.l || 3}^${params.m || 2} normalized over unit sphere S².`, tone: 'violet' };
  }

  if (id === 'classical-newton-collisions') {
    const e = params.restitution ?? 1;
    return e >= 0.99
      ? { text: 'Perfectly elastic collision (e = 1.00) — both Σp and kinetic energy K conserved.', tone: 'emerald' }
      : e <= 0.02
        ? { text: 'Perfectly inelastic impact (e = 0) — maximum kinetic energy dissipated while Σp holds.', tone: 'rose' }
        : { text: `Partially inelastic bounce (e = ${e.toFixed(2)}) — momentum exact, ΔK < 0.`, tone: 'amber' };
  }

  if (id === 'optics-lenses-mirrors') {
    if (params.mode === 'snell') {
      const n2 = params.glassN || 1.52;
      const crit = (Math.asin(Math.min(1, 1 / n2)) * 180) / Math.PI;
      return { text: `Glass index n = ${n2.toFixed(2)} (critical internal angle θ_c = ${crit.toFixed(1)}°).`, tone: 'sky' };
    }
    const f = params.mode === 'diverging' ? -(params.focalMag || 2.2) : (params.focalMag || 2.2);
    const virtual = f < 0 || (params.objectDist || 4) < f;
    return virtual
      ? { text: 'Rays diverge after element — forming an upright virtual image (d_i < 0).', tone: 'violet' }
      : { text: 'Real inverted image converges where solid principal rays intersect.', tone: 'emerald' };
  }

  if (id === 'optics-standing-waves-doppler') {
    if (params.mode === 'doppler') {
      const m = params.machRatio || 0;
      return m >= 1.0
        ? { text: `Supersonic regime (M = ${m.toFixed(2)} ≥ 1) — trailing crests pile onto Mach shock cone.`, tone: 'amber' }
        : { text: `Subsonic Doppler (M = ${m.toFixed(2)}): crests compress ahead and stretch behind source.`, tone: 'sky' };
    }
    const n = Math.round(params.harmonicN || 3);
    return { text: `Harmonic mode n = ${n}: ${n + 1} zero-displacement nodes trapping standing wave energy.`, tone: 'emerald' };
  }

  if (id === 'electrodynamics-fields-induction') {
    if (params.mode === 'faraday') {
      const emf = Math.abs(numOf(/emf/i));
      return Number.isFinite(emf) && emf > 0.5
        ? { text: `Changing magnetic flux driving |E| = ${emf.toFixed(2)} V (opposing flux change via Lenz's law).`, tone: 'emerald' }
        : { text: 'Turnaround point: zero magnet velocity gives momentarily zero dΦ_B/dt and zero EMF.', tone: 'amber' };
    }
    const sameSign = (params.q1 || 0) * (params.q2 || 0) > 0;
    return sameSign
      ? { text: 'Same-sign charges create a zero-field saddle point where outward field lines repel.', tone: 'amber' }
      : { text: 'Opposite charges form a dipole guiding the positive test charge from +q toward −q.', tone: 'sky' };
  }

  if (id === 'class8-electromagnet-heating') {
    if (params.mode === 'heating') {
      const blown = (telemetry?.metrics || []).some((m) => String(m.value).includes('BLOWN'));
      return blown
        ? { text: 'Fuse melted past 232 °C — circuit cleanly broken (I = 0.00 A)!', tone: 'rose' }
        : { text: `Joule heating I²R warming ${params.wireMaterial} wire against ambient cooling.`, tone: 'amber' };
    }
    if (!params.switchOn) return { text: 'Switch OPEN — zero coil current, compass points to geographic North.', tone: 'amber' };
    return { text: `${params.coreMaterial === 'soft_iron' ? 'Soft iron core (8×)' : 'Air/Wood core (1×)'} magnetizing coil — compass settles at θ_target.`, tone: 'emerald' };
  }

  if (id === 'class8-forces-friction') {
    if (params.sceneMode === 'torque') return { text: `Moment τ = ${(params.torqueForceN * params.leverArmM).toFixed(1)} N·m turning around hinge pivot.`, tone: 'emerald' };
    const acc = Math.abs(numOf(/acceleration/i));
    return Number.isFinite(acc) && acc < 0.02
      ? { text: 'Balanced forces: static friction equals applied push (a = 0).', tone: 'amber' }
      : { text: 'Unbalanced F_net = ma accelerating crate against kinetic sliding friction.', tone: 'emerald' };
  }

  if (id === 'class8-pressure-winds') {
    if (params.mode === 'wind') {
      return params.cycloneView
        ? { text: `Coriolis cyclone swirling ${params.northHemisphere ? 'counterclockwise (N)' : 'clockwise (S)'} around Low-Pressure eye.`, tone: 'sky' }
        : { text: 'Thermal convection: warm air rises (L) while cooler dense air rushes in along ground (H → L).', tone: 'emerald' };
    }
    if (params.mode === 'liquid') return { text: 'Hydrostatic pressure P = P_atm + ρgh increases with depth; middle hole gives max range R.', tone: 'sky' };
    return { text: 'Smaller contact area concentrates force into higher pressure P = F/A on the foam.', tone: 'amber' };
  }

  if (id === 'class8-matter-particles') {
    const T = params.tempC ?? 20;
    return T < 0
      ? { text: 'Low kinetic energy — Lennard-Jones attraction locks particles into a vibrating solid.', tone: 'sky' }
      : T < 100
        ? { text: 'Liquid phase: particles slide past neighbors and slowly diffuse injected dye.', tone: 'emerald' }
        : { text: 'Gas phase: fast particles overcome cohesion and expand rapidly to fill the piston.', tone: 'rose' };
  }

  if (id === 'class8-light-optics') {
    if (params.element === 'plane_mirror') return { text: 'Law of reflection exact: ∠i = ∠r with upright laterally inverted image.', tone: 'emerald' };
    const isReal = (telemetry?.metrics || []).some((m) => String(m.value).includes('Real'));
    return isReal
      ? { text: 'Real inverted image converges where solid principal rays intersect.', tone: 'emerald' }
      : { text: 'Diverging rays extrapolate back along dashed lines to an upright virtual image.', tone: 'violet' };
  }

  if (id === 'class8-sky-astronomy') {
    const alt = numOf(/altitude/i);
    return Number.isFinite(alt) && alt > 0
      ? { text: `Sun at α = ${alt.toFixed(1)}° above horizon — gnomon sundial casts sharp directional shadow.`, tone: 'amber' }
      : { text: 'Local nighttime on observer pin — watch Earth’s tilted axis & synodic lunar phase.', tone: 'sky' };
  }

  if (id === 'class8-density-floatation') {
    const st = (telemetry?.metrics || []).find((m) => m.label === 'State')?.value || '';
    return String(st).includes('Floating')
      ? { text: `Buoyancy balances weight (ρ_obj < ρ_fluid) — object floats stably: ${st}.`, tone: 'emerald' }
      : { text: `Object denser than fluid (ρ_obj > ρ_fluid) — sinks and displaces full volume ΔV.`, tone: 'amber' };
  }

  if (id === 'class8-sound-lab') {
    const f = Number(params.frequencyHz) || 262;
    const pitchWord = f >= 520 ? 'High pitch' : f <= 180 ? 'Low bass pitch' : 'Midrange pitch';
    return { text: `${pitchWord} (${f.toFixed(0)} Hz) · λ = ${(343 / Math.max(1, f)).toFixed(2)} m · ${params.audioEnabled ? 'Web Audio live.' : 'Click Audio toggle to hear tone.'}`, tone: 'emerald' };
  }

  if (id === 'class8-electrostatics') {
    if (params.mode === 'lightning') {
      return params.lightningRodInstalled
        ? { text: 'Grounded copper lightning rod diverts storm cloud charge safely into Earth.', tone: 'emerald' }
        : { text: 'No lightning rod installed — induced charge builds on the exposed roof edge!', tone: 'rose' };
    }
    const ang = numOf(/angle/i);
    return Number.isFinite(ang) && ang > 8
      ? { text: `Gold leaves repel at θ = ${ang.toFixed(1)}° via ${params.interactionMode === 'touch' ? 'permanent conduction' : 'temporary induction'}.`, tone: 'amber' }
      : { text: 'Electroscope near neutral — rub rod or hold near brass cap to deflect leaves.', tone: 'sky' };
  }

  const m0 = telemetry?.metrics?.[0];
  return m0 ? { text: `${m0.label}: ${m0.value}`, tone: 'sky' } : { text: 'Live numerical telemetry active.', tone: 'sky' };
}

const SOLVER_BADGE_OVERRIDES = {
  'classical-mechanics': ['RK4 (4th-Order)', 'dt ≤ 0.002–0.004 s', 'Rigid Links / Quad Drag'],
  'classical-rigid-body-top': ['RK4 Quaternion', 'dt ≤ 0.002 s', 'Zero Gimbal Lock'],
  'classical-central-force': ['Velocity Verlet', 'dt ≤ 0.0025 s', 'Symplectic · Planarity'],
  'classical-three-body-lagrange': ['RK4 N-Body', 'dt ≤ 0.002 s', 'Point Masses'],
  'classical-variational-brachistochrone': ['RK4 Arc ODE', 'dt ≤ 0.0025 s', 'Frictionless Track'],
  'classical-coriolis-foucault': ['RK4 Non-Inertial', 'dt ≤ 0.0025 s', 'Uniform Ω Frame'],
  'classical-hamiltonian-liouville': ['Störmer–Verlet', 'dt ≤ 0.004 s', 'Symplectic Area Exact'],
  'classical-coupled-oscillators': ['RK4 (4th-Order)', 'dt ≤ 0.0025 s', 'Linear Hooke + Drive'],
  'fluid-bernoulli-venturi': ['RK4 Streamlines', 'dt ≤ 0.006 s', 'Steady 1D Continuity'],
  'fluid-karman-vortex': ['D2Q9 Lattice Boltzmann', '5 substeps/frame', 'Incompressible Ma ≪ 1'],
  'fluid-magnus-potential': ['RK4 Potential Flow', 'dt ≤ 0.008 s', 'Irrotational Outside Core'],
  'fluid-shallow-water': ['Staggered Finite-Diff', 'CFL ≤ 0.35 · dt ≤ 0.012', 'Hydrostatic Columns'],
  'fluid-hydrostatics-torricelli': ['RK4 Coupled ODEs', 'dt ≤ 0.004 s', 'Uniform Fluid Density'],
  'fluid-viscous-poiseuille': ['Exact NS + RK4 Tracers', 'dt ≤ 0.008 s', 'No-Slip Laminar BC'],
  'electrodynamics-lorentz': ['RK4 (4th-Order)', 'dt ≤ 0.002 s', 'Non-Relativistic E & B'],
  'quantum-hydrogen-orbitals': ['Analytical + Monte Carlo', 'Static Eigenstate', 'Born-Oppenheimer Nucleus'],
  'optics-double-slit': ['Huygens–Fresnel Coherent', 'Multi-Source Sum', 'Fraunhofer Scalar Field'],
  'thermo-ideal-gas': ['Velocity Verlet + Collisions', 'dt ≤ 0.008 s', 'Elastic Hard Spheres'],
  'relativity-spacetime-geodesics': ['Relativistic Verlet', 'dt ≤ 0.0025 s', '1PN Schwarzschild Term'],
  'math-fourier-harmonics': ['Spectral Orthogonal Sum', 'N-Harmonic Exact', 'Periodic / Clamped BC'],
  'math-complex-conformal': ['Cauchy–Riemann Analytic', 'Pointwise Exact Map', 'Local Angle Preserving'],
  'math-vector-calculus': ['RK4 Flow + 64-pt Quad', 'dt ≤ 0.01 s', 'Exact Analytical Div/Curl'],
  'math-special-functions': ['Sturm–Liouville Spectral', 'Closed-Form Harmonics', 'Normalized on S²'],
  'math-dynamical-eigensystems': ['RK4 Trajectory Flow', 'dt ≤ 0.004 s', 'Autonomous 3D ODE'],
  'classical-newton-collisions': ['RK4 + Impulse Solver', 'dt ≤ 0.002 s', 'Zero External Net Force'],
  'optics-lenses-mirrors': ['Gaussian Paraxial + Snell', 'Analytical Ray Trace', 'Thin Lens / Planar Glass'],
  'optics-standing-waves-doppler': ['Modal + Wave Spheres', 'Exact Analytical', 'Fixed Clamps / Uniform Medium'],
  'electrodynamics-fields-induction': ['RK4 + Faraday dΦ/dt', 'dt ≤ 0.002 s', 'Quasi-Static Dipole Flux'],
  'class8-electromagnet-heating': ['RK4 Compass + Thermal', 'dt ≤ 0.002–0.005 s', 'Soft Iron μ_r=8 / Joule I²R'],
  'class8-forces-friction': ['RK4 1D + Torque Solver', 'dt ≤ 0.0025 s', 'μ_k ≈ 0.8 μ_s Stick-Slip'],
  'class8-pressure-winds': ['Hydrostatic + 2D Advect', '600 Tracer Streaks', 'Coriolis Cyclone Eye'],
  'class8-matter-particles': ['Velocity Verlet + O(N) LJ', '160+ Particles', 'Berendsen Thermostat'],
  'class8-light-optics': ['Analytical Ray Bench 2D', 'Exact Intersections', 'Gaussian Sign Convention'],
  'class8-sky-astronomy': ['Solar Ephemeris + 3D', '23.5° Tilt · 29.53 d Moon', 'Classroom Visibility Scale'],
  'class8-density-floatation': ['RK4 Buoyancy ODE', 'dt ≤ 0.005 s', 'Archimedes ΔV = V_sub'],
  'class8-sound-lab': ['Harmonic + Web Audio', 'Oscillator + GainNode', 'v = 343 m/s · Muted Default'],
  'class8-electrostatics': ['RK4 Spring-Damped Leaf', 'θ ∝ |q_leaves|', 'Charge Conservation'],
  'class9-motion-graphs': ['Analytical + SG Filter', '0.5 s Breadcrumbs', 'Distance vs Disp.'],
  'class9-forces-momentum': ['Exact 1D Collision', 'Half-Sine Impulse F(t)', 'p₁+p₂ Conserved'],
  'class9-work-energy-machines': ['RK4 Track + Machines', 'dt ≤ 0.004 s', 'MA = VR · η'],
  'class9-sound-waves': ['Wave + Web Audio API', '240 Air Molecules', 'ΔP 90° Shift'],
  'class9-atomic-models': ['RK4 Coulomb Solver', 'dt ≤ 0.005 s', '2n² Bohr Shells'],
  'class9-measurements-pendulum': ['RK4 Nonlinear Pend.', 'LC 0.1 / 0.01 mm', 'Zero-Error Adjusted'],
  'class9-buoyancy-archimedes': ['Exact Hydrostatic', 'F_B = ρ V_sub g', 'App. Wt Loss Match'],
  'class9-thermal-expansion': ['Analytical Thermal Fit', 'ρ_max at 4 °C', 'α₁ ≠ α₂ Curvature'],
  'class10-light-optics': ['Analytical Ray + Snell', 'Mirror / Lens / TIR', 'd = t sin(i−r)/cos r'],
  'class10-eye-dispersion': ['Cauchy 7-Band Tracer', 'Rayleigh λ⁻⁴ → Mie', 'Diopter P Exact'],
  'class10-dc-circuits': ['MNA Matrix Solver', 'Ax = z · 10⁻¹² S Leak', 'Short-Circuit Guard'],
  'class10-magnetic-effects': ['32-Seg Biot–Savart', '3D Armature Torque', 'AC/DC & Transformer'],
  'class10-calorimetry': ['Calorimetry Balance', 'c₁, c_w, L_f, L_v', 'Phase Plateaus Exact'],
  'class10-radioactivity': ['Stochastic Decay MC', '200 Parent Nuclei', 'A, Z Conserved'],
  'class11-measurements': ['Precision Scale', '3× Magnifying Loupe', 'RMS Error Stack'],
  'class11-kinematics-plane': ['Shared rk4Step()', 'Exact Bisection Hit', 'Drag Comparison'],
  'class11-laws-of-motion': ['Constraint Bounds', 'v_min / v₀ / v_max', 'Non-Inertial −ma'],
  'class11-work-energy-collisions': ['Shared rk4Step()', 'Slack T ≤ 0 Handoff', '2D Scalar Impulse'],
  'class11-rotational-motion': ['3D Rigid Bodies', 'L = Iω Conserved', 'β = I/mR² Race'],
  'class11-gravitation': ['Velocity Verlet', 'Symplectic Orbits', 'v_e = √2 v_o'],
  'class11-elasticity-solids': ['Constitutive UTM', 'Poisson Thinning', '½σε Energy Area'],
  'class11-fluids-extended': ['Shared rk4Step()', 'Stokes 6πηrv', 'Jurin h & 4T/r'],
  'class11-thermal-properties': ['80-Node Heat PDE', 'Exact Planck B(λ,T)', 'Wien & Stefan T⁴'],
  'class11-thermodynamics': ['Cycle Ledger Engine', '∮PdV Shaded Work', 'Carnot & γ Slope'],
  'class11-kinetic-theory': ['Maxwell–Boltzmann', 'Equipartition f', 'Live Histogram'],
  'class11-oscillations-shm': ['Shared rk4Step()', 'Phase Portrait (x,v)', 'Resonance A(ω_d)'],
  'class11-waves-acoustics': ['Harmonic Superpos.', 'Beats 2A cos(Δωt/2)', 'Mach Shock Cone'],
  'class12-electrostatics-gauss': ['Flux Quadrature', 'Φ = q_enc / ε₀', 'Dipole τ = p × E'],
  'class12-potential-capacitance': ['Analytical Cap.', 'V-Const vs Q-Const', 'Dielectric K = 1–10'],
  'class12-current-electricity': ['Drude + Bridge', 'v_d = eEτ/m', 'RC Transient q(t)'],
  'class12-magnetism-lorentz': ['Boris Pusher', 'Symplectic KE Exact', 'Helix & E×B Drift'],
  'class12-magnetism-matter': ['Ising Domain Grid', 'Curie T_C = 770°C', 'B–H Hysteresis'],
  'class12-induction-lenz': ['Faraday dΦ/dt', 'Eddy Tube Drag', 'LR Growth'],
  'class12-ac-circuits': ['acPhasor.js', 'Complex Z & cos φ', 'Q-Factor Resonance'],
  'class12-em-waves': ['Maxwell Plane Wave', 'E ⊥ B ⊥ S', 'Linear / Circular'],
  'class12-ray-optics': ['Lens Maker', 'n_med > n_lens Flip', 'δ–i Prism Curve'],
  'class12-wave-optics': ['Fraunhofer Kernel', 'YDSE + Sinc² Env.', 'Malus 3-Polarizer'],
  'class12-photoelectric': ['Einstein Emission', 'hν − φ₀ = eV₀', 'de Broglie λ_e'],
  'class12-atoms-spectra': ['Rydberg Exact', 'Lyman/Balmer/Paschen', '2πr = nλ Wave'],
  'class12-nuclei': ['Measured BE/A', 'Control Rods (k)', 'N₀ e^(−λt) Decay'],
  'class12-semiconductors': ['Shockley Diode', 'Bridge + Cap Filter', 'Boolean Gates'],
  'jee-constraint-mechanics': ['Constraint Matrix', 'Wedge Recoil a_M', 'Virtual Work'],
  'jee-rigid-body-advanced': ['Impulse Criterion', 'h = b / 2μ_s Topple', 'Percussion 2L/3'],
  'jee-shm-gravity-advanced': ['Superposition', 't=0⁺ Cut String', 'Uniform Cavity'],
  'jee-fluids-solids-advanced': ['Non-Inertial Fluid', 'tan θ = a/g', 'z = ω²r²/2g'],
  'jee-thermo-advanced': ['Cycle Converter', 'V* Heat Flip', 'C = C_V + R/(1−n)'],
  'jee-waves-doppler-advanced': ['Wave Impedance', 'e = (l₂−3l₁)/2', 'Oblique Doppler'],
  'jee-electrostatics-advanced': ['Method of Images', 'F = kq² / 4d²', 'Heat Loss ½CΔV²'],
  'jee-transient-circuits': ['DAE Switch Solver', '5R/6 · 3R/4 · 7R/12', 'RLC Ringing'],
  'jee-emf-magnetism-advanced': ['Boris Pusher', 'R / C / L Rail Triad', 'd/R Reflection'],
  'jee-optics-advanced': ['Multi-Element', 'P_eq = 2P_L + P_M', 'Slab Fringe Shift'],
  'jee-modern-physics-advanced': ['Bateman ODE', 'λ_min = 12400/V Å', 'Peak t_max'],
  'jee-main-electronics-labs': ['Zener Regulator', 'Timing Waveforms', '10 VSD = 11 MSD'],
};

/**
 * Returns compact [method, timestep/discretization, physical assumption] badges for Block 3.
 */
export function getSolverBadges(mod) {
  if (!mod) return [];
  if (SOLVER_BADGE_OVERRIDES[mod.id]) {
    return SOLVER_BADGE_OVERRIDES[mod.id];
  }
  return [mod.integratorLabel || 'RK4', 'Fixed Substeps', 'Analytical Model'];
}



