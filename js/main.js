import { SceneManager } from './core/sceneManager.js?v=43';
import { UIController } from './core/uiController.js?v=48';
import { CanvasClipRecorder } from './core/recorder.js?v=8';
import { disposeObject3D } from './core/threeHelpers.js';
import { webglThumbnailStudio } from './core/webglThumbnails.js?v=44';
import { initAmbientMotion } from './core/ambientMotion.js?v=44';
import { initHeroSandbox } from './core/heroSandbox.js?v=44';
import { applyUrlParamsToModule, buildSetupUrl } from './core/labStorage.js?v=28';
import { registerAllSimulations } from './simulations/index.js?v=40';
import { initAuthUI } from './core/authUI.js?v=1';

const ALLOW_SPATIAL_CLICK_MODULES = new Set([
  'relativity-spacetime-geodesics',
  'math-vector-calculus',
  'math-complex-conformal',
  'fluid-shallow-water',
  'classical-hamiltonian-liouville',
]);

class PhysicsPlatformApp {
  constructor() {
    this.registry = registerAllSimulations();

    const canvas = document.getElementById('webgl-canvas');
    const container = document.getElementById('viewport-container');
    const gizmoCanvas = document.getElementById('gizmo-canvas');
    this.sceneManager = new SceneManager(canvas, container, gizmoCanvas);

    this.isPlaying = true;
    this.timeScale = 1.0;
    this.mathOverlaysEnabled = true;
    this.activeModule = null;
    this.activeParams = {};
    this.ambientMotion = initAmbientMotion();
    this.heroSandbox = initHeroSandbox({
      onOpenSimulation: (id) => this.loadSimulation(id),
    });

    this.recorder = new CanvasClipRecorder(canvas, {
      onStateChange: (state) => this.ui?.setRecordingState(state),
      onStatus: (msg) => this.ui?.showToast(msg, false),
      onLibraryUpdated: (items) => this.ui?.renderClipsVault(items),
      onSaved: (info) => {
        const mb = (info.sizeBytes / (1024 * 1024)).toFixed(2);
        const sizeStr = info.sizeBytes > 1024 * 1024 ? `${mb} MB` : `${Math.round(info.sizeBytes / 1024)} KB`;
        const msg =
          info.method === 'desktop'
            ? `Saved to Desktop & Website: ${info.filename} (${sizeStr})`
            : `Saved to Website & Downloaded: ${info.filename} (${sizeStr})`;
        this.ui?.showToast(msg, false);
      },
      onError: (err) => {
        this.ui?.showToast(err?.message || 'Clip recording failed.', true);
      },
    });

    this.ui = new UIController({
      registry: this.registry,
      onSelectModule: (id) => this.loadSimulation(id),
      onReturnHome: () => this.returnHome(),
      onParamUpdated: (key, shouldReset) => this.handleParamUpdate(key, shouldReset),
      onReset: () => this.resetSimulation(),
      onPerturb: () => this.perturbSimulation(),
      onMathOverlaysToggle: (enabled) => {
        this.mathOverlaysEnabled = Boolean(enabled);
        this.sceneManager.setMathOverlaysVisible(this.mathOverlaysEnabled);
      },
      onPlayPause: () => this.togglePlayPause(),
      onStep: () => this.stepSingleFrame(),
      onTimeScale: (val) => {
        this.timeScale = val;
      },
      onCameraPreset: (presetName) => {
        const preset = this.activeModule?.cameraDefaults?.[presetName];
        if (preset) this.sceneManager.applyCameraPreset(preset, false);
      },
      onAutoOrbit: (enabled) => this.sceneManager.setAutoOrbit(enabled),
      onRecordToggle: (maxSec) => {
        const id = this.activeModule?.id || 'simulation';
        this.recorder.toggle(id, maxSec);
      },
      onRecord5sLoop: () => {
        const id = this.activeModule?.id || 'simulation';
        if (this.recorder.isRecording) {
          this.recorder.stop();
        } else {
          this.recorder.toggle(id, 5);
        }
      },
      onSnapshot: () => {
        const id = this.activeModule?.id || 'simulation';
        this.recorder.captureSnapshot(id);
      },
      onOpenClipsVault: () => this.recorder.refreshLibrary(),
      onDeleteClip: (filename) => this.recorder.deleteClip(filename),
      onHighlightRole: (role) => this.sceneManager.highlightObjectsByRole(role),
      onClearHighlight: () => this.sceneManager.clearHighlight(),
      onLoadNotebookEntry: (entry) => this.loadSimulation(entry.simId, entry.params),
    });

    this.recorder.refreshLibrary();
    this.auth = initAuthUI({
      onToast: (msg, isErr) => this.ui?.showToast(msg, isErr),
    });

    // Wire direct 3D canvas click ONLY for explicit spatial probe / planet picker labs
    this.sceneManager.setCanvasClickHandler((raycaster, ndc, event) => {
      if (
        this.activeModule &&
        ALLOW_SPATIAL_CLICK_MODULES.has(this.activeModule.id) &&
        typeof this.activeModule.onCanvasClick === 'function'
      ) {
        this.activeModule.onCanvasClick(raycaster, ndc, event);
        this.ui.syncControlsFromParams();
        this.ui.updateTelemetry(this.activeModule.getTelemetry(), true);
      }
    });

    this._simHistoryDepth = 0;

    // Route based on URL hash (#sim=<id> opens directly; default shows Home Thumbnail Gallery)
    const isEmbed = new URLSearchParams(window.location.search).get('embed') === '1';
    const hashId = this._getSimIdFromHash();
    if (hashId && this.registry.get(hashId)) {
      if (!isEmbed) {
        // Place a clean Catalog entry underneath deep-linked simulations so Android Back returns home
        const homeUrl = `${window.location.pathname}#home`;
        history.replaceState({ view: 'home' }, '', homeUrl);
        this.loadSimulation(hashId, null, { historyMode: 'push' });
      } else {
        this.loadSimulation(hashId, null, { historyMode: 'replace' });
      }
    } else {
      history.replaceState({ view: 'home' }, '', `${window.location.pathname}${window.location.hash || '#home'}`);
      this.returnHome(false);
    }

    // Handle browser Back/Forward (especially Android Chrome hardware/gesture Back)
    this._onHistoryChange = () => {
      const targetId = this._getSimIdFromHash();
      if (targetId && this.registry.get(targetId)) {
        if (this.activeModule?.id !== targetId) {
          this.loadSimulation(targetId, null, { historyMode: 'none' });
        }
      } else if (this.activeModule || this.ui.inSimulationView) {
        if (this._simHistoryDepth > 0) this._simHistoryDepth--;
        this.returnHome(false);
      }
    };
    window.addEventListener('popstate', this._onHistoryChange);
    window.addEventListener('hashchange', this._onHistoryChange);

    this._lastTime = performance.now();
    this._fpsAccum = 0;
    this._fpsFrames = 0;
    this._currentFps = 60;
    this._telemetryTimer = 0;

    this._animate = this._animate.bind(this);
    requestAnimationFrame(this._animate);
  }

