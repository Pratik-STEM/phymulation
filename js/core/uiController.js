import { Chart2D } from './chart2d.js?v=30';
import { PHYSICS_CATEGORIES } from './registry.js?v=13';
import { renderSimulationThumbnail } from './thumbnails.js?v=44';
import { webglThumbnailStudio } from './webglThumbnails.js?v=44';
import { THEORY_LIBRARY } from './theoryLibrary.js?v=40';
import {
  CARD_METADATA,
  DIFFICULTY_LEVELS,
  DIFFICULTY_STYLES,
  matchesLevelFilter,
  getCardBadgeText,
  getShortLevelText,
} from './cardMetadata.js?v=47';
import {
  PRESET_EXPLANATIONS,
  LAB_CHALLENGES,
  buildInteractiveTerms,
  getActiveEquationSpec,
  getParamVisualAccent,
  resolveKpiAccentHex,
  computeLiveRegimeInsight,
  getSolverBadges,
} from './interactiveLabLibrary.js?v=40';
import { buildSetupUrl, labNotebookStore, upcomingBoardStore } from './labStorage.js?v=28';

const CATEGORY_ACCENTS = {
  'Mathematical Physics': '#818cf8',
  'Classical Mechanics': '#f59e0b',
  'Fluid Mechanics': '#2dd4bf',
  Electrodynamics: '#a78bfa',
  'Quantum Mechanics': '#22d3ee',
  'Optics & Waves': '#34d399',
  'Thermodynamics & Stat Mech': '#fb923c',
  'Relativity & Astrophysics': '#f472b6',
};

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeMediaUrl(raw) {
  if (typeof raw !== 'string' || !raw) return '';
  if (raw.startsWith('/saved_media/')) return raw;
  if (raw.startsWith('blob:')) return raw;
  if (/^data:(?:image\/(?:png|jpeg|webp)|video\/(?:mp4|webm));base64,/.test(raw)) return raw;
  return '';
}

