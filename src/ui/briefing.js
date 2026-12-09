/**
 * 5-Step Pre-Game Interactive Tutorial ("Site Briefing") with Live UI Spotlighting.
 */

import { GAME_STATES } from '../core/constants.js';

const STEPS = [
  {
    id: 'objective',
    tag: 'STEP 1 OF 5 · MISSION DIRECTIVE',
    title: 'Observatory & Live Objective',
    selector: '.hud-level-group',
    pad: 6,
    body: () =>
      'This card displays your current Observatory Act and a live mission directive. It updates automatically as you collect star-chart fragments, lock telescope bearings, align optics, and unlock the Astrolabe.',
  },
  {
    id: 'dawn',
    tag: 'STEP 2 OF 5 · TIME & ECLIPSE HAZARDS',
    title: 'Dawn Countdown & Solar Shadows',
    selector: '.hud-dawn-group',
    pad: 6,
    body: () =>
      'Complete the restoration before the Dawn Countdown reaches 00:00. Watch the Shadow status pill: Penumbra slows your movement, while Umbra Warning alerts you before deadly solar umbras strike.',
  },
  {
    id: 'telemetry',
    tag: 'STEP 3 OF 5 · RESTORATION TELEMETRY',
    title: 'Charts, Bearings & Optics Status',
    selector: '.hud-progress-group',
    pad: 6,
    body: () =>
      'Monitor every subsystem here: Star-Chart Fragments (Charts), Telescope Star Bearings (Bearings), active Prism Apertures (Optics), Astrolabe lock state, Checkpoints, and your live Score.',
  },
  {
    id: 'world',
    tag: 'STEP 4 OF 5 · THE OBSERVATORY FLOOR',
    title: 'Explore, Triangulate & Redirect Light',
    selector: '#game-canvas',
    pad: 2,
    body: () =>
      'Traverse marble balconies and climb ladders while avoiding 2.0-second crumbling tiles. Record 3 intersecting star bearings at Telescopes, rotate Optical Mirrors into crystal apertures, align the Astrolabe, and activate the Control Beacon.',
  },
  {
    id: 'controls',
    tag: 'STEP 5 OF 5 · CONTROLS & QUICK MENU',
    title: 'Field Controls & Audio / Pause',
    getSelector: () => {
      const tc = document.getElementById('touch-controls');
      return tc && !tc.classList.contains('hidden') ? '#touch-controls' : '.hud-actions';
    },
    pad: 8,
    body: () => {
      const tc = document.getElementById('touch-controls');
      if (tc && !tc.classList.contains('hidden')) {
        return 'Use the on-screen D-Pad to move & climb ladders, JUMP to leap, E to operate nearby Telescopes/Astrolabes/Beacons, and ↺ Q / ↻ R to rotate mirrors. Top-right buttons toggle fullscreen, audio, and pause.';
      }
      return 'Move with A/D or Arrow Keys, Jump with Space, Climb with W/S, Interact with E, Rotate Mirrors/Rings with Q/R or Mouse, and press Esc (or these top-right buttons) for Fullscreen, Mute, or Pause.';
    },
  },
];

export class SiteBriefing {
  constructor(audio, onComplete) {
    this.audio = audio;
    this.onComplete = onComplete;

    this.root = document.getElementById('site-briefing');
    this.spotlight = document.getElementById('briefing-spotlight');
    this.card = document.getElementById('briefing-card');
    this.tagEl = document.getElementById('briefing-tag');
    this.titleEl = document.getElementById('briefing-title');
    this.bodyEl = document.getElementById('briefing-body');
    this.dotsEl = document.getElementById('briefing-dots');
    this.prevBtn = document.getElementById('btn-briefing-prev');
    this.nextBtn = document.getElementById('btn-briefing-next');
    this.skipBtn = document.getElementById('btn-briefing-skip');

    this.active = false;
    this.stepIndex = 0;

    this._bindEvents();
  }

  _bindEvents() {
    if (!this.root) return;

    this.prevBtn?.addEventListener('click', () => this.prev());
    this.nextBtn?.addEventListener('click', () => this.next());
    this.skipBtn?.addEventListener('click', () => this.finish());

    window.addEventListener('resize', () => {
      if (this.active) this._positionSpotlightAndCard();
    });

    window.addEventListener('keydown', (e) => {
      if (!this.active) return;
      if (e.code === 'Space' || e.code === 'Enter') {
        const focusedBtn = e.target?.closest?.('button');
        if (focusedBtn && this.root?.contains(focusedBtn) && focusedBtn !== this.nextBtn) {
          e.preventDefault();
          e.stopPropagation();
          focusedBtn.click();
          return;
        }
      }
      if (e.code === 'ArrowRight' || e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        this.next();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        e.stopPropagation();
        this.prev();
      } else if (e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        this.finish();
      }
    }, true);
  }