  _disposeActiveModule() {
    this.sceneManager.clearHighlight();
    if (this.recorder.isRecording) {
      this.recorder.stop();
    }
    if (this.activeModule) {
      try {
        this.activeModule.dispose();
      } catch (err) {
        console.error('Error disposing simulation:', err);
      }
      disposeObject3D(this.sceneManager.simRoot);
      this.sceneManager.simRoot.clear();
      this.activeModule = null;
    }
  }

  _getSimIdFromHash() {
    const h = window.location.hash || '';
    return h.startsWith('#sim=') ? decodeURIComponent(h.slice(5)) : '';
  }

  returnHome(updateHistory = true) {
    if (updateHistory && history.state?.view === 'sim' && this._simHistoryDepth > 0) {
      // Pop the pushed simulation entry so Android Back doesn't bounce back into a closed sim
      history.back();
      return;
    }

    this._disposeActiveModule();
    this.ui.setPresentationMode(false);
    this.ambientMotion?.setActive(true);
    this.heroSandbox?.setActive(true);
    this.ui.showHomeGallery();

    if (updateHistory) {
      history.replaceState({ view: 'home' }, '', `${window.location.pathname}#home`);
    }
  }

  loadSimulation(id, overrideParams = null, { historyMode = 'push' } = {}) {
    const mod = this.registry.get(id);
    if (!mod) return;

    const wasInSim = Boolean(this.activeModule);

    webglThumbnailStudio.setPaused(true);
    this.ambientMotion?.setActive(false);
    this.heroSandbox?.setActive(false);
    this._disposeActiveModule();
    this.sceneManager.ensureInitialized();

    this.activeModule = mod;
    this.activeParams = {};
    for (const p of mod.parameters) {
      this.activeParams[p.key] = p.default;
    }

    if (overrideParams && typeof overrideParams === 'object') {
      for (const [k, v] of Object.entries(overrideParams)) {
        if (k in this.activeParams) this.activeParams[k] = v;
      }
    } else {
      applyUrlParamsToModule(mod, this.activeParams);
    }

    const isEmbed = new URLSearchParams(window.location.search).get('embed') === '1';

    const context = {
      params: this.activeParams,
      applyCameraPreset: (preset) => this.sceneManager.applyCameraPreset(preset, false),
    };

    mod.init(this.sceneManager.simRoot, context);
    this.sceneManager.setMathOverlaysVisible(this.mathOverlaysEnabled);
    this.ui.bindModule(mod, this.activeParams, {
      allowSpatialClick: ALLOW_SPATIAL_CLICK_MODULES.has(mod.id),
    });

    if (isEmbed) {
      this.ui.setEmbedMode(true);
    }

    // Ensure WebGL viewport measures accurately after unhiding simView
    this.sceneManager.resize();
    this.sceneManager.applyCameraPreset(mod.cameraDefaults?.iso, true);

    this.isPlaying = true;
    this.ui.setPlayingState(this.isPlaying);
    this.ui.updateHeaderStats(this._currentFps, mod.simTime || 0);

    const nextUrl = buildSetupUrl(mod.id, this.activeParams, mod, { embed: isEmbed });
    if (historyMode === 'push' && !isEmbed) {
      const shouldPush = !wasInSim || history.state?.simId !== mod.id;
      if (shouldPush) {
        history.pushState({ view: 'sim', simId: mod.id }, '', nextUrl);
        this._simHistoryDepth++;
      } else {
        history.replaceState({ view: 'sim', simId: mod.id }, '', nextUrl);
      }
    } else if (historyMode === 'replace') {
      history.replaceState({ view: 'sim', simId: mod.id }, '', nextUrl);
    }
  }

