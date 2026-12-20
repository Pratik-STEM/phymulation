import { ViewportCanvas2D, drawArrow2D } from '../core/threeHelpers.js';

export const jeeElectrostaticsAdvancedModule = {
  id: 'jee-electrostatics-advanced',
  title: 'Conducting Cavities, Images & Heat Loss [Adv]',
  category: 'Electrodynamics',
  tags: ['JEE Advanced', 'Method of Images', 'Conducting Cavity', 'Capacitor Heat Loss', 'Earthing'],
  integratorLabel: 'Analytical Image & Energy Loss Solver',
  description:
    '[Main + Adv | Adv Heavy] Hollow conducting cavity shielding & shell earthing, Method of Images near a grounded plate (σ(r) = −qd / 2π(r²+d²)^(3/2), F = kq²/4d²), and Capacitor Switching exact heat loss H = W_b − ΔU.',
  physicalIntuition:
    'Placing +q near a grounded infinite plane mimics a dipole with virtual image −q behind the mirror, pulling +q inward by F = kq²/(4d²). Reconnecting two differently charged capacitors always wastes exact energy H = ½C_eq(V₁ − V₂)² as spark/heat regardless of wire resistance!',
  derivationSummary:
    'Computes exact image force F = kq²/(4d²), induced plate density σ(r), and capacitor redistribution loss H = [C₁C₂/(2(C₁+C₂))](V₁ − V₂)².',
  equations: [
    {
      name: 'Method of Images & Capacitor Heat Loss',
      latex: String.raw`F_{\text{img}} = \frac{kq^2}{4d^2}, \qquad H = \frac{C_1 C_2}{2(C_1+C_2)}(V_1 - V_2)^2`,
      legend: [
        { symbol: String.raw`\sigma(r)`, meaning: 'Induced plate charge density −qd / 2π(r²+d²)^(3/2)', units: 'μC/m²' },
      ],
    },
  ],
  parameters: [
    {
      key: 'mode',
      label: 'Archetype',
      type: 'select',
      default: 'images',
      onChangeReset: true,
      options: [
        { value: 'images', label: 'Method of Images (Grounded Plate)' },
        { value: 'caploss', label: 'Capacitor Switching Heat Loss' },
        { value: 'cavity', label: 'Conducting Cavity Shielding' },
      ],
    },
    { key: 'distM', label: 'Charge Distance d', type: 'range', default: 1.5, min: 0.5, max: 4.0, step: 0.1, unit: 'm', group: 'images' },
    { key: 'chargeUc', label: 'Charge q', type: 'range', default: 4.0, min: 1.0, max: 10.0, step: 0.5, unit: 'μC', group: 'images' },
    { key: 'v1', label: 'Cap 1 Voltage V₁', type: 'range', default: 20, min: -40, max: 40, step: 2, unit: 'V', group: 'caploss', onChangeReset: true },
    { key: 'v2', label: 'Cap 2 Voltage V₂', type: 'range', default: -10, min: -40, max: 40, step: 2, unit: 'V', group: 'caploss', onChangeReset: true },
    { key: 'earthOuter', label: 'Earth Outer Shell', type: 'toggle', default: true, group: 'cavity' },
  ],
  presets: [
    { name: 'Near-Plate Image Pull', values: { mode: 'images', distM: 1.0, chargeUc: 6 } },
    { name: 'Reverse Polarity Heat Spark!', values: { mode: 'caploss', v1: 30, v2: -30 } },
    { name: 'Grounded Cavity Shielding', values: { mode: 'cavity', earthOuter: true } },
    { name: 'Isolated Outer Shell (+q)', values: { mode: 'cavity', earthOuter: false } },
  ],
  cameraDefaults: { iso: { pos: [0, 5, 10], target: [0, 0, 0] } },

  init(simRoot, context) {
    this.params = context.params;
    this.stage = new ViewportCanvas2D({ interactive: false });
    this.reset();
  },

  _imageForceN() {
    const q = (Number(this.params.chargeUc) || 4) * 1e-6;
    const d = Math.max(0.2, Number(this.params.distM) || 1.5);
    return (8.988e9 * q * q) / (4 * d * d);
  },

  _heatLossUj() {
    const C1 = 4, C2 = 6;
    const dv = Number(this.params.v1) - Number(this.params.v2);
    return (C1 * C2 * dv * dv) / (2 * (C1 + C2));
  },

  reset() {
    this.simTime = 0;
    this._render2D();
  },

  step(dt) {
    this.simTime += Math.min(dt, 0.04);
    this._render2D();
  },

  _render2D() {
    const ctx = this.stage?.beginFrame('#060911');
    if (!ctx) return;
    const w = this.stage.width || 900, h = this.stage.height || 540;
    const cx = w / 2, cy = h * 0.54;

    if (this.params.mode === 'caploss') {
      const C1 = 4, C2 = 6;
      const V1 = Number(this.params.v1) || 0, V2 = Number(this.params.v2) || 0;
      const Vf = (C1 * V1 + C2 * V2) / (C1 + C2);
      const Uinit = 0.5 * (C1 * V1 * V1 + C2 * V2 * V2);
      const Ufin = 0.5 * (C1 + C2) * Vf * Vf;
      const H = this._heatLossUj();
      const prog = Math.min(1, ((this.simTime * 0.45) % 1.4));
      const v1Now = V1 + (Vf - V1) * prog;
      const v2Now = V2 + (Vf - V2) * prog;
      const uNow = 0.5 * (C1 * v1Now * v1Now + C2 * v2Now * v2Now);
      const heatNow = Math.max(0, Uinit - uNow);

      // Animated energy transfer spark & flowing charges between two capacitors
      const lx = w * 0.3, rx = w * 0.7, capY = h * 0.34;
      ctx.strokeStyle = '#64748b'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(lx, capY - 38); ctx.lineTo(rx, capY - 38); ctx.moveTo(lx, capY + 38); ctx.lineTo(rx, capY + 38); ctx.stroke();

      // Spark flash while switch closes
      if (prog > 0.02 && prog < 0.75 && Math.abs(V1 - V2) > 2) {
        const sparkA = (1 - prog / 0.75) * (0.55 + 0.35 * Math.sin(this.simTime * 42));
        ctx.fillStyle = `rgba(251,191,36,${sparkA})`;
        ctx.beginPath(); ctx.arc(cx, capY - 38, 18 * (1 - prog * 0.6), 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 12px ui-monospace, monospace'; ctx.textAlign = 'center';
        ctx.fillText('⚡ SPARK / HEAT', cx, capY - 62);
      }

      // Flowing charge dots
      if (Math.abs(V1 - V2) > 1 && prog < 0.95) {
        for (let i = 0; i < 6; i++) {
          const u = ((this.simTime * 1.1 + i / 6) % 1);
          const px = V1 > V2 ? lx + u * (rx - lx) : rx - u * (rx - lx);
          ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(px, capY - 38, 4, 0, Math.PI * 2); ctx.fill();
        }
      }

      const drawCap = (px, lbl, V) => {
        ctx.fillStyle = '#38bdf8'; ctx.fillRect(px - 28, capY - 14, 56, 7);
        ctx.fillStyle = '#fbbf24'; ctx.fillRect(px - 28, capY + 7, 56, 7);
        ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 12px ui-monospace, monospace'; ctx.textAlign = 'center';
        ctx.fillText(`${lbl}: ${V.toFixed(1)} V`, px, capY + 62);
      };
      drawCap(lx, 'C₁=4μF', v1Now);
      drawCap(rx, 'C₂=6μF', v2Now);

      // Live energy bars (U_stored vs Heat Lost)
      const maxU = Math.max(100, Uinit);
      const bx = w * 0.25, bw = w * 0.5, by = h * 0.66;
      ctx.fillStyle = '#1e293b'; ctx.fillRect(bx, by, bw, 22);
      ctx.fillStyle = '#34d399'; ctx.fillRect(bx, by, bw * (uNow / maxU), 22);
      ctx.fillStyle = '#f43f5e'; ctx.fillRect(bx + bw * (uNow / maxU), by, bw * (heatNow / maxU), 22);
      ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 12px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(`Stored U = ${uNow.toFixed(0)} μJ   ·   Heat Lost = ${heatNow.toFixed(0)} / ${H.toFixed(0)} μJ   ·   V_common = ${Vf.toFixed(1)} V`, cx, by + 46);
      ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 15px ui-monospace, monospace';
      ctx.fillText(`Capacitor Switching Energy Loss  H = ½C_eq(V₁−V₂)² = ${H.toFixed(0)} μJ`, cx, 42);
      this.stage.endFrame();
      return;
    }

    if (this.params.mode === 'cavity') {
      const rIn = 78, rOut = 120;
      const offX = Math.sin(this.simTime * 0.9) * 34;
      const offY = Math.cos(this.simTime * 0.65) * 20;

      // Conducting shell ring
      ctx.strokeStyle = '#64748b'; ctx.lineWidth = rOut - rIn;
      ctx.beginPath(); ctx.arc(cx, cy, (rIn + rOut) / 2, 0, Math.PI * 2); ctx.stroke();

      // Earth wire when grounded
      if (this.params.earthOuter) {
        ctx.strokeStyle = '#34d399'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(cx + rOut, cy); ctx.lineTo(cx + rOut + 58, cy); ctx.lineTo(cx + rOut + 58, cy + 48); ctx.stroke();
        ctx.fillStyle = '#34d399'; ctx.fillRect(cx + rOut + 42, cy + 48, 32, 4); ctx.fillRect(cx + rOut + 48, cy + 56, 20, 3);
      }

      // Inner induced negative charges (cluster closer to off-center +q!)
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2;
        const ix = cx + Math.cos(ang) * rIn, iy = cy + Math.sin(ang) * rIn;
        const distBias = 1 / (0.6 + Math.hypot(ix - (cx + offX), iy - (cy + offY)) / rIn);
        ctx.fillStyle = `rgba(56,189,248,${Math.min(1, 0.35 + distBias * 0.6)})`;
        ctx.font = 'bold 13px ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.fillText('−', ix, iy + 4);
      }

      // Outer uniform +q charges (only when NOT earthed)
      if (!this.params.earthOuter) {
        for (let i = 0; i < 12; i++) {
          const ang = (i / 12) * Math.PI * 2 + this.simTime * 0.15;
          const ox = cx + Math.cos(ang) * (rOut + 14), oy = cy + Math.sin(ang) * (rOut + 14);
          ctx.fillStyle = '#fb7185'; ctx.font = 'bold 14px ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.fillText('+', ox, oy + 5);
        }
      }

      // Moving off-center +q charge inside cavity
      ctx.fillStyle = '#f43f5e'; ctx.beginPath(); ctx.arc(cx + offX, cy + offY, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 11px ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.fillText('+q', cx + offX, cy + offY + 4);

      ctx.fillStyle = this.params.earthOuter ? '#34d399' : '#fbbf24';
      ctx.font = 'bold 14.5px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(this.params.earthOuter ? 'OUTER SHELL EARTHED: σ_out = 0 (Perfect External Shield!)' : 'ISOLATED: Uniform σ_out regardless of moving inner +q!', cx, 42);
      this.stage.endFrame();
      return;
    }

    // Animated Method of Images with Dipole Field Lines
    const d = Number(this.params.distM) || 1.5;
    const dx = d * 48;
    const qx = cx - dx, ix = cx + dx;

    // Grounded conducting plate
    ctx.strokeStyle = '#34d399'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(cx, 72); ctx.lineTo(cx, h - 72); ctx.stroke();

    // Animated dipole field arcs ending perpendicularly on plate
    for (const rOff of [-120, -76, -38, 38, 76, 120]) {
      ctx.strokeStyle = 'rgba(56,189,248,0.42)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(qx, cy); ctx.quadraticCurveTo(qx + dx * 0.65, cy + rOff * 1.4, cx, cy + rOff); ctx.stroke();
      const u = (this.simTime * 0.7 + Math.abs(rOff) / 140) % 1;
      const t = 1 - u;
      const px = t * t * qx + 2 * t * u * (qx + dx * 0.65) + u * u * cx;
      const py = t * t * cy + 2 * t * u * (cy + rOff * 1.4) + u * u * (cy + rOff);
      ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(px, py, 2.8, 0, Math.PI * 2); ctx.fill();
    }

    // Induced negative density curve on plate
    for (let py = 92; py < h - 92; py += 20) {
      const r = py - cy;
      const sig = 1 / Math.pow((r * r) / (dx * dx) + 1, 1.5);
      ctx.fillStyle = `rgba(52,211,153,${0.2 + sig * 0.8})`;
      ctx.font = `bold ${Math.round(10 + sig * 8)}px ui-monospace, monospace`; ctx.textAlign = 'center';
      ctx.fillText('−', cx + 12, py + 4);
    }

    ctx.fillStyle = '#f43f5e'; ctx.beginPath(); ctx.arc(qx, cy, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.fillText('+q', qx, cy + 4);
    ctx.strokeStyle = '#38bdf8'; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(ix, cy, 15, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#38bdf8'; ctx.fillText('−q', ix, cy + 4);
    drawArrow2D(ctx, qx + 18, cy, qx + 18 + Math.min(80, dx * 0.6), cy, '#fbbf24', 3, 'F_img');
    ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 14.5px ui-monospace, monospace';
    ctx.fillText(`Method of Images: F = kq² / (4d²) = ${(this._imageForceN() * 1e3).toFixed(2)} mN`, cx, 42);
    this.stage.endFrame();
  },

  getTelemetry() {
    return {
      metrics: [
        { label: 'Image Force', value: `${(this._imageForceN() * 1e3).toFixed(2)} mN`, color: 'text-amber-400' },
        { label: 'Cap Heat Loss', value: `${this._heatLossUj().toFixed(0)} μJ`, color: 'text-rose-400' },
        { label: 'Outer Shell', value: this.params.earthOuter ? 'Earthed (σ=0)' : 'Charged', color: 'text-emerald-400' },
        { label: 'Distance d', value: `${Number(this.params.distM).toFixed(1)} m`, color: 'text-sky-400' },
      ],
      charts: [],
    };
  },

  dispose() {
    this.stage?.dispose();
  },
};
