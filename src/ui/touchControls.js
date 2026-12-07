/**
 * On-screen mobile & touch controls controller.
 * Supports simultaneous multi-touch (e.g., holding movement while tapping Jump/Interact).
 */

import { GAME_STATES } from '../core/constants.js';

export class TouchControls {
  constructor(input) {
    this.input = input;
    this.root = document.getElementById('touch-controls');
    this.interactBtn = document.getElementById('touch-btn-interact');
    this.interactLabel = document.getElementById('touch-interact-label');
    this.rotateQBtn = document.getElementById('touch-btn-q');
    this.rotateRBtn = document.getElementById('touch-btn-r');
    this.buttons = this.root ? Array.from(this.root.querySelectorAll('[data-code]')) : [];

    // Maps active pointerId -> { btn, code }
    this.activePointers = new Map();
    this.mode = 'auto';
    this.scale = 1.0;
    this.opacity = 0.85;

    this._bindEvents();
  }

  setMode(mode) {
    this.mode = mode === 'on' || mode === 'off' ? mode : 'auto';
  }

  applyLayout({ scale, opacity } = {}) {
    if (typeof scale === 'number' && Number.isFinite(scale)) {
      this.scale = Math.max(0.75, Math.min(1.35, scale));
    }
    if (typeof opacity === 'number' && Number.isFinite(opacity)) {
      this.opacity = Math.max(0.35, Math.min(1.0, opacity));
    }
    if (this.root?.style?.setProperty) {
      this.root.style.setProperty('--touch-scale', String(this.scale));
      this.root.style.setProperty('--touch-opacity', String(this.opacity));
    }
  }

  _shouldShow() {
    if (this.mode === 'on') return true;
    if (this.mode === 'off') return false;
    const coarse = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
    const hasTouch = (navigator.maxTouchPoints || 0) > 0 || 'ontouchstart' in window;
    const narrowViewport = window.innerWidth <= 860;
    return coarse || hasTouch || narrowViewport;
  }

  _syncCodeState(code) {
    let held = false;
    for (const entry of this.activePointers.values()) {
      if (entry.code === code) {
        held = true;
        break;
      }
    }
    this.input.setVirtualKey(code, held);
    for (const btn of this.buttons) {
      if (btn.dataset.code === code) {
        btn.classList.toggle('pressed', held);
      }
    }
  }

  _releasePointer(pointerId) {
    const entry = this.activePointers.get(pointerId);
    if (!entry) return;
    this.activePointers.delete(pointerId);
    this._syncCodeState(entry.code);
  }

  releaseAll() {
    this.activePointers.clear();
    for (const btn of this.buttons) {
      btn.classList.remove('pressed');
    }
    this.input.clearVirtualKeys();
  }

  _bindEvents() {
    if (!this.root) return;

    for (const btn of this.buttons) {
      const code = btn.dataset.code;
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        try {
          btn.setPointerCapture(e.pointerId);
        } catch {
          // Ignore capture errors on synthetic events
        }
        this.activePointers.set(e.pointerId, { btn, code });
        this._syncCodeState(code);
      });

      const onRelease = (e) => {
        this._releasePointer(e.pointerId);
      };

      btn.addEventListener('pointerup', onRelease);
      btn.addEventListener('pointercancel', onRelease);
      btn.addEventListener('lostpointercapture', onRelease);
    }

    window.addEventListener('blur', () => this.releaseAll());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.releaseAll();
    });
  }

  update(session) {
    if (!this.root) return;

    const inPlayOrBriefing = Boolean(
      session && (session.state === GAME_STATES.PLAYING || session.state === GAME_STATES.SITE_BRIEFING)
    );
    const visible = Boolean(inPlayOrBriefing && this._shouldShow());
    this.root.classList.toggle('hidden', !visible);

    if (!visible || session.state !== GAME_STATES.PLAYING) {
      if (this.activePointers.size > 0) {
        this.releaseAll();
      } else {
        this.input.clearVirtualKeys();
      }
      if (!visible) return;
    }

    // Highlight contextual interact & mirror/astrolabe rotate buttons
    const target = session.nearbyInteractable;
    if (this.interactBtn && this.interactLabel) {
      this.interactBtn.classList.toggle('active-target', Boolean(target));
      if (!target) {
        this.interactLabel.textContent = 'Act';
      } else if (target.kind === 'telescope') {
        this.interactLabel.textContent = 'Scope';
      } else if (target.kind === 'astrolabe' || target.kind === 'sub_astrolabe') {
        this.interactLabel.textContent = 'Astro';
      } else if (target.kind === 'mirror') {
        this.interactLabel.textContent = '+15°';
      } else if (target.kind === 'beacon') {
        this.interactLabel.textContent = 'Beacon';
      } else {
        this.interactLabel.textContent = 'Act';
      }
    }

    const canRotate = Boolean(
      target && (target.kind === 'mirror' || target.kind === 'astrolabe' || target.kind === 'sub_astrolabe')
    );
    this.rotateQBtn?.classList.toggle('active-target', canRotate);
    this.rotateRBtn?.classList.toggle('active-target', canRotate);
  }
}
