import * as THREE from 'three';
import { ViewportCanvas2D, drawArrow2D } from '../core/threeHelpers.js';
import { substepLoop } from '../core/integrators.js';

export const class8ElectrostaticsModule = {
  id: 'class8-electrostatics',
  title: 'Static Electricity & Electroscope',
  category: 'Electrodynamics',
  tags: ['Class 8', 'High School', 'Electrostatics', 'Electroscope', 'Induction', 'Lightning Rod'],
  integratorLabel: 'Spring-Damped Leaf Charge Solver',
  description:
    'Rub a glass or ebonite rod with silk/wool to transfer +/− charge icons, drag it near or touching a Gold-Leaf Electroscope (induction vs. conduction), and test a grounded Lightning Rod beneath a storm cloud.',
  physicalIntuition:
    'Rubbing transfers electrons so the rod and cloth acquire equal opposite charges. Bringing a charged rod near an electroscope cap separates internal charges by induction; touching it transfers charge by conduction. Like charges on the two gold leaves repel, diverging θ ∝ |q_leaves|.',
  derivationSummary:
    'Tracks conserved charges q_rod, q_cloth, and q_scope. Near-field proximity induces cap charge q_cap,ind = −α(d)·q_rod and leaf charge q_leaves = q_scope − q_cap,ind. Gold-leaf angle θ follows spring-damped oscillation θ̈ = −k(θ − θ_target) − c·θ̇ with θ_target ∝ |q_leaves|.',
  equations: [
    {
      name: 'Electroscope Leaf Divergence & Charge Conservation',
      latex: String.raw`\theta_{\text{target}} \propto |q_{\text{leaves}}|, \qquad q_{\text{rod}} + q_{\text{cloth}} = 0`,
      legend: [
        { symbol: String.raw`q_{\text{leaves}}`, meaning: 'Net charge concentrated on the two gold leaves', units: 'arb. e' },
        { symbol: String.raw`\theta`, meaning: 'Half-angle divergence between the gold leaves', units: 'deg' },
      ],
    },
    {
      name: 'Lightning Rod Safe Grounding',
      latex: String.raw`E_{\text{tip}} \gg E_{\text{roof}} \;\Longrightarrow\; q_{\text{cloud}} \xrightarrow{\text{Cu rod}} \text{Earth}`,
      legend: [
        { symbol: String.raw`E_{\text{tip}}`, meaning: 'Concentrated electric field at sharp metallic spike', units: 'V/m' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Lab Mode',
      type: 'select',
      default: 'electroscope',
      options: [
        { value: 'electroscope', label: 'Gold-Leaf Electroscope (Ind. vs Cond.)' },
        { value: 'lightning', label: 'Thundercloud & Lightning Rod' },
      ],
    },
    {
      key: 'rodType',
      label: 'Charging Rod Pair',
      type: 'select',
      default: 'glass',
      onChangeReset: false,
      options: [
        { value: 'glass', label: 'Glass + Silk (+ Rod)' },
        { value: 'ebonite', label: 'Ebonite + Wool (− Rod)' },
      ],
    },
    {
      key: 'interactionMode',
      label: 'Rod Action',
      type: 'select',
      default: 'near',
      options: [
        { value: 'away', label: 'Keep Rod Away' },
        { value: 'near', label: 'Hold Near Cap (Induction)' },
        { value: 'touch', label: 'Touch Cap (Conduction)' },
      ],
    },
    { key: 'lightningRodInstalled', label: 'Install Grounded Lightning Rod', type: 'toggle', default: true, group: 'lightning' },
    { key: 'cloudCharge', label: 'Storm Cloud Charge |Q|', type: 'range', default: 0.78, min: 0.2, max: 1.0, step: 0.05, unit: 'arb.', group: 'lightning' },
    {
      key: 'rubAction',
      label: 'Triboelectric Charge',
      type: 'action',
      buttonLabel: 'Rub Rod',
      onAction(mod) {
        if (typeof mod.rubRod === 'function') mod.rubRod();
      },
    },
    {
      key: 'groundAction',
      label: 'Discharge / Earth',
      type: 'action',
      buttonLabel: 'Ground Scope',
      onAction(mod) {
        if (typeof mod.groundElectroscope === 'function') mod.groundElectroscope();
      },
    },
  ],
  presets: [
    { name: 'Glass Rod Induction (+)', values: { mode: 'electroscope', rodType: 'glass', interactionMode: 'near' } },
    { name: 'Ebonite Conduction (−)', values: { mode: 'electroscope', rodType: 'ebonite', interactionMode: 'touch' } },
    { name: 'Protected Lightning Rod', values: { mode: 'lightning', lightningRodInstalled: true, cloudCharge: 0.85 } },
    { name: 'Unprotected Roof Strike', values: { mode: 'lightning', lightningRodInstalled: false, cloudCharge: 0.9 } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.simTime = 0;
    this.draggingRod = false;
    this.stage = new ViewportCanvas2D({ interactive: true });
    this._bindInteractions();
    this.angleHistory = [];
    this.reset();
  },

  _bindInteractions() {
    this.stage.on('pointerdown', (e) => {
      const pos = this.stage.localPos(e);
      if (this.params.mode === 'lightning') {
        this.triggerLightningBolt();
        return;
      }
      this.draggingRod = true;
      this._moveRodTo(pos.x, pos.y);
    });
    this.stage.on('pointermove', (e) => {
      if (!this.draggingRod || this.params.mode !== 'electroscope') return;
      const pos = this.stage.localPos(e);
      this._moveRodTo(pos.x, pos.y);
    });
    const endDrag = () => {
      this.draggingRod = false;
    };
    this.stage.on('pointerup', endDrag);
    this.stage.on('pointerleave', endDrag);
  },

  _moveRodTo(px, py) {
    const w = this.stage.width || 900;
    const h = this.stage.height || 540;
    this.rodX = Math.max(80, Math.min(w - 80, px));
    this.rodY = Math.max(60, Math.min(h * 0.56, py));
    // Auto-detect proximity vs touch against electroscope brass cap
    const capX = w * 0.54;
    const capY = h * 0.34;
    const dist = Math.hypot(this.rodX - capX, this.rodY - capY);
    if (dist < 42) this.params.interactionMode = 'touch';
    else if (dist < 135) this.params.interactionMode = 'near';
    else this.params.interactionMode = 'away';
    this._render2D();
  },

  rubRod() {
    const sgn = this.params.rodType === 'ebonite' ? -1 : 1;
    this.qRod = sgn * Math.min(6, Math.abs(this.qRod) + 2);
    this.qCloth = -this.qRod;
    this.sparkFlash = 1.0;
    this._render2D();
  },

  groundElectroscope() {
    // Grounding cancels net charge if rod is away, or leaves opposite induced charge if rod held near!
    if (this.params.interactionMode === 'near') {
      this.qScope = -this.qRod * 0.55;
    } else {
      this.qScope = 0;
    }
    this.sparkFlash = 0.7;
    this._render2D();
  },

  triggerLightningBolt() {
    this.boltTimer = 0.45;
    this.boltStrikes += 1;
    this._render2D();
  },

  reset() {
    this.simTime = 0;
    const sgn = this.params.rodType === 'ebonite' ? -1 : 1;
    this.qRod = sgn * 4;
    this.qCloth = -this.qRod;
    this.qScope = 0;
    this.leafTheta = 0;
    this.leafOmega = 0;
    this.sparkFlash = 0;
    this.boltTimer = 0;
    this.boltStrikes = 0;
    this.rodX = 290;
    this.rodY = 175;
    this.angleHistory = [];
    this._render2D();
  },

  perturb() {
    if (this.params.mode === 'lightning') {
      this.triggerLightningBolt();
    } else {
      this.rubRod();
    }
  },

  _evalCharges() {
    const sgn = this.params.rodType === 'ebonite' ? -1 : 1;
    if (Math.sign(this.qRod) !== sgn && Math.abs(this.qRod) > 0) {
      this.qRod = sgn * Math.abs(this.qRod);
      this.qCloth = -this.qRod;
    }

    let qCapInduced = 0;
    if (this.params.interactionMode === 'touch') {
      const avg = (this.qRod + this.qScope) * 0.5;
      this.qScope = avg;
      this.qRod = avg;
    } else if (this.params.interactionMode === 'near') {
      qCapInduced = -0.68 * this.qRod;
    }

    const qLeaves = this.qScope - qCapInduced;
    const targetDeg = Math.min(58, Math.abs(qLeaves) * 14.5);
    return { qRod: this.qRod, qCloth: this.qCloth, qScope: this.qScope, qCap: this.qScope * 0.35 + qCapInduced, qLeaves, targetDeg };
  },

  step(dt) {
    const clampedDt = Math.min(dt, 0.05);
    this.simTime += clampedDt;
    this.sparkFlash = Math.max(0, this.sparkFlash - clampedDt * 2.8);

    if (this.params.mode === 'lightning') {
      this.boltTimer = Math.max(0, this.boltTimer - clampedDt);
      if (this.boltTimer <= 0 && Number(this.params.cloudCharge) >= 0.72 && Math.floor(this.simTime * 0.55) !== Math.floor((this.simTime - clampedDt) * 0.55)) {
        this.triggerLightningBolt();
      }
      this._render2D();
      return;
    }

    const ch = this._evalCharges();
    const k = 32;
    const c = 4.6;
    substepLoop(clampedDt, 0.005, (subDt) => {
      const deriv = (th, om) => -k * (th - ch.targetDeg) - c * om;
      const k1x = this.leafOmega;
      const k1v = deriv(this.leafTheta, this.leafOmega);
      const k2x = this.leafOmega + 0.5 * subDt * k1v;
      const k2v = deriv(this.leafTheta + 0.5 * subDt * k1x, k2x);
      const k3x = this.leafOmega + 0.5 * subDt * k2v;
      const k3v = deriv(this.leafTheta + 0.5 * subDt * k2x, k3x);
      const k4x = this.leafOmega + subDt * k3v;
      const k4v = deriv(this.leafTheta + subDt * k3x, k4x);
      this.leafTheta += (subDt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
      this.leafOmega += (subDt / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
    });

    this.angleHistory.push({ x: this.simTime, y: this.leafTheta });
    if (this.angleHistory.length > 220) this.angleHistory.shift();
    this._render2D();
  },

  _drawChargeIcon(ctx, x, y, sign) {
    if (Math.abs(sign) < 0.1) return;
    const isPos = sign > 0;
    ctx.fillStyle = isPos ? '#f43f5e' : '#38bdf8';
    ctx.beginPath();
    ctx.arc(x, y, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isPos ? '+' : '−', x, y + 0.5);
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900;
    const h = this.stage.height || 540;

    if (this.params.mode === 'lightning') {
      this._renderLightning(ctx, w, h);
      this.stage.endFrame();
      return;
    }

    const ch = this._evalCharges();
    const capX = w * 0.54;
    const capY = h * 0.34;
    const jarW = 180;
    const jarH = 220;
    const jarY = capY + 56;

    // Position rod automatically when not dragging
    if (!this.draggingRod) {
      if (this.params.interactionMode === 'away') {
        this.rodX = capX - 240;
        this.rodY = capY - 20;
      } else if (this.params.interactionMode === 'near') {
        this.rodX = capX - 96;
        this.rodY = capY - 12;
      } else {
        this.rodX = capX - 28;
        this.rodY = capY - 2;
      }
    }

    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Drag the charged rod near (induction) or onto (conduction) the electroscope brass disc', 24, 28);

    // Cloth pad (Silk/Wool) on left
    const clX = 72, clY = h * 0.62;
    ctx.fillStyle = this.params.rodType === 'ebonite' ? '#475569' : '#6366f1';
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.roundRect(clX, clY, 118, 72, 16);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = this.params.rodType === 'ebonite' ? '#94a3b8' : '#a5b4fc';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 11px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(this.params.rodType === 'ebonite' ? 'Wool Cloth' : 'Silk Cloth', clX + 59, clY + 90);
    const nCloth = Math.min(5, Math.round(Math.abs(ch.qCloth)));
    for (let i = 0; i < nCloth; i++) {
      this._drawChargeIcon(ctx, clX + 20 + i * 19, clY + 36, ch.qCloth);
    }

    // Charged Rod
    ctx.save();
    ctx.translate(this.rodX, this.rodY);
    ctx.fillStyle = this.params.rodType === 'ebonite' ? '#1e293b' : '#bae6fd';
    ctx.strokeStyle = this.params.rodType === 'ebonite' ? '#38bdf8' : '#f43f5e';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-130, -13, 156, 26, 12);
    ctx.fill();
    ctx.stroke();
    const nRod = Math.min(6, Math.round(Math.abs(ch.qRod)));
    for (let i = 0; i < nRod; i++) {
      this._drawChargeIcon(ctx, -108 + i * 22, 0, ch.qRod);
    }
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 11px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(this.params.rodType === 'ebonite' ? 'Ebonite Rod' : 'Glass Rod', -52, -24);
    ctx.restore();

    // Electroscope Glass Jar
    ctx.fillStyle = 'rgba(148,163,184,0.08)';
    ctx.strokeStyle = 'rgba(203,213,225,0.45)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(capX - jarW / 2, jarY, jarW, jarH, 24);
    ctx.fill();
    ctx.stroke();

    // Brass Stem & Disc Cap
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(capX, capY);
    ctx.lineTo(capX, jarY + 92);
    ctx.stroke();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.ellipse(capX, capY, 46, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cap Charge Icons
    const nCap = Math.min(5, Math.round(Math.abs(ch.qCap) * 1.4));
    for (let i = 0; i < nCap; i++) {
      this._drawChargeIcon(ctx, capX - (nCap - 1) * 9 + i * 18, capY - 2, ch.qCap);
    }

    // Two diverging Gold Leaves
    const pivotY = jarY + 92;
    const leafLen = 92;
    const rad = (Math.max(0, this.leafTheta) * Math.PI) / 180;
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 4.5;
    for (const sgn of [-1, 1]) {
      const lx = capX + sgn * Math.sin(rad) * leafLen;
      const ly = pivotY + Math.cos(rad) * leafLen;
      ctx.beginPath();
      ctx.moveTo(capX, pivotY);
      ctx.lineTo(lx, ly);
      ctx.stroke();
      const nLeaf = Math.min(3, Math.round(Math.abs(ch.qLeaves) * 0.9));
      for (let i = 1; i <= nLeaf; i++) {
        const u = i / (nLeaf + 0.6);
        this._drawChargeIcon(ctx, capX + sgn * Math.sin(rad) * leafLen * u + sgn * 10, pivotY + Math.cos(rad) * leafLen * u, ch.qLeaves);
      }
    }

    // Spark flash ring
    if (this.sparkFlash > 0.05) {
      ctx.strokeStyle = `rgba(253, 224, 71, ${this.sparkFlash})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(capX, capY, 16 + (1 - this.sparkFlash) * 32, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Labels
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 11px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`Gold-Leaf Angle θ = ${Math.max(0, this.leafTheta).toFixed(1)}°`, capX, jarY + jarH + 26);

    this.stage.endFrame();
  },

  _renderLightning(ctx, w, h) {
    const installed = Boolean(this.params.lightningRodInstalled);
    const groundY = h * 0.84;

    // Ground
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, groundY, w, h - groundY);
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.lineTo(w, groundY);
    ctx.stroke();

    // Thundercloud
    const cloudX = w * 0.5;
    const cloudY = h * 0.22;
    ctx.fillStyle = '#334155';
    for (const [dx, dy, r] of [[-78, 12, 42], [-28, -12, 54], [34, -8, 52], [86, 12, 40]]) {
      ctx.beginPath();
      ctx.arc(cloudX + dx, cloudY + dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = -3; i <= 3; i++) {
      this._drawChargeIcon(ctx, cloudX + i * 28, cloudY + 34, -1);
    }

    // Building
    const bX = w * 0.5 - 64;
    const bW = 128;
    const bH = 195;
    const bY = groundY - bH;
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.fillRect(bX, bY, bW, bH);
    ctx.strokeRect(bX, bY, bW, bH);

    // Windows
    ctx.fillStyle = 'rgba(253, 224, 71, 0.28)';
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 3; c++) {
        ctx.fillRect(bX + 18 + c * 36, bY + 26 + r * 38, 18, 22);
      }
    }

    // Induced positive charges
    if (installed) {
      const rodX = bX + bW + 18;
      const tipY = bY - 68;
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(rodX, tipY);
      ctx.lineTo(rodX, groundY + 28);
      ctx.stroke();
      // Sharp trident spike
      ctx.beginPath();
      ctx.moveTo(rodX - 10, tipY + 14);
      ctx.lineTo(rodX, tipY - 8);
      ctx.lineTo(rodX + 10, tipY + 14);
      ctx.stroke();
      for (let i = 0; i < 3; i++) {
        this._drawChargeIcon(ctx, rodX, tipY + 22 + i * 26, +1);
      }
      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 12px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('Grounded Copper Rod (Safe Earth Path)', rodX + 18, bY + 40);
    } else {
      for (let i = -1; i <= 1; i++) {
        this._drawChargeIcon(ctx, bX + bW / 2 + i * 32, bY - 10, +1);
      }
      ctx.fillStyle = '#f43f5e';
      ctx.font = 'bold 12px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('UNPROTECTED ROOF — High Strike Risk', cloudX, bY - 28);
    }

    // Animated Lightning Bolt
    if (this.boltTimer > 0) {
      const targetX = installed ? bX + bW + 18 : bX + bW / 2;
      const targetY = installed ? bY - 76 : bY;
      ctx.strokeStyle = `rgba(254, 240, 138, ${Math.min(1, this.boltTimer * 2.5)})`;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cloudX, cloudY + 42);
      for (let i = 1; i < 6; i++) {
        const u = i / 6;
        ctx.lineTo(cloudX + (targetX - cloudX) * u + (Math.random() - 0.5) * 44, cloudY + 42 + (targetY - cloudY - 42) * u);
      }
      ctx.lineTo(targetX, targetY);
      ctx.stroke();
      if (installed) {
        drawArrow2D(ctx, targetX, bY, targetX, groundY + 22, '#34d399', 3.5, 'I → Earth');
      }
    }

    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Click anywhere to trigger a thundercloud discharge', 24, 28);
  },

  getTelemetry() {
    if (this.params.mode === 'lightning') {
      return {
        metrics: [
          { label: 'Rod Protection', value: this.params.lightningRodInstalled ? 'Grounded' : 'Exposed', color: this.params.lightningRodInstalled ? 'text-emerald-400' : 'text-rose-400' },
          { label: 'Cloud Charge |Q|', value: `${Math.round(this.params.cloudCharge * 100)}%`, color: 'text-sky-400' },
          { label: 'Discharges', value: `${this.boltStrikes}`, color: 'text-amber-400' },
          { label: 'Strike Target', value: this.params.lightningRodInstalled ? 'Earth Wire' : 'Roof!', color: this.params.lightningRodInstalled ? 'text-emerald-400' : 'text-rose-400' },
        ],
        charts: [],
      };
    }

    const ch = this._evalCharges();
    return {
      metrics: [
        { label: 'Rod Charge q_rod', value: `${ch.qRod >= 0 ? '+' : ''}${ch.qRod.toFixed(1)} e`, color: ch.qRod >= 0 ? 'text-rose-400' : 'text-sky-400' },
        { label: 'Leaf Charge q_leaves', value: `${ch.qLeaves >= 0 ? '+' : ''}${ch.qLeaves.toFixed(1)} e`, color: 'text-amber-400' },
        { label: 'Leaf Angle θ', value: `${Math.max(0, this.leafTheta).toFixed(1)}°`, color: 'text-emerald-400' },
        { label: 'Mode', value: this.params.interactionMode === 'touch' ? 'Conduction' : this.params.interactionMode === 'near' ? 'Induction' : 'Isolated', color: 'text-cyan-400' },
      ],
      charts: [
        {
          title: 'Gold-Leaf Divergence θ(t)',
          xLabel: 't (s)',
          height: 155,
          series: [{ label: 'Angle (°)', color: '#fbbf24', data: this.angleHistory, lineWidth: 2 }],
        },
      ],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