  handleParamUpdate(key, shouldReset) {
    if (!this.activeModule) return;
    if (shouldReset) {
      this.activeModule.reset();
    }
    if (typeof this.activeModule.onParamChange === 'function') {
      this.activeModule.onParamChange(key);
    }
    this.sceneManager.setMathOverlaysVisible(this.mathOverlaysEnabled);
    this.ui.syncControlsFromParams();
    this.ui.updateTelemetry(this.activeModule.getTelemetry(), true);

    const isEmbed = new URLSearchParams(window.location.search).get('embed') === '1';
    const nextUrl = buildSetupUrl(this.activeModule.id, this.activeParams, this.activeModule, { embed: isEmbed });
    history.replaceState({ view: 'sim', simId: this.activeModule.id }, '', nextUrl);
  }

  resetSimulation() {
    if (!this.activeModule) return;
    this.activeModule.reset();
    this.sceneManager.setMathOverlaysVisible(this.mathOverlaysEnabled);
    this.ui.syncControlsFromParams();
    this.ui.updateHeaderStats(this._currentFps, this.activeModule.simTime || 0);
    this.ui.updateTelemetry(this.activeModule.getTelemetry(), true);
  }

  perturbSimulation() {
    const mod = this.activeModule;
    if (!mod) return;

    if (typeof mod.perturb === 'function') {
      mod.perturb();
    } else if (mod.id === 'classical-mechanics' && mod.params?.mode === 'pendulum' && mod.pendState) {
      mod.pendState[2] += 1.45;
      mod.pendState[3] -= 1.85;
    } else if (mod.id === 'classical-rigid-body-top' && mod.state) {
      mod.state[4] += 1.6;
      mod.state[6] -= 1.2;
    } else if (mod.id === 'classical-coupled-oscillators' && mod.state) {
      mod.state[2] += 1.8;
      mod.state[3] -= 1.5;
    } else if (mod.id === 'classical-three-body-lagrange' && mod.state) {
      mod.state[9] += 0.18;
      mod.state[13] -= 0.18;
    } else if (mod.id === 'math-dynamical-eigensystems' && Array.isArray(mod.trajectories) && mod.trajectories[0]?.state) {
      mod.trajectories[0].state[0] += (Math.random() - 0.5) * 1.4;
      mod.trajectories[0].state[1] += (Math.random() - 0.5) * 1.4;
      if (mod.trajectories[1]?.state) {
        mod.trajectories[1].state[0] = mod.trajectories[0].state[0] + 0.08;
      }
    } else if (mod.id === 'fluid-shallow-water' && typeof mod._addSplash === 'function') {
      mod._addSplash((Math.random() - 0.5) * 3.5, (Math.random() - 0.5) * 3.5, 0.55);
      mod._syncVisuals?.();
    } else if (mod.id === 'math-vector-calculus' && mod.params) {
      mod.params.probeX = Number(((Math.random() - 0.5) * 5.0).toFixed(1));
      mod.params.probeZ = Number(((Math.random() - 0.5) * 5.0).toFixed(1));
      mod._syncVisuals?.();
    } else if (mod.id === 'math-complex-conformal' && mod.probeZ) {
      mod.probeZ.x = Number(((Math.random() - 0.5) * 3.2).toFixed(2));
      mod.probeZ.y = Number(((Math.random() - 0.5) * 3.2).toFixed(2));
      mod._syncVisuals?.();
    } else if (mod.id === 'electrodynamics-lorentz' && mod.vel) {
      mod.vel[0] += (Math.random() - 0.5) * 1.2;
      mod.vel[2] += (Math.random() - 0.5) * 1.2;
    } else if (mod.id === 'relativity-spacetime-geodesics' && Array.isArray(mod.bodies) && mod.bodies.length > 1) {
      const b = mod.bodies[1];
      if (b?.vel) {
        b.vel[0] *= 1.06;
        b.vel[2] *= 1.06;
      }
    } else {
      mod.reset();
    }

    this.sceneManager.setMathOverlaysVisible(this.mathOverlaysEnabled);
    this.ui.syncControlsFromParams();
    this.ui.updateTelemetry(mod.getTelemetry(), true);
    this.ui.showToast('Re-seeded / perturbed physics state');
  }

