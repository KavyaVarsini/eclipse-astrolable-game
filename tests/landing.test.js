import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

function createMockElement(id = '', tag = 'div') {
  const listeners = new Map();
  const classes = new Set();
  if (id === 'intro-screen' || id === 'hud' || id === 'btn-install' || id === 'site-briefing') {
    classes.add('hidden');
  }
  const attrs = {};
  const el = {
    id,
    tagName: tag.toUpperCase(),
    open: false,
    width: 1280,
    height: 720,
    value: '',
    checked: false,
    textContent: '',
    innerHTML: '',
    title: '',
    dataset: {},
    children: [],
    style: { setProperty: () => {} },
    classList: {
      add: (...cls) => cls.forEach((c) => classes.add(c)),
      remove: (...cls) => cls.forEach((c) => classes.delete(c)),
      contains: (c) => classes.has(c),
      toggle: (c, force) => {
        const shouldHave = force === undefined ? !classes.has(c) : Boolean(force);
        if (shouldHave) classes.add(c);
        else classes.delete(c);
        return shouldHave;
      },
    },
    setAttribute: (k, v) => { attrs[k] = String(v); },
    getAttribute: (k) => attrs[k] ?? null,
    appendChild: (child) => {
      el.children.push(child);
      return child;
    },
    querySelectorAll: () => [],
    querySelector: () => null,
    closest: () => null,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720, right: 1280, bottom: 720 }),
    getContext: () => ({
      clearRect: () => {},
      fillRect: () => {},
      strokeRect: () => {},
      beginPath: () => {},
      closePath: () => {},
      moveTo: () => {},
      lineTo: () => {},
      quadraticCurveTo: () => {},
      arc: () => {},
      fill: () => {},
      stroke: () => {},
      save: () => {},
      restore: () => {},
      translate: () => {},
      rotate: () => {},
      clip: () => {},
      roundRect: () => {},
      fillText: () => {},
      measureText: () => ({ width: 50 }),
      createLinearGradient: () => ({ addColorStop: () => {} }),
      createRadialGradient: () => ({ addColorStop: () => {} }),
    }),
    showModal: () => { el.open = true; },
    close: () => { el.open = false; },
    addEventListener: (type, fn) => {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    removeEventListener: (type, fn) => {
      const list = listeners.get(type) || [];
      listeners.set(type, list.filter((f) => f !== fn));
    },
    click: () => {
      for (const fn of listeners.get('click') || []) {
        fn({ currentTarget: el, target: el, preventDefault: () => {} });
      }
    },
    dispatchEvent: (ev) => {
      for (const fn of listeners.get(ev.type) || []) {
        fn(ev);
      }
    },
    _listeners: listeners,
  };
  return el;
}