  start() {
    if (!this.root) {
      this.onComplete?.();
      return;
    }
    this.active = true;
    this.stepIndex = 0;
    this.root.classList.remove('hidden');
    this._renderStep();
  }

  stop() {
    this.active = false;
    this.root?.classList.add('hidden');
  }

  prev() {
    if (!this.active || this.stepIndex <= 0) return;
    this.stepIndex -= 1;
    this.audio?.playAstrolabeTick?.();
    this._renderStep();
  }

  next() {
    if (!this.active) return;
    if (this.stepIndex >= STEPS.length - 1) {
      this.finish();
      return;
    }
    this.stepIndex += 1;
    this.audio?.playAstrolabeTick?.();
    this._renderStep();
  }

  finish() {
    if (!this.active) return;
    this.stop();
    this.audio?.playRayActivate?.();
    this.onComplete?.();
  }

  syncWithSession(session) {
    if (!session) {
      if (this.active) this.stop();
      return;
    }
    if (session.state === GAME_STATES.SITE_BRIEFING) {
      if (!this.active) {
        this.start();
      } else {
        this._positionSpotlightAndCard();
      }
    } else if (this.active) {
      this.stop();
    }
  }

  _renderStep() {
    const step = STEPS[this.stepIndex];
    if (!step) return;

    this.tagEl.textContent = step.tag;
    this.titleEl.textContent = step.title;
    this.bodyEl.textContent = step.body();

    // Render clickable step dots
    if (this.dotsEl) {
      this.dotsEl.innerHTML = '';
      STEPS.forEach((s, idx) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = `briefing-dot ${idx === this.stepIndex ? 'active' : idx < this.stepIndex ? 'done' : ''}`;
        dot.setAttribute('aria-label', `Go to step ${idx + 1}: ${s.title}`);
        dot.addEventListener('click', () => {
          this.stepIndex = idx;
          this.audio?.playAstrolabeTick?.();
          this._renderStep();
        });
        this.dotsEl.appendChild(dot);
      });
    }

    if (this.prevBtn) {
      this.prevBtn.disabled = this.stepIndex === 0;
    }
    if (this.nextBtn) {
      this.nextBtn.textContent = this.stepIndex === STEPS.length - 1 ? 'Launch Expedition' : 'Next →';
    }

    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => this._positionSpotlightAndCard());
    } else {
      this._positionSpotlightAndCard();
    }
  }

  _positionSpotlightAndCard() {
    if (!this.active || !this.spotlight || !this.card) return;
    const step = STEPS[this.stepIndex];
    const selector = step.getSelector ? step.getSelector() : step.selector;
    const target = selector ? document.querySelector(selector) : null;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const pad = step.pad ?? 6;

    let rect = { left: vw * 0.1, top: vh * 0.2, width: vw * 0.8, height: vh * 0.5, right: vw * 0.9, bottom: vh * 0.7 };
    if (target) {
      const r = target.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        const left = Math.max(4, r.left - pad);
        const top = Math.max(4, r.top - pad);
        const right = Math.min(vw - 4, r.right + pad);
        const bottom = Math.min(vh - 4, r.bottom + pad);
        rect = {
          left,
          top,
          right,
          bottom,
          width: Math.max(24, right - left),
          height: Math.max(24, bottom - top),
        };
      }
    }

    this.spotlight.style.left = `${rect.left}px`;
    this.spotlight.style.top = `${rect.top}px`;
    this.spotlight.style.width = `${rect.width}px`;
    this.spotlight.style.height = `${rect.height}px`;

    // Measure card and place cleanly without obscuring spotlight target
    const cardRect = this.card.getBoundingClientRect();
    const cardW = cardRect.width || Math.min(420, vw - 24);
    const cardH = cardRect.height || 210;
    const margin = 12;
    const gap = 14;

    const targetCenterX = rect.left + rect.width * 0.5;
    const cardLeft = Math.max(margin, Math.min(vw - cardW - margin, targetCenterX - cardW * 0.5));

    let cardTop;
    const spaceBelow = vh - rect.bottom - gap - margin;
    const spaceAbove = rect.top - gap - margin;
    const targetInUpperHalf = rect.top + rect.height * 0.5 < vh * 0.5;

    if (targetInUpperHalf && spaceBelow >= cardH) {
      cardTop = rect.bottom + gap;
    } else if (!targetInUpperHalf && spaceAbove >= cardH) {
      cardTop = rect.top - gap - cardH;
    } else if (spaceBelow >= cardH) {
      cardTop = rect.bottom + gap;
    } else if (spaceAbove >= cardH) {
      cardTop = rect.top - gap - cardH;
    } else {
      // Fallback for large targets like full #game-canvas: anchor near bottom without leaving viewport
      cardTop = Math.max(margin, vh - cardH - 16);
    }

    this.card.style.left = `${cardLeft}px`;
    this.card.style.top = `${cardTop}px`;
  }
}

export { STEPS as SITE_BRIEFING_STEPS };