  togglePlayPause() {
    this.isPlaying = !this.isPlaying;
    this.ui.setPlayingState(this.isPlaying);
  }

  stepSingleFrame() {
    if (!this.activeModule) return;
    if (this.isPlaying) {
      this.isPlaying = false;
      this.ui.setPlayingState(false);
    }
    const dt = (1 / 60) * this.timeScale;
    this.activeModule.step(dt, { simTime: this.activeModule.simTime || 0, timeScale: this.timeScale });
    this.ui.updateHeaderStats(this._currentFps, this.activeModule.simTime || 0);
    this.ui.updateTelemetry(this.activeModule.getTelemetry(), true);
  }

  _animate(now) {
    requestAnimationFrame(this._animate);

    const rawDt = Math.min(0.05, Math.max(0.001, (now - this._lastTime) / 1000));
    this._lastTime = now;

    if (!this.activeModule || !this.ui.inSimulationView) {
      return;
    }

    this._fpsAccum += rawDt;
    this._fpsFrames++;
    if (this._fpsAccum >= 0.4) {
      this._currentFps = this._fpsFrames / this._fpsAccum;
      this._fpsAccum = 0;
      this._fpsFrames = 0;
    }

    if (this.isPlaying) {
      const simDt = rawDt * this.timeScale;
      this.activeModule.step(simDt, {
        simTime: this.activeModule.simTime || 0,
        timeScale: this.timeScale,
      });
    }

    this._telemetryTimer += rawDt;
    if (this._telemetryTimer >= 0.05) {
      this._telemetryTimer = 0;
      this.ui.updateHeaderStats(this._currentFps, this.activeModule.simTime || 0);
      if (this.isPlaying) {
        this.ui.updateTelemetry(this.activeModule.getTelemetry(), false);
      }
    }

    this.sceneManager.render(rawDt);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__physicsApp = new PhysicsPlatformApp();
});
