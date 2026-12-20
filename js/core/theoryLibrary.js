/**
 * Comprehensive Theory, Main Mathematics & Canonical Textbook References
 * Provides full UG/PG theoretical derivations and book chapters for every simulation module.
 */

export const THEORY_LIBRARY = {
  // =========================================================================
  // 1. MATHEMATICAL PHYSICS
  // =========================================================================
  'math-fourier-harmonics': {
    completeTheory:
      'Fourier analysis rests on the Sturm-Liouville spectral theorem for self-adjoint differential operators on bounded domains. On [-π, π] with periodic boundary conditions, the eigenfunctions {1, cos(kx), sin(kx)} of -d²/dx² form a complete orthogonal basis in the Hilbert space L²([-π, π]). Any square-integrable function expands uniquely in this basis, minimizing the L² approximation error at every truncation N. At jump discontinuities, pointwise convergence fails uniformly: partial sums overshoot by ~8.95% of the jump height (the Gibbs phenomenon), removable via Lanczos σ-factors or Fejér Cesàro averaging. In two-dimensional circular domains of radius R with clamped boundaries u(R, θ) = 0, separation of the Helmholtz equation ∇²u + k²u = 0 replaces trigonometric radial modes with Bessel functions J_m(α_mn r/R), where α_mn are zeros of J_m.',
    mainMathematics: [
      {
        title: 'Inner Product & Fourier Coefficients',
        text: 'Orthogonality under ⟨f, g⟩ = ∫_{-π}^{π} f(x)g(x) dx isolates each harmonic coefficient:',
        latex: String.raw`a_k = \frac{1}{\pi}\int_{-\pi}^{\pi} f(x)\cos(kx)\,dx, \qquad b_k = \frac{1}{\pi}\int_{-\pi}^{\pi} f(x)\sin(kx)\,dx`,
      },
      {
        title: 'Dirichlet Kernel & Gibbs Overshoot Limit',
        text: 'Truncating at N convolves f(x) with the Dirichlet kernel D_N(x), producing Wilbraham-Gibbs overshoot:',
        latex: String.raw`f_N(x) = \frac{1}{2\pi}\int_{-\pi}^{\pi} f(t)\,D_N(x - t)\,dt, \qquad \lim_{N\to\infty}\frac{\max f_N - 1}{2} = \frac{1}{\pi}\int_0^{\pi}\frac{\sin u}{u}\,du - \frac{1}{2} \approx 0.08949`,
      },
      {
        title: 'Helmholtz Separation in Polar Coordinates',
        text: 'Separating u(r, θ) = R(r)Θ(θ) produces Bessel’s ODE of order m:',
        latex: String.raw`r^2 R'' + r R' + (k^2 r^2 - m^2)R = 0 \implies R(r) = J_m(k r), \quad k_{mn} = \frac{\alpha_{mn}}{R}`,
      },
    ],
    books: [
      { title: 'Mathematical Methods for Physicists', authors: 'G. B. Arfken, H. J. Weber & F. E. Harris', level: 'UG/PG', ref: 'Ch. 14 (Bessel Functions) & Ch. 19 (Fourier Series)' },
      { title: 'Mathematical Physics', authors: 'Sadri Hassani', level: 'PG', ref: 'Ch. 6 (Hilbert Spaces) & Ch. 16 (Fourier Analysis)' },
      { title: 'Fourier Analysis: An Introduction', authors: 'E. M. Stein & R. Shakarchi', level: 'UG', ref: 'Ch. 2–3 (Convergence & Gibbs Phenomenon)' },
    ],
  },

  'math-complex-conformal': {
    completeTheory:
      'A complex function f(z) = u(x, y) + iv(x, y) is holomorphic on an open domain Ω ⊂ ℂ if its complex derivative f′(z) = lim_{h→0} (f(z+h) - f(z))/h exists independently of direction h ∈ ℂ. This directional independence forces the Cauchy-Riemann PDEs, which in turn imply that both u and v are harmonic (∇²u = ∇²v = 0) and that level curves u = const and v = const intersect orthogonally. Geometrically, the Jacobian matrix Df has determinant |f′(z)|² and represents a pure similarity transform (rotation by arg f′(z) plus isotropic scaling by |f′(z)|), preserving oriented angles wherever f′(z) ≠ 0. Multi-valued functions like ln(z) require branch cuts or Riemann surfaces to restore single-valuedness. In potential fluid aerodynamics, the Joukowski map w = z + a²/z transforms circles into realistic airfoil sections.',
    mainMathematics: [
      {
        title: 'Cauchy-Riemann & Harmonicity Conditions',
        text: 'Equality of partial derivatives along real and imaginary axes yields Laplace’s equation:',
        latex: String.raw`u_x = v_y, \; u_y = -v_x \implies u_{xx} + u_{yy} = v_{yx} - v_{xy} = 0`,
      },
      {
        title: 'Conformal Metric & Jacobian Determinant',
        text: 'Arc lengths scale isotropically without shear distortion:',
        latex: String.raw`|dw| = |f'(z)|\,|dz|, \qquad \det J_f = u_x v_y - u_y v_x = u_x^2 + u_y^2 = |f'(z)|^2`,
      },
      {
        title: 'Cauchy Integral & Residue Theorem',
        text: 'Closed contour integrals depend solely on enclosed poles and residues:',
        latex: String.raw`\oint_{\gamma} f(z)\,dz = 2\pi i \sum_{k} \operatorname{Res}(f, z_k)`,
      },
    ],
    books: [
      { title: 'Visual Complex Analysis', authors: 'Tristan Needham', level: 'UG/PG', ref: 'Ch. 4–5 (Amplitwist, Conformal Maps & Winding)' },
      { title: 'Complex Variables and Applications', authors: 'J. W. Brown & R. V. Churchill', level: 'UG', ref: 'Ch. 2, Ch. 8 (Conformal Mapping)' },
      { title: 'Complex Analysis', authors: 'L. V. Ahlfors', level: 'PG', ref: 'Ch. 3–6 (Holomorphic Maps & Riemann Surfaces)' },
    ],
  },

  'math-vector-calculus': {
    completeTheory:
      'Vector calculus unifies local differential operators (gradient, divergence, curl) with global integral conservation laws on manifolds. The divergence ∇·F measures net flux generation per unit volume at a point, whereas the curl ∇×F measures infinitesimal circulation density around an oriented axis—physically matching twice the angular spin rate of a massless paddlewheel suspended in a velocity field. By the generalized Stokes’ theorem on differential forms ∫_M dω = ∫_{∂M} ω, the 3D divergence theorem equates surface flux across a closed boundary ∂V to the volume integral of ∇·F, while the Kelvin-Stokes theorem equates circulation around a closed loop ∂S to the surface flux of ∇×F. Fields satisfying ∇×F = 0 are locally conservative (F = -∇φ), while fields with ∇·F = 0 are solenoidal (F = ∇×A).',
    mainMathematics: [
      {
        title: 'Cartesian Operators & Vector Identities',
        text: 'Differential operators obey exact algebraic identities regardless of field:',
        latex: String.raw`\nabla\cdot(\nabla\times\vec{F}) \equiv 0, \qquad \nabla\times(\nabla\phi) \equiv 0, \qquad \nabla\times(\nabla\times\vec{F}) = \nabla(\nabla\cdot\vec{F}) - \nabla^2\vec{F}`,
      },
      {
        title: 'Differential Forms Unification',
        text: 'Both Gauss’ and Stokes’ theorems are special cases of the generalized Stokes theorem:',
        latex: String.raw`\int_{\Omega} d\omega = \int_{\partial\Omega} \omega`,
      },
    ],
    books: [
      { title: 'Div, Grad, Curl, and All That', authors: 'H. M. Schey', level: 'UG', ref: 'Ch. 1–4 (Complete Informal Vector Calculus)' },
      { title: 'Introduction to Electrodynamics', authors: 'D. J. Griffiths', level: 'UG', ref: 'Ch. 1 (Vector Analysis & Integral Theorems)' },
      { title: 'Calculus on Manifolds', authors: 'Michael Spivak', level: 'PG', ref: 'Ch. 4–5 (Differential Forms & Stokes’ Theorem)' },
    ],
  },

  'math-special-functions': {
    completeTheory:
      'Separating Laplace’s, Helmholtz’s, and Schrödinger’s equations in curvilinear coordinates produces second-order Sturm-Liouville ODEs of the form [p(x)y′]′ + [q(x) + λw(x)]y = 0. Requiring regularity on the domain quantizes the eigenvalues λ and produces orthogonal polynomial or special function families (Legendre, Associated Legendre, Hermite, Laguerre, Bessel). On the unit sphere S², the angular Laplacian has eigenvalues -l(l+1) with (2l+1)-fold degeneracy indexed by m ∈ {-l, ..., +l}. Its eigenfunctions—the spherical harmonics Y_l^m(θ, φ)—form a complete orthonormal basis on S² governing electrostatic multipole expansions, planetary gravitational fields, and quantum angular momentum.',
    mainMathematics: [
      {
        title: 'Associated Legendre ODE & Rodrigues Formula',
        text: 'Regularity at poles x = ±1 (cosθ = ±1) requires integer degree l ≥ |m|:',
        latex: String.raw`(1-x^2)y'' - 2xy' + \left[l(l+1) - \frac{m^2}{1-x^2}\right]y = 0, \qquad P_l^m(x) = (-1)^m (1-x^2)^{m/2}\frac{d^m}{dx^m}P_l(x)`,
      },
      {
        title: 'Multipole Addition Theorem',
        text: 'Separates source and observation angles on S²:',
        latex: String.raw`P_l(\hat{r}\cdot\hat{r}') = \frac{4\pi}{2l+1}\sum_{m=-l}^{l} Y_l^m(\theta,\phi)\left[Y_l^m(\theta',\phi')\right]^*`,
      },
    ],
    books: [
      { title: 'Mathematical Methods for Physicists', authors: 'G. B. Arfken, H. J. Weber & F. E. Harris', level: 'UG/PG', ref: 'Ch. 15–18 (Legendre, Spherical Harmonics & Hermite)' },
      { title: 'Classical Electrodynamics', authors: 'J. D. Jackson', level: 'PG', ref: 'Ch. 3 (Spherical Harmonics & Multipole Expansions)' },
      { title: 'Special Functions and Their Applications', authors: 'N. N. Lebedev', level: 'PG', ref: 'Ch. 4 & 7 (Hermite & Spherical Harmonics)' },
    ],
  },

  'math-dynamical-eigensystems': {
    completeTheory:
      'An autonomous dynamical system dx/dt = f(x) defines a flow in phase space ℝⁿ. Near any equilibrium x* (where f(x*) = 0), Hartman-Grobman linearization gives δẋ = J(x*)δx governed by the Jacobian matrix A = Df(x*). Eigenvalues λ = σ ± iω classify local geometry: Re(λ) < 0 yields attraction, Re(λ) > 0 repulsion, and Im(λ) ≠ 0 rotation, while tr(A) = ∇·f measures the exponential rate of phase-volume contraction. Nonlinear dissipative systems with negative divergence (like Lorenz, ∇·f = -(σ + 1 + β) < 0) cannot conserve volume; trajectories collapse onto zero-volume fractal strange attractors while exhibiting positive largest Lyapunov exponent λ₁ > 0 (sensitive dependence on initial conditions).',
    mainMathematics: [
      {
        title: 'Matrix Exponential & Spectral Decomposition',
        text: 'For linear systems ẋ = Ax, solutions evolve via the matrix exponential:',
        latex: String.raw`\vec{x}(t) = e^{\mathbf{A}t}\vec{x}_0 = \sum_{k} c_k e^{\lambda_k t}\vec{v}_k, \qquad \det\!\left(e^{\mathbf{A}t}\right) = e^{\operatorname{tr}(\mathbf{A})t}`,
      },
      {
        title: 'Lyapunov Exponent Definition',
        text: 'Quantifies exponential divergence of infinitesimally close orbits:',
        latex: String.raw`\lambda_{\max} = \lim_{t\to\infty}\lim_{|\delta_0|\to 0}\frac{1}{t}\ln\frac{|\delta\vec{x}(t)|}{|\delta_0|}`,
      },
    ],
    books: [
      { title: 'Nonlinear Dynamics and Chaos', authors: 'Steven H. Strogatz', level: 'UG/PG', ref: 'Ch. 5–6 (Linear Systems) & Ch. 9 (Lorenz Attractor)' },
      { title: 'Differential Equations, Dynamical Systems, and an Introduction to Chaos', authors: 'M. W. Hirsch, S. Smale & R. L. Devaney', level: 'PG', ref: 'Ch. 3–6 & 14' },
    ],
  },

  // =========================================================================
  // 2. CLASSICAL MECHANICS
  // =========================================================================
  'classical-mechanics': {
    completeTheory:
      'The double pendulum is a 2-degree-of-freedom conservative Lagrangian system on the torus T² = S¹ × S¹. Though completely deterministic with conserved Hamiltonian H = T + V, its nonlinear trigonometric coupling breaks integrability (no second conserved Poisson-commuting integral exists), yielding chaotic motion with positive Lyapunov exponents and rapid divergence of neighboring trajectories. By contrast, 3D projectile motion with quadratic air drag F_d = -½ρ C_d A |v|v represents a non-conservative dissipative system: mechanical energy decreases monotonically at rate dE/dt = F_d · v = -½ρ C_d A |v|³ < 0, breaking horizontal symmetry and producing a steeper descending branch.',
    mainMathematics: [
      {
        title: 'Euler-Lagrange Equations for Double Pendulum',
        text: 'Applying d/dt(∂L/∂θ̇_i) - ∂L/∂θ_i = 0 yields the coupled mass-matrix acceleration system:',
        latex: String.raw`\begin{pmatrix}(m_1+m_2)L_1^2 & m_2 L_1 L_2\cos\Delta \\ m_2 L_1 L_2\cos\Delta & m_2 L_2^2\end{pmatrix}\begin{pmatrix}\ddot{\theta}_1 \\ \ddot{\theta}_2\end{pmatrix} = \begin{pmatrix}-m_2 L_1 L_2\dot{\theta}_2^2\sin\Delta - (m_1+m_2)g L_1\sin\theta_1 \\ m_2 L_1 L_2\dot{\theta}_1^2\sin\Delta - m_2 g L_2\sin\theta_2\end{pmatrix}`,
      },
      {
        title: 'Quadratic Drag Dissipation Power',
        text: 'Air resistance extracts mechanical energy proportional to the cube of speed:',
        latex: String.raw`\frac{dE}{dt} = \vec{F}_{\text{drag}}\cdot\vec{v} = -\frac{1}{2}\rho C_d A |\vec{v}|^3`,
      },
    ],
    books: [
      { title: 'Classical Mechanics', authors: 'Herbert Goldstein, C. Poole & J. Safko', level: 'PG', ref: 'Ch. 1–2 (Lagrangian Formulation) & Ch. 11 (Chaos)' },
      { title: 'Classical Mechanics', authors: 'John R. Taylor', level: 'UG', ref: 'Ch. 2 (Quadratic Air Resistance) & Ch. 7 (Lagrange)' },
      { title: 'Mechanics (Course of Theoretical Physics Vol. 1)', authors: 'L. D. Landau & E. M. Lifshitz', level: 'PG', ref: 'Ch. 1–2' },
    ],
  },

  'classical-coupled-oscillators': {
    completeTheory:
      'Small oscillations around a stable equilibrium expand potential energy quadratically V ≈ ½ qᵀ K q and kinetic energy T = ½ q̇ᵀ M q̇. Solving the generalized eigenvalue problem (K - ω²M)a = 0 produces orthogonal normal modes oscillating independently at eigenfrequencies ω_k. Transforming to normal coordinates decouples the N-body system into N independent harmonic oscillators. When coupling is weak (k_c ≪ k), initial excitation of one oscillator periodically transfers 100% of its energy to the partner at the beat frequency |ω₋ - ω₊|. Adding damping c and external harmonic driving F₀cos(ω_d t) produces resonant amplification peaking near ω_d ≈ ω_k with phase lag shifting from 0 to π.',
    mainMathematics: [
      {
        title: 'Generalized Eigenvalue Problem',
        text: 'Normal mode amplitudes a and frequencies ω satisfy the secular determinant:',
        latex: String.raw`\det(\mathbf{K} - \omega^2\mathbf{M}) = 0 \implies \omega_+ = \sqrt{\frac{k}{m}}, \quad \omega_- = \sqrt{\frac{k + 2k_c}{m}}`,
      },
      {
        title: 'Driven Damped Steady-State Amplitude',
        text: 'For single-mode damping ratio ζ = c/(2mω₀), resonant amplitude and phase lag are:',
        latex: String.raw`A(\omega_d) = \frac{F_0 / m}{\sqrt{(\omega_0^2 - \omega_d^2)^2 + (c\omega_d/m)^2}}, \qquad \tan\phi = \frac{c\omega_d}{m(\omega_0^2 - \omega_d^2)}`,
      },
    ],
    books: [
      { title: 'Classical Mechanics', authors: 'Herbert Goldstein, C. Poole & J. Safko', level: 'PG', ref: 'Ch. 6 (Oscillations & Normal Modes)' },
      { title: 'Vibrations and Waves', authors: 'A. P. French', level: 'UG', ref: 'Ch. 3–5 (Resonance & Coupled Oscillators)' },
      { title: 'Classical Dynamics of Particles and Systems', authors: 'S. T. Thornton & J. B. Marion', level: 'UG', ref: 'Ch. 12 (Coupled Oscillations)' },
    ],
  },

  'classical-rigid-body-top': {
    completeTheory:
      'A rigid body with one fixed point has configuration space SO(3). In the principal-axis body frame where the inertia tensor is diagonal I = diag(I₁, I₂, I₃), Newton’s rotational law dL/dt|_space = τ becomes Euler’s nonlinear equations I dω/dt + ω × (Iω) = τ_body. For a heavy symmetric top (I₁ = I₂ ≠ I₃) under gravity, azimuthal and spin symmetries conserve canonical momenta p_φ and p_ψ, reducing tilt motion θ(t) to an effective 1D well bounded between nutation turning points. For a torque-free asymmetric rigid body (I₁ < I₂ < I₃), energy T = ½∑I_k ω_k² and angular momentum L² = ∑I_k² ω_k² intersect on the Poinsot polhode: rotation about minimum (I₁) and maximum (I₃) axes is stable, whereas rotation about the intermediate axis I₂ is exponentially unstable (the Dzhanibekov / Tennis-Racket theorem).',
    mainMathematics: [
      {
        title: 'Quaternion Attitude Kinematics (Singularity-Free)',
        text: 'Avoids Euler-angle gimbal lock at θ = 0 by evolving unit quaternion q ∈ SU(2):',
        latex: String.raw`\dot{q} = \frac{1}{2}\,q \otimes (0, \omega_1, \omega_2, \omega_3), \qquad |q| = 1`,
      },
      {
        title: 'Intermediate Axis Linear Stability',
        text: 'Perturbing steady spin ω = (ε₁, Ω₂, ε₃) around intermediate axis I₂ gives exponential growth:',
        latex: String.raw`\ddot{\epsilon}_1 = \left[\frac{(I_2 - I_3)(I_2 - I_1)}{I_1 I_3}\Omega_2^2\right]\epsilon_1 \quad (>0 \text{ when } I_1 < I_2 < I_3)`,
      },
    ],
    books: [
      { title: 'Classical Mechanics', authors: 'Herbert Goldstein, C. Poole & J. Safko', level: 'PG', ref: 'Ch. 4–5 (Rigid Body Kinematics, Euler Eqns & Heavy Top)' },
      { title: 'Mechanics (Vol. 1)', authors: 'L. D. Landau & E. M. Lifshitz', level: 'PG', ref: 'Ch. 6 (Motion of a Rigid Body)' },
      { title: 'Analytical Mechanics', authors: 'G. R. Fowles & G. L. Cassiday', level: 'UG', ref: 'Ch. 9 (Three-Dimensional Rigid Body Dynamics)' },
    ],
  },

  'classical-coriolis-foucault': {
    completeTheory:
      'Transforming time derivatives between an inertial frame and a frame rotating at angular velocity Ω introduces the operator identity (d/dt)_inert = (d/dt)_rot + Ω ×. Applying this twice to position r generates two fictitious inertial accelerations: the outward centrifugal acceleration -Ω × (Ω × r) and the velocity-dependent Coriolis acceleration -2(Ω × v_rot). On Earth at latitude λ, decomposing Ω into local vertical Ω sinλ and horizontal Ω cosλ governs large-scale geophysical flows (cyclones) and the Foucault pendulum, whose oscillation plane precesses clockwise in the Northern Hemisphere at rate Ω_prec = -Ω sinλ.',
    mainMathematics: [
      {
        title: 'Rotating-Frame Transport Theorem',
        text: 'Second-order operator transformation yields Coriolis, centrifugal, and Euler terms:',
        latex: String.raw`\vec{a}_{\text{inert}} = \vec{a}_{\text{rot}} + 2(\vec{\Omega}\times\vec{v}_{\text{rot}}) + \vec{\Omega}\times(\vec{\Omega}\times\vec{r}) + \dot{\vec{\Omega}}\times\vec{r}`,
      },
      {
        title: 'Foucault Complex-Plane Solution',
        text: 'Setting u = x + iz transforms the coupled horizontal ODEs into a rotated harmonic oscillator:',
        latex: String.raw`\ddot{u} + 2i\Omega_z\dot{u} + \omega_0^2 u = 0 \implies u(t) \approx e^{-i\Omega_z t}\left(A\cos\omega_0 t + B\sin\omega_0 t\right)`,
      },
    ],
    books: [
      { title: 'Classical Mechanics', authors: 'John R. Taylor', level: 'UG', ref: 'Ch. 9 (Mechanics in Noninertial Frames)' },
      { title: 'Classical Mechanics', authors: 'Herbert Goldstein, C. Poole & J. Safko', level: 'PG', ref: 'Ch. 4.10 (Coriolis Effect & Foucault Pendulum)' },
      { title: 'Introduction to Classical Mechanics', authors: 'David Morin', level: 'UG', ref: 'Ch. 10 (Accelerating & Rotating Frames)' },
    ],
  },

  'classical-central-force': {
    completeTheory:
      'For any spherically symmetric central potential V(r), invariance under SO(3) guarantees conservation of the angular momentum vector L = r × p. Consequently, motion is confined to a fixed plane perpendicular to L, and the radial coordinate obeys an effective 1D conservative equation with effective potential V_eff(r) = V(r) + L²/(2mr²), where the L²/(2mr²) centrifugal barrier prevents particles with L ≠ 0 from reaching r = 0 in 1/r potentials. By Bertrand’s theorem, only V(r) ∝ -1/r (Kepler) and V(r) ∝ r² (isotropic harmonic oscillator) yield closed bound orbits for every initial energy and angular momentum. For repulsive Coulomb/Rutherford scattering V(r) = +k/r, hyperbolic trajectories deflect by angle Θ satisfying tan(Θ/2) = k/(2Eb).',
    mainMathematics: [
      {
        title: 'Orbit Equation via Binet Substitution u = 1/r',
        text: 'Eliminating time via dt = mr²dθ/L gives the linearizable Binet differential equation:',
        latex: String.raw`\frac{d^2 u}{d\theta^2} + u = -\frac{m}{L^2}\frac{dV}{du}, \qquad r(\theta) = \frac{p}{1 + e\cos(\theta - \theta_0)}`,
      },
      {
        title: 'Rutherford Differential Cross Section',
        text: 'Relating impact parameter b(Θ) to solid angle dΩ gives the landmark scattering law:',
        latex: String.raw`\frac{d\sigma}{d\Omega} = \frac{b}{\sin\Theta}\left|\frac{db}{d\Theta}\right| = \left(\frac{k}{4E\sin^2(\Theta/2)}\right)^2`,
      },
    ],
    books: [
      { title: 'Classical Mechanics', authors: 'Herbert Goldstein, C. Poole & J. Safko', level: 'PG', ref: 'Ch. 3 (Central Force Problem & Bertrand’s Theorem)' },
      { title: 'Mechanics (Vol. 1)', authors: 'L. D. Landau & E. M. Lifshitz', level: 'PG', ref: 'Ch. 3–4 (Integration & Scattering)' },
      { title: 'Classical Dynamics of Particles and Systems', authors: 'S. T. Thornton & J. B. Marion', level: 'UG', ref: 'Ch. 8–9' },
    ],
  },

  'classical-hamiltonian-liouville': {
    completeTheory:
      'Passing from Lagrangian L(q, q̇) to Hamiltonian H(q, p) = ∑p_i q̇_i - L via a Legendre transformation places coordinates q and conjugate momenta p on symmetric footing in 2N-dimensional phase space (a symplectic manifold). Time evolution is generated by Hamilton’s canonical equations q̇ = ∂H/∂p, ṗ = -∂H/∂q. Because the phase-space velocity field v_phase = (q̇, ṗ) is identically divergence-free (∂q̇/∂q + ∂ṗ/∂p = ∂²H/∂q∂p - ∂²H/∂p∂q ≡ 0), phase flow is incompressible—Liouville’s theorem. Any ensemble patch Ω(t) preserves its exact symplectic area/volume ∫∫ dq dp even as nonlinear separatrices stretch it into intricate filaments.',
    mainMathematics: [
      {
        title: 'Poisson Bracket Formulation',
        text: 'Any phase-space observable F(q, p, t) evolves via its Poisson bracket with H:',
        latex: String.raw`\frac{dF}{dt} = \frac{\partial F}{\partial t} + \{F, H\}, \qquad \{A, B\} = \sum_i \left(\frac{\partial A}{\partial q_i}\frac{\partial B}{\partial p_i} - \frac{\partial A}{\partial p_i}\frac{\partial B}{\partial q_i}\right)`,
      },
      {
        title: 'Symplectic Jacobian & Area Preservation',
        text: 'Every canonical transformation and Störmer-Verlet step satisfies det(J) = 1:',
        latex: String.raw`\mathbf{M}^T \mathbf{\Omega} \mathbf{M} = \mathbf{\Omega}, \qquad \mathbf{\Omega} = \begin{pmatrix}0 & I \\ -I & 0\end{pmatrix} \implies \det(\mathbf{M}) = 1`,
      },
    ],
    books: [
      { title: 'Mathematical Methods of Classical Mechanics', authors: 'V. I. Arnold', level: 'PG', ref: 'Ch. 3 & Ch. 8 (Symplectic Manifolds & Liouville’s Theorem)' },
      { title: 'Classical Mechanics', authors: 'Herbert Goldstein, C. Poole & J. Safko', level: 'PG', ref: 'Ch. 8–9 (Hamilton Equations & Canonical Transformations)' },
    ],
  },

  'classical-variational-brachistochrone': {
    completeTheory:
      'Johann Bernoulli’s 1696 Brachistochrone problem launched the calculus of variations: finding the curve y(x) that minimizes gravitational descent time T[y] = ∫ ds/v(y) between two fixed points. When the integrand L(y, y′) has no explicit x-dependence, the Euler-Lagrange equation integrates immediately via the Beltrami identity L - y′(∂L/∂y′) = const, uniquely yielding an inverted cycloid. Remarkably, the same cycloid solves Huygens’ Tautochrone (isochronous pendulum) problem: because restoring acceleration along arc length s is strictly proportional to s (s̈ = -(g/4R)s), every bead executes simple harmonic motion in s with identical period to the trough regardless of starting height.',
    mainMathematics: [
      {
        title: 'Euler-Lagrange & Beltrami Identity',
        text: 'Stationary variation δT = 0 for an x-independent integrand L(y, y′) gives:',
        latex: String.raw`\frac{d}{dx}\left(\frac{\partial L}{\partial y'}\right) - \frac{\partial L}{\partial y} = 0 \implies L - y'\frac{\partial L}{\partial y'} = C`,
      },
      {
        title: 'Tautochrone Simple Harmonic Arc Equation',
        text: 'Parametrizing cycloid arc length s from the trough shows exact harmonic motion:',
        latex: String.raw`\ddot{s} = -g\sin\psi = -\frac{g}{4R}s \implies T_{\text{bottom}} = \frac{1}{4}\cdot 2\pi\sqrt{\frac{4R}{g}} = \pi\sqrt{\frac{R}{g}}`,
      },
    ],
    books: [
      { title: 'Calculus of Variations', authors: 'I. M. Gelfand & S. V. Fomin', level: 'PG', ref: 'Ch. 1–2 (Euler-Lagrange & Brachistochrone)' },
      { title: 'Classical Mechanics', authors: 'Herbert Goldstein, C. Poole & J. Safko', level: 'PG', ref: 'Ch. 2 (Variational Principles)' },
      { title: 'Classical Mechanics', authors: 'John R. Taylor', level: 'UG', ref: 'Ch. 6 (Calculus of Variations)' },
    ],
  },

  'classical-three-body-lagrange': {
    completeTheory:
      'While the 2-body central-force problem is completely integrable, the 3-body Newtonian problem in 18D phase space admits only 10 classical integrals of motion (6 center-of-mass momentum/position, 3 angular momentum, 1 total energy), rendering general trajectories non-integrable and frequently chaotic. Nevertheless, remarkable exact families exist: Euler’s collinear equilibria (L₁, L₂, L₃, unstable), Lagrange’s equilateral triangular points (L₄, L₅, linearly stable for mass ratios μ < (1 - √(23/27))/2 ≈ 0.0385), and the Chenciner-Montgomery Figure-8 choreography where three equal masses chase each other along one closed curve. For any bound system, the Clausius Virial Theorem guarantees ⟨2T + V⟩ = 0.',
    mainMathematics: [
      {
        title: 'Ten Classical Integrals & Virial Theorem',
        text: 'Time-averaging d/dt(∑ r_i · p_i) = 2T + V over bounded motion yields:',
        latex: String.raw`G = \sum_{i=1}^3 \vec{r}_i\cdot\vec{p}_i \implies \langle \dot{G} \rangle = \langle 2T + V \rangle = 0`,
      },
      {
        title: 'Lagrange L₄/L₅ Mass-Ratio Stability Bound',
        text: 'Trojan stability in the restricted circular 3-body problem requires:',
        latex: String.raw`\frac{m_2}{m_1 + m_2} < \frac{1}{2}\left(1 - \sqrt{\frac{23}{27}}\right) \approx 0.03852`,
      },
    ],
    books: [
      { title: 'Solar System Dynamics', authors: 'C. D. Murray & S. F. Dermott', level: 'PG', ref: 'Ch. 3 (Restricted Three-Body Problem & Lagrange Points)' },
      { title: 'Classical Mechanics', authors: 'Herbert Goldstein, C. Poole & J. Safko', level: 'PG', ref: 'Ch. 3.11 & Ch. 11' },
      { title: 'Orbital Mechanics for Engineering Students', authors: 'Howard D. Curtis', level: 'UG', ref: 'Ch. 2 (Three-Body & Lagrange Points)' },
    ],
  },

  // =========================================================================
  // 3. FLUID MECHANICS
  // =========================================================================
  'fluid-bernoulli-venturi': {
    completeTheory:
      'For steady, incompressible, inviscid (Euler) flow along a streamline, integrating Euler’s momentum equation ρ(u·∇)u = -∇P + ρg yields Bernoulli’s energy conservation law: static pressure P, dynamic pressure ½ρv², and hydrostatic head ρgz sum to a constant along each streamline. In a converging-diverging Venturi tube, mass continuity Q = A(x)v(x) forces fluid speed to increase quadratically in the narrow throat (v₂/v₁ = (D₁/D₂)²), creating a measurable static pressure drop ΔP visible in vertical piezometer standpipes. Real diffusers also experience boundary-layer separation and irreversible head loss ΔP_loss.',
    mainMathematics: [
      {
        title: 'Euler Integration Along Streamline ŝ',
        text: 'Using vector identity (u·∇)u = ∇(½u²) - u × (∇×u) along streamline direction ŝ:',
        latex: String.raw`\rho\frac{\partial}{\partial s}\left(\frac{v^2}{2}\right) = -\frac{\partial P}{\partial s} - \rho g\frac{\partial z}{\partial s} \implies P + \frac{1}{2}\rho v^2 + \rho g z = \text{const}`,
      },
      {
        title: 'Venturi Mass Flux Formula',
        text: 'Combining continuity with ΔP gives practical flow metering:',
        latex: String.raw`Q = A_2\sqrt{\frac{2(P_1 - P_2)}{\rho\left[1 - (D_2/D_1)^4\right]}}`,
      },
    ],
    books: [
      { title: 'Fluid Mechanics', authors: 'Frank M. White', level: 'UG', ref: 'Ch. 3 (Bernoulli & Control-Volume Analysis)' },
      { title: 'Fluid Mechanics', authors: 'P. K. Kundu, I. M. Cohen & D. R. Dowling', level: 'PG', ref: 'Ch. 4 (Conservation Laws & Bernoulli)' },
      { title: 'Fluid Mechanics (Vol. 6)', authors: 'L. D. Landau & E. M. Lifshitz', level: 'PG', ref: 'Ch. 1 (Ideal Fluids)' },
    ],
  },

  'fluid-viscous-poiseuille': {
    completeTheory:
      'Real fluids obey the no-slip boundary condition (u = 0 relative to solid walls), so viscosity μ diffuses momentum across streamlines. For steady, fully developed, incompressible laminar flow (Re < 2300), the nonlinear convective term (u·∇)u vanishes identically, reducing the Navier-Stokes equations to linear Poisson/Laplace balance μ∇²u = dP/dx. In a cylindrical pipe of radius R, this yields the parabolic Hagen-Poiseuille velocity profile and the remarkable R⁴ scaling of volumetric flow rate Q. Between parallel plates with a moving upper wall (speed U), linearity allows superposing Couette shear and Poiseuille pressure-driven profiles—including flow reversal under adverse pressure gradients.',
    mainMathematics: [
      {
        title: 'Exact Cylindrical Navier-Stokes Integration',
        text: 'Integrating r⁻¹ d/dr(r du/dr) = (1/μ) dP/dx with u′(0) = 0 and u(R) = 0:',
        latex: String.raw`u(r) = \frac{1}{4\mu}\left(-\frac{dP}{dx}\right)(R^2 - r^2), \qquad Q = \int_0^R 2\pi r\,u(r)\,dr = \frac{\pi R^4}{8\mu}\left(-\frac{dP}{dx}\right)`,
      },
      {
        title: 'Darcy Friction Factor in Laminar Flow',
        text: 'Exact friction coefficient f depends inversely on Reynolds number:',
        latex: String.raw`f = \frac{64}{Re}, \qquad Re = \frac{\rho \bar{u} D}{\mu}`,
      },
    ],
    books: [
      { title: 'An Introduction to Fluid Dynamics', authors: 'G. K. Batchelor', level: 'PG', ref: 'Ch. 4.2 (Unidirectional Viscous Flows)' },
      { title: 'Fluid Mechanics', authors: 'Frank M. White', level: 'UG', ref: 'Ch. 6 (Viscous Flow in Ducts)' },
      { title: 'Transport Phenomena', authors: 'R. B. Bird, W. E. Stewart & E. N. Lightfoot', level: 'UG/PG', ref: 'Ch. 2 (Shell Momentum Balances)' },
    ],
  },

  'fluid-hydrostatics-torricelli': {
    completeTheory:
      'In a fluid at rest (u = 0), the Navier-Stokes balance reduces to Pascal’s hydrostatic equation ∇P = ρg, giving linear pressure increase P(z) = P₀ + ρg(h - z) with depth. Integrating surface pressure over any submerged body yields Archimedes’ principle: the upward buoyant force F_B equals the weight of the displaced fluid ρ_f V_sub g, acting through the center of buoyancy. When an orifice opens at depth Δh = h - h_o in a wide tank (A_o ≪ A_tank), Bernoulli’s theorem yields Torricelli’s efflux velocity v_jet = √(2gΔh)—identical to free-fall speed from height Δh—causing horizontal range R_jet = 2√(h_o Δh) to peak when h_o = h/2.',
    mainMathematics: [
      {
        title: 'Archimedes Surface Stress Integral (Gauss)',
        text: 'Applying the divergence theorem to hydrostatic pressure on submerged surface ∂V_sub:',
        latex: String.raw`\vec{F}_B = -\oint_{\partial V_{\text{sub}}} P\,\hat{n}\,dA = -\int_{V_{\text{sub}}} \nabla P\,dV = -\rho_f V_{\text{sub}}\vec{g}`,
      },
      {
        title: 'Coupled Tank Draining ODE',
        text: 'Mass conservation A_tank dh/dt = -A_o v_jet gives quadratic level decay:',
        latex: String.raw`\frac{dh}{dt} = -\left(\frac{r_o}{R_t}\right)^2\sqrt{2g(h - h_o)} \implies t_{\text{drain}} = \frac{R_t^2}{r_o^2}\sqrt{\frac{2(h_0 - h_o)}{g}}`,
      },
    ],
    books: [
      { title: 'Fluid Mechanics', authors: 'Frank M. White', level: 'UG', ref: 'Ch. 2 (Pressure Distribution & Buoyancy) & Ch. 3' },
      { title: 'Fundamentals of Fluid Mechanics', authors: 'B. R. Munson, T. H. Okiishi et al.', level: 'UG', ref: 'Ch. 2–3 (Fluid Statics & Elementary Dynamics)' },
    ],
  },

  'fluid-karman-vortex': {
    completeTheory:
      'Viscous flow past a bluff cylinder is governed by the dimensionless Reynolds number Re = U_∞ D / ν, measuring inertial advection versus viscous diffusion. At Re < 5, Stokes creeping flow remains fore-aft symmetric. Between Re ≈ 5 and 47, adverse pressure gradients behind the cylinder cause boundary-layer separation and a steady pair of counter-rotating twin recirculation eddies. Above critical Re_c ≈ 47, a global Hopf bifurcation destabilizes the wake into a periodic alternating von Kármán vortex street, shedding vortices at dimensionless Strouhal frequency St = fD/U_∞ ≈ 0.2 and generating oscillating transverse lift forces.',
    mainMathematics: [
      {
        title: 'Vorticity Transport Equation',
        text: 'Taking the curl of 2D Navier-Stokes eliminates pressure and reveals vortex diffusion:',
        latex: String.raw`\frac{\partial \omega_z}{\partial t} + (\vec{u}\cdot\nabla)\omega_z = \nu \nabla^2\omega_z, \qquad \omega_z = \frac{\partial v}{\partial x} - \frac{\partial u}{\partial y}`,
      },
      {
        title: 'D2Q9 Lattice Boltzmann Recovery',
        text: 'BGK relaxation of discrete populations f_i recovers incompressible Navier-Stokes with viscosity:',
        latex: String.raw`f_i(\vec{x}+\vec{c}_i\Delta t, t+\Delta t) - f_i(\vec{x},t) = -\frac{1}{\tau}\left(f_i - f_i^{\text{eq}}\right), \qquad \nu = c_s^2\left(\tau - \frac{1}{2}\right)`,
      },
    ],
    books: [
      { title: 'An Introduction to Fluid Dynamics', authors: 'G. K. Batchelor', level: 'PG', ref: 'Ch. 5 (Boundary Layers & Separation)' },
      { title: 'The Lattice Boltzmann Method: Principles and Practice', authors: 'T. Krüger et al.', level: 'PG', ref: 'Ch. 3–5 (D2Q9 & Bounce-Back Boundaries)' },
      { title: 'Fluid Mechanics', authors: 'P. K. Kundu, I. M. Cohen & D. R. Dowling', level: 'PG', ref: 'Ch. 10 (Vortex Dynamics & Wakes)' },
    ],
  },

  'fluid-magnus-potential': {
    completeTheory:
      'Outside thin viscous boundary layers, irrotational (∇×u = 0) and incompressible (∇·u = 0) flow is governed by a scalar velocity potential φ satisfying Laplace’s equation ∇²φ = 0, or equivalently a holomorphic complex potential W(z) = φ + iψ. Superposing a uniform stream U_∞ z, a doublet U_∞ R²/z (modeling a circular cylinder), and a point vortex (iΓ/2π)ln z breaks top-bottom symmetry. While D’Alembert’s paradox gives zero drag in inviscid potential flow, nonzero circulation Γ creates an asymmetric pressure field whose surface integral yields the exact Kutta-Joukowski aerodynamic lift L′ = ρ U_∞ Γ perpendicular to the freestream.',
    mainMathematics: [
      {
        title: 'Complex Potential & Velocity Field',
        text: 'Differentiating W(z) yields u_x - i u_y = dW/dz:',
        latex: String.raw`W(z) = U_\infty\left(z + \frac{R^2}{z}\right) + \frac{i\Gamma}{2\pi}\ln(z), \qquad \Gamma = \oint_C \vec{u}\cdot d\vec{r}`,
      },
      {
        title: 'Kutta-Joukowski Lift Proof (Blasius Theorem)',
        text: 'Integrating surface pressure C_p(θ) around the cylinder yields exact lift:',
        latex: String.raw`L' = -\int_0^{2\pi} P(\theta)\sin\theta\,R\,d\theta = \rho U_\infty \Gamma`,
      },
    ],
    books: [
      { title: 'Fundamentals of Aerodynamics', authors: 'John D. Anderson Jr.', level: 'UG/PG', ref: 'Ch. 3 (Incompressible Potential Flow & Magnus Effect)' },
      { title: 'Fluid Mechanics', authors: 'P. K. Kundu, I. M. Cohen & D. R. Dowling', level: 'PG', ref: 'Ch. 6 (Irrotational Flow)' },
    ],
  },

  'fluid-shallow-water': {
    completeTheory:
      'When surface waves have wavelengths λ much larger than fluid depth H₀ (shallow-water limit kH₀ ≪ 1), vertical accelerations are negligible and pressure is purely hydrostatic P = ρg(η - z). Integrating the 3D Euler equations vertically produces the 2D nonlinear Saint-Venant shallow-water equations for surface elevation η(x, z, t) and depth-averaged horizontal velocity (u, v). Unlike deep-water dispersive waves, shallow-water gravity waves propagate non-dispersively at c = √(gH). Consequently, waves entering shallower water over a submerged reef slow down, compress in wavelength, and increase in amplitude (wave shoaling).',
    mainMathematics: [
      {
        title: 'Depth-Integrated Conservation Laws',
        text: 'Total water column thickness h = H₀ + η - b(x, z) obeys mass and momentum conservation:',
        latex: String.raw`\frac{\partial h}{\partial t} + \nabla\cdot(h\vec{u}) = 0, \qquad \frac{\partial\vec{u}}{\partial t} + (\vec{u}\cdot\nabla)\vec{u} + g\nabla(h + b) = -\gamma\vec{u}`,
      },
      {
        title: 'Linear Wave Celerity & CFL Stability',
        text: 'Linearizing around h = H₀ gives the 2D wave equation ∂²η/∂t² = c²∇²η with stability limit:',
        latex: String.raw`c = \sqrt{g H_0}, \qquad \Delta t \le \frac{\Delta x}{\sqrt{2}\,c}`,
      },
    ],
    books: [
      { title: 'Atmospheric and Oceanic Fluid Dynamics', authors: 'Geoffrey K. Vallis', level: 'PG', ref: 'Ch. 3 (Shallow Water Equations & Gravity Waves)' },
      { title: 'Waves in Fluids', authors: 'James Lighthill', level: 'PG', ref: 'Ch. 2–3 (Shallow-Water Waves & Shoaling)' },
      { title: 'Fluid Mechanics', authors: 'P. K. Kundu, I. M. Cohen & D. R. Dowling', level: 'PG', ref: 'Ch. 7 (Surface Gravity Waves)' },
    ],
  },

  // =========================================================================
  // 4. ELECTRODYNAMICS, QUANTUM, OPTICS, THERMO, RELATIVITY
  // =========================================================================
  'electrodynamics-lorentz': {
    completeTheory:
      'A point charge q in macroscopic electromagnetic fields E and B experiences the Lorentz force F_L = q(E + v × B). Because the magnetic term q(v × B) is strictly orthogonal to instantaneous velocity v, a static magnetic field performs zero mechanical work (dK/dt = q E·v) and cannot change particle speed—instead bending transverse motion into circular Larmor orbits at cyclotron frequency ω_c = |q|B/m while parallel velocity v_∥ remains free, forming a 3D helix. When crossed E and B fields coexist (E ⊥ B), transforming to a frame moving at drift velocity v_d = (E × B)/B² eliminates the perpendicular electric field, revealing cycloid trajectories.',
    mainMathematics: [
      {
        title: 'Decomposition Parallel & Perpendicular to B',
        text: 'Splitting v = v_∥ + v_⊥ isolates uniform acceleration along B from Larmor gyration:',
        latex: String.raw`m\frac{d\vec{v}_\parallel}{dt} = q\vec{E}_\parallel, \qquad m\frac{d\vec{v}_\perp}{dt} = q\left(\vec{E}_\perp + \vec{v}_\perp\times\vec{B}\right)`,
      },
      {
        title: 'Guiding-Center E × B Drift Frame',
        text: 'Writing v = v_d + u with v_d = (E × B)/B² cancels E_⊥ identically:',
        latex: String.raw`\vec{E}_\perp + \left(\frac{\vec{E}\times\vec{B}}{B^2}\right)\times\vec{B} = \vec{E}_\perp - \vec{E}_\perp = 0`,
      },
    ],
    books: [
      { title: 'Introduction to Electrodynamics', authors: 'David J. Griffiths', level: 'UG', ref: 'Ch. 5 (Lorentz Force & Cycloid Motion)' },
      { title: 'Classical Electrodynamics', authors: 'John David Jackson', level: 'PG', ref: 'Ch. 12 (Charged Particle Dynamics in E & B Fields)' },
    ],
  },

  'quantum-hydrogen-orbitals': {
    completeTheory:
      'The non-relativistic Hydrogen atom solves the stationary Schrödinger equation Hψ = Eψ for an electron in the Coulomb central potential V(r) = -e²/(4πε₀ r). Spherical symmetry separates ψ_{n,l,m}(r, θ, φ) = R_{nl}(r) Y_l^m(θ, φ). Regularity at r → 0 and normalizability at r → ∞ quantize energy E_n = -13.6057 eV / n² (n ≥ 1), orbital angular momentum L² = ℏ²l(l+1) (0 ≤ l < n), and z-projection L_z = ℏm (-l ≤ m ≤ l). According to Born’s statistical interpretation, |ψ_{n,l,m}|² dV is the spatial probability density, containing n - l - 1 radial nodal spheres and l angular nodal planes/cones.',
    mainMathematics: [
      {
        title: 'Exact Radial Laguerre Eigenfunctions',
        text: 'With scaled radius ρ = 2r/(n a₀), the radial solution involves associated Laguerre polynomials:',
        latex: String.raw`R_{nl}(r) = \sqrt{\left(\frac{2}{na_0}\right)^3\frac{(n-l-1)!}{2n(n+l)!}}\,e^{-\rho/2}\rho^l L_{n-l-1}^{2l+1}(\rho)`,
      },
      {
        title: 'Kramers Expectation Value Relations',
        text: 'Exact mean radius depends on both principal and orbital quantum numbers:',
        latex: String.raw`\langle r \rangle_{nl} = \frac{a_0}{2}\left[3n^2 - l(l+1)\right], \qquad \left\langle\frac{1}{r}\right\rangle = \frac{1}{n^2 a_0}`,
      },
    ],
    books: [
      { title: 'Introduction to Quantum Mechanics', authors: 'David J. Griffiths & D. F. Schroeter', level: 'UG', ref: 'Ch. 4 (Quantum Mechanics in 3D & Hydrogen Atom)' },
      { title: 'Modern Quantum Mechanics', authors: 'J. J. Sakurai & Jim Napolitano', level: 'PG', ref: 'Ch. 3 (Angular Momentum & Hydrogen)' },
      { title: 'Principles of Quantum Mechanics', authors: 'R. Shankar', level: 'UG/PG', ref: 'Ch. 13 (Hydrogen Atom)' },
    ],
  },

  'optics-double-slit': {
    completeTheory:
      'Young’s double-slit experiment demonstrates optical wave superposition and spatial coherence. Each point across an illuminated aperture of width a acts as a coherent Huygens-Fresnel secondary source emitting cylindrical wavelets. In the far-field Fraunhofer regime (L ≫ d²/λ), integrating phasor contributions across two slits of width a separated by center-to-center distance d produces the product of two physical mechanisms: rapid two-beam interference fringes cos²δ (controlled by slit separation d) modulated inside a broader single-slit diffraction envelope (sinβ / β)² (controlled by finite slit width a). Whenever d/a is an integer, interference maxima coincide with diffraction zeros ("missing orders").',
    mainMathematics: [
      {
        title: 'Phasor Integral Across Two Finite Slits',
        text: 'Summing field contributions from [-d/2 - a/2, -d/2 + a/2] and [+d/2 - a/2, +d/2 + a/2]:',
        latex: String.raw`E(\theta) \propto \int_{-a/2}^{a/2} \left(e^{-ik(d/2 + x)\sin\theta} + e^{+ik(d/2 + x)\sin\theta}\right)dx \implies I(\theta) = I_0\left(\frac{\sin\beta}{\beta}\right)^2\cos^2\delta`,
      },
      {
        title: 'Interference & Diffraction Phase Variables',
        text: 'Phase parameters β and δ scale inversely with wavelength λ:',
        latex: String.raw`\beta = \frac{\pi a\sin\theta}{\lambda}, \qquad \delta = \frac{\pi d\sin\theta}{\lambda}`,
      },
    ],
    books: [
      { title: 'Optics', authors: 'Eugene Hecht', level: 'UG', ref: 'Ch. 9 (Interference) & Ch. 10 (Diffraction)' },
      { title: 'Principles of Optics', authors: 'Max Born & Emil Wolf', level: 'PG', ref: 'Ch. 7–8 (Interference & Diffraction Theory)' },
    ],
  },

  'thermo-ideal-gas': {
    completeTheory:
      'Kinetic theory derives macroscopic thermodynamics from Newtonian collisions of N molecules. Assuming elastic hard-sphere interactions and molecular chaos, momentum transfer onto chamber walls of volume V yields P = (N m ⟨v²⟩)/(3V). Comparing with the ideal gas law PV = N k_B T establishes the equipartition identity ½m⟨v²⟩ = 3/2 k_B T: temperature is purely mean translational kinetic energy. In thermal equilibrium at temperature T, the 3D velocity vector follows an isotropic Gaussian distribution; integrating over spherical velocity shells 4πv² dv gives the skewed Maxwell-Boltzmann speed distribution f(v) with v_p < v̄ < v_rms. Under adiabatic piston compression (no thermostat), wall collisions with the moving piston do work W = -∫ P dV, heating the gas.',
    mainMathematics: [
      {
        title: 'Virial Wall-Impulse Pressure & Equipartition',
        text: 'Summing normal momentum impulses Δp = 2mv_x across wall area yields ideal gas pressure:',
        latex: String.raw`P = \frac{1}{3}\frac{N m}{V}\langle v^2 \rangle \implies \frac{1}{2}m\langle v^2 \rangle = \frac{3}{2}k_B T`,
      },
      {
        title: 'Characteristic Maxwell-Boltzmann Speeds',
        text: 'Peak, mean, and RMS speeds satisfy exact dimensionless ratios:',
        latex: String.raw`v_p = \sqrt{\frac{2k_B T}{m}}, \quad \bar{v} = \sqrt{\frac{8k_B T}{\pi m}} \approx 1.128 v_p, \quad v_{\text{rms}} = \sqrt{\frac{3k_B T}{m}} \approx 1.225 v_p`,
      },
    ],
    books: [
      { title: 'An Introduction to Thermal Physics', authors: 'Daniel V. Schroeder', level: 'UG', ref: 'Ch. 1 & Ch. 6 (Ideal Gas & Maxwell-Boltzmann Distribution)' },
      { title: 'Statistical Mechanics', authors: 'R. K. Pathria & Paul D. Beale', level: 'PG', ref: 'Ch. 1–3 (Kinetic Theory & Canonical Ensemble)' },
      { title: 'Statistical Physics (Vol. 5)', authors: 'L. D. Landau & E. M. Lifshitz', level: 'PG', ref: 'Ch. 3 (Maxwell Distribution)' },
    ],
  },

  'relativity-spacetime-geodesics': {
    completeTheory:
      'In Einstein’s General Relativity, gravity is not a Newtonian force acting across flat space, but the manifestation of curved 4D spacetime geometry determined by the Einstein field equations G_μν = (8πG/c⁴) T_μν. Outside a static spherically symmetric mass M, Birkhoff’s theorem uniquely selects the Schwarzschild metric ds² = -(1 - r_s/r)c²dt² + (1 - r_s/r)⁻¹dr² + r²dΩ², whose equatorial spatial slice embeds in 3D Euclidean space as Flamm’s paraboloid z(r) = 2√(r_s(r - r_s)). Free-falling planets, stars, and moons follow timelike geodesics that add an attractive -GMh²/(c²r³) term to the radial effective potential—breaking Newtonian orbit closure and advancing perihelion by Δφ = 6πGM/(a(1-e²)c²) per revolution (explaining Mercury’s 43″/century anomaly).',
    mainMathematics: [
      {
        title: 'Schwarzschild Effective Potential & Binet Geodesic Equation',
        text: 'Using u = 1/r, relativistic orbital curvature gains a quadratic u² correction:',
        latex: String.raw`\frac{d^2 u}{d\phi^2} + u = \frac{GM}{h^2} + \frac{3GM}{c^2}u^2`,
      },
      {
        title: 'Flamm’s Paraboloid Spatial Embedding',
        text: 'Matching radial proper distance dr / √(1 - r_s/r) to √(dr² + dz²) gives the 3D funnel:',
        latex: String.raw`z(r) = 2\sqrt{r_s(r - r_s)}, \qquad r_s = \frac{2GM}{c^2}`,
      },
    ],
    books: [
      { title: 'Spacetime and Geometry: An Introduction to General Relativity', authors: 'Sean M. Carroll', level: 'PG', ref: 'Ch. 5 (The Schwarzschild Solution & Geodesics)' },
      { title: 'Gravity: An Introduction to Einstein’s General Relativity', authors: 'James B. Hartle', level: 'UG', ref: 'Ch. 9 & 15 (Schwarzschild Orbits & Perihelion Precession)' },
      { title: 'Gravitation', authors: 'C. W. Misner, K. S. Thorne & J. A. Wheeler', level: 'PG', ref: 'Ch. 23 & 25' },
    ],
  },

  'classical-newton-collisions': {
    completeTheory:
      'Linear momentum p = mv is a conserved vector quantity for any isolated system where net external impulse ∫F_ext dt vanishes. Newton’s Third Law guarantees internal collision impulses between sphere i and sphere j act equally and oppositely (F₁₂ = −F₂₁), keeping p₁ + p₂ constant regardless of whether kinetic energy is conserved. When restitution e = 1, kinetic energy is conserved too; in Newton’s Cradle, equal masses cause sequential pairwise velocity exchange so k incoming balls transfer their exact speed to k outgoing balls.',
    mainMathematics: [
      {
        title: '1D Elastic Final Velocities (e = 1)',
        text: 'Solving momentum conservation together with kinetic energy conservation yields:',
        latex: String.raw`v_1' = \frac{m_1 - m_2}{m_1 + m_2}v_1 + \frac{2m_2}{m_1 + m_2}v_2, \qquad v_2' = \frac{2m_1}{m_1 + m_2}v_1 + \frac{m_2 - m_1}{m_1 + m_2}v_2`,
      },
      {
        title: 'Impulse with Restitution e ∈ [0, 1]',
        text: 'Along the collision normal n̂, normal impulse J determines post-impact separation speed:',
        latex: String.raw`J = -\frac{(1 + e)(\vec{v}_{\text{rel}}\cdot \hat{n})}{\frac{1}{m_1} + \frac{1}{m_2}}, \qquad \vec{v}_1' = \vec{v}_1 - \frac{J}{m_1}\hat{n}`,
      },
    ],
    books: [
      { title: 'Fundamentals of Physics', authors: 'D. Halliday, R. Resnick & J. Walker', level: 'HS/UG', ref: 'Ch. 9 (Center of Mass & Linear Momentum)' },
      { title: 'NCERT Physics Part I (Class XI)', authors: 'NCERT', level: 'HS', ref: 'Ch. 6 (Work, Energy & Collisions)' },
      { title: 'Conceptual Physics', authors: 'Paul G. Hewitt', level: 'HS', ref: 'Ch. 6 (Momentum)' },
    ],
  },

  'optics-lenses-mirrors': {
    completeTheory:
      'In paraxial geometric optics (small ray angles θ ≪ 1 rad), spherical refracting surfaces and mirrors obey linear Gaussian imaging 1/d_o + 1/d_i = 1/f. Real images (d_i > 0 for lenses) form where actual light rays converge and appear inverted on a screen; virtual images (d_i < 0) form where backward ray extensions diverge, appearing upright behind the lens as in a magnifying glass. Across planar interfaces, Snell’s Law n₁ sinθ₁ = n₂ sinθ₂ governs refraction and produces Total Internal Reflection whenever light strikes a lower-index boundary past the critical angle θ_c = arcsin(n₂/n₁).',
    mainMathematics: [
      {
        title: 'Gaussian Thin-Lens Formula & Lateral Magnification',
        text: 'Sign convention: d_o > 0 on object side, f > 0 converging, f < 0 diverging:',
        latex: String.raw`\frac{1}{d_i} = \frac{1}{f} - \frac{1}{d_o}, \qquad M = \frac{h_i}{h_o} = -\frac{d_i}{d_o}`,
      },
      {
        title: "Snell's Law & Critical TIR Angle",
        text: 'Refraction stops and 100% reflection occurs when sinθ₂ reaches 1:',
        latex: String.raw`n_1 \sin\theta_1 = n_2 \sin\theta_2 \implies \sin\theta_c = \frac{n_2}{n_1} \;\; (n_1 > n_2)`,
      },
    ],
    books: [
      { title: 'Fundamentals of Physics', authors: 'D. Halliday, R. Resnick & J. Walker', level: 'HS/UG', ref: 'Ch. 34 (Images & Thin Lenses)' },
      { title: 'Physics: Principles with Applications', authors: 'Douglas C. Giancoli', level: 'HS', ref: 'Ch. 23 (Geometric Optics)' },
      { title: 'Optics (5th Ed.)', authors: 'Eugene Hecht', level: 'UG', ref: 'Ch. 4–5 (Geometrical Optics & Snell’s Law)' },
    ],
  },

  'optics-standing-waves-doppler': {
    completeTheory:
      'Superposing two equal-amplitude harmonic waves moving in opposite directions creates a stationary standing wave y(x,t) = 2A sin(kx) cos(ωt) where energy no longer propagates down the string. Clamped ends enforce zero displacement y(0)=y(L)=0, quantizing allowed wavelengths to λ_n = 2L/n. For a moving wave emitter with speed v_s, successive circular crests crowd ahead (compressing λ_ahead = (v − v_s)/f₀) and stretch behind; once v_s > v, crests constructively overlap along a conical shock front with Mach half-angle sinθ_M = v/v_s.',
    mainMathematics: [
      {
        title: 'Quantized String Eigenfrequencies',
        text: 'Wave speed c = √(T/μ) on a string fixed at both ends yields integer harmonics:',
        latex: String.raw`\lambda_n = \frac{2L}{n}, \qquad f_n = \frac{c}{\lambda_n} = \frac{n}{2L}\sqrt{\frac{T}{\mu}} \;\; (n=1,2,3,\dots)`,
      },
      {
        title: 'Relativistic/Classical Acoustic Doppler Shift',
        text: 'Stationary observer ahead of (+) or behind (−) moving emitter hears frequency:',
        latex: String.raw`f_{\text{obs}} = f_0\left(\frac{v}{v \mp v_s}\right), \qquad M = \frac{v_s}{v}`,
      },
    ],
    books: [
      { title: 'Fundamentals of Physics', authors: 'D. Halliday, R. Resnick & J. Walker', level: 'HS/UG', ref: 'Ch. 16–17 (Waves, Standing Modes & Doppler Effect)' },
      { title: 'NCERT Physics Part II (Class XI)', authors: 'NCERT', level: 'HS', ref: 'Ch. 15 (Waves & Harmonics)' },
    ],
  },

  'electrodynamics-fields-induction': {
    completeTheory:
      'Static point charges create a conservative electric field E = Σ k q_i r̂_i / r_i² whose magnitude drops as 1/r² and points away from positive charges toward negative ones. Faraday’s Law unifies electricity and magnetism by showing that an induced electromotive force E = −N dΦ_B/dt arises whenever magnetic flux Φ_B linking a loop changes over time—whether by moving a magnet, rotating a coil, or changing B(t). The minus sign is Lenz’s Law: induced current flows to generate a magnetic field opposing the change in flux, conserving energy.',
    mainMathematics: [
      {
        title: 'Superposition of Electrostatic Fields',
        text: 'Net force on test charge q₀ is the vector sum of pairwise Coulomb fields:',
        latex: String.raw`\vec{E}(\vec{r}) = \frac{1}{4\pi\varepsilon_0}\sum_{i} \frac{q_i (\vec{r}-\vec{r}_i)}{|\vec{r}-\vec{r}_i|^3}`,
      },
      {
        title: "Faraday's Law of Electromagnetic Induction",
        text: 'Axial dipole flux through a coil of radius R gives velocity-proportional EMF:',
        latex: String.raw`\Phi_B(x) \approx \frac{\mu_0 m_{\text{dip}} R^2}{2(x^2 + R^2)^{3/2}}, \qquad \mathcal{E} = -N\frac{d\Phi_B}{dx} v_x`,
      },
    ],
    books: [
      { title: 'Fundamentals of Physics', authors: 'D. Halliday, R. Resnick & J. Walker', level: 'HS/UG', ref: 'Ch. 22 & Ch. 30 (Electric Fields & Induction)' },
      { title: 'NCERT Physics Part I (Class XII)', authors: 'NCERT', level: 'HS', ref: 'Ch. 1 & Ch. 6 (Electric Charges & Electromagnetic Induction)' },
      { title: 'Introduction to Electrodynamics', authors: 'David J. Griffiths', level: 'UG', ref: 'Ch. 2 & Ch. 7' },
    ],
  },

  'class8-electromagnet-heating': {
    completeTheory:
      'Electric current has two foundational physical effects taught in Class 8 science: Oersted’s magnetic effect (a current-carrying wire deflects a nearby compass needle, amplified strongly when wound into a coil around a high-permeability soft iron core) and Joule’s heating effect (current passing through resistive wires converts electrical energy into thermal energy P = I²R). Safety fuses intentionally use thin, low-melting-point alloys like Tin-Lead so fault currents melt the link before appliance wiring overheats.',
    mainMathematics: [
      {
        title: 'Electromagnet Field Scaling & Damped Compass',
        text: 'Soft iron multiplies magnetic flux density relative to air or wood:',
        latex: String.raw`B_{\text{coil}} \propto \mu_r N I, \qquad \theta_{\text{target}} = \arctan\!\left(\frac{B_{\text{coil}}}{B_{\text{earth}}}\right)`,
      },
      {
        title: 'Joule Heating Thermal Balance',
        text: 'Wire temperature rises until I²R heating balances convective cooling:',
        latex: String.raw`R = \rho\frac{L}{A}, \qquad \frac{dT}{dt} = \alpha I^2 R - \beta(T - T_{\text{room}})`,
      },
    ],
    books: [
      { title: 'NCERT Science (Class VIII / VII)', authors: 'NCERT', level: 'Class 8', ref: 'Ch. Electric Current and Its Effects' },
      { title: 'Conceptual Physics', authors: 'Paul G. Hewitt', level: 'HS', ref: 'Ch. 23–24 (Electric Current & Magnetism)' },
    ],
  },

  'class8-forces-friction': {
    completeTheory:
      'Forces change velocity only when unbalanced (F_net ≠ 0). Between surfaces in contact, microscopic irregularities interlock to produce friction opposing impending or actual sliding. Static friction automatically matches any gentle push up to f_s,max = μ_s N before breaking into slightly lower kinetic friction f_k = μ_k N. For rotational hinges and wrenches (ICSE Class 8 moment of force), turning effectiveness equals τ = F × d.',
    mainMathematics: [
      {
        title: 'Static Threshold vs. Kinetic Sliding',
        text: 'Friction switches from self-adjusting static lock to constant kinetic drag:',
        latex: String.raw`|f_s| \le \mu_s m g, \qquad f_k = -\text{sgn}(v)\mu_k m g \;\; (\mu_k \approx 0.8\mu_s)`,
      },
      {
        title: 'Moment of Force (Torque)',
        text: 'Pushing farther from the pivot requires proportionally less force:',
        latex: String.raw`\tau = F_{\perp} \cdot d`,
      },
    ],
    books: [
      { title: 'NCERT Science (Class VIII)', authors: 'NCERT', level: 'Class 8', ref: 'Ch. Force and Pressure & Ch. Friction' },
      { title: 'Concise Physics (ICSE Class VIII)', authors: 'R. P. Goyal', level: 'Class 8', ref: 'Ch. Force and Pressure (Moment of Force)' },
    ],
  },

  'class8-pressure-winds': {
    completeTheory:
      'Pressure measures force per unit area (P = F/A): reducing contact area sharply concentrates stress, letting sharp nails pierce and thin bag straps dig in. Liquids exert pressure increasing linearly with depth (P = P_atm + ρgh), launching parabolic jets farthest from the mid-depth hole. In the atmosphere, uneven solar heating warms air so it expands and rises (forming a Low-Pressure L zone), pulling cooler High-Pressure H air inward—and Earth’s rotation deflects that inflow into spinning cyclones.',
    mainMathematics: [
      {
        title: 'Hydrostatic Pressure & Torricelli Range',
        text: 'Horizontal jet range peaks when hole depth h = H/2:',
        latex: String.raw`P = P_{\text{atm}} + \rho g h, \qquad v = \sqrt{2gh}, \qquad R = 2\sqrt{h(H - h)}`,
      },
      {
        title: 'Cyclonic Inflow & Swirl Profile',
        text: 'Winds spiral inward around a calm eye radius r_eye:',
        latex: String.raw`v_r = -\frac{k}{r}, \qquad v_\theta = \pm \frac{\Gamma}{r}\left(1 - e^{-(r/r_{\text{eye}})^2}\right)`,
      },
    ],
    books: [
      { title: 'NCERT Science (Class VII / VIII)', authors: 'NCERT', level: 'Class 8', ref: 'Force and Pressure & Winds, Storms and Cyclones' },
      { title: 'Fundamentals of Physics', authors: 'D. Halliday, R. Resnick & J. Walker', level: 'HS/UG', ref: 'Ch. 14 (Fluids)' },
    ],
  },

  'class8-matter-particles': {
    completeTheory:
      'Macroscopic states of matter—solid, liquid, gas—emerge directly from the competition between thermal kinetic energy and interparticle Lennard-Jones forces. At low temperature, particles lack energy to escape potential wells and vibrate in packed solid lattices resisting compression. Heating adds motion so particles slide past one another (liquid), diffuse faster (ink drop spreading), and eventually break free completely into a compressible gas.',
    mainMathematics: [
      {
        title: 'Lennard-Jones Pair Force',
        text: 'Short-range repulsion (r⁻¹³) prevents overlap while longer-range attraction (r⁻⁷) binds solids and liquids:',
        latex: String.raw`F(r) = 24\varepsilon\left(\frac{2\sigma^{12}}{r^{13}} - \frac{\sigma^6}{r^7}\right)`,
      },
    ],
    books: [
      { title: 'NCERT Science (Class VIII / IX)', authors: 'NCERT', level: 'Class 8', ref: 'Matter in Our Surroundings & Particulate Nature' },
      { title: 'Conceptual Chemistry / Physics', authors: 'Paul G. Hewitt', level: 'HS', ref: 'States of Matter & Thermal Motion' },
    ],
  },

  'class8-light-optics': {
    completeTheory:
      'Specular reflection obeys ∠i = ∠r across flat or curved mirrors, forming laterally inverted virtual images in plane mirrors and converging/diverging ray bundles in spherical mirrors and lenses. Real images appear where solid rays intersect (and project cleanly onto a screen), whereas virtual images form only along backward dashed extensions where diverging rays seem to originate.',
    mainMathematics: [
      {
        title: 'Analytical Mirror & Lens Formulae',
        text: 'Cartesian sign conventions yield exact image location v and magnification m:',
        latex: String.raw`\text{Mirror: }\frac{1}{v}=\frac{1}{f}-\frac{1}{u},\; m=-\frac{v}{u} \qquad \text{Lens: }\frac{1}{v}=\frac{1}{f}+\frac{1}{u},\; m=\frac{v}{u}`,
      },
    ],
    books: [
      { title: 'NCERT Science (Class VIII / X)', authors: 'NCERT', level: 'Class 8–10', ref: 'Light: Reflection, Mirrors & Lenses' },
      { title: 'Optics (5th Ed.)', authors: 'Eugene Hecht', level: 'UG', ref: 'Ch. 4–5 (Ray Tracing & Imaging)' },
    ],
  },

  'class8-sky-astronomy': {
    completeTheory:
      'Earth’s 24-hour spin generates day, night, and sweeping sundial shadows; its 23.5° tilted 365.25-day orbit causes seasonal variations in solar declination δ and day length; and the Moon’s 29.53-day synodic cycle produces all eight lunar phases plus occasional eclipses whenever the 5.1° tilted lunar orbit aligns closely with the ecliptic plane at New or Full Moon.',
    mainMathematics: [
      {
        title: 'Solar Altitude & Declination Angles',
        text: 'Determines sun height α above horizon for gnomon sundial shadows:',
        latex: String.raw`\sin\alpha = \sin\phi\sin\delta + \cos\phi\cos\delta\cos H, \qquad \delta \approx 23.44^\circ \sin\!\left(\frac{2\pi(\text{day}-81)}{365}\right)`,
      },
    ],
    books: [
      { title: 'NCERT Science (Class VIII)', authors: 'NCERT', level: 'Class 8', ref: 'Keeping Time with the Skies / Stars and the Solar System' },
      { title: 'Astronomy: A Self-Teaching Guide', authors: 'Dinah L. Moché', level: 'HS', ref: 'Ch. 1–3 (Earth, Moon Phases & Eclipses)' },
    ],
  },

  'class8-density-floatation': {
    completeTheory:
      'Density ρ = m/V compares how tightly mass is packed inside any solid or liquid. By Archimedes’ principle, immersing an object displaces an equal volume ΔV of liquid, generating an upward buoyant force F_b equal to the weight of that displaced fluid. If ρ_obj < ρ_fluid, the object floats with fraction ρ_obj/ρ_fluid submerged; if ρ_obj > ρ_fluid, it sinks while losing apparent weight equal to F_b. A Eureka overflow can directly catches displaced liquid from irregular solids like stones.',
    mainMathematics: [
      {
        title: 'Density & Archimedes Buoyancy',
        text: 'Displaced volume equals submerged volume and governs upthrust F_b:',
        latex: String.raw`\rho = \frac{m}{V}, \qquad F_b = \rho_{\text{fluid}}\,g\,V_{\text{sub}}, \qquad \frac{V_{\text{sub}}}{V_{\text{obj}}} = \min\!\left(\frac{\rho_{\text{obj}}}{\rho_{\text{fluid}}},\,1\right)`,
      },
    ],
    books: [
      { title: 'NCERT Science (Class IX / VIII)', authors: 'NCERT', level: 'Class 8–9', ref: 'Gravitation — Buoyancy & Archimedes’ Principle' },
      { title: 'Concise Physics (ICSE Class VIII)', authors: 'R. P. Goyal', level: 'Class 8', ref: 'Ch. Physical Quantities & Measurement (Density)' },
    ],
  },

  'class8-sound-lab': {
    completeTheory:
      'Sound is a longitudinal mechanical wave produced by vibrating objects such as plucked strings or drum membranes. As the source moves forward and backward, it creates traveling compressions (high air density) and rarefactions (low air density) moving near 343 m/s in air. Higher vibration frequency f (Hz) creates a sharper pitch, while larger vibration amplitude A produces greater loudness measured on the logarithmic decibel (dB) scale.',
    mainMathematics: [
      {
        title: 'Wave Speed & Decibel Level',
        text: 'Pitch scales with f, wavelength obeys v = fλ, and loudness follows log amplitude:',
        latex: String.raw`s(x,t) = A\sin(kx - \omega t), \qquad v = f\lambda, \qquad L_{\text{dB}} = 20\log_{10}\!\left(\frac{A}{A_{\text{ref}}}\right)`,
      },
    ],
    books: [
      { title: 'NCERT Science (Class VIII)', authors: 'NCERT', level: 'Class 8', ref: 'Ch. Sound — Amplitude, Frequency & Pitch' },
      { title: 'Conceptual Physics', authors: 'Paul G. Hewitt', level: 'HS', ref: 'Ch. 20 (Sound)' },
    ],
  },

  'class8-electrostatics': {
    completeTheory:
      'Triboelectric rubbing transfers electrons between materials, giving a glass rod rubbed with silk a net positive (+) charge and an ebonite rod rubbed with wool a net negative (−) charge while conserving total charge (q_rod + q_cloth = 0). Inside a Gold-Leaf Electroscope, holding a charged rod near the brass cap separates charges by induction, whereas touching transfers charge permanently by conduction. Like charges repel both gold leaves so θ ∝ |q_leaves|. Sharp grounded copper lightning rods safely divert storm cloud discharges into Earth.',
    mainMathematics: [
      {
        title: 'Charge Conservation & Leaf Divergence',
        text: 'Induction separates charges temporarily; conduction shares net charge permanently:',
        latex: String.raw`q_{\text{rod}} + q_{\text{cloth}} = 0, \qquad q_{\text{leaves}} = q_{\text{scope}} - q_{\text{cap,ind}}, \qquad \theta_{\text{target}} \propto |q_{\text{leaves}}|`,
      },
    ],
    books: [
      { title: 'NCERT Science (Class VIII)', authors: 'NCERT', level: 'Class 8', ref: 'Ch. Some Natural Phenomena (Electroscope & Lightning)' },
      { title: 'Concise Physics (ICSE Class VIII)', authors: 'R. P. Goyal', level: 'Class 8', ref: 'Ch. Electricity — Static Charges & Lightning Conductor' },
    ],
  },

  'class9-motion-graphs': {
    completeTheory:
      'Kinematics separates total path length (distance d ≥ 0) from signed displacement Δx = x − x₀. Reading graphs unlocks motion instantly: slope of x–t equals instantaneous velocity v, slope of v–t equals acceleration a, and signed area under v–t equals displacement. In uniform circular motion, velocity continually turns tangent to the circle under inward centripetal acceleration a_c = v²/r.',
    mainMathematics: [
      { title: 'SUVAT & Uniform Circular Motion', text: 'Constant acceleration links x, v, u, t, and a analytically:', latex: String.raw`x = x_0 + ut + \tfrac{1}{2}at^2, \quad v = u + at, \quad a_c = \frac{v^2}{r}` },
    ],
    books: [
      { title: 'NCERT Science (Class IX)', authors: 'NCERT', level: 'Class 9', ref: 'Ch. Motion' },
      { title: 'Concepts of Physics Vol. 1', authors: 'H. C. Verma', level: 'HS', ref: 'Ch. 3 (Rest & Motion: Kinematics)' },
    ],
  },

  'class9-forces-momentum': {
    completeTheory:
      'Newton’s laws connect force to change in momentum (F = dp/dt). In isolated collisions or recoils, total momentum p₁ + p₂ stays strictly conserved while elasticity coefficient e determines kinetic energy retained. Widening impact time Δt lowers peak force F = Δp/Δt. Universal gravitation acts with equal and opposite force F = GM₁M₂/r² on both masses, while mass stays constant across planets as weight W = mg changes.',
    mainMathematics: [
      { title: '1D Restitution Collision & Gravitation', text: 'Exact post-impact velocities preserve momentum for every 0 ≤ e ≤ 1:', latex: String.raw`v_1' = \frac{m_1v_1 + m_2v_2 - m_2e(v_1-v_2)}{m_1+m_2}, \quad F = G\frac{M_1M_2}{r^2}` },
    ],
    books: [
      { title: 'NCERT Science (Class IX)', authors: 'NCERT', level: 'Class 9', ref: 'Ch. Force and Laws of Motion & Ch. Gravitation' },
      { title: 'Fundamentals of Physics', authors: 'Halliday, Resnick & Walker', level: 'HS/UG', ref: 'Ch. 9 (Linear Momentum & Collisions)' },
    ],
  },

  'class9-work-energy-machines': {
    completeTheory:
      'Mechanical work W = Fs cos θ is positive when force aids motion, zero when perpendicular (θ = 90°), and negative when opposing. Kinetic energy K = ½mv² and potential energy U = mgh sum to constant E₀ without friction, draining into E_thermal with friction. Simple machines (levers, block-and-tackle pulleys, inclined planes) trade distance VR for force MA, with real efficiency η = MA/VR < 100%.',
    mainMathematics: [
      { title: 'Energy Balance & Simple Machine Efficiency', text: 'Work-energy and lever/pulley ratios:', latex: String.raw`W = Fs\cos\theta, \quad K + U + E_{\text{th}} = E_0, \quad \eta = \frac{\text{MA}}{\text{VR}} \times 100\%` },
    ],
    books: [
      { title: 'NCERT Science (Class IX)', authors: 'NCERT', level: 'Class 9', ref: 'Ch. Work and Energy' },
      { title: 'Concise Physics (ICSE Class X)', authors: 'Selina', level: 'Class 9–10', ref: 'Ch. Machines (Levers & Pulleys)' },
    ],
  },

  'class9-sound-waves': {
    completeTheory:
      'Longitudinal sound waves propagate by oscillating medium molecules parallel to wave travel, forming alternating compressions and rarefactions shifted 90° in phase from pressure ΔP(x,t). Wave speed depends strictly on the medium (0 m/s in vacuum). Distinct echoes require t ≥ 0.1 s (persistence of hearing), enabling cliff distance and marine SONAR ranging d = vt/2.',
    mainMathematics: [
      { title: 'Pressure Shift & SONAR Ranging', text: 'Acoustic pressure peaks at maximum molecular compression:', latex: String.raw`\Delta P(x,t) \propto -kA\cos(kx - \omega t), \quad d = \frac{v\cdot t}{2}` },
    ],
    books: [
      { title: 'NCERT Science (Class IX)', authors: 'NCERT', level: 'Class 9', ref: 'Ch. Sound' },
      { title: 'Conceptual Physics', authors: 'Paul G. Hewitt', level: 'HS', ref: 'Ch. 20 (Sound)' },
    ],
  },

  'class9-atomic-models': {
    completeTheory:
      'Rutherford’s gold-foil experiment refuted Thomson’s plum-pudding atom: nearly all α-particles passed undeflected through empty space while rare head-on collisions bounced back 180° off a tiny dense positively charged nucleus under inverse-square Coulomb repulsion. Bohr then quantized electrons into discrete shells (K=2, L=8, M=8/18, N=2) governing valency, ions, and isotopes.',
    mainMathematics: [
      { title: 'Rutherford Deflection & Closest Approach', text: 'Exact Coulomb hyperbola deflection angle and turning radius:', latex: String.raw`\cot\!\left(\frac{\theta}{2}\right) = \frac{bE}{k_e Ze^2}, \qquad r_0 = \frac{2k_e Ze^2}{E}` },
    ],
    books: [
      { title: 'NCERT Science (Class IX)', authors: 'NCERT', level: 'Class 9', ref: 'Ch. Structure of the Atom' },
      { title: 'Concepts of Modern Physics', authors: 'Arthur Beiser', level: 'UG', ref: 'Ch. 4 (Atomic Structure & Rutherford Scattering)' },
    ],
  },

  'class9-measurements-pendulum': {
    completeTheory:
      'Precision measurement tools—Vernier Callipers (0.1 mm LC) and Micrometer Screw Gauge (0.01 mm LC)—correct systematic zero error e₀ before reading fine diameters. For a simple pendulum, small-angle motion approximates harmonic oscillation yielding T² = (4π²/g)L, while large swings (>45°) lengthen T nonlinearly.',
    mainMathematics: [
      { title: 'Zero-Corrected Scale & Pendulum Law', text: 'Instrument total reading and small-angle period:', latex: String.raw`R = \text{MSR} + (\text{VSR}\cdot\text{LC}) - e_0, \qquad T = 2\pi\sqrt{\frac{L}{g}}` },
    ],
    books: [
      { title: 'Concise Physics (ICSE Class IX)', authors: 'Selina', level: 'Class 9', ref: 'Ch. 1 (Measurements & Experimentation)' },
    ],
  },

  'class9-buoyancy-archimedes': {
    completeTheory:
      'Archimedes’ principle states any body wholly or partially immersed in a fluid experiences an upward buoyant force F_B equal to the weight of fluid displaced. On a spring balance, apparent weight drops by F_B, matching the exact displaced liquid collected on a side scale. Iron sinks in water (7870 > 1000 kg/m³) yet floats in dense liquid mercury (13,600 kg/m³).',
    mainMathematics: [
      { title: 'Upthrust & Apparent Weight', text: 'Exact relation verified directly on the side scale:', latex: String.raw`F_B = \rho_{\text{fluid}} V_{\text{sub}} g = W_{\text{air}} - W_{\text{app}}` },
    ],
    books: [
      { title: 'Concise Physics (ICSE Class IX)', authors: 'Selina', level: 'Class 9', ref: 'Ch. Upthrust in Fluids, Archimedes’ Principle & Floatation' },
    ],
  },

  'class9-thermal-expansion': {
    completeTheory:
      'Solids expand linearly with ΔL = L₀αΔT, bending bonded bimetallic strips toward the lower-α metal and preventing heated metal balls from slipping through tight rings. Liquid water uniquely contracts up to 4 °C and expands below 4 °C (anomalous expansion), letting 0 °C ice float while dense 4 °C water stays liquid at lake bottoms so aquatic life survives winter.',
    mainMathematics: [
      { title: 'Linear Expansion & Anomalous Density', text: 'Thermal expansion formula and water’s density peak near 4 °C:', latex: String.raw`\Delta L = L_0\,\alpha\,\Delta T, \qquad \rho_{\max}(\text{H}_2\text{O}) \approx 1000\text{ kg/m}^3 \text{ at } 4^\circ\text{C}` },
    ],
    books: [
      { title: 'Concise Physics (ICSE Class IX)', authors: 'Selina', level: 'Class 9', ref: 'Ch. Heat and Energy (Anomalous Expansion of Water)' },
    ],
  },

  'class10-light-optics': {
    completeTheory:
      'Cartesian sign conventions unify mirror (1/v = 1/f − 1/u) and thin lens (1/v = 1/f + 1/u) equations alongside optical power P = 1/f(m). Refraction obeys Snell’s law n₁ sin i = n₂ sin r; entering parallel glass slabs shifts rays laterally without changing direction. When light moves from denser to rarer past critical angle θ_c = arcsin(n₂/n₁), Total Internal Reflection traps 100% of energy.',
    mainMathematics: [
      { title: "Snell's Law, Slab Shift & TIR", text: 'Governs prisms, slabs, optical fibers, and apparent depth:', latex: String.raw`n_1\sin i = n_2\sin r, \quad d = t\frac{\sin(i-r)}{\cos r}, \quad \sin\theta_c = \frac{n_2}{n_1}` },
    ],
    books: [
      { title: 'NCERT Science (Class X)', authors: 'NCERT', level: 'Class 10', ref: 'Ch. Light — Reflection and Refraction' },
      { title: 'Concise Physics (ICSE Class X)', authors: 'Selina', level: 'Class 10', ref: 'Ch. Refraction at Plane Surfaces & Spectrum' },
    ],
  },

  'class10-eye-dispersion': {
    completeTheory:
      'Accommodation reshapes the eye’s crystalline lens to focus distant and nearby objects on the retina. Myopia focuses ahead of the retina (corrected by concave −1/d_far lens); hypermetropia focuses behind (corrected by convex 1/0.25 − 1/d_near). Glass disperses white light via Cauchy wavelength dependence n(λ), while tiny air molecules scatter blue light strongly by Rayleigh’s I ∝ λ⁻⁴ law.',
    mainMathematics: [
      { title: 'Prescription Diopters & Rayleigh Law', text: 'Exact correcting powers and scattering dependence:', latex: String.raw`P_{\text{myop}} = -\frac{1}{d_{\text{far}}}, \quad n(\lambda) = n_0 + \frac{B}{\lambda^2}, \quad I(\lambda) \propto \lambda^{-4}` },
    ],
    books: [
      { title: 'NCERT Science (Class X)', authors: 'NCERT', level: 'Class 10', ref: 'Ch. The Human Eye and the Colourful World' },
    ],
  },

  'class10-dc-circuits': {
    completeTheory:
      'Ohm’s law relates voltage, current, and resistance (V = IR), with battery internal resistance r slightly reducing terminal voltage under load. Wire resistance scales as R = ρL/A. In domestic 220 V ring-main circuits, parallel appliances draw additive currents I = ∑P_i / 220 V protected by MCB/Fuse cutoffs, with energy billed in kWh.',
    mainMathematics: [
      { title: 'Resistivity, Power & Energy Billing', text: 'Core circuit and domestic supply formulas:', latex: String.raw`R = \rho\frac{L}{A}, \quad P = VI = I^2R, \quad E_{\text{kWh}} = \frac{\sum P_i}{1000}\,t_{\text{h}}` },
    ],
    books: [
      { title: 'NCERT Science (Class X)', authors: 'NCERT', level: 'Class 10', ref: 'Ch. Electricity' },
      { title: 'Concise Physics (ICSE Class X)', authors: 'Selina', level: 'Class 10', ref: 'Ch. Current Electricity & Household Circuits' },
    ],
  },

  'class10-magnetic-effects': {
    completeTheory:
      'Electric currents generate magnetic fields (straight wire, circular loop Biot–Savart sum, uniform solenoid axis). Fleming’s Left-Hand Rule gives Lorentz force F = IL × B driving kicking wires and DC split-ring motors. Rotating coils in magnetic fields induce AC EMF ε(t) = NBAω sin(ωt), while laminated-core transformers step AC voltages strictly by turns ratio V_s/V_p = N_s/N_p (zero steady output for DC).',
    mainMathematics: [
      { title: 'Biot–Savart, Faraday & Transformer Ratio', text: 'Links magnetic field geometry to motors and transformers:', latex: String.raw`\vec{F} = I(\vec{L}\times\vec{B}), \quad \varepsilon = NBA\omega\sin(\omega t), \quad \frac{V_s}{V_p} = \frac{N_s}{N_p}` },
    ],
    books: [
      { title: 'NCERT Science (Class X)', authors: 'NCERT', level: 'Class 10', ref: 'Ch. Magnetic Effects of Electric Current' },
      { title: 'Concise Physics (ICSE Class X)', authors: 'Selina', level: 'Class 10', ref: 'Ch. Electromagnetism' },
    ],
  },

  'class10-calorimetry': {
    completeTheory:
      'Calorimetry conserves thermal energy inside an insulated vessel: heat lost by hot solids equals heat gained by water plus calorimeter. During solid–liquid melting (0 °C) and liquid–gas boiling (100 °C), supplied heat powers latent phase change Q = mL while temperature remains completely flat.',
    mainMathematics: [
      { title: 'Method of Mixtures & Latent Heat', text: 'Determines equilibrium T_eq and phase plateaus:', latex: String.raw`m_1c_1(T_1 - T_{\text{eq}}) = (m_wc_w + m_cc_c)(T_{\text{eq}} - T_w), \quad Q = mL` },
    ],
    books: [
      { title: 'Concise Physics (ICSE Class X)', authors: 'Selina', level: 'Class 10', ref: 'Ch. Calorimetry' },
    ],
  },

  'class10-radioactivity': {
    completeTheory:
      'Unstable nuclei emit α (⁴₂He, heavy, stopped by paper), β⁻ (fast electrons, stopped by aluminum), or neutral γ photons (attenuated by thick lead). Stochastic decay yields N(t) = N₀(½)^(t/T½) conserving both mass number A and atomic number Z. Thermal neutrons trigger U-235 fission whereas high-temperature D–T fusion releases 17.6 MeV.',
    mainMathematics: [
      { title: 'Exponential Decay & Balancing Laws', text: 'Tracks parent nuclei and nuclear reaction conservation:', latex: String.raw`N(t) = N_0\left(\frac{1}{2}\right)^{t/T_{1/2}}, \quad {}^A_ZX \xrightarrow{\alpha} {}^{A-4}_{Z-2}Y + {}^4_2\text{He}` },
    ],
    books: [
      { title: 'Concise Physics (ICSE Class X)', authors: 'Selina', level: 'Class 10', ref: 'Ch. Radioactivity' },
    ],
  },

  'class11-measurements': {
    completeTheory: 'Precision instruments (Vernier Callipers LC 0.01 cm, Screw Gauge LC 0.001 cm) correct systematic zero error before calculating derived quantities. Power laws amplify fractional errors linearly (worst-case ∑|p_i|Δx_i/x_i) or in quadrature.',
    mainMathematics: [{ title: 'Error Propagation', text: 'Worst-case vs. RMS uncertainty:', latex: String.raw`\frac{\Delta Z}{Z} = |p|\frac{\Delta a}{a} + |q|\frac{\Delta b}{b}` }],
    books: [{ title: 'NCERT Physics Part I (Class XI)', authors: 'NCERT', level: 'Class 11', ref: 'Ch. 1 (Units & Measurements)' }],
  },
  'class11-kinematics-plane': {
    completeTheory: 'Calculus binds x(t), v(t), and a(t) via derivatives and integrals. Quadratic aerodynamic drag breaks parabolic symmetry and steepens descent. Transforming into moving reference frames removes drift and tilts falling rain.',
    mainMathematics: [{ title: 'Dragged Projectile ODE', text: 'Integrated via RK4:', latex: String.raw`\frac{d\vec{v}}{dt} = \vec{g} - \frac{k_1}{m}\vec{v} - \frac{k_2}{m}|\vec{v}|\vec{v}` }],
    books: [{ title: 'NCERT Physics Part I (Class XI)', authors: 'NCERT', level: 'Class 11', ref: 'Ch. 2–3 (Motion in Straight Line & Plane)' }],
  },
  'class11-laws-of-motion': {
    completeTheory: 'Non-inertial frames introduce pseudo-force −ma on accelerating elevators. On banked circular tracks, normal force tilts inward to share centripetal demand between optimum speed v₀, lower bound v_min, and skid limit v_max.',
    mainMathematics: [{ title: 'Banked Curve Speed Limit', text: 'Exact upper bound before outward skid:', latex: String.raw`v_{\max} = \sqrt{Rg\,\frac{\tan\theta+\mu_s}{1-\mu_s\tan\theta}}` }],
    books: [{ title: 'NCERT Physics Part I (Class XI)', authors: 'NCERT', level: 'Class 11', ref: 'Ch. 4 (Laws of Motion)' }],
  },
  'class11-work-energy-collisions': {
    completeTheory: 'Force derives from potential slope F = −dU/dx, confining particles where E ≥ U(x). Strings slacken in vertical loops when tension T drops to 0. Equal-mass elastic 2D collisions scatter perpendicularly at exactly 90°.',
    mainMathematics: [{ title: 'Vertical Loop Tension', text: 'Slack transition threshold T = 0:', latex: String.raw`T(\theta) = m\!\left(\frac{v^2}{R} + g\cos\theta\right)` }],
    books: [{ title: 'NCERT Physics Part I (Class XI)', authors: 'NCERT', level: 'Class 11', ref: 'Ch. 5 (Work, Energy & Power)' }],
  },
  'class11-rotational-motion': {
    completeTheory: 'Rolling acceleration depends strictly on dimensionless shape factor β = I/mR² so solid spheres beat discs, shells, and rings. Pulling radial masses inward cuts I and spikes ω = L/I under conserved angular momentum.',
    mainMathematics: [{ title: 'Pure Rolling Acceleration', text: 'With static grip condition:', latex: String.raw`a = \frac{g\sin\theta}{1 + I/mR^2}` }],
    books: [{ title: 'NCERT Physics Part I (Class XI)', authors: 'NCERT', level: 'Class 11', ref: 'Ch. 6 (System of Particles & Rotational Motion)' }],
  },
  'class11-gravitation': {
    completeTheory: 'Orbital and escape speeds satisfy v_e = √2 v_o. Symplectic Velocity Verlet preserves orbital energy and Kepler’s equal-area sweep rate dA/dt = L/(2m). Inside uniform hollow shells, net gravity vanishes identically.',
    mainMathematics: [{ title: 'Kepler & Escape Speed', text: 'Exact central-force relations:', latex: String.raw`v_o = \sqrt{\frac{GM}{r}}, \quad v_e = \sqrt{2}\,v_o` }],
    books: [{ title: 'NCERT Physics Part I (Class XI)', authors: 'NCERT', level: 'Class 11', ref: 'Ch. 7 (Gravitation)' }],
  },
  'class11-elasticity-solids': {
    completeTheory: 'Linear elastic stress–strain slope defines Young’s modulus Y while lateral Poisson thinning obeys Δd/d = −ν ΔL/L. Area under σ–ε stores elastic strain energy density u = ½σε.',
    mainMathematics: [{ title: 'Moduli & Energy Density', text: 'Linear elasticity relations:', latex: String.raw`Y = \frac{\sigma}{\varepsilon}, \quad u = \frac{1}{2}\sigma\varepsilon` }],
    books: [{ title: 'NCERT Physics Part II (Class XI)', authors: 'NCERT', level: 'Class 11', ref: 'Ch. 8 (Mechanical Properties of Solids)' }],
  },
  'class11-fluids-extended': {
    completeTheory: 'Stokes viscous drag 6πηrv balances weight at terminal velocity v_T. Excess pressure 4T/r inside smaller soap bubbles drives air into larger bubbles. Capillary height follows Jurin’s law h = 2T cos θ/(ρgr).',
    mainMathematics: [{ title: 'Stokes & Jurin Laws', text: 'Viscosity and surface tension:', latex: String.raw`v_T = \frac{2r^2(\rho-\sigma)g}{9\eta}, \quad \Delta P = \frac{4T}{r}` }],
    books: [{ title: 'NCERT Physics Part II (Class XI)', authors: 'NCERT', level: 'Class 11', ref: 'Ch. 9 (Mechanical Properties of Fluids)' }],
  },
  'class11-thermal-properties': {
    completeTheory: 'Composite rod heat diffusion converges to equal heat flux across junctions. Blackbody spectra follow Planck’s law with peak wavelength λ_max ∝ 1/T (Wien) and total emission power ∝ T⁴ (Stefan–Boltzmann).',
    mainMathematics: [{ title: 'Heat PDE & Wien Peak', text: 'Diffusion and radiation:', latex: String.raw`\frac{\partial T}{\partial t} = \alpha\frac{\partial^2 T}{\partial x^2}, \quad \lambda_{\max}T = 2.898\times 10^{-3}\text{ m}\cdot\text{K}` }],
    books: [{ title: 'NCERT Physics Part II (Class XI)', authors: 'NCERT', level: 'Class 11', ref: 'Ch. 10 (Thermal Properties of Matter)' }],
  },
  'class11-thermodynamics': {
    completeTheory: 'First law Q = ΔU + W governs P–V process legs. Enclosed clockwise loop area equals net positive work ∮PdV; Carnot bounds maximum efficiency at 1 − T_C/T_H. Adiabatic curves are γ times steeper than isothermals.',
    mainMathematics: [{ title: 'Carnot & Adiabatic Slope', text: 'Exact thermal engine laws:', latex: String.raw`\eta = 1 - \frac{T_C}{T_H}, \quad \left(\frac{dP}{dV}\right)_{\text{adi}} = \gamma\left(\frac{dP}{dV}\right)_{\text{iso}}` }],
    books: [{ title: 'NCERT Physics Part II (Class XI)', authors: 'NCERT', level: 'Class 11', ref: 'Ch. 11 (Thermodynamics)' }],
  },
  'class11-kinetic-theory': {
    completeTheory: 'Maxwell–Boltzmann statistics yields speed distribution markers v_mp < v_avg < v_rms = √(3RT/M). Equipartition assigns ½k_BT per active degree of freedom f, giving C_V = (f/2)R and γ = 1 + 2/f.',
    mainMathematics: [{ title: 'RMS Speed & Equipartition', text: 'Atomicity determines specific heat ratio:', latex: String.raw`v_{\text{rms}} = \sqrt{\frac{3RT}{M}}, \quad \gamma = 1 + \frac{2}{f}` }],
    books: [{ title: 'NCERT Physics Part II (Class XI)', authors: 'NCERT', level: 'Class 11', ref: 'Ch. 12 (Kinetic Theory)' }],
  },
  'class11-oscillations-shm': {
    completeTheory: 'SHM traces closed ellipses in (x, v) phase space with ω₀ = √(k/m). Damping ratio ζ splits motion into underdamped spirals, critical decay, or overdamped return. Driving near ω₀ yields peak resonance amplitude.',
    mainMathematics: [{ title: 'Damped Driven Oscillator', text: 'Governs phase portrait and resonance:', latex: String.raw`m\ddot{x} + b\dot{x} + kx = F_0\cos(\omega_d t)` }],
    books: [{ title: 'NCERT Physics Part II (Class XI)', authors: 'NCERT', level: 'Class 11', ref: 'Ch. 13 (Oscillations)' }],
  },
  'class11-waves-acoustics': {
    completeTheory: 'Close frequencies superimpose into pulsing beats at f_beat = |f₁ − f₂|. Closed organ pipes sustain odd harmonics only; open pipes sustain all integers. Moving sources compress wavefronts and form Mach cones past M = 1.',
    mainMathematics: [{ title: 'Beats, Doppler & Mach Angle', text: 'Acoustics and shock cones:', latex: String.raw`f' = f\,\frac{v\pm v_o}{v\mp v_s}, \quad \sin\theta_{\text{Mach}} = \frac{v}{v_s}` }],
    books: [{ title: 'NCERT Physics Part II (Class XI)', authors: 'NCERT', level: 'Class 11', ref: 'Ch. 14 (Waves)' }],
  },

  'class12-electrostatics-gauss': {
    completeTheory: 'Gauss’s law equates net electric flux through any closed surface to q_enc/ε₀ independent of position or shape. Electric dipoles in uniform E experience torque τ = p × E and potential energy U = −p·E.',
    mainMathematics: [{ title: 'Gauss Law & Dipole', text: 'Surface flux and torque:', latex: String.raw`\oint\vec{E}\cdot d\vec{A}=\frac{q_{\text{enc}}}{\varepsilon_0}, \quad \vec{\tau}=\vec{p}\times\vec{E}` }],
    books: [{ title: 'NCERT Physics Part I (Class XII)', authors: 'NCERT', level: 'Class 12', ref: 'Ch. 1 (Electric Charges & Fields)' }],
  },
  'class12-potential-capacitance': {
    completeTheory: 'Equipotential surfaces cross E = −∇V perpendicularly so moving charge along them performs zero work. Dielectrics increase capacitance K×; constant-V mode stores extra energy ½CV² while isolated Q-mode drops U = Q²/2C.',
    mainMathematics: [{ title: 'Dielectric Capacitance', text: 'Energy under V vs Q constraints:', latex: String.raw`C = K\frac{\varepsilon_0 A}{d}, \quad U=\tfrac{1}{2}CV^2=\frac{Q^2}{2C}` }],
    books: [{ title: 'NCERT Physics Part I (Class XII)', authors: 'NCERT', level: 'Class 12', ref: 'Ch. 2 (Potential & Capacitance)' }],
  },
  'class12-current-electricity': {
    completeTheory: 'Metallic resistance increases with temperature as lattice vibrations shorten relaxation time τ in v_d = eEτ/m. Maximum load power occurs when R_L = r; Wheatstone/Meter bridges balance when l/(100−l) = R/S.',
    mainMathematics: [{ title: 'Drift & Bridge Balance', text: 'Microscopic and practical laws:', latex: String.raw`v_d=\frac{eE\tau}{m}, \quad \frac{l}{100-l}=\frac{R}{S}` }],
    books: [{ title: 'NCERT Physics Part I (Class XII)', authors: 'NCERT', level: 'Class 12', ref: 'Ch. 3 (Current Electricity)' }],
  },
  'class12-magnetism-lorentz': {
    completeTheory: 'Magnetic Lorentz force does zero work, rotating velocity strictly orthogonally so particles follow circles or helices. The symplectic Boris Pusher preserves kinetic energy exactly over long trajectories.',
    mainMathematics: [{ title: 'Helical Radius & Pitch', text: 'Lorentz motion in uniform B:', latex: String.raw`r=\frac{mv\sin\theta}{qB}, \quad p=\frac{2\pi mv\cos\theta}{qB}` }],
    books: [{ title: 'NCERT Physics Part I (Class XII)', authors: 'NCERT', level: 'Class 12', ref: 'Ch. 4 (Moving Charges & Magnetism)' }],
  },
  'class12-magnetism-matter': {
    completeTheory: 'Ferromagnetic domains align with external H until thermal energy above Curie temperature T_C restores paramagnetic disorder. Soft iron shows narrow hysteresis loss ideal for transformers; steel stays permanently magnetized.',
    mainMathematics: [{ title: 'Susceptibility & Curie Law', text: 'Material response:', latex: String.raw`\mu_r=1+\chi, \quad \chi\propto\frac{1}{T}` }],
    books: [{ title: 'NCERT Physics Part I (Class XII)', authors: 'NCERT', level: 'Class 12', ref: 'Ch. 5 (Magnetism & Matter)' }],
  },
  'class12-induction-lenz': {
    completeTheory: 'Induced EMF opposes the flux change causing it (ε = −N dΦ/dt), generating mechanical braking forces F_B = B²l²v/R on rails and swirling eddy currents inside solid copper tubes.',
    mainMathematics: [{ title: 'Faraday–Lenz & Motional EMF', text: 'Conserves power Fv = ε²/R:', latex: String.raw`\varepsilon=-N\frac{d\Phi}{dt}, \quad \varepsilon=Blv` }],
    books: [{ title: 'NCERT Physics Part I (Class XII)', authors: 'NCERT', level: 'Class 12', ref: 'Ch. 6 (Electromagnetic Induction)' }],
  },
  'class12-ac-circuits': {
    completeTheory: 'Inductive and capacitive reactances oppose in phase across series LCR circuits. At resonance ω₀ = 1/√(LC), impedance hits R, current peaks sharply (Q-factor), and power factor cos φ equals unity.',
    mainMathematics: [{ title: 'Impedance & Q-Factor', text: 'Steady-state AC phasors:', latex: String.raw`Z=\sqrt{R^2+(X_L-X_C)^2}, \quad Q=\frac{1}{R}\sqrt{\frac{L}{C}}` }],
    books: [{ title: 'NCERT Physics Part I (Class XII)', authors: 'NCERT', level: 'Class 12', ref: 'Ch. 7 (Alternating Current)' }],
  },
  'class12-em-waves': {
    completeTheory: 'Electromagnetic waves propagate orthogonally with E ⊥ B ⊥ S at speed v = c/n, compressing wavelength λ/n inside dielectrics while preserving frequency.',
    mainMathematics: [{ title: 'Poynting Flux', text: 'Energy propagation vector:', latex: String.raw`\vec{S}=\frac{1}{\mu_0}(\vec{E}\times\vec{B}), \quad v=\frac{c}{n}` }],
    books: [{ title: 'NCERT Physics Part I (Class XII)', authors: 'NCERT', level: 'Class 12', ref: 'Ch. 8 (Electromagnetic Waves)' }],
  },
  'class12-ray-optics': {
    completeTheory: 'Lens Maker formula depends on index ratio n₂/n₁ so glass convex lenses flip diverging in CS₂. Minimum prism deviation δ_m yields n = sin((A+δ_m)/2)/sin(A/2); telescopes magnify by f_o/f_e.',
    mainMathematics: [{ title: 'Lens Maker & Prism', text: 'Refractive instruments:', latex: String.raw`\frac{1}{f}=\left(\frac{n_2}{n_1}-1\right)\left(\frac{1}{R_1}-\frac{1}{R_2}\right)` }],
    books: [{ title: 'NCERT Physics Part II (Class XII)', authors: 'NCERT', level: 'Class 12', ref: 'Ch. 9 (Ray Optics)' }],
  },
  'class12-wave-optics': {
    completeTheory: 'Realistic YDSE fringes ride beneath a single-slit sinc² diffraction envelope, creating missing orders whenever d/a is an integer. Malus’s law I = I₀ cos²θ restores light when a 45° polarizer sits between crossed filters.',
    mainMathematics: [{ title: 'YDSE + Envelope & Malus', text: 'Wave optics intensity:', latex: String.raw`I(\theta)=I_0\cos^2\beta\left(\frac{\sin\alpha}{\alpha}\right)^2` }],
    books: [{ title: 'NCERT Physics Part II (Class XII)', authors: 'NCERT', level: 'Class 12', ref: 'Ch. 10 (Wave Optics)' }],
  },
  'class12-photoelectric': {
    completeTheory: 'Photons must exceed cathode work function φ₀ to eject electrons regardless of intensity. Stopping potential V₀ rises linearly with frequency with universal slope h/e; de Broglie waves give λ_e ≈ 12.27/√V Å.',
    mainMathematics: [{ title: 'Einstein & de Broglie', text: 'Quantum wave-particle duality:', latex: String.raw`K_{\max}=h\nu-\phi_0, \quad \lambda_e=\frac{12.27}{\sqrt{V}}\,\text{\AA}` }],
    books: [{ title: 'NCERT Physics Part II (Class XII)', authors: 'NCERT', level: 'Class 12', ref: 'Ch. 11 (Dual Nature)' }],
  },
  'class12-atoms-spectra': {
    completeTheory: 'Only orbits fitting integer de Broglie waves (2πr = nλ) survive constructive interference. Transitions release discrete Lyman, Balmer, and Paschen spectral photons predicted by Rydberg’s formula.',
    mainMathematics: [{ title: 'Rydberg Transitions', text: 'Quantized hydrogen emission:', latex: String.raw`\frac{1}{\lambda}=R\left(\frac{1}{n_f^2}-\frac{1}{n_i^2}\right)` }],
    books: [{ title: 'NCERT Physics Part II (Class XII)', authors: 'NCERT', level: 'Class 12', ref: 'Ch. 12 (Atoms)' }],
  },
  'class12-nuclei': {
    completeTheory: 'Binding energy per nucleon peaks at Fe-56 (8.79 MeV), driving energy release by fusing light nuclei and splitting heavy U-235. Cadmium control rods tune multiplication factor k near unity.',
    mainMathematics: [{ title: 'Nuclear Size & Decay', text: 'Mass-energy & half-life:', latex: String.raw`R=R_0A^{1/3}, \quad N(t)=N_0e^{-\lambda t}` }],
    books: [{ title: 'NCERT Physics Part II (Class XII)', authors: 'NCERT', level: 'Class 12', ref: 'Ch. 13 (Nuclei)' }],
  },
  'class12-semiconductors': {
    completeTheory: 'Forward biasing shrinks the depletion barrier past knee voltage (0.7 V Si, 0.3 V Ge) for exponential Shockley conduction. Bridge rectifiers + capacitors smooth AC to DC; logic gates implement Boolean algebra.',
    mainMathematics: [{ title: 'Shockley Diode Law', text: 'p–n junction conduction:', latex: String.raw`I=I_s\left(e^{V/nV_T}-1\right)` }],
    books: [{ title: 'NCERT Physics Part II (Class XII)', authors: 'NCERT', level: 'Class 12', ref: 'Ch. 14 (Semiconductor Electronics)' }],
  },

  'jee-constraint-mechanics': {
    completeTheory: '[Main+Adv] Movable wedge constraints conserve horizontal momentum while virtual work ∑T·a = 0 governs pulley systems. Sliding chains experience variable acceleration proportional to hanging fraction.',
    mainMathematics: [{ title: 'Movable Wedge Recoil', text: 'Exact smooth floor formula:', latex: String.raw`a_M = \frac{mg\sin\theta\cos\theta}{M+m\sin^2\theta}` }],
    books: [{ title: 'Pathfinder for Olympiad & JEE Adv', authors: 'Arvind Tiwari', level: 'JEE Adv', ref: 'Kinematics & NLM' }],
  },
  'jee-rigid-body-advanced': {
    completeTheory: '[Adv Heavy] Toppling beats slipping whenever push height h > b/2μ_s. Instant pure rolling occurs at impulse height I/mR; hinged rods feel zero hinge impulse at Center of Percussion y = 2L/3.',
    mainMathematics: [{ title: 'Toppling & Percussion', text: 'Exact impulse identities:', latex: String.raw`F_{\text{top}} = \frac{mgb}{2h}, \quad y_{\text{perc}} = \frac{2}{3}L` }],
    books: [{ title: 'Problems in General Physics', authors: 'I. E. Irodov', level: 'JEE Adv', ref: 'Rigid Body Dynamics' }],
  },
  'jee-shm-gravity-advanced': {
    completeTheory: '[Main+Adv] Springs maintain continuous force right at t=0⁺ when adjacent strings snap. Off-center spherical planet cavities hold strictly uniform gravitational fields g = −(4/3)πGρd by superposition.',
    mainMathematics: [{ title: 'Cavity & Reduced Mass', text: 'Exact analytical forms:', latex: String.raw`\vec{g}_{\text{cav}} = -\frac{4}{3}\pi G\rho\,\vec{d}, \quad \omega = \sqrt{\frac{k}{\mu}}` }],
    books: [{ title: 'Concepts of Physics Vol. 1', authors: 'H. C. Verma', level: 'JEE', ref: 'Gravitation & SHM' }],
  },
  'jee-fluids-solids-advanced': {
    completeTheory: '[Main+Adv] Uniform horizontal acceleration tilts liquid surfaces by tan θ = a/g; uniform rotation shapes exact paraboloids z(r) = ω²r²/2g. Heavy rods stretch ΔL = ρgL²/2Y under self weight.',
    mainMathematics: [{ title: 'Paraboloid & Self Weight', text: 'Hydrostatic & elastic forms:', latex: String.raw`z(r)=z_0+\frac{\omega^2 r^2}{2g}, \quad \Delta L = \frac{\rho g L^2}{2Y}` }],
    books: [{ title: 'Problems in General Physics', authors: 'I. E. Irodov', level: 'JEE Adv', ref: 'Fluid Mechanics & Elasticity' }],
  },
  'jee-thermo-advanced': {
    completeTheory: '[Main+Adv] Straight-line P = P₀ − αV curves cross adiabats tangentially at V* = [γ/(γ+1)](P₀/α), reversing heat transfer dQ from absorbed to rejected.',
    mainMathematics: [{ title: 'Polytropic Heat Capacity', text: 'Flips negative for 1 < n < γ:', latex: String.raw`C = C_V + \frac{R}{1-n}, \quad V^* = \frac{\gamma}{\gamma+1}\frac{P_0}{\alpha}` }],
    books: [{ title: 'Concepts of Physics Vol. 2', authors: 'H. C. Verma', level: 'JEE', ref: 'Thermodynamics' }],
  },
  'jee-waves-doppler-advanced': {
    completeTheory: '[Main+Adv] Wave speed jumps across string junctions invert reflected pulses entering denser media (A_r < 0). Open resonance tubes include end correction e = (l₂−3l₁)/2.',
    mainMathematics: [{ title: 'Junction & End Correction', text: 'Exact reflection and pipe formulas:', latex: String.raw`A_r = \frac{v_2-v_1}{v_2+v_1}A_i, \quad e = \frac{l_2-3l_1}{2}` }],
    books: [{ title: 'Concepts of Physics Vol. 1', authors: 'H. C. Verma', level: 'JEE', ref: 'Sound Waves' }],
  },
  'jee-electrostatics-advanced': {
    completeTheory: '[Adv Heavy] Grounded infinite conducting plates replace boundary conditions via virtual opposite image charge −q yielding F = kq²/(4d²). Reconnecting capacitors loses H = ½C_eq(V₁−V₂)².',
    mainMathematics: [{ title: 'Image Force & Heat Loss', text: 'Exact results:', latex: String.raw`F_{\text{img}} = \frac{kq^2}{4d^2}, \quad H = \frac{C_1C_2}{2(C_1+C_2)}(V_1-V_2)^2` }],
    books: [{ title: 'Introduction to Electrodynamics', authors: 'D. J. Griffiths', level: 'JEE Adv / UG', ref: 'Method of Images' }],
  },
  'jee-transient-circuits': {
    completeTheory: '[Main+Adv] Uncharged C acts as short wire and unenergized L as open wire at t = 0⁺. Mirror symmetry reduces uniform 3D resistor cubes to 5R/6, 3R/4, and 7R/12.',
    mainMathematics: [{ title: 'Cube Equivalent Resistances', text: 'By equipotential folding:', latex: String.raw`R_{\text{body}}=\frac{5}{6}R, \quad R_{\text{face}}=\frac{3}{4}R, \quad R_{\text{edge}}=\frac{7}{12}R` }],
    books: [{ title: 'Pathfinder for Olympiad & JEE Adv', authors: 'Arvind Tiwari', level: 'JEE Adv', ref: 'Current Electricity' }],
  },
  'jee-emf-magnetism-advanced': {
    completeTheory: '[Main+Adv] Sliding rails across R, C, or L yield terminal speed, constant effective-mass acceleration a = F/(m+B²l²C), or lossless SHM ω = Bl/√(mL). Finite B-strips reflect charges when d ≥ R.',
    mainMathematics: [{ title: 'Rail Triad Dynamics', text: 'R vs C vs L equations:', latex: String.raw`a_C = \frac{F}{m+B^2l^2C}, \quad \omega_L = \frac{Bl}{\sqrt{mL}}` }],
    books: [{ title: 'Problems in General Physics', authors: 'I. E. Irodov', level: 'JEE Adv', ref: 'Electromagnetic Induction' }],
  },
  'jee-optics-advanced': {
    completeTheory: '[Main+Adv] Dielectric slabs over one YDSE slit shift central max by (μ−1)t/λ fringes. Silvered lenses combine power as P_eq = 2P_L + P_M; mirror image axial speed obeys −m²v_O.',
    mainMathematics: [{ title: 'Silvered & Slab Shift', text: 'Multi-element identities:', latex: String.raw`P_{\text{eq}} = 2P_L + P_M, \quad N_{\text{shift}} = \frac{(\mu-1)t}{\lambda}` }],
    books: [{ title: 'Concepts of Physics Vol. 1', authors: 'H. C. Verma', level: 'JEE', ref: 'Geometrical & Wave Optics' }],
  },
  'jee-modern-physics-advanced': {
    completeTheory: '[Adv Only] Bremsstrahlung X-rays cut off sharply at λ_min = 12400/V Å regardless of target metal. Sequential radioactive decay peaks daughter B exactly at t_max = ln(λ₂/λ₁)/(λ₂−λ₁).',
    mainMathematics: [{ title: 'Duane–Hunt & Bateman Peak', text: 'Exact JEE Advanced formulas:', latex: String.raw`\lambda_{\min}=\frac{12400}{V}\,\text{\AA}, \quad t_{\max}=\frac{\ln(\lambda_2/\lambda_1)}{\lambda_2-\lambda_1}` }],
    books: [{ title: 'Concepts of Physics Vol. 2', authors: 'H. C. Verma', level: 'JEE Adv', ref: 'X-Rays & Nuclei' }],
  },
  'jee-main-electronics-labs': {
    completeTheory: '[Main Only] Zener diodes clamp V_out at V_Z past breakdown until P_Z exceeds P_Z,max. Non-standard Verniers compute general least count LC = |1 − M/N| × MSD.',
    mainMathematics: [{ title: 'Zener & General Vernier', text: 'JEE Main Unit 19 & 20:', latex: String.raw`I_Z = \frac{V_{\text{in}}-V_Z}{R_s} - \frac{V_Z}{R_L}, \quad \text{LC} = \left|1-\frac{M}{N}\right|\text{MSD}` }],
    books: [{ title: 'NCERT Physics Part II (Class XII)', authors: 'NCERT', level: 'JEE Main', ref: 'Electronic Devices & Practicals' }],
  },
};
