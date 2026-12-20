# Phymulation — Interactive Computational Physics Studio by Pratik

A modular, high-precision 3D Physics Simulation Platform built with **HTML5**, **Tailwind CSS**, **Three.js (WebGL2)**, and **KaTeX**.

## Quick Start

Start the local studio server (which serves ES modules and saves recorded clips directly to `~/Desktop`):

```bash
./start.sh
# or:
python3 server.py 8080
```

Then open `http://localhost:8080` in your browser.

## Recording Animation Clips & Snapshots

- Click **Rec Clip** (or press `V`) in the top bar to record a 60 FPS video clip directly from the 3D WebGL animation (`Manual` stop, or choose `5s` / `10s` / `15s`).
- Click the **Camera** icon (or press `P`) to capture an instant PNG snapshot.
- Clips and snapshots save directly to your `~/Desktop` folder automatically when running via `./start.sh` or `python3 server.py`.

## Architecture

- `server.py` — Local HTTP server serving static assets and handling `POST /api/save-clip` to write recordings/snapshots directly to `~/Desktop`.
- `js/core/recorder.js` — `CanvasClipRecorder` capturing 60 FPS `MediaRecorder` streams and PNG snapshots from the WebGL canvas.
- `js/core/registry.js` — `SimulationRegistry` validating module metadata, KaTeX equations, SI legends, parameters, and lifecycle hooks (`init`, `step`, `reset`, `dispose`, `getTelemetry`).
- `js/core/integrators.js` — 4th-Order Runge-Kutta (`rk4Step`), Symplectic Velocity Verlet (`velocityVerletStep3D`), and fixed-timestep substepping (`substepLoop`).
- `js/core/threeHelpers.js` — `VectorArrow3D`, `Trail3D`, spectral `wavelengthToRGB`, procedural glow textures, and recursive GPU memory cleanup (`disposeObject3D`).
- `js/core/sceneManager.js` — WebGL renderer, `OrbitControls`, physically based studio lighting, responsive `ResizeObserver`, and synchronized 3D axis gizmo.
- `js/core/chart2d.js` — High-DPI Canvas 2D plotter supporting multi-series curves, phase space portraits, and histogram + theoretical curve overlays.
- `js/simulations/*.js` — 24 modules across Mathematical Physics, Classical Mechanics, Fluid Mechanics, Electrodynamics, Quantum Mechanics, Optics & Waves, Thermodynamics, and General Relativity.

## Adding a New Simulation Module

1. Create a new module in `js/simulations/myTopic.js` implementing `id`, `title`, `category`, `description`, `physicalIntuition`, `equations`, `parameters`, `init(scene, context)`, `step(dt, state)`, `reset()`, `dispose()`, and `getTelemetry()`.
2. Import and call `registry.register(myTopicModule)` in `js/simulations/index.js`.