describe('Landing Page Navigation & Main Menu Controls', () => {
  it('declares all required landing page controls and valid dialog close targets in index.html', () => {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

    for (const id of [
      'menu-screen',
      'menu-bg-canvas',
      'btn-menu-fullscreen',
      'btn-play',
      'btn-levels',
      'btn-how',
      'btn-settings',
      'btn-install',
      'intro-screen',
      'btn-intro-back',
      'btn-intro-briefing',
      'btn-intro-start',
      'dialog-levels',
      'dialog-how',
      'dialog-settings',
    ]) {
      assert.match(html, new RegExp(`id="${id}"`), `Missing #${id} in index.html`);
    }

    const closeTargets = [...html.matchAll(/data-close="([^"]+)"/g)].map((m) => m[1]);
    assert.ok(closeTargets.length >= 3);
    for (const targetId of closeTargets) {
      assert.match(html, new RegExp(`<dialog[^>]*id="${targetId}"`), `data-close="${targetId}" does not match a <dialog>`);
    }
  });

  it('wires landing page buttons, home navigation, modal close controls, and PWA install without frame-loop listener leaks', async () => {
    const elements = new Map();
    const getEl = (id) => {
      if (!elements.has(id)) elements.set(id, createMockElement(id));
      return elements.get(id);
    };

    const closeLevels = createMockElement('', 'button');
    closeLevels.dataset.close = 'dialog-levels';
    const closeHow = createMockElement('', 'button');
    closeHow.dataset.close = 'dialog-how';
    const closeSettings = createMockElement('', 'button');
    closeSettings.dataset.close = 'dialog-settings';

    const winListeners = new Map();
    const rafCallbacks = [];

    const prevWindow = globalThis.window;
    const prevDocument = globalThis.document;
    const prevRaf = globalThis.requestAnimationFrame;

    globalThis.window = {
      innerWidth: 1280,
      innerHeight: 720,
      matchMedia: () => ({ matches: false }),
      navigator: {},
      addEventListener: (type, fn) => {
        if (!winListeners.has(type)) winListeners.set(type, []);
        winListeners.get(type).push(fn);
      },
      removeEventListener: (type, fn) => {
        const list = winListeners.get(type) || [];
        winListeners.set(type, list.filter((f) => f !== fn));
      },
    };
    globalThis.document = {
      hidden: false,
      activeElement: null,
      documentElement: createMockElement('html', 'html'),
      getElementById: getEl,
      createElement: (tag) => createMockElement('', tag),
      querySelectorAll: (sel) => (sel === '[data-close]' ? [closeLevels, closeHow, closeSettings] : []),
      querySelector: () => null,
      addEventListener: () => {},
    };
    globalThis.requestAnimationFrame = (cb) => {
      rafCallbacks.push(cb);
      return rafCallbacks.length;
    };

    try {
      await import(`../src/main.js?landingTest=${Date.now()}`);

      const menuScreen = getEl('menu-screen');
      const introScreen = getEl('intro-screen');
      const dialogLevels = getEl('dialog-levels');
      const dialogHow = getEl('dialog-how');
      const dialogSettings = getEl('dialog-settings');
      const btnInstall = getEl('btn-install');

      // 1. Trigger beforeinstallprompt and step several animation frames:
      //    btn-install must stay visible and listener count must not grow per frame.
      const beforeInstallCount = (winListeners.get('beforeinstallprompt') || []).length;
      assert.equal(beforeInstallCount, 1);

      for (const fn of winListeners.get('beforeinstallprompt') || []) {
        fn({ preventDefault: () => {}, prompt: async () => {}, userChoice: Promise.resolve({ outcome: 'dismissed' }) });
      }
      assert.equal(btnInstall.classList.contains('hidden'), false);

      // Step 5 frames
      for (let i = 0; i < 5; i++) {
        const cb = rafCallbacks.shift();
        if (cb) cb(100 + i * 16);
      }
      assert.equal((winListeners.get('beforeinstallprompt') || []).length, 1);
      assert.equal(btnInstall.classList.contains('hidden'), false);

      // 2. Click "Begin Expedition" (Start/Play button) -> opens intro screen; Back returns to landing page
      getEl('btn-play').click();
      assert.equal(menuScreen.classList.contains('hidden'), true);
      assert.equal(introScreen.classList.contains('hidden'), false);
      assert.equal(getEl('intro-title').textContent, 'The Forgotten Observatory');

      getEl('btn-intro-back').click();
      assert.equal(introScreen.classList.contains('hidden'), true);
      assert.equal(menuScreen.classList.contains('hidden'), false);

      // 3. Click "Select Observatory" -> opens levels modal with 4 level cards, close button closes it
      getEl('btn-levels').click();
      assert.equal(dialogLevels.open, true);
      assert.equal(getEl('level-grid').children.length, 4);
      closeLevels.click();
      assert.equal(dialogLevels.open, false);

      // 4. Click "How to Play" -> opens manual modal, close button closes it
      getEl('btn-how').click();
      assert.equal(dialogHow.open, true);
      closeHow.click();
      assert.equal(dialogHow.open, false);

      // 5. Click "Audio & Settings" -> opens settings modal, close button closes it
      getEl('btn-settings').click();
      assert.equal(dialogSettings.open, true);
      closeSettings.click();
      assert.equal(dialogSettings.open, false);
    } finally {
      globalThis.window = prevWindow;
      globalThis.document = prevDocument;
      globalThis.requestAnimationFrame = prevRaf;
    }
  });
});