function isSafeCopyUrl(raw) {
  if (typeof raw !== 'string' || !raw) return false;
  try {
    const parsed = new URL(raw, window.location.origin);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function renderLatexInto(el, latex, displayMode = false) {
  if (!el) return;
  if (window.katex && typeof window.katex.render === 'function') {
    try {
      window.katex.render(latex, el, { displayMode, throwOnError: false, trust: false, strict: 'ignore' });
      return;
    } catch {
      // Fallback below
    }
  }
  el.textContent = latex;
  el.classList.add('font-mono', 'text-xs', 'text-sky-300');
}

export class UIController {
  /**
   * @param {object} opts
   */
  constructor({
    registry,
    onSelectModule,
    onReturnHome,
    onParamUpdated,
    onReset,
    onPerturb,
    onMathOverlaysToggle,
    onPlayPause,
    onStep,
    onTimeScale,
    onCameraPreset,
    onAutoOrbit,
    onRecordToggle,
    onRecord5sLoop,
    onSnapshot,
    onOpenClipsVault,
    onDeleteClip,
    onHighlightRole,
    onClearHighlight,
    onLoadNotebookEntry,
  }) {
    this.registry = registry;
    this.callbacks = {
      onSelectModule,
      onReturnHome,
      onParamUpdated,
      onReset,
      onPerturb,
      onMathOverlaysToggle,
      onPlayPause,
      onStep,
      onTimeScale,
      onCameraPreset,
      onAutoOrbit,
      onRecordToggle,
      onRecord5sLoop,
      onSnapshot,
      onOpenClipsVault,
      onDeleteClip,
      onHighlightRole,
      onClearHighlight,
      onLoadNotebookEntry,
    };

    this.activeModule = null;
    this.activeParams = {};
    this.activeTab = 'controls';
    this.chartInstances = [];
    this.metricCardEls = [];
    this.metricValueEls = [];
    this.metricDotEls = [];
    this.chartLegendEls = [];
    this.telemetryLogScale = false;
    this._regimeFooterEl = null;
    this._telemetryCsvBuffer = [];
    this._lastCsvSimTime = -1;
    this.paramBindings = new Map();
    this.termChipsByParam = new Map();
    this.challengeEnabled = false;
    this.presentationMode = false;
    this.libraryActiveTab = 'media';
    this._challengeEls = null;
    this._presetBindings = [];
    this._presetCaptionEl = null;
    this._liveEqCard = null;
    this._activeEqKey = null;
    this._lastTelemetry = null;
    this.selectedGalleryCategory = 'All';
    this.selectedDifficulty = 'All Levels';
    this.inSimulationView = false;

    // Views & Header
    this.homeView = document.getElementById('home-gallery-view');
    this.simView = document.getElementById('sim-workspace-view');
    this.brandHomeBtn = document.getElementById('btn-brand-home');
    this.backHomeBtn = document.getElementById('btn-back-home');
    this.headerHomeNav = document.getElementById('header-home-nav');
    this.headerHomeIcons = document.getElementById('header-home-icons');
    this.headerSimNav = document.getElementById('header-sim-nav');
    this.headerSimTools = document.getElementById('header-sim-tools');
    this.toggleRightBtn = document.getElementById('toggle-right-btn');
    this.fullViewLabel = document.getElementById('full-view-label');
    this.iconFullViewExpand = document.getElementById('icon-full-view-expand');
    this.iconFullViewPanel = document.getElementById('icon-full-view-panel');
    this.rightInspector = document.getElementById('right-inspector');
    this.mobileSheetToggleBtn = document.getElementById('btn-mobile-sheet-toggle');
    this.mobileSheetSizeLabel = document.getElementById('mobile-sheet-size-label');
    this.mobileSheetHideBtn = document.getElementById('btn-mobile-sheet-hide');
    this.mobileShowControlsBtn = document.getElementById('btn-mobile-show-controls');
    this.popoverPresentBtn = document.getElementById('btn-popover-present');

    // Home Gallery Elements
    this.homeSearchInput = document.getElementById('home-search-input');
    this.homeCatalogCount = document.getElementById('home-catalog-count');
    this.homeCategoryPills = document.getElementById('home-category-pills');
    this.homeDifficultyPills = document.getElementById('home-difficulty-pills');
    this.homeGallerySections = document.getElementById('home-gallery-sections');
    this.navSimulationsBtn = document.getElementById('btn-nav-simulations');

    // Simulation Header Navigation
    this.menuPickerBtn = document.getElementById('menu-sim-picker-btn');
    this.menuPopover = document.getElementById('sim-menu-popover');
    this.prevSimBtn = document.getElementById('btn-prev-sim');
    this.nextSimBtn = document.getElementById('btn-next-sim');
    this.interactHintEl = document.getElementById('viewport-interact-hint');

    this.headerCategoryBadge = document.getElementById('header-category-badge');
    this.headerSimTitle = document.getElementById('header-sim-title');
    this.orbitHintEl = document.getElementById('viewport-orbit-hint');
    this.webglCanvasEl = document.getElementById('webgl-canvas');
    this.headerFps = document.getElementById('header-fps');
    this.headerIntegrator = document.getElementById('header-integrator');
    this.headerSimTime = document.getElementById('header-sim-time');
    this.statusDot = document.getElementById('status-dot');

    // Inspector Panels
    this.controlsPanel = document.getElementById('tab-panel-controls');
    this.theoryPanel = document.getElementById('tab-panel-theory');
    this.telemetryPanel = document.getElementById('tab-panel-telemetry');

    // Playback Bar
    this.playPauseBtn = document.getElementById('btn-play-pause');
    this.playPauseLabel = document.getElementById('play-pause-label');
    this.iconPlay = document.getElementById('icon-play');
    this.iconPause = document.getElementById('icon-pause');
    this.stepBtn = document.getElementById('btn-step');
    this.resetBtn = document.getElementById('btn-reset');
    this.perturbBtn = document.getElementById('btn-perturb');
    this.mathOverlaysBtn = document.getElementById('btn-math-overlays');
    this.mathOverlaysEnabled = true;
    this.timeScaleSlider = document.getElementById('time-scale-slider');
    this.timeScaleLabel = document.getElementById('time-scale-label');
    this.autoOrbitBtn = document.getElementById('btn-auto-orbit');

    // Recorder & Vault
    this.recordBtn = document.getElementById('btn-record-clip');
    this.recordDot = document.getElementById('record-dot');
    this.recordLabel = document.getElementById('record-btn-label');
    this.recordDurationSelect = document.getElementById('record-duration-select');
    this.snapshotBtn = document.getElementById('btn-snapshot');
    this.clipsVaultBtn = document.getElementById('btn-clips-vault');
    this.clipsCountBadge = document.getElementById('clips-count-badge');
    this.clipsModal = document.getElementById('clips-vault-modal');
    this.clipsModalBody = document.getElementById('clips-vault-body');
    this.libraryNotebookBody = document.getElementById('library-notebook-body');
    this.libTabMediaBtn = document.getElementById('btn-lib-tab-media');
    this.libTabNotebookBtn = document.getElementById('btn-lib-tab-notebook');
    this.closeClipsBtn = document.getElementById('btn-close-clips-vault');
    this.upcomingBoardList = document.getElementById('upcoming-board-list');
    this.upcomingRequestForm = document.getElementById('upcoming-request-form');
    this.upcomingRequestInput = document.getElementById('upcoming-request-input');
    this.headerShareBtn = document.getElementById('btn-header-share');
    this.shareExportPopover = document.getElementById('share-export-popover');
    this.popoverCopyLinkBtn = document.getElementById('btn-popover-copy-link');
    this.popoverCopyEmbedBtn = document.getElementById('btn-popover-copy-embed');
    this.popoverSavePngBtn = document.getElementById('btn-popover-save-png');
    this.popoverRec5sBtn = document.getElementById('btn-popover-rec-5s');
    this.popoverNbForm = document.getElementById('popover-nb-form');
    this.popoverNbInput = document.getElementById('popover-nb-input');
    this.presentationBtn = document.getElementById('btn-presentation-mode');
    this.exitPresentationBtn = document.getElementById('btn-exit-presentation');
    this.presentationOverlay = document.getElementById('presentation-eq-overlay');
    this.presentationSimTitle = document.getElementById('presentation-sim-title');
    this.presentationEqMath = document.getElementById('presentation-eq-math');
    this.topHeader = document.querySelector('header');
    this.homeContactBtn = document.getElementById('btn-home-contact');
    this.copyEmailBtn = document.getElementById('btn-copy-email');
    this.toastEl = document.getElementById('studio-toast');
    this._toastTimer = null;
    this._vaultItems = [];

    this._bindGlobalEvents();
    this.renderHomeGallery();
    this.renderUpcomingBoard();
    this._syncLibraryCountBadge();
  }

  _bindGlobalEvents() {
    this.brandHomeBtn?.addEventListener('click', () => {
      this.callbacks.onReturnHome?.();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    this.backHomeBtn?.addEventListener('click', () => this.callbacks.onReturnHome?.());

    const scrollToHomeSection = (targetId) => {
      if (this.inSimulationView) {
        this.callbacks.onReturnHome?.();
      }
      this.shareExportPopover?.classList.add('hidden');
      this.menuPopover?.classList.add('hidden');
      requestAnimationFrame(() => {
        if (!targetId || targetId === 'home-gallery-view') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          const el = document.getElementById(targetId);
          el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    };

    document.querySelectorAll('[data-scroll-target]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.dataset.scrollTarget;
        scrollToHomeSection(targetId);
      });
    });

    // Highlight active section tab in header on scroll (bottom-to-top priority)
    const sectionOrder = [
      { btnId: 'btn-nav-credits', secId: 'section-credits' },
      { btnId: 'btn-nav-contribute', secId: 'section-contribute' },
      { btnId: 'btn-nav-about', secId: 'section-about' },
      { btnId: 'btn-nav-upcoming', secId: 'section-upcoming' },
    ];
    window.addEventListener(
      'scroll',
      () => {
        if (this.inSimulationView) return;
        const headerBottom = 56;
        let activeBtnId = 'btn-nav-simulations';
        for (const item of sectionOrder) {
          const sec = document.getElementById(item.secId);
          if (sec && sec.getBoundingClientRect().top - headerBottom <= 140) {
            activeBtnId = item.btnId;
            break;
          }
        }
        document.querySelectorAll('#header-home-nav .nav-editorial-link').forEach((link) => {
          const active = link.id === activeBtnId;
          link.classList.toggle('active', active);
          link.classList.toggle('text-[#e8eaf0]', active);
          link.classList.toggle('text-[#8892a4]', !active);
        });
      },
      { passive: true },
    );

    this.toggleRightBtn?.addEventListener('click', () => {
      this._toggleInspector();
    });
    this.mobileSheetHideBtn?.addEventListener('click', () => {
      this.rightInspector?.classList.add('collapsed');
      this._syncInspectorToggleUi();
    });
    this.mobileShowControlsBtn?.addEventListener('click', () => {
      this.rightInspector?.classList.remove('collapsed');
      this._syncInspectorToggleUi();
    });
    this.mobileSheetToggleBtn?.addEventListener('click', () => {
      if (!this.rightInspector) return;
      if (this.rightInspector.classList.contains('collapsed')) {
        this.rightInspector.classList.remove('collapsed');
      } else {
        this.rightInspector.classList.toggle('mobile-expanded');
      }
      this._syncInspectorToggleUi();
    });
    this.popoverPresentBtn?.addEventListener('click', () => {
      this.shareExportPopover?.classList.add('hidden');
      this.setPresentationMode(!this.presentationMode);
    });

    this.homeSearchInput?.addEventListener('input', () => {
      this.renderHomeGallery();
    });

    // Menu bar simulation picker popover & prev/next navigation
    this.menuPickerBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.shareExportPopover?.classList.add('hidden');
      const willOpen = this.menuPopover.classList.contains('hidden');
      if (willOpen) this.renderMenuPopover();
      this.menuPopover.classList.toggle('hidden', !willOpen);
    });

    document.addEventListener('click', (e) => {
      if (this.menuPopover && !this.menuPopover.classList.contains('hidden')) {
        if (!this.menuPopover.contains(e.target) && !this.menuPickerBtn?.contains(e.target)) {
          this.menuPopover.classList.add('hidden');
        }
      }
      if (this.shareExportPopover && !this.shareExportPopover.classList.contains('hidden')) {
        if (!this.shareExportPopover.contains(e.target) && !this.headerShareBtn?.contains(e.target)) {
          this.shareExportPopover.classList.add('hidden');
        }
      }
    });

    this.prevSimBtn?.addEventListener('click', () => this._stepModule(-1));
    this.nextSimBtn?.addEventListener('click', () => this._stepModule(1));

    this.recordBtn?.addEventListener('click', () => {
      const maxSec = parseInt(this.recordDurationSelect?.value || '0', 10) || 0;
      this.callbacks.onRecordToggle?.(maxSec);
    });
    this.snapshotBtn?.addEventListener('click', () => {
      this.callbacks.onSnapshot?.();
    });

    this.clipsVaultBtn?.addEventListener('click', () => {
      this.openClipsVault('media');
    });
    this.libTabMediaBtn?.addEventListener('click', () => this.setLibraryTab('media'));
    this.libTabNotebookBtn?.addEventListener('click', () => this.setLibraryTab('notebook'));
    this.closeClipsBtn?.addEventListener('click', () => {
      this.clipsModal?.classList.add('hidden');
    });
    this.clipsModal?.addEventListener('click', (e) => {
      if (e.target === this.clipsModal) {
        this.clipsModal.classList.add('hidden');
      }
    });

    this.headerShareBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.menuPopover?.classList.add('hidden');
      this.shareExportPopover?.classList.toggle('hidden');
    });
    this.popoverCopyLinkBtn?.addEventListener('click', () => {
      this._copySetupLink();
      this.shareExportPopover?.classList.add('hidden');
    });
    this.popoverCopyEmbedBtn?.addEventListener('click', () => {
      this._copyEmbedCode();
      this.shareExportPopover?.classList.add('hidden');
    });
    this.popoverSavePngBtn?.addEventListener('click', () => {
      this.shareExportPopover?.classList.add('hidden');
      this.callbacks.onSnapshot?.();
    });
    this.popoverRec5sBtn?.addEventListener('click', () => {
      this.shareExportPopover?.classList.add('hidden');
      this.callbacks.onRecord5sLoop?.();
    });
    this.popoverNbForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!this.activeModule) return;
      const url = buildSetupUrl(this.activeModule.id, this.activeParams, this.activeModule);
      labNotebookStore.add({
        simId: this.activeModule.id,
        simTitle: this.activeModule.title,
        category: this.activeModule.category,
        note: this.popoverNbInput?.value || '',
        params: this.activeParams,
        url,
      });
      if (this.popoverNbInput) this.popoverNbInput.value = '';
      this._syncLibraryCountBadge();
      this.shareExportPopover?.classList.add('hidden');
      this.showToast('Saved setup & note to Library → Lab Notebook!');
    });
    this.presentationBtn?.addEventListener('click', () => this.setPresentationMode(!this.presentationMode));
    this.exitPresentationBtn?.addEventListener('click', () => this.setPresentationMode(false));
    document.addEventListener('fullscreenchange', () => {
      if (!document.fullscreenElement && this.presentationMode) {
        this.setPresentationMode(false, true);
      }
    });

    this.upcomingRequestForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = this.upcomingRequestInput?.value?.trim();
      if (!val) return;
      upcomingBoardStore.addRequest(val);
      if (this.upcomingRequestInput) this.upcomingRequestInput.value = '';
      this.renderUpcomingBoard();
    });

    this.homeContactBtn?.addEventListener('click', () => scrollToHomeSection('about-author-contact'));
    this.copyEmailBtn?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText('pratik.stem.21@gmail.com');
        this.copyEmailBtn.textContent = 'Copied!';
        setTimeout(() => {
          this.copyEmailBtn.textContent = 'Copy';
        }, 1800);
      } catch {
        this.copyEmailBtn.textContent = 'pratik.stem.21@gmail.com';
      }
    });

    // Inspector tabs
    document.querySelectorAll('.inspector-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.setActiveTab(btn.dataset.tab);
      });
    });

    // Playback bar
    this.playPauseBtn?.addEventListener('click', () => this.callbacks.onPlayPause());
    this.stepBtn?.addEventListener('click', () => this.callbacks.onStep());
    this.resetBtn?.addEventListener('click', () => this.callbacks.onReset());
    this.perturbBtn?.addEventListener('click', () => this.callbacks.onPerturb?.());

    const toggleMathOverlays = () => {
      this.mathOverlaysEnabled = !this.mathOverlaysEnabled;
      this.mathOverlaysBtn?.classList.toggle('bg-[#4f7ef7]/20', this.mathOverlaysEnabled);
      this.mathOverlaysBtn?.classList.toggle('border-[#4f7ef7]/45', this.mathOverlaysEnabled);
      this.mathOverlaysBtn?.classList.toggle('text-white', this.mathOverlaysEnabled);
      this.mathOverlaysBtn?.classList.toggle('bg-transparent', !this.mathOverlaysEnabled);
      this.mathOverlaysBtn?.classList.toggle('border-white/10', !this.mathOverlaysEnabled);
      this.mathOverlaysBtn?.classList.toggle('text-zinc-500', !this.mathOverlaysEnabled);
      this.callbacks.onMathOverlaysToggle?.(this.mathOverlaysEnabled);
    };
    this.mathOverlaysBtn?.addEventListener('click', toggleMathOverlays);

    const fadeOrbitHint = () => {
      if (this.orbitHintEl) {
        this.orbitHintEl.classList.add('opacity-0');
      }
    };
    this.webglCanvasEl?.addEventListener('pointerdown', fadeOrbitHint, { once: true, passive: true });
    this.webglCanvasEl?.addEventListener('wheel', fadeOrbitHint, { once: true, passive: true });

    this.timeScaleSlider?.addEventListener('input', () => {
      const val = parseFloat(this.timeScaleSlider.value);
      this.timeScaleLabel.textContent = `${val.toFixed(1)}×`;
      this.callbacks.onTimeScale(val);
    });

    document.querySelectorAll('.cam-preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.callbacks.onCameraPreset(btn.dataset.cam);
      });
    });

    let autoOrbit = false;
    const toggleAutoOrbit = () => {
      autoOrbit = !autoOrbit;
      this.autoOrbitBtn?.classList.toggle('bg-white/15', autoOrbit);
      this.autoOrbitBtn?.classList.toggle('text-white', autoOrbit);
      this.autoOrbitBtn?.classList.toggle('border-white/25', autoOrbit);
      this.callbacks.onAutoOrbit(autoOrbit);
    };
    this.autoOrbitBtn?.addEventListener('click', toggleAutoOrbit);

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

      if (e.key === 'Escape') {
        if (this.presentationMode) {
          this.setPresentationMode(false);
          return;
        }
        if (this.clipsModal && !this.clipsModal.classList.contains('hidden')) {
          this.clipsModal.classList.add('hidden');
          return;
        }
        if (this.shareExportPopover && !this.shareExportPopover.classList.contains('hidden')) {
          this.shareExportPopover.classList.add('hidden');
          return;
        }
        if (this.menuPopover && !this.menuPopover.classList.contains('hidden')) {
          this.menuPopover.classList.add('hidden');
          return;
        }
        if (this.inSimulationView) {
          this.callbacks.onReturnHome?.();
          return;
        }
      }

      if (!this.inSimulationView) return;

      if (e.code === 'Space') {
        e.preventDefault();
        this.callbacks.onPlayPause();
      } else if (e.key === 'r' || e.key === 'R') {
        this.callbacks.onReset();
      } else if (e.key === 'n' || e.key === 'N') {
        this.callbacks.onPerturb?.();
      } else if (e.key === 'm' || e.key === 'M') {
        toggleMathOverlays();
      } else if (e.key === '1') {
        this.callbacks.onCameraPreset?.('iso');
      } else if (e.key === '2') {
        this.callbacks.onCameraPreset?.('top');
      } else if (e.key === '3') {
        this.callbacks.onCameraPreset?.('front');
      } else if (e.key === '4') {
        this.callbacks.onCameraPreset?.('side');
      } else if (e.key === '5') {
        toggleAutoOrbit();
      } else if (e.key === ']') {
        this._toggleInspector();
      } else if (e.key === 'v' || e.key === 'V') {
        const maxSec = parseInt(this.recordDurationSelect?.value || '0', 10) || 0;
        this.callbacks.onRecordToggle?.(maxSec);
      } else if (e.key === 'p' || e.key === 'P') {
        this.callbacks.onSnapshot?.();
      }
    });

    window.addEventListener('load', () => {
      if (this.activeModule) this.renderTheory(this.activeModule);
    });
  }

  showHomeGallery() {
    this.inSimulationView = false;
    document.body.classList.remove('sim-mode');
    webglThumbnailStudio.setPaused(false);
    this.homeView?.classList.remove('hidden');
    this.simView?.classList.add('hidden');
    this.headerHomeNav?.classList.remove('hidden');
    this.headerHomeIcons?.classList.remove('hidden');
    this.headerSimNav?.classList.add('hidden');
    this.headerSimTools?.classList.add('hidden');
    this.toggleRightBtn?.classList.add('hidden');
    this.menuPopover?.classList.add('hidden');
    this.shareExportPopover?.classList.add('hidden');
    this.mobileShowControlsBtn?.classList.remove('is-visible');
    this.renderHomeGallery();
  }

  _toggleInspector() {
    if (!this.rightInspector) return;
    this.rightInspector.classList.toggle('collapsed');
    this._syncInspectorToggleUi();
  }

  _syncInspectorToggleUi() {
    const collapsed = Boolean(this.rightInspector?.classList.contains('collapsed'));
    const expanded = Boolean(this.rightInspector?.classList.contains('mobile-expanded'));
    if (this.fullViewLabel) {
      this.fullViewLabel.textContent = collapsed ? 'Controls' : 'Full View';
    }
    this.iconFullViewExpand?.classList.toggle('hidden', collapsed);
    this.iconFullViewPanel?.classList.toggle('hidden', !collapsed);
    this.toggleRightBtn?.setAttribute('aria-pressed', String(collapsed));
    this.toggleRightBtn?.classList.toggle('border-[#38bdf8]/45', collapsed);
    this.mobileShowControlsBtn?.classList.toggle('is-visible', this.inSimulationView && collapsed);
    if (this.mobileSheetSizeLabel) {
      this.mobileSheetSizeLabel.textContent = expanded ? 'Half' : 'Expand';
    }
    window.requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
  }

  showSimulationView() {
    this.inSimulationView = true;
    document.body.classList.add('sim-mode');
    window.scrollTo(0, 0);
    webglThumbnailStudio.setPaused(true);
    this.homeView?.classList.add('hidden');
    this.simView?.classList.remove('hidden');
    this.headerHomeNav?.classList.add('hidden');
    this.headerHomeIcons?.classList.add('hidden');
    this.headerSimNav?.classList.remove('hidden');
    this.headerSimTools?.classList.remove('hidden');
    this.toggleRightBtn?.classList.remove('hidden');
    this.menuPopover?.classList.add('hidden');
    this.shareExportPopover?.classList.add('hidden');
    this.rightInspector?.classList.remove('mobile-expanded');
    this._syncInspectorToggleUi();
  }

  renderHomeGallery() {
    if (!this.homeGallerySections || !this.homeCategoryPills) return;
    const query = this.homeSearchInput?.value || '';
    const qNorm = query.trim().toLowerCase().replace(/\bjee mains\b/g, 'jee main');
    const groups = this.registry.getGrouped(qNorm ? '' : query);
    const totalCount = this.registry.getAll().length;

    // Render Category Filter Pills (Tellurion pill rhythm)
    const pillCategories = ['All', ...PHYSICS_CATEGORIES];
    this.homeCategoryPills.innerHTML = '';
    for (const cat of pillCategories) {
      const isSelected = this.selectedGalleryCategory === cat;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `px-3 py-1 rounded-full text-[13px] border transition-colors ${
        isSelected
          ? 'bg-[#4f7ef7]/25 border-[#4f7ef7] text-white font-medium'
          : 'bg-white/[0.04] text-[#b4bccb] border-white/[0.16] hover:bg-white/[0.08] hover:border-white/[0.3] hover:text-white'
      }`;
      btn.textContent = cat;
      btn.addEventListener('click', () => {
        this.selectedGalleryCategory = cat;
        this.renderHomeGallery();
      });
      this.homeCategoryPills.appendChild(btn);
    }

    // Render Difficulty Filter Pills (Intro / Undergrad / Grad)
    if (this.homeDifficultyPills) {
      this.homeDifficultyPills.innerHTML = '<span class="text-[11px] font-mono text-[#6b7fa3] mr-1">Level:</span>';
      for (const lvl of DIFFICULTY_LEVELS) {
        const isSelected = this.selectedDifficulty === lvl;
        const styleSpec = DIFFICULTY_STYLES[lvl];
        const activeClasses = styleSpec
          ? styleSpec.pillActive
          : 'bg-[#4f7ef7]/25 border-[#4f7ef7] text-white font-medium';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `px-2.5 py-0.5 rounded-full text-[12px] font-mono border transition-colors ${
          isSelected
            ? activeClasses
            : 'bg-white/[0.04] text-[#b4bccb] border-white/[0.16] hover:bg-white/[0.08] hover:border-white/[0.3] hover:text-white'
        }`;
        btn.textContent = lvl;
        btn.addEventListener('click', () => {
          this.selectedDifficulty = lvl;
          this.renderHomeGallery();
        });
        this.homeDifficultyPills.appendChild(btn);
      }
    }

    // Render Categorized Thumbnail Sections
    if (this._thumbObserver) {
      this._thumbObserver.disconnect();
      this._thumbObserver = null;
    }
    this.homeGallerySections.innerHTML = '';
    let renderedCards = 0;
    const thumbQueue = [];
    const lazyThumbTargets = [];

    for (const group of groups) {
      if (this.selectedGalleryCategory !== 'All' && group.category !== this.selectedGalleryCategory) {
        continue;
      }

      const filteredItems = group.items.filter((m) => {
        const meta = CARD_METADATA[m.id];
        if (!matchesLevelFilter(meta, this.selectedDifficulty)) return false;
        if (!qNorm) return true;
        const haystack = [
          m.title,
          m.category,
          m.description,
          m.physicalIntuition,
          meta?.level || '',
          meta?.badgeLabel || '',
          ...(meta?.levels || []),
          ...(m.tags || []),
          ...(m.equations || []).map((e) => e.name),
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(qNorm);
      });

      if (filteredItems.length === 0) continue;

      const accentColor = CATEGORY_ACCENTS[group.category] || '#4f7ef7';

      const section = document.createElement('div');
      section.className = 'space-y-4';

      const heading = document.createElement('div');
      heading.className = 'flex items-baseline justify-between border-b border-white/[0.06] pb-2';
      heading.innerHTML = `
        <h2 class="text-base sm:text-lg font-semibold tracking-[-0.015em] text-[#e8eaf0]">${escapeHtml(group.category)}</h2>
        <span class="text-xs font-mono text-[#6b7fa3] tabular-nums">${filteredItems.length} ${filteredItems.length === 1 ? 'simulation' : 'simulations'}</span>
      `;
      section.appendChild(heading);

      const grid = document.createElement('div');
      grid.className = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5';

      for (const mod of filteredItems) {
        renderedCards++;
        const meta = CARD_METADATA[mod.id] || {};
        const hookText = meta.hook || mod.description;
        const level = meta.level || 'Undergrad';
        const levelBadgeText = getCardBadgeText(meta);
        const levelBadgeCls = DIFFICULTY_STYLES[level]?.badge || 'text-[#93c5fd] bg-white/[0.05] border-white/[0.1]';

        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'sim-card preanim group text-left flex flex-col focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4f7ef7]';
        card.style.setProperty('--tagc', accentColor);
        card.style.transitionDelay = `${Math.min(renderedCards - 1, 8) * 35}ms`;

        // 16:9 Real 3D WebGL Thumbnail Box (with instant 2D canvas placeholder & live hover loop)
        const thumbWrap = document.createElement('div');
        thumbWrap.className = 'sim-thumb-scrim relative w-full aspect-[16/9] bg-[#05070c] overflow-hidden';

        const thumbCanvas = document.createElement('canvas');
        thumbCanvas.className = 'w-full h-full block transition-transform duration-300 group-hover:scale-[1.04]';
        // Draw above-the-fold posters immediately; defer off-screen 2D canvas drawing
        // until cards approach the viewport so initial load stays ultra-snappy.
        if (renderedCards <= 9 || !('IntersectionObserver' in window)) {
          renderSimulationThumbnail(thumbCanvas, mod.id);
        } else {
          thumbCanvas.dataset.simId = mod.id;
          lazyThumbTargets.push(thumbCanvas);
        }

        const thumbImg = document.createElement('img');
        thumbImg.alt = mod.title;
        thumbImg.className = 'absolute inset-0 w-full h-full object-cover opacity-0 transition-all duration-300 group-hover:scale-[1.04]';
        thumbQueue.push({ mod, img: thumbImg });

        const livePill = document.createElement('span');
        livePill.className =
          'absolute top-2 left-2.5 z-[2] inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/85 text-[9px] font-mono uppercase tracking-wider text-emerald-300 opacity-0 group-hover:opacity-100 transition-opacity duration-200';
        livePill.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span><span>Live</span>';

        const badge = document.createElement('span');
        badge.className =
          'absolute top-2 right-2 z-[2] px-1.5 py-0.5 rounded bg-[#07090f]/90 text-[10px] font-mono text-[#8892a4]';
        badge.textContent = mod.integratorLabel;

        thumbWrap.append(thumbCanvas, thumbImg, livePill, badge);

        const body = document.createElement('div');
        body.className = 'p-4 flex-1 flex flex-col justify-between gap-2.5';
        body.innerHTML = `
          <div class="space-y-1.5">
            <h3 class="text-[16px] font-semibold tracking-[-0.015em] text-[#e8eaf0] group-hover:text-white transition-colors leading-snug">
              ${escapeHtml(mod.title)}
            </h3>
            <p class="text-[13px] text-[#9aa5b8] leading-snug">
              ${escapeHtml(hookText)}
            </p>
          </div>
          <div class="flex items-center justify-between gap-2 pt-0.5">
            <span class="text-[11px] font-mono px-2 py-0.5 rounded bg-white/[0.04] text-[#6b7fa3] truncate">${escapeHtml(mod.category)}</span>
            <span class="text-[10px] font-mono px-2 py-0.5 rounded border shrink-0 ${levelBadgeCls}">${escapeHtml(levelBadgeText)}</span>
          </div>
        `;

        card.append(thumbWrap, body);
        card.addEventListener('mouseenter', () => {
          webglThumbnailStudio.startHoverPreview(mod, thumbCanvas, thumbImg);
        });
        card.addEventListener('mouseleave', () => {
          webglThumbnailStudio.stopHoverPreview();
        });
        card.addEventListener('click', () => {
          webglThumbnailStudio.setPaused(true);
          this.callbacks.onSelectModule(mod.id);
        });
        grid.appendChild(card);
      }

      section.appendChild(grid);
      this.homeGallerySections.appendChild(section);
    }

    if (this.homeCatalogCount) {
      this.homeCatalogCount.textContent =
        renderedCards === totalCount
          ? `${totalCount} simulations`
          : `Showing ${renderedCards} of ${totalCount}`;
    }

    if (renderedCards === 0) {
      const empty = document.createElement('div');
      empty.className = 'py-16 text-center text-sm text-[#8892a4] border border-dashed border-white/[0.08] rounded-lg';
      empty.textContent = `No simulations matching "${query}".`;
      this.homeGallerySections.appendChild(empty);
    }

    if (lazyThumbTargets.length > 0 && 'IntersectionObserver' in window) {
      this._thumbObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const c = entry.target;
            const sid = c.dataset.simId;
            if (sid) {
              delete c.dataset.simId;
              renderSimulationThumbnail(c, sid);
            }
            this._thumbObserver?.unobserve(c);
          }
        },
        { root: null, rootMargin: '400px 0px', threshold: 0.01 },
      );
      for (const c of lazyThumbTargets) {
        this._thumbObserver.observe(c);
      }
    }

    webglThumbnailStudio.enqueue(thumbQueue);
    this._observeGalleryReveals();
  }

  _observeGalleryReveals() {
    const cards = this.homeGallerySections?.querySelectorAll('.sim-card.preanim') || [];
    const sections = document.querySelectorAll('.reveal-section:not(.inview)');

    if (!('IntersectionObserver' in window)) {
      cards.forEach((c) => {
        c.classList.remove('preanim');
        c.classList.add('inview');
      });
      sections.forEach((s) => s.classList.add('inview'));
      return;
    }

    if (this._revealObserver) {
      this._revealObserver.disconnect();
    }

    this._revealObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target;
          el.classList.remove('preanim');
          el.classList.add('inview');
          this._revealObserver.unobserve(el);
        }
      },
      { root: null, rootMargin: '40px 0px', threshold: 0.04 },
    );

    cards.forEach((c) => this._revealObserver.observe(c));
    sections.forEach((s) => this._revealObserver.observe(s));
  }

  setActiveTab(tabName) {
    this.activeTab = tabName;
    document.querySelectorAll('.inspector-tab-btn').forEach((btn) => {
      const active = btn.dataset.tab === tabName;
      btn.classList.toggle('bg-white/[0.08]', active);
      btn.classList.toggle('text-white', active);
      btn.classList.toggle('border-white/10', active);
      btn.classList.toggle('text-zinc-500', !active);
      btn.classList.toggle('border-transparent', !active);
    });

    this.controlsPanel.classList.toggle('hidden', tabName !== 'controls');
    this.theoryPanel.classList.toggle('hidden', tabName !== 'theory');
    this.telemetryPanel.classList.toggle('hidden', tabName !== 'telemetry');

    if (tabName === 'telemetry' && this.activeModule) {
      this.updateTelemetry(this.activeModule.getTelemetry(), true);
    }
  }

  setPlayingState(isPlaying) {
    this.playPauseLabel.textContent = isPlaying ? 'Pause' : 'Play';
    this.iconPause.classList.toggle('hidden', !isPlaying);
    this.iconPlay.classList.toggle('hidden', isPlaying);
    this.statusDot?.classList.toggle('bg-emerald-400', isPlaying);
    this.statusDot?.classList.toggle('animate-pulse', isPlaying);
    this.statusDot?.classList.toggle('bg-amber-400', !isPlaying);
  }

  setRecordingState({ isRecording, elapsedSec = 0 }) {
    if (!this.recordBtn || !this.recordLabel || !this.recordDot) return;
    if (isRecording) {
      const mins = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
      const secs = (elapsedSec % 60).toFixed(1).padStart(4, '0');
      this.recordLabel.textContent = `Stop ${mins}:${secs}`;
      this.recordBtn.classList.add('bg-rose-500/20', 'text-rose-200');
      this.recordDot.classList.add('animate-ping');
    } else {
      this.recordLabel.textContent = 'Rec';
      this.recordBtn.classList.remove('bg-rose-500/20', 'text-rose-200');
      this.recordDot.classList.remove('animate-ping');
    }
  }

  showToast(message, isError = false) {
    if (!this.toastEl) return;
    this.toastEl.textContent = message;
    this.toastEl.classList.remove('hidden', 'border-rose-500/50', 'text-rose-300', 'border-white/15', 'text-zinc-200');
    if (isError) {
      this.toastEl.classList.add('border-rose-500/50', 'text-rose-300');
    } else {
      this.toastEl.classList.add('border-white/15', 'text-zinc-200');
    }
    if (this._toastTimer) clearTimeout(this._toastTimer);
    this._toastTimer = window.setTimeout(() => {
      this.toastEl.classList.add('hidden');
    }, 4500);
  }

  _syncLibraryCountBadge() {
    if (!this.clipsCountBadge) return;
    const total = this._vaultItems.length + labNotebookStore.getAll().length;
    this.clipsCountBadge.textContent = `${total}`;
  }

  setLibraryTab(tab) {
    this.libraryActiveTab = tab === 'notebook' ? 'notebook' : 'media';
    const isMedia = this.libraryActiveTab === 'media';
    this.clipsModalBody?.classList.toggle('hidden', !isMedia);
    this.libraryNotebookBody?.classList.toggle('hidden', isMedia);

    this.libTabMediaBtn?.classList.toggle('bg-white/[0.1]', isMedia);
    this.libTabMediaBtn?.classList.toggle('text-white', isMedia);
    this.libTabMediaBtn?.classList.toggle('text-zinc-400', !isMedia);

    this.libTabNotebookBtn?.classList.toggle('bg-white/[0.1]', !isMedia);
    this.libTabNotebookBtn?.classList.toggle('text-white', !isMedia);
    this.libTabNotebookBtn?.classList.toggle('text-zinc-400', isMedia);

    if (!isMedia) {
      this.renderLabNotebook();
    }
  }

  openClipsVault(tab = 'media') {
    if (!this.clipsModal) return;
    this.clipsModal.classList.remove('hidden');
    this.setLibraryTab(tab);
    this.callbacks.onOpenClipsVault?.();
    this.renderClipsVault(this._vaultItems);
    this.renderLabNotebook();
  }

  renderClipsVault(items = []) {
    this._vaultItems = Array.isArray(items) ? items : [];
    this._syncLibraryCountBadge();
    if (!this.clipsModalBody) return;

    this.clipsModalBody.innerHTML = '';

    if (this._vaultItems.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'py-12 px-4 text-center space-y-2 border border-dashed border-white/[0.08] rounded-xl';
      empty.innerHTML = `
        <div class="text-sm font-medium text-zinc-300">No saved clips or snapshots yet</div>
        <p class="text-xs text-zinc-500 max-w-md mx-auto">
          Open any simulation, click <span class="text-zinc-200 font-medium">Rec Clip</span> (or press <code class="font-mono text-sky-400">V</code>) for an MP4 clip, or click the camera icon (<code class="font-mono text-sky-400">P</code>) for a PNG snapshot. Every capture is saved both here and on your Desktop.
        </p>
      `;
      this.clipsModalBody.appendChild(empty);
      return;
    }

    const grid = document.createElement('div');
    grid.className = 'grid grid-cols-1 md:grid-cols-2 gap-3';

    for (const item of this._vaultItems) {
      const card = document.createElement('div');
      card.className = 'rounded-lg bg-black border border-white/[0.09] overflow-hidden flex flex-col';

      const safeUrl = sanitizeMediaUrl(item.url);
      if (item.kind === 'video') {
        const video = document.createElement('video');
        if (safeUrl) video.src = safeUrl;
        video.controls = true;
        video.preload = 'metadata';
        video.playsInline = true;
        video.className = 'w-full aspect-video bg-black object-contain border-b border-white/[0.06]';
        card.appendChild(video);
      } else {
        const img = document.createElement('img');
        if (safeUrl) img.src = safeUrl;
        img.alt = item.filename;
        img.className = 'w-full aspect-video bg-black object-contain border-b border-white/[0.06]';
        card.appendChild(img);
      }

      const meta = document.createElement('div');
      meta.className = 'p-2.5 space-y-2';

      const sizeStr =
        item.sizeBytes >= 1024 * 1024
          ? `${(item.sizeBytes / (1024 * 1024)).toFixed(2)} MB`
          : `${Math.max(1, Math.round(item.sizeBytes / 1024))} KB`;
      const dateStr = item.createdAt ? new Date(item.createdAt * 1000).toLocaleTimeString() : '';

      meta.innerHTML = `
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-mono text-zinc-200 truncate" title="${escapeHtml(item.filename)}">${escapeHtml(item.filename)}</span>
          <span class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.06] text-sky-400 uppercase shrink-0">${escapeHtml(item.ext || (item.kind === 'video' ? 'mp4' : 'png'))}</span>
        </div>
        <div class="flex items-center justify-between text-[10px] font-mono text-zinc-500">
          <span>${sizeStr}${dateStr ? ' · ' + dateStr : ''}</span>
          <span class="${item.onDesktop ? 'text-emerald-400' : 'text-zinc-500'}">${item.onDesktop ? '● Desktop + Web' : 'Web Session'}</span>
        </div>
      `;

      const actions = document.createElement('div');
      actions.className = 'flex items-center gap-1.5 pt-1';

      const dl = document.createElement('a');
      if (safeUrl) dl.href = safeUrl;
      dl.download = item.filename;
      dl.className = 'flex-1 text-center py-1 px-2 rounded bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] text-[11px] font-medium text-zinc-200 transition-colors';
      dl.textContent = 'Download';

      const del = document.createElement('button');
      del.className = 'py-1 px-2.5 rounded border border-rose-500/30 hover:bg-rose-500/15 text-[11px] font-medium text-rose-400 transition-colors';
      del.textContent = 'Remove';
      del.addEventListener('click', () => {
        this.callbacks.onDeleteClip?.(item.filename);
      });

      actions.append(dl, del);
      meta.appendChild(actions);
      card.appendChild(meta);
      grid.appendChild(card);
    }

    this.clipsModalBody.appendChild(grid);
  }

  renderLabNotebook() {
    if (!this.libraryNotebookBody) return;
    const entries = labNotebookStore.getAll();
    this._syncLibraryCountBadge();
    this.libraryNotebookBody.innerHTML = '';

    if (entries.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'py-12 px-4 text-center space-y-2 border border-dashed border-white/[0.08] rounded-xl';
      empty.innerHTML = `
        <div class="text-sm font-medium text-zinc-300">Your Lab Notebook is empty</div>
        <p class="text-xs text-zinc-500 max-w-md mx-auto">
          Open any simulation, tune the parameters, add a short observation note in <span class="text-zinc-200 font-medium">Share, Export &amp; Lab Notebook</span>, and save it here locally—no account needed.
        </p>
      `;
      this.libraryNotebookBody.appendChild(empty);
      return;
    }

    const list = document.createElement('div');
    list.className = 'space-y-2.5';

    for (const entry of entries) {
      const card = document.createElement('div');
      card.className = 'p-3.5 rounded-lg bg-black border border-white/[0.09] flex flex-col sm:flex-row sm:items-center justify-between gap-3';

      const info = document.createElement('div');
      info.className = 'min-w-0 space-y-1';
      const dateStr = entry.createdAt ? new Date(entry.createdAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
      const paramPreview = Object.entries(entry.params || {})
        .slice(0, 4)
        .map(([k, v]) => `${k}=${v}`)
        .join(' · ');

      info.innerHTML = `
        <div class="flex flex-wrap items-center gap-2">
          <span class="text-xs sm:text-sm font-semibold text-white truncate">${escapeHtml(entry.simTitle || entry.simId)}</span>
          <span class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.05] text-[#6b7fa3]">${escapeHtml(entry.category || '')}</span>
          ${dateStr ? `<span class="text-[10px] font-mono text-zinc-500">${escapeHtml(dateStr)}</span>` : ''}
        </div>
        ${entry.note ? `<p class="text-xs text-zinc-300 leading-relaxed">${escapeHtml(entry.note)}</p>` : ''}
        <div class="text-[10.5px] font-mono text-zinc-500 truncate">${escapeHtml(paramPreview)}</div>
      `;

      const actions = document.createElement('div');
      actions.className = 'flex items-center gap-1.5 shrink-0';

      const openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.className = 'px-2.5 py-1 rounded bg-[#4f7ef7]/85 hover:bg-[#4f7ef7] text-[11px] font-medium text-white transition-colors';
      openBtn.textContent = 'Open Setup';
      openBtn.addEventListener('click', () => {
        this.clipsModal?.classList.add('hidden');
        this.callbacks.onLoadNotebookEntry?.(entry);
      });

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'px-2.5 py-1 rounded bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] text-[11px] font-medium text-zinc-200 transition-colors';
      copyBtn.textContent = 'Copy Link';
      copyBtn.addEventListener('click', async () => {
        const safeCopyUrl = isSafeCopyUrl(entry.url) ? entry.url : window.location.href;
        try {
          await navigator.clipboard.writeText(safeCopyUrl);
          copyBtn.textContent = 'Copied!';
          setTimeout(() => { copyBtn.textContent = 'Copy Link'; }, 1400);
        } catch {
          this.showToast(safeCopyUrl);
        }
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'px-2 py-1 rounded border border-rose-500/30 hover:bg-rose-500/15 text-[11px] font-medium text-rose-400 transition-colors';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', () => {
        labNotebookStore.remove(entry.id);
        this.renderLabNotebook();
      });

      actions.append(openBtn, copyBtn, delBtn);
      card.append(info, actions);
      list.appendChild(card);
    }

    this.libraryNotebookBody.appendChild(list);
  }

  renderUpcomingBoard() {
    if (!this.upcomingBoardList) return;
    const items = upcomingBoardStore.getItems();
    this.upcomingBoardList.innerHTML = '';

    for (const item of items) {
      const card = document.createElement('div');
      card.className =
        'p-3.5 rounded-lg bg-[#090b10] border border-white/[0.08] hover:border-white/[0.16] transition-colors flex items-start justify-between gap-3';

      const left = document.createElement('div');
      left.className = 'min-w-0 space-y-1';
      left.innerHTML = `
        <span class="inline-block text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.04] text-[#6b7fa3]">${escapeHtml(item.category || 'Planned')}</span>
        <h3 class="text-sm font-semibold text-[#e8eaf0] leading-snug">${escapeHtml(item.title)}</h3>
        <p class="text-xs text-[#8892a4] leading-relaxed">${escapeHtml(item.summary || '')}</p>
      `;

      const voteBtn = document.createElement('button');
      voteBtn.type = 'button';
      voteBtn.className = `shrink-0 flex flex-col items-center justify-center min-w-[46px] px-2 py-1.5 rounded-md border text-xs font-mono transition-colors ${
        item.voted
          ? 'bg-[#4f7ef7]/25 border-[#4f7ef7] text-white'
          : 'bg-black/60 border-white/[0.1] text-[#8892a4] hover:border-white/25 hover:text-white'
      }`;
      voteBtn.innerHTML = `<span class="text-[10px] leading-none">▲</span><span class="tabular-nums mt-0.5">${item.votes || 0}</span>`;
      voteBtn.addEventListener('click', () => {
        upcomingBoardStore.toggleVote(item.id);
        this.renderUpcomingBoard();
      });

      card.append(left, voteBtn);
      this.upcomingBoardList.appendChild(card);
    }
  }

  async _copySetupLink() {
    if (!this.activeModule) return;
    const url = buildSetupUrl(this.activeModule.id, this.activeParams, this.activeModule);
    try {
      await navigator.clipboard.writeText(url);
      this.showToast('Shareable setup link copied!');
    } catch {
      this.showToast(url);
    }
  }

  async _copyEmbedCode() {
    if (!this.activeModule) return;
    const url = buildSetupUrl(this.activeModule.id, this.activeParams, this.activeModule, { embed: true });
    const iframe = `<iframe src="${escapeHtml(url)}" width="100%" height="560" style="border:0;border-radius:12px;" sandbox="allow-scripts allow-same-origin allow-downloads" allowfullscreen loading="lazy"></iframe>`;
    try {
      await navigator.clipboard.writeText(iframe);
      this.showToast('Embed <iframe> code copied!');
    } catch {
      this.showToast('Embed URL ready (?embed=1).');
    }
  }

  setEmbedMode(enabled) {
    const on = Boolean(enabled);
    this.topHeader?.classList.toggle('hidden', on);
    if (on) {
      this.rightInspector?.classList.add('collapsed');
      this._syncInspectorToggleUi();
    }
  }

  setPresentationMode(enabled, fromFullscreenEvent = false) {
    this.presentationMode = Boolean(enabled);
    const on = this.presentationMode;

    this.topHeader?.classList.toggle('hidden', on);
    this.rightInspector?.classList.toggle('collapsed', on);
    this.presentationOverlay?.classList.toggle('hidden', !on);
    this._syncInspectorToggleUi();
    if (on) {
      this.mobileShowControlsBtn?.classList.remove('is-visible');
    }

    if (on && this.activeModule) {
      if (this.presentationSimTitle) this.presentationSimTitle.textContent = this.activeModule.title;
      if (this.presentationEqMath) {
        this.presentationEqMath.innerHTML = '';
        const eq = this.activeModule.equations?.[0];
        if (eq?.latex) renderLatexInto(this.presentationEqMath, eq.latex, true);
      }
      if (!fromFullscreenEvent && document.documentElement.requestFullscreen && !document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    } else if (!on && !fromFullscreenEvent && document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  updateHeaderStats(fps, simTime) {
    if (this.headerFps) this.headerFps.textContent = `${Math.round(fps)} FPS`;
    if (this.headerSimTime) this.headerSimTime.textContent = `${simTime.toFixed(2)} s`;
  }

  _stepModule(delta) {
    const all = this.registry.getAll();
    if (!all.length) return;
    const idx = all.findIndex((m) => m.id === this.activeModule?.id);
    const nextIdx = idx < 0 ? 0 : (idx + delta + all.length) % all.length;
    this._openSimulationFromMenu(all[nextIdx].id);
  }

  _openSimulationFromMenu(id) {
    if (this.menuPopover) this.menuPopover.classList.add('hidden');
    this.callbacks.onSelectModule(id);
  }

  renderMenuPopover() {
    if (!this.menuPopover) return;
    const groups = this.registry.getGrouped('');
    this.menuPopover.innerHTML = '';

    const topRow = document.createElement('div');
    topRow.className = 'flex items-center justify-between pb-2 mb-2.5 border-b border-white/[0.08]';
    topRow.innerHTML = `
      <span class="text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-400">Select Simulation</span>
      <span class="text-[10px] font-mono text-zinc-500">${this.registry.getAll().length} Modules</span>
    `;
    this.menuPopover.appendChild(topRow);

    const grid = document.createElement('div');
    grid.className = 'grid grid-cols-1 sm:grid-cols-2 gap-3';

    for (const group of groups) {
      if (group.items.length === 0) continue;
      const col = document.createElement('div');
      col.className = 'space-y-1';

      const catTitle = document.createElement('div');
      catTitle.className = 'text-[10px] font-semibold uppercase tracking-[0.1em] text-zinc-500 px-1.5';
      catTitle.textContent = group.category;
      col.appendChild(catTitle);

      for (const mod of group.items) {
        const isActive = this.activeModule?.id === mod.id;
        const btn = document.createElement('button');
        btn.className = `w-full text-left px-2 py-1.5 rounded-md border transition-colors flex items-center justify-between gap-2 ${
          isActive
            ? 'bg-white/[0.1] border-white/25 text-white'
            : 'bg-black/60 border-white/[0.06] hover:border-white/20 hover:bg-white/[0.05] text-zinc-300'
        }`;
        const itemMeta = CARD_METADATA[mod.id];
        const shortLvl = getShortLevelText(itemMeta);
        btn.innerHTML = `
          <span class="text-xs font-medium truncate">${escapeHtml(mod.title)}</span>
          ${isActive ? '<span class="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0"></span>' : `<span class="text-[9.5px] font-mono text-zinc-500 shrink-0">${escapeHtml(shortLvl)}</span>`}
        `;
        btn.addEventListener('click', () => this._openSimulationFromMenu(mod.id));
        col.appendChild(btn);
      }

      grid.appendChild(col);
    }

    this.menuPopover.appendChild(grid);
  }

  bindModule(mod, params, opts = {}) {
    this.activeModule = mod;
    this.activeParams = params;

    this.showSimulationView();

    if (this.headerCategoryBadge) this.headerCategoryBadge.textContent = mod.category;
    if (this.headerSimTitle) this.headerSimTitle.textContent = mod.title;
    if (this.headerIntegrator) this.headerIntegrator.textContent = mod.integratorLabel || 'RK4';

    if (this.interactHintEl) {
      if (opts.allowSpatialClick && mod.interactionHint) {
        this.interactHintEl.textContent = mod.interactionHint;
        this.interactHintEl.classList.remove('hidden');
      } else {
        this.interactHintEl.classList.add('hidden');
      }
    }

    this.renderControls(mod, params);
    this.renderTheory(mod);
    this._telemetryCsvBuffer = [];
    this._lastCsvSimTime = -1;
    this._initTelemetryLayout(mod.getTelemetry());
  }

  renderControls(mod, params) {
    this.controlsPanel.innerHTML = '';
    this.paramBindings.clear();
    this.termChipsByParam.clear();
    this._challengeEls = null;
    this._presetBindings = [];
    this._presetCaptionEl = null;
    this._activeEqKey = null;

    // 1. Dynamic Live Equation Card (bound to current active mode/preset, wrapped LaTeX, clickable chips)
    this._liveEqCard = document.createElement('div');
    this._liveEqCard.className = 'p-2.5 rounded-lg bg-black border border-white/[0.08] space-y-1.5';
    this.controlsPanel.appendChild(this._liveEqCard);
    this._renderLiveEquationCard(mod, params, true);

    // 2. Compact 2x2 Presets Strip + Active Border + Single-Line Intuition Caption
    if (Array.isArray(mod.presets) && mod.presets.length > 0) {
      const presetBox = document.createElement('div');
      presetBox.className = 'space-y-1.5';

      const presetHdr = document.createElement('div');
      presetHdr.className = 'flex items-center justify-between gap-2';
      presetHdr.innerHTML = `<span class="text-[10px] font-semibold uppercase tracking-[0.1em] text-zinc-500">Presets</span>`;

      const explMap = PRESET_EXPLANATIONS[mod.id] || {};
      const grid = document.createElement('div');
      grid.className = 'grid grid-cols-2 gap-1.5';

      const captionLine = document.createElement('div');
      captionLine.className = 'text-[10.5px] text-[#94a3b8] leading-snug truncate px-0.5';
      this._presetCaptionEl = captionLine;

      for (const preset of mod.presets) {
        const why = explMap[preset.name] || '';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.title = why ? `${preset.name} — ${why}` : preset.name;
        btn.className =
          'text-left px-2 py-1 rounded-md bg-black hover:bg-white/[0.06] border border-white/[0.08] hover:border-white/25 text-[11px] font-medium text-zinc-300 transition-colors flex items-center gap-1.5 min-w-0';

        const dot = document.createElement('span');
        dot.className = 'w-1.5 h-1.5 rounded-full bg-[#4f7ef7] shrink-0 hidden';

        const labelSpan = document.createElement('span');
        labelSpan.className = 'truncate';
        labelSpan.textContent = preset.name;

        btn.append(dot, labelSpan);
        btn.addEventListener('click', () => {
          Object.assign(params, preset.values);
          this.callbacks.onParamUpdated('__preset__', true);
          this.syncControlsFromParams();
        });
        this._presetBindings.push({ btn, dot, preset, why });
        grid.appendChild(btn);
      }

      presetBox.append(presetHdr, grid, captionLine);
      this.controlsPanel.appendChild(presetBox);
    }

    // 3. Parameters Section (Always visible without scrolling; dblclick slider resets; color-coded accents)
    const paramsBox = document.createElement('div');
    paramsBox.className = 'space-y-2 pt-2 border-t border-white/[0.07]';
    paramsBox.innerHTML = `
      <div class="flex items-center justify-between gap-2">
        <span class="text-[10px] font-semibold uppercase tracking-[0.1em] text-zinc-500">Parameters</span>
        <span class="text-[9.5px] font-mono text-zinc-600">Dbl-click slider resets</span>
      </div>
    `;

    for (const pSpec of mod.parameters) {
      const accent = getParamVisualAccent(mod.id, pSpec);
      const wrapper = document.createElement('div');
      wrapper.className = 'p-2 rounded-lg bg-black border border-white/[0.07] border-l-2 space-y-1 transition-colors';
      wrapper.style.borderLeftColor = `${accent}66`;
      if (pSpec.group) {
        wrapper.dataset.paramGroup = pSpec.group;
      }

      if (pSpec.type === 'select') {
        const label = document.createElement('label');
        label.className = 'block text-xs font-medium text-zinc-300';
        label.textContent = pSpec.label;

        const select = document.createElement('select');
        select.className =
          'w-full bg-[#0A0A0A] border border-white/[0.1] focus:border-white/30 rounded-md px-2.5 py-1 text-xs text-zinc-100 outline-none cursor-pointer';
        for (const opt of pSpec.options) {
          const o = document.createElement('option');
          o.value = opt.value;
          o.textContent = opt.label;
          if (params[pSpec.key] === opt.value) o.selected = true;
          select.appendChild(o);
        }
        select.addEventListener('change', () => {
          params[pSpec.key] = select.value;
          this.callbacks.onParamUpdated(pSpec.key, Boolean(pSpec.onChangeReset));
          this.syncControlsFromParams();
          this._pulseLinkedTerms(pSpec.key);
        });

        wrapper.append(label, select);
        this.paramBindings.set(pSpec.key, { wrapper, spec: pSpec, input: select, accent });
      } else if (pSpec.type === 'toggle') {
        const row = document.createElement('label');
        row.className = 'flex items-center justify-between gap-2 cursor-pointer';

        const span = document.createElement('span');
        span.className = 'text-xs font-medium text-zinc-300';
        span.textContent = pSpec.label;

        const input = document.createElement('input');
        input.type = 'checkbox';
        input.checked = Boolean(params[pSpec.key]);
        input.style.accentColor = accent;
        input.className = 'w-3.5 h-3.5 rounded cursor-pointer';
        input.addEventListener('change', () => {
          params[pSpec.key] = input.checked;
          this.callbacks.onParamUpdated(pSpec.key, Boolean(pSpec.onChangeReset));
          this.syncControlsFromParams();
          this._pulseLinkedTerms(pSpec.key);
        });

        row.append(span, input);
        wrapper.appendChild(row);
        this.paramBindings.set(pSpec.key, { wrapper, spec: pSpec, input, accent });
      } else {
        const topRow = document.createElement('div');
        topRow.className = 'flex items-center justify-between gap-2';

        const label = document.createElement('span');
        label.className = 'text-xs font-medium text-zinc-300 cursor-pointer';
        label.title = `Double-click slider to reset (${pSpec.default}${pSpec.unit ? ' ' + pSpec.unit : ''})`;
        label.textContent = pSpec.label;

        const valBadge = document.createElement('span');
        valBadge.className = 'text-[11px] font-mono tabular-nums cursor-pointer';
        valBadge.style.color = accent;
        valBadge.title = `Default: ${pSpec.default}${pSpec.unit ? ' ' + pSpec.unit : ''}`;
        valBadge.textContent = `${params[pSpec.key]}${pSpec.unit ? ' ' + pSpec.unit : ''}`;

        topRow.append(label, valBadge);

        const slider = document.createElement('input');
        slider.type = 'range';
        slider.min = pSpec.min;
        slider.max = pSpec.max;
        slider.step = pSpec.step;
        slider.value = params[pSpec.key];
        slider.title = `Double-click to reset to default (${pSpec.default})`;
        slider.className = 'w-full studio-slider';
        slider.style.setProperty('--slider-accent', accent);

        const applyResetDefault = () => {
          if (params[pSpec.key] === pSpec.default) return;
          params[pSpec.key] = pSpec.default;
          slider.value = pSpec.default;
          this.callbacks.onParamUpdated(pSpec.key, Boolean(pSpec.onChangeReset));
          this.syncControlsFromParams();
          this._pulseLinkedTerms(pSpec.key);
          this._pulseParamWrapper(pSpec.key);
        };

        slider.addEventListener('input', () => {
          const val = parseFloat(slider.value);
          params[pSpec.key] = val;
          this.callbacks.onParamUpdated(pSpec.key, Boolean(pSpec.onChangeReset));
          this.syncControlsFromParams();
          this._pulseLinkedTerms(pSpec.key);
        });
        slider.addEventListener('dblclick', applyResetDefault);
        topRow.addEventListener('dblclick', applyResetDefault);

        wrapper.append(topRow, slider);
        this.paramBindings.set(pSpec.key, { wrapper, spec: pSpec, input: slider, valBadge, accent });
      }

      paramsBox.appendChild(wrapper);
    }

    this.controlsPanel.appendChild(paramsBox);

    // 4. Collapsible Lab Challenge (1-line live target progress bar expanding on click)
    const challenge = LAB_CHALLENGES[mod.id];
    if (challenge) {
      const chCard = document.createElement('div');
      chCard.className = 'rounded-lg bg-black border border-white/[0.08] overflow-hidden transition-colors';

      const chHead = document.createElement('button');
      chHead.type = 'button';
      chHead.className = 'w-full px-2.5 py-2 flex items-center justify-between gap-2 text-left hover:bg-white/[0.04] transition-colors';

      const headLeft = document.createElement('div');
      headLeft.className = 'flex items-center gap-1.5 min-w-0';
      headLeft.innerHTML = `
        <span class="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0"></span>
        <span class="text-[11px] font-medium text-zinc-200 shrink-0">Lab Challenge</span>
        <span class="text-[10.5px] font-mono text-zinc-500 truncate">· ${escapeHtml(challenge.title)}</span>
      `;

      const headRight = document.createElement('div');
      headRight.className = 'flex items-center gap-1.5 shrink-0';

      const miniTrack = document.createElement('div');
      miniTrack.className = 'w-12 h-1.5 rounded-full bg-white/[0.08] overflow-hidden';
      const miniFill = document.createElement('div');
      miniFill.className = 'h-full bg-amber-400 transition-all duration-200';
      miniFill.style.width = '0%';
      miniTrack.appendChild(miniFill);

      const badge = document.createElement('span');
      badge.className = 'px-1.5 py-0.5 rounded bg-white/[0.06] text-[10px] font-mono text-zinc-300 tabular-nums';
      badge.textContent = '0%';

      const chevron = document.createElement('span');
      chevron.className = 'text-[10px] font-mono text-zinc-500 transition-transform duration-150';
      chevron.textContent = this.challengeEnabled ? '▴' : '▾';

      headRight.append(miniTrack, badge, chevron);
      chHead.append(headLeft, headRight);

      const chBody = document.createElement('div');
      chBody.className = this.challengeEnabled ? 'px-2.5 pb-2.5 space-y-2 pt-1.5 border-t border-white/[0.06]' : 'hidden px-2.5 pb-2.5 space-y-2 pt-1.5 border-t border-white/[0.06]';

      const chTitle = document.createElement('div');
      chTitle.className = 'text-xs font-semibold text-amber-300';
      chTitle.textContent = challenge.title;

      const chGoal = document.createElement('p');
      chGoal.className = 'text-[11px] text-zinc-400 leading-relaxed';
      chGoal.textContent = challenge.goal;

      const barTrack = document.createElement('div');
      barTrack.className = 'w-full h-1.5 rounded-full bg-white/[0.07] overflow-hidden';
      const barFill = document.createElement('div');
      barFill.className = 'h-full bg-amber-400 transition-all duration-200';
      barFill.style.width = '0%';
      barTrack.appendChild(barFill);

      const chStatus = document.createElement('div');
      chStatus.className = 'flex items-center justify-between gap-2 text-[10.5px] font-mono';
      const statusText = document.createElement('span');
      statusText.className = 'text-zinc-400 truncate';
      chStatus.append(statusText);

      chBody.append(chTitle, chGoal, barTrack, chStatus);
      chCard.append(chHead, chBody);

      chHead.addEventListener('click', () => {
        this.challengeEnabled = !this.challengeEnabled;
        chBody.classList.toggle('hidden', !this.challengeEnabled);
        chevron.textContent = this.challengeEnabled ? '▴' : '▾';
        if (this.activeModule) {
          this._evaluateChallenge(this._lastTelemetry || this.activeModule.getTelemetry());
        }
      });

      this._challengeEls = { card: chCard, barFill, miniFill, statusText, badge, challenge };
      this.controlsPanel.appendChild(chCard);
    }

    this.customControlsBox = null;
    if (typeof mod.renderCustomControls === 'function') {
      this.customControlsBox = document.createElement('div');
      this.customControlsBox.className = 'pt-3 border-t border-white/[0.08] space-y-3';
      this.controlsPanel.appendChild(this.customControlsBox);
      this._renderModuleCustomControls();
    }

    this.syncControlsFromParams();
  }

  _renderLiveEquationCard(mod, params, force = false) {
    if (!this._liveEqCard || !mod) return;
    const spec = getActiveEquationSpec(mod, params);
    if (!force && spec.key === this._activeEqKey) return;
    this._activeEqKey = spec.key;

    this._liveEqCard.innerHTML = '';
    this.termChipsByParam.clear();

    const activeEq = spec.equation;
    if (!activeEq) {
      this._liveEqCard.classList.add('hidden');
      return;
    }
    this._liveEqCard.classList.remove('hidden');

    const eqTop = document.createElement('div');
    eqTop.className = 'flex items-center justify-between gap-2';
    eqTop.innerHTML = `
      <span class="text-[10px] font-mono uppercase tracking-wider text-sky-400">Live Equation</span>
      <span class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-sky-500/12 border border-sky-400/25 text-sky-200 truncate max-w-[175px]">${escapeHtml(spec.modeLabel)}</span>
    `;

    const eqRender = document.createElement('div');
    eqRender.className = 'katex-fit-wrap bg-[#07090f] rounded border border-white/[0.06] px-2 py-1.5 overflow-x-auto';
    renderLatexInto(eqRender, activeEq.latex, true);

    const hintLine = document.createElement('div');
    hintLine.className = 'text-[10px] font-mono text-zinc-500 min-h-[14px] truncate';
    hintLine.textContent = 'Hover or click variables to pulse sliders & 3D visuals.';

    const termsRow = document.createElement('div');
    termsRow.className = 'flex flex-wrap gap-1';
    const interactiveTerms = buildInteractiveTerms(mod, activeEq);

    for (const term of interactiveTerms) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.title = `${term.meaning} (${term.units}) — Click to locate matching slider`;
      chip.className =
        'px-2 py-0.5 rounded bg-[#090b10] hover:bg-sky-500/15 border border-white/[0.09] hover:border-sky-400/50 text-[11px] text-sky-300 katex-inline-wrap transition-all';
      renderLatexInto(chip, term.symbol, false);

      chip.addEventListener('mouseenter', () => {
        hintLine.textContent = `${term.meaning} (${term.units})`;
        hintLine.classList.remove('text-zinc-500');
        hintLine.classList.add('text-sky-300');
        this.callbacks.onHighlightRole?.(term.role);
      });
      chip.addEventListener('mouseleave', () => {
        hintLine.textContent = 'Hover or click variables to pulse sliders & 3D visuals.';
        hintLine.classList.add('text-zinc-500');
        hintLine.classList.remove('text-sky-300');
        this.callbacks.onClearHighlight?.();
      });
      chip.addEventListener('click', () => {
        this.callbacks.onHighlightRole?.(term.role);
        let firstHighlighted = null;
        for (const pKey of term.matchedParams) {
          const el = this._pulseParamWrapper(pKey);
          if (el && !firstHighlighted) firstHighlighted = el;
        }
        if (firstHighlighted) {
          firstHighlighted.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
        window.setTimeout(() => this.callbacks.onClearHighlight?.(), 900);
      });

      for (const pKey of term.matchedParams) {
        if (!this.termChipsByParam.has(pKey)) this.termChipsByParam.set(pKey, []);
        this.termChipsByParam.get(pKey).push(chip);
      }
      termsRow.appendChild(chip);
    }

    this._liveEqCard.append(eqTop, eqRender);
    if (interactiveTerms.length > 0) this._liveEqCard.append(termsRow, hintLine);
  }

  _pulseParamWrapper(paramKey) {
    const binding = this.paramBindings.get(paramKey);
    if (!binding?.wrapper || binding.wrapper.classList.contains('hidden')) return null;
    binding.wrapper.classList.remove('param-slider-pulse');
    void binding.wrapper.offsetWidth;
    binding.wrapper.classList.add('param-slider-pulse');
    return binding.wrapper;
  }

  _renderModuleCustomControls() {
    if (!this.customControlsBox || !this.activeModule || typeof this.activeModule.renderCustomControls !== 'function') {
      return;
    }
    this.activeModule.renderCustomControls(this.customControlsBox, {
      refreshControls: () => this._renderModuleCustomControls(),
      refreshTelemetry: () => {
        if (this.activeModule) this.updateTelemetry(this.activeModule.getTelemetry(), true);
      },
    });
  }

  syncControlsFromParams() {
    const mode = this.activeParams.mode;
    for (const [key, binding] of this.paramBindings.entries()) {
      const { wrapper, spec, input, valBadge } = binding;

      if (spec.group && mode !== undefined) {
        wrapper.classList.toggle('hidden', spec.group !== mode);
      } else {
        wrapper.classList.remove('hidden');
      }

      const val = this.activeParams[key];
      if (spec.type === 'toggle') {
        input.checked = Boolean(val);
      } else if (spec.type === 'select') {
        input.value = val;
      } else {
        input.value = val;
        if (this.activeModule?.id === 'optics-double-slit' && key === 'lambdaNm') {
          const nm = Number(val);
          const spectralHex =
            nm < 450 ? '#8b5cf6' : nm < 495 ? '#38bdf8' : nm < 570 ? '#22c55e' : nm < 595 ? '#eab308' : '#ef4444';
          input.style.setProperty('--slider-accent', spectralHex);
          wrapper.style.borderLeftColor = `${spectralHex}88`;
          if (valBadge) valBadge.style.color = spectralHex;
        }
        if (valBadge) {
          valBadge.textContent = `${val}${spec.unit ? ' ' + spec.unit : ''}`;
        }
      }
    }
    if (this.activeModule && typeof this.activeModule.syncCustomControls === 'function') {
      this.activeModule.syncCustomControls();
    }
    if (this.activeModule) {
      this._renderLiveEquationCard(this.activeModule, this.activeParams, false);
    }
    this._syncActivePresetHighlight();
    if (this.activeModule && this._challengeEls) {
      this._evaluateChallenge(this._lastTelemetry || this.activeModule.getTelemetry());
    }
  }

  _syncActivePresetHighlight() {
    if (!this._presetBindings?.length) return;
    let activePreset = null;
    for (const entry of this._presetBindings) {
      const { btn, dot, preset } = entry;
      const entries = Object.entries(preset.values || {});
      const matchesAll =
        !activePreset &&
        entries.length > 0 &&
        entries.every(([k, expected]) => {
          const actual = this.activeParams[k];
          if (typeof expected === 'number' && typeof actual === 'number') {
            return Math.abs(actual - expected) < 1e-6;
          }
          return actual === expected;
        });
      if (matchesAll) activePreset = entry;
      btn.classList.toggle('border-[#4f7ef7]', matchesAll);
      btn.classList.toggle('bg-[#4f7ef7]/20', matchesAll);
      btn.classList.toggle('text-white', matchesAll);
      btn.classList.toggle('shadow-[0_0_0_1px_rgba(79,126,247,0.3)]', matchesAll);
      btn.classList.toggle('border-white/[0.08]', !matchesAll);
      btn.classList.toggle('bg-black', !matchesAll);
      btn.classList.toggle('text-zinc-300', !matchesAll);
      dot.classList.toggle('hidden', !matchesAll);
    }

    if (this._presetCaptionEl) {
      if (activePreset?.why) {
        this._presetCaptionEl.textContent = activePreset.why;
        this._presetCaptionEl.title = activePreset.why;
        this._presetCaptionEl.classList.remove('text-zinc-500');
        this._presetCaptionEl.classList.add('text-[#cbd5e1]');
      } else {
        this._presetCaptionEl.textContent = 'Custom parameters — adjust sliders or select a preset.';
        this._presetCaptionEl.title = '';
        this._presetCaptionEl.classList.remove('text-[#cbd5e1]');
        this._presetCaptionEl.classList.add('text-zinc-500');
      }
    }
  }

  _pulseLinkedTerms(paramKey) {
    const chips = this.termChipsByParam.get(paramKey);
    if (!chips || chips.length === 0) return;
    for (const chip of chips) {
      chip.classList.remove('eq-term-pulse');
      // Force reflow so rapid slider dragging re-triggers cleanly
      void chip.offsetWidth;
      chip.classList.add('eq-term-pulse');
    }
  }

  _evaluateChallenge(telemetry) {
    if (!this._challengeEls || !this.activeModule) return;
    const { card, barFill, miniFill, statusText, badge, challenge } = this._challengeEls;
    try {
      const res = challenge.check(this.activeParams, telemetry);
      const pct = Math.round(Math.max(0, Math.min(1, res.progress || 0)) * 100);
      const widthStr = `${res.passed ? 100 : pct}%`;
      barFill.style.width = widthStr;
      if (miniFill) miniFill.style.width = widthStr;
      statusText.textContent = res.statusText || '';
      if (res.passed) {
        badge.textContent = '✓ Solved';
        badge.className = 'px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/35 text-[10px] font-mono shrink-0';
        barFill.className = 'h-full bg-emerald-400 transition-all duration-200';
        if (miniFill) miniFill.className = 'h-full bg-emerald-400 transition-all duration-200';
        card.classList.add('border-emerald-500/45');
      } else {
        badge.textContent = `${pct}%`;
        badge.className = 'px-1.5 py-0.5 rounded bg-white/[0.06] text-zinc-300 text-[10px] font-mono tabular-nums shrink-0';
        barFill.className = 'h-full bg-amber-400 transition-all duration-200';
        if (miniFill) miniFill.className = 'h-full bg-amber-400 transition-all duration-200';
        card.classList.remove('border-emerald-500/45');
      }
    } catch {
      // Ignore transient evaluation errors before reset settles
    }
  }

  renderTheory(mod) {
    this.theoryPanel.innerHTML = '';
    const extra = THEORY_LIBRARY[mod.id] || {};
    const completeTheory = mod.completeTheory || extra.completeTheory || '';
    const mainMath = mod.mainMathematics || extra.mainMathematics || [];
    const books = mod.books || extra.books || [];

    // BLOCK 1: The Intuition (2–3 concise sentences — what to watch for in 3D)
    const meta = CARD_METADATA[mod.id] || {};
    const levelKey = meta.level || 'Undergrad';
    const levelBadgeText = getCardBadgeText(meta);
    const levelBadgeCls = DIFFICULTY_STYLES[levelKey]?.badge || 'text-[#93c5fd] bg-white/[0.05] border-white/[0.1]';
    const intuitionCard = document.createElement('div');
    intuitionCard.className = 'p-3 rounded-lg bg-black border border-white/[0.08] space-y-2';
    intuitionCard.innerHTML = `
      <div class="flex items-center justify-between gap-2">
        <span class="text-[10px] font-mono font-semibold uppercase tracking-[0.1em] text-sky-400">1 · The Intuition</span>
        <span class="text-[10px] font-mono px-1.5 py-0.5 rounded border shrink-0 ${levelBadgeCls}">${escapeHtml(levelBadgeText)}</span>
      </div>
      <p class="text-xs text-zinc-100 leading-relaxed">${escapeHtml(mod.physicalIntuition)}</p>
      <p class="text-[11.5px] text-zinc-400 leading-relaxed">${escapeHtml(mod.description)}</p>
    `;
    this.theoryPanel.appendChild(intuitionCard);

    // BLOCK 2: Governing Equations (Clean, unclipped wrapped LaTeX + 1-line symbol definitions)
    const eqBlock = document.createElement('div');
    eqBlock.className = 'space-y-2';

    const eqHeader = document.createElement('div');
    eqHeader.className = 'flex items-center justify-between gap-2 pt-1';
    eqHeader.innerHTML = `
      <span class="text-[10px] font-mono font-semibold uppercase tracking-[0.1em] text-emerald-400">2 · Governing Equations</span>
      <span class="text-[10px] font-mono text-zinc-500">Hover symbol → 3D</span>
    `;
    eqBlock.appendChild(eqHeader);

    for (const eq of mod.equations) {
      const card = document.createElement('div');
      card.className = 'p-3 rounded-lg bg-black border border-white/[0.08] space-y-2';

      const title = document.createElement('div');
      title.className = 'text-xs font-medium text-zinc-200';
      title.textContent = eq.name;

      const mathBox = document.createElement('div');
      mathBox.className = 'katex-fit-wrap bg-[#080808] rounded-md border border-white/[0.06] px-2.5 py-2 overflow-x-auto';
      renderLatexInto(mathBox, eq.latex, true);

      card.append(title, mathBox);

      if (Array.isArray(eq.legend) && eq.legend.length > 0) {
        const list = document.createElement('div');
        list.className = 'divide-y divide-white/[0.06] pt-1 border-t border-white/[0.06]';

        for (const row of eq.legend) {
          const item = document.createElement('div');
          item.className = 'py-1.5 px-1 flex items-baseline justify-between gap-2 text-[11px] hover:bg-sky-500/10 rounded transition-colors cursor-default';
          const roleGuess = /arrow|vector|velocity|force|curl|vorticity|b|e|field|torque|lift|omega/i.test(row.meaning + row.symbol)
            ? 'vectors'
            : /trail|orbit|path|trajectory|wave|slit|curve|line/i.test(row.meaning + row.symbol)
              ? 'lines'
              : /cloud|particle|electron|probability|density|tracer/i.test(row.meaning + row.symbol)
                ? 'points'
                : 'meshes';
          item.addEventListener('mouseenter', () => this.callbacks.onHighlightRole?.(roleGuess));
          item.addEventListener('mouseleave', () => this.callbacks.onClearHighlight?.());

          const leftSpan = document.createElement('div');
          leftSpan.className = 'flex items-baseline gap-2 min-w-0';

          const symEl = document.createElement('span');
          symEl.className = 'font-mono text-sky-400 katex-inline-wrap shrink-0';
          renderLatexInto(symEl, row.symbol, false);

          const meanEl = document.createElement('span');
          meanEl.className = 'text-zinc-300 leading-snug';
          meanEl.textContent = row.meaning;

          leftSpan.append(symEl, meanEl);

          const unitEl = document.createElement('span');
          unitEl.className = 'font-mono text-[10px] text-zinc-500 shrink-0 whitespace-nowrap';
          unitEl.textContent = row.units || '—';

          item.append(leftSpan, unitEl);
          list.appendChild(item);
        }
        card.appendChild(list);
      }

      eqBlock.appendChild(card);
    }
    this.theoryPanel.appendChild(eqBlock);

    // BLOCK 3: Solver & Assumptions (Compact technical badges + model limits)
    const solverCard = document.createElement('div');
    solverCard.className = 'p-3 rounded-lg bg-black border border-white/[0.08] space-y-2';

    const badges = getSolverBadges(mod);
    const badgeHtml = badges
      .map(
        (b, i) =>
          `<span class="text-[10px] font-mono px-2 py-0.5 rounded border ${
            i === 0
              ? 'bg-violet-500/15 border-violet-400/35 text-violet-200'
              : i === 1
                ? 'bg-sky-500/12 border-sky-400/25 text-sky-200'
                : 'bg-white/[0.04] border-white/[0.1] text-zinc-300'
          }">${escapeHtml(b)}</span>`,
      )
      .join('');

    solverCard.innerHTML = `
      <div class="text-[10px] font-mono font-semibold uppercase tracking-[0.1em] text-violet-400">3 · Solver &amp; Assumptions</div>
      <div class="flex flex-wrap gap-1.5">${badgeHtml}</div>
      ${mod.derivationSummary ? `<p class="text-[11px] text-zinc-400 leading-relaxed pt-1 border-t border-white/[0.06]">${escapeHtml(mod.derivationSummary)}</p>` : ''}
    `;
    this.theoryPanel.appendChild(solverCard);

    // BLOCK 4: Derivations & Canonical Textbooks
    if (completeTheory || (Array.isArray(mainMath) && mainMath.length > 0) || (Array.isArray(books) && books.length > 0)) {
      const deepHeader = document.createElement('div');
      deepHeader.className = 'text-[10px] font-mono font-semibold uppercase tracking-[0.1em] text-amber-400 pt-1';
      deepHeader.textContent = '4 · Derivations & Textbooks';
      this.theoryPanel.appendChild(deepHeader);

      if (completeTheory) {
        const fwCard = document.createElement('div');
        fwCard.className = 'p-3 rounded-lg bg-black border border-white/[0.08] space-y-1.5';
        fwCard.innerHTML = `
          <div class="text-[10px] font-mono uppercase tracking-wider text-zinc-400">Theoretical Framework</div>
          <p class="text-[11.5px] text-zinc-300 leading-relaxed">${escapeHtml(completeTheory)}</p>
        `;
        this.theoryPanel.appendChild(fwCard);
      }

      if (Array.isArray(mainMath) && mainMath.length > 0) {
        mainMath.forEach((step, idx) => {
          const stepCard = document.createElement('div');
          stepCard.className = 'p-3 rounded-lg bg-black border border-white/[0.08] space-y-1.5';

          const stepTitle = document.createElement('div');
          stepTitle.className = 'text-xs font-medium text-zinc-200';
          stepTitle.textContent = `${idx + 1}. ${step.title}`;

          const stepText = document.createElement('p');
          stepText.className = 'text-[11px] text-zinc-400 leading-relaxed';
          stepText.textContent = step.text;

          stepCard.append(stepTitle, stepText);

          if (step.latex) {
            const mBox = document.createElement('div');
            mBox.className = 'katex-fit-wrap bg-[#080808] rounded-md border border-white/[0.06] px-2 py-1.5 overflow-x-auto';
            renderLatexInto(mBox, step.latex, true);
            stepCard.appendChild(mBox);
          }

          this.theoryPanel.appendChild(stepCard);
        });
      }

      if (Array.isArray(books) && books.length > 0) {
        const booksCard = document.createElement('div');
        booksCard.className = 'p-3 rounded-lg bg-black border border-white/[0.08] space-y-2.5';

        const bTitle = document.createElement('div');
        bTitle.className = 'text-[10px] font-mono uppercase tracking-wider text-zinc-400';
        bTitle.textContent = 'Canonical Textbooks';
        booksCard.appendChild(bTitle);

        books.forEach((bk, idx) => {
          const item = document.createElement('div');
          item.className = idx > 0 ? 'pt-2.5 border-t border-white/[0.06] space-y-0.5' : 'space-y-0.5';
          item.innerHTML = `
            <div class="flex items-start justify-between gap-2">
              <span class="text-xs font-medium text-zinc-100 leading-snug">${escapeHtml(bk.title)}</span>
              <span class="text-[9px] font-mono px-1.5 py-0.5 rounded bg-white/[0.06] text-sky-400 shrink-0">${escapeHtml(bk.level || 'UG/PG')}</span>
            </div>
            <div class="text-[11px] text-zinc-400">${escapeHtml(bk.authors)}</div>
            <div class="text-[10px] font-mono text-zinc-500">${escapeHtml(bk.ref)}</div>
          `;
          booksCard.appendChild(item);
        });

        this.theoryPanel.appendChild(booksCard);
      }
    }
  }

  _initTelemetryLayout(telemetry) {
    this.telemetryPanel.innerHTML = '';
    this.chartInstances = [];
    this.metricCardEls = [];
    this.metricValueEls = [];
    this.metricDotEls = [];
    this.chartLegendEls = [];

    // 1. Color-matched KPI Cards (2-6 max)
    const metricsGrid = document.createElement('div');
    metricsGrid.className = 'grid grid-cols-2 gap-1.5';
    const metrics = (telemetry?.metrics || []).slice(0, 6);
    const charts = (telemetry?.charts || []).slice(0, 2);

    metrics.forEach((m, idx) => {
      const hex = resolveKpiAccentHex(m, charts, idx);
      const card = document.createElement('div');
      card.className = 'p-2.5 rounded-lg bg-black border border-white/[0.08] border-t-2 transition-colors';
      card.style.borderTopColor = `${hex}b3`;

      const lblRow = document.createElement('div');
      lblRow.className = 'flex items-center gap-1.5 min-w-0';

      const dot = document.createElement('span');
      dot.className = 'w-1.5 h-1.5 rounded-full shrink-0';
      dot.style.backgroundColor = hex;

      const lbl = document.createElement('span');
      lbl.className = 'text-[10px] text-zinc-400 truncate';
      lbl.textContent = m.label;

      lblRow.append(dot, lbl);

      const val = document.createElement('div');
      val.className = `mt-1 text-xs font-mono font-medium tabular-nums truncate ${m.color || 'text-zinc-100'}`;
      val.textContent = m.value;

      card.append(lblRow, val);
      metricsGrid.appendChild(card);
      this.metricCardEls.push(card);
      this.metricDotEls.push(dot);
      this.metricValueEls.push(val);
    });
    this.telemetryPanel.appendChild(metricsGrid);

    // 2. Plot Scale & Export Toolbar (Linear / Log toggle + Export CSV button)
    const toolbar = document.createElement('div');
    toolbar.className = 'flex items-center justify-between gap-2 pt-0.5';

    const scaleGroup = document.createElement('div');
    scaleGroup.className = 'inline-flex items-center rounded-md bg-black border border-white/[0.08] p-0.5';

    const linBtn = document.createElement('button');
    linBtn.type = 'button';
    linBtn.textContent = 'Linear';

    const logBtn = document.createElement('button');
    logBtn.type = 'button';
    logBtn.textContent = 'Log';

    const syncScaleButtons = () => {
      linBtn.className = `px-2 py-0.5 rounded text-[10.5px] font-mono transition-colors ${
        !this.telemetryLogScale ? 'bg-[#4f7ef7]/25 text-white border border-[#4f7ef7]/40' : 'text-zinc-500 hover:text-zinc-200 border border-transparent'
      }`;
      logBtn.className = `px-2 py-0.5 rounded text-[10.5px] font-mono transition-colors ${
        this.telemetryLogScale ? 'bg-[#4f7ef7]/25 text-white border border-[#4f7ef7]/40' : 'text-zinc-500 hover:text-zinc-200 border border-transparent'
      }`;
    };
    syncScaleButtons();

    linBtn.addEventListener('click', () => {
      if (!this.telemetryLogScale) return;
      this.telemetryLogScale = false;
      syncScaleButtons();
      if (this._lastTelemetry) this.updateTelemetry(this._lastTelemetry, true);
    });
    logBtn.addEventListener('click', () => {
      if (this.telemetryLogScale) return;
      this.telemetryLogScale = true;
      syncScaleButtons();
      if (this._lastTelemetry) this.updateTelemetry(this._lastTelemetry, true);
    });

    scaleGroup.append(linBtn, logBtn);

    const exportCsvBtn = document.createElement('button');
    exportCsvBtn.type = 'button';
    exportCsvBtn.title = 'Download recorded time-series / plot telemetry buffer as CSV';
    exportCsvBtn.className =
      'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/[0.05] hover:bg-white/[0.11] border border-white/[0.1] text-[10.5px] font-mono text-zinc-200 transition-colors';
    exportCsvBtn.innerHTML = `
      <svg class="w-3 h-3 text-sky-400" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5 5-5M12 15V3"/>
      </svg>
      <span>Export CSV</span>
    `;
    exportCsvBtn.addEventListener('click', () => this._exportTelemetryCsv());

    toolbar.append(scaleGroup, exportCsvBtn);
    this.telemetryPanel.appendChild(toolbar);

    // 1-2 Real-Time 2D Plots with non-overlapping color-matched legends
    for (const cSpec of charts) {
      const wrap = document.createElement('div');
      wrap.className = 'rounded-lg overflow-hidden border border-white/[0.08] bg-black';

      const canvas = document.createElement('canvas');
      canvas.className = 'w-full block';

      const legendRow = document.createElement('div');
      legendRow.className = 'px-2.5 py-1.5 border-t border-white/[0.06] bg-[#06080e] flex flex-wrap items-center gap-x-3 gap-y-1';

      wrap.append(canvas, legendRow);
      this.telemetryPanel.appendChild(wrap);
      const chart = new Chart2D(canvas);
      this.chartInstances.push(chart);
      this.chartLegendEls.push(legendRow);
    }

    // 3. 1-Line Live Regime / Insight Footer
    const regimeBox = document.createElement('div');
    regimeBox.className = 'px-2.5 py-2 rounded-lg bg-[#070a12] border border-white/[0.08] flex items-center gap-2';
    this._regimeFooterEl = regimeBox;
    this.telemetryPanel.appendChild(regimeBox);

    this.updateTelemetry(telemetry, true);
  }

  _renderChartLegend(el, cSpec) {
    if (!el || !cSpec) return;
    const items = [
      ...(cSpec.histogram?.label ? [{ label: cSpec.histogram.label, color: cSpec.histogram.borderColor || '#38bdf8' }] : []),
      ...(cSpec.series || []).filter((s) => s.label).map((s) => ({ label: s.label, color: s.color || '#38bdf8' })),
    ];
    if (items.length === 0) {
      el.classList.add('hidden');
      return;
    }
    el.classList.remove('hidden');
    el.innerHTML = items
      .map(
        (it) =>
          `<span class="inline-flex items-center gap-1.5 text-[10px] font-mono text-zinc-300"><span class="w-2.5 h-1 rounded-full shrink-0" style="background:${escapeHtml(it.color)}"></span><span>${escapeHtml(it.label)}</span></span>`,
      )
      .join('');
  }

  _recordTelemetryCsvSample(telemetry) {
    if (!this.activeModule || !telemetry) return;
    const t = Number(this.activeModule.simTime || 0);
    if (this._telemetryCsvBuffer.length > 0 && t < this._lastCsvSimTime - 1e-6) {
      this._telemetryCsvBuffer = [];
    }
    if (this._telemetryCsvBuffer.length > 0 && Math.abs(t - this._lastCsvSimTime) < 0.04) {
      return;
    }
    const metrics = (telemetry.metrics || []).slice(0, 6);
    if (!metrics.length) return;
    this._lastCsvSimTime = t;
    this._telemetryCsvBuffer.push({
      t,
      labels: metrics.map((m) => m.label),
      values: metrics.map((m) => m.value),
    });
    if (this._telemetryCsvBuffer.length > 2500) {
      this._telemetryCsvBuffer.shift();
    }
  }

  _exportTelemetryCsv() {
    if (!this.activeModule) return;
    const csvEscape = (v) => {
      let s = String(v ?? '');
      // Neutralize spreadsheet formula injection while keeping numeric negatives intact
      if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(s)) {
        s = `'${s}`;
      }
      return /[,"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };

    const telemetry = this._lastTelemetry || this.activeModule.getTelemetry();
    const chart0 = telemetry?.charts?.[0];
    let rows = [];
    let rowCount = 0;

    if (this._telemetryCsvBuffer.length >= 3) {
      const headers = ['sim_time_s', ...this._telemetryCsvBuffer[0].labels];
      rows.push(headers.map(csvEscape).join(','));
      for (const sample of this._telemetryCsvBuffer) {
        rows.push([sample.t.toFixed(4), ...sample.values].map(csvEscape).join(','));
      }
      rowCount = this._telemetryCsvBuffer.length;
    } else if (chart0?.series?.length) {
      const xTitle = chart0.xLabel || 'x';
      const sList = chart0.series;
      const headers = [xTitle, ...sList.map((s, idx) => s.label || `series_${idx + 1}`)];
      rows.push(headers.map(csvEscape).join(','));
      const maxLen = Math.max(...sList.map((s) => (s.data || []).length));
      for (let i = 0; i < maxLen; i++) {
        const p0 = sList[0]?.data?.[i];
        const xVal = p0 ? (Array.isArray(p0) ? p0[0] : p0.x) : i;
        const vals = sList.map((s) => {
          const p = s.data?.[i];
          if (!p) return '';
          return Array.isArray(p) ? p[1] : p.y;
        });
        rows.push([xVal, ...vals].map(csvEscape).join(','));
      }
      rowCount = maxLen;
    } else if (chart0?.histogram?.bins?.length) {
      const h = chart0.histogram;
      const binW = ((h.maxX ?? 1) - (h.minX ?? 0)) / h.bins.length;
      rows.push([csvEscape(chart0.xLabel || 'bin_center'), csvEscape(h.label || 'count')].join(','));
      h.bins.forEach((b, i) => {
        const cx = (h.minX ?? 0) + (i + 0.5) * binW;
        rows.push(`${cx.toFixed(4)},${b}`);
      });
      rowCount = h.bins.length;
    }

    if (rowCount === 0) {
      this.showToast('No telemetry samples recorded yet.', true);
      return;
    }

    const csvText = rows.join('\n');
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const filename = `${this.activeModule.id}-telemetry.csv`;
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    this.showToast(`Exported ${rowCount} rows → ${filename}`);
  }

  updateTelemetry(telemetry, force = false) {
    if (!telemetry) return;
    this._lastTelemetry = telemetry;
    this._recordTelemetryCsvSample(telemetry);
    if (this._challengeEls) {
      this._evaluateChallenge(telemetry);
    }
    if (!force && this.activeTab !== 'telemetry') return;

    const metrics = (telemetry.metrics || []).slice(0, 6);
    const charts = (telemetry.charts || []).slice(0, 2);

    if (metrics.length !== this.metricValueEls.length || charts.length !== this.chartInstances.length) {
      this._initTelemetryLayout(telemetry);
      return;
    }

    for (let i = 0; i < metrics.length; i++) {
      const m = metrics[i];
      const hex = resolveKpiAccentHex(m, charts, i);
      const valEl = this.metricValueEls[i];
      const cardEl = this.metricCardEls[i];
      const dotEl = this.metricDotEls[i];
      if (valEl) {
        valEl.textContent = m.value;
        valEl.className = `mt-1 text-xs font-mono font-medium tabular-nums truncate ${m.color || 'text-zinc-100'}`;
      }
      if (cardEl) cardEl.style.borderTopColor = `${hex}b3`;
      if (dotEl) dotEl.style.backgroundColor = hex;
    }

    for (let i = 0; i < charts.length; i++) {
      this.chartInstances[i]?.render(charts[i], { logScale: this.telemetryLogScale });
      this._renderChartLegend(this.chartLegendEls[i], charts[i]);
    }

    if (this._regimeFooterEl && this.activeModule) {
      const insight = computeLiveRegimeInsight(this.activeModule, this.activeParams, telemetry);
      const toneMap = {
        emerald: { dot: 'bg-emerald-400', text: 'text-emerald-200' },
        sky: { dot: 'bg-sky-400', text: 'text-sky-200' },
        amber: { dot: 'bg-amber-400', text: 'text-amber-200' },
        rose: { dot: 'bg-rose-400', text: 'text-rose-200' },
        violet: { dot: 'bg-violet-400', text: 'text-violet-200' },
      };
      const cls = toneMap[insight.tone] || toneMap.sky;
      this._regimeFooterEl.innerHTML = `
        <span class="w-1.5 h-1.5 rounded-full ${cls.dot} shrink-0"></span>
        <span class="text-[11px] font-mono ${cls.text} truncate" title="${escapeHtml(insight.text)}">${escapeHtml(insight.text)}</span>
      `;
    }
  }
}
