/**
 * Interactive Observatory Minimap renderer & toggle controller.
 */

import { GAME_STATES, LOGICAL_VIEWPORT, PALETTE } from '../core/constants.js';

export function computeMinimapTransform(bounds, width, height, pad = 10) {
  const minX = bounds?.minX ?? 0;
  const maxX = Math.max(minX + 1, bounds?.maxX ?? 1800);
  const minY = bounds?.minY ?? 0;
  const maxY = Math.max(minY + 1, bounds?.maxY ?? 850);

  const worldW = maxX - minX;
  const worldH = maxY - minY;
  const availW = Math.max(1, width - pad * 2);
  const availH = Math.max(1, height - pad * 2);
  const scale = Math.min(availW / worldW, availH / worldH);

  const offsetX = pad + (availW - worldW * scale) * 0.5;
  const offsetY = pad + (availH - worldH * scale) * 0.5;

  return {
    scale,
    mapX: (wx) => offsetX + (wx - minX) * scale,
    mapY: (wy) => offsetY + (wy - minY) * scale,
  };
}

export function renderMinimap(ctx, session, width, height) {
  if (!ctx || !session) return;
  const { mapX, mapY, scale } = computeMinimapTransform(session.config.bounds, width, height);

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = 'rgba(17, 5, 9, 0.96)';
  ctx.fillRect(0, 0, width, height);

  // Subtle coordinate grid
  ctx.strokeStyle = 'rgba(248, 233, 238, 0.06)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(width * 0.5, 0);
  ctx.lineTo(width * 0.5, height);
  ctx.moveTo(0, height * 0.5);
  ctx.lineTo(width, height * 0.5);
  ctx.stroke();

  // Camera viewport indicator
  if (session.camera) {
    const cx = mapX(session.camera.x);
    const cy = mapY(session.camera.y);
    const cw = LOGICAL_VIEWPORT.width * scale;
    const ch = LOGICAL_VIEWPORT.height * scale;
    ctx.strokeStyle = 'rgba(255, 77, 109, 0.34)';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx, cy, cw, ch);
  }

  // Ladders
  ctx.strokeStyle = 'rgba(234, 182, 150, 0.55)';
  ctx.lineWidth = 1.5;
  for (const lad of session.ladders || []) {
    const lx = mapX(lad.x + lad.w * 0.5);
    ctx.beginPath();
    ctx.moveTo(lx, mapY(lad.y));
    ctx.lineTo(lx, mapY(lad.y + lad.h));
    ctx.stroke();
  }

  // Solid / moving platforms
  for (const p of session.platforms || []) {
    if (p.disabled) continue;
    ctx.fillStyle = p.style === 'energy_bridge'
      ? 'rgba(255, 77, 109, 0.55)'
      : p.style === 'brass_lift'
        ? '#d49b7c'
        : p.oneWay
          ? '#824d60'
          : '#5e3242';
    ctx.fillRect(
      mapX(p.x),
      mapY(p.y),
      Math.max(2, p.w * scale),
      Math.max(2, p.h * scale)
    );
  }

  // Crumbling floor tiles (not yet collapsed)
  for (const t of session.crumblingTiles || []) {
    if (t.state === 'collapsed') continue;
    ctx.fillStyle = t.state === 'cracking' ? PALETTE.solarAmber : '#8a6544';
    ctx.fillRect(
      mapX(t.x),
      mapY(t.y),
      Math.max(2, t.w * scale),
      Math.max(2, t.h * scale)
    );
  }

  // Checkpoints (small squares)
  for (const cp of session.checkpoints || []) {
    const x = mapX(cp.x);
    const y = mapY(cp.y) - 3;
    ctx.fillStyle = cp.activated ? PALETTE.emeraldValid : 'rgba(226, 234, 252, 0.45)';
    ctx.fillRect(x - 2.5, y - 2.5, 5, 5);
  }

  // Uncollected Star-Chart Fragments (gold diamonds)
  for (const f of session.fragments || []) {
    if (f.collected) continue;
    const x = mapX(f.x);
    const y = mapY(f.y);
    ctx.fillStyle = PALETTE.antiqueGold;
    ctx.beginPath();
    ctx.moveTo(x, y - 4);
    ctx.lineTo(x + 3.5, y);
    ctx.lineTo(x, y + 4);
    ctx.lineTo(x - 3.5, y);
    ctx.closePath();
    ctx.fill();
  }

  // Telescopes (cyan circles)
  for (const tel of session.telescopes || []) {
    const x = mapX(tel.x);
    const y = mapY(tel.y) - 3;
    ctx.fillStyle = PALETTE.electricCyan;
    ctx.beginPath();
    ctx.arc(x, y, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Optical Mirrors (angled bright cyan/silver ticks)
  for (const m of session.mirrors || []) {
    const x = mapX(m.x);
    const y = mapY(m.y);
    const rad = ((m.angleDeg || 0) * Math.PI) / 180;
    const dx = Math.cos(rad) * 4.5;
    const dy = Math.sin(rad) * 4.5;
    ctx.strokeStyle = m.rotatable ? '#ffb3c1' : '#d6b4be';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - dx, y - dy);
    ctx.lineTo(x + dx, y + dy);
    ctx.stroke();
  }

  // Astrolabe & Sub-Astrolabe
  if (session.config.subAstrolabePos && session.subAstrolabe) {
    const sx = mapX(session.config.subAstrolabePos.x);
    const sy = mapY(session.config.subAstrolabePos.y) - 3;
    ctx.strokeStyle = session.subAstrolabe.solved ? PALETTE.emeraldValid : PALETTE.solarAmber;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(sx, sy, 3.8, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (session.config.astrolabePos) {
    const ax = mapX(session.config.astrolabePos.x);
    const ay = mapY(session.config.astrolabePos.y) - 4;
    ctx.strokeStyle = session.astrolabe.solved ? PALETTE.emeraldValid : PALETTE.antiqueGold;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(ax, ay, 4.5, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Observatory Beacon
  if (session.beacon) {
    const bx = mapX(session.beacon.x);
    const by = mapY(session.beacon.y) - 4;
    ctx.fillStyle = session.beacon.activated ? PALETTE.emeraldValid : '#7cf5bf';
    ctx.beginPath();
    ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Live Player Marker (pulsing white + cyan ring)
  if (session.player) {
    const px = mapX(session.player.x + session.player.w * 0.5);
    const py = mapY(session.player.y + session.player.h * 0.5);
    const pulse = 5 + Math.sin((session.elapsed || 0) * 6) * 1.4;

    ctx.strokeStyle = PALETTE.electricCyan;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(px, py, pulse, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(px, py, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

export class ObservatoryMinimap {
  constructor() {
    this.panel = document.getElementById('minimap-panel');
    this.canvas = document.getElementById('minimap-canvas');
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
    this.toggleBtn = document.getElementById('btn-hud-map');
    this.closeBtn = document.getElementById('btn-minimap-close');

    // Open by default on wide desktop viewports, collapsed on narrow mobile screens
    this.enabled = typeof window !== 'undefined' ? window.innerWidth > 860 : false;
    this._bindEvents();
    this._syncButtonState();
  }

  _bindEvents() {
    this.toggleBtn?.addEventListener('click', () => this.toggle());
    this.closeBtn?.addEventListener('click', () => this.setEnabled(false));
  }

  _syncButtonState() {
    if (this.toggleBtn) {
      this.toggleBtn.setAttribute('aria-pressed', this.enabled ? 'true' : 'false');
      this.toggleBtn.title = this.enabled ? 'Hide Observatory Map (M)' : 'Show Observatory Map (M)';
    }
  }

  setEnabled(val) {
    this.enabled = Boolean(val);
    this._syncButtonState();
  }

  toggle() {
    this.setEnabled(!this.enabled);
  }

  update(session) {
    if (!this.panel) return;
    const canShow = Boolean(
      session &&
      (session.state === GAME_STATES.PLAYING || session.state === GAME_STATES.SITE_BRIEFING) &&
      this.enabled
    );
    this.panel.classList.toggle('hidden', !canShow);
    if (canShow && this.ctx && this.canvas) {
      renderMinimap(this.ctx, session, this.canvas.width, this.canvas.height);
    }
  }
}
