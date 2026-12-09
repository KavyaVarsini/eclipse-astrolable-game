import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

function createMockEl(id = '', tag = 'div') {
  const listeners = new Map();
  const classes = new Set();
  if (['intro-screen', 'hud', 'btn-install', 'site-briefing'].includes(id)) {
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
    disabled: false,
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
    appendChild: (c) => { el.children.push(c); return c; },
    contains: () => false,
    closest: () => null,
    querySelectorAll: () => [],
    querySelector: () => null,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720, right: 1280, bottom: 720 }),
    getContext: () => new Proxy({
      measureText: () => ({ width: 50 }),
      createLinearGradient: () => ({ addColorStop: () => {} }),
      createRadialGradient: () => ({ addColorStop: () => {} }),
    }, {
      get(target, prop) {
        if (prop in target) return target[prop];
        return () => {};
      },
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
    trigger: (type, extra = {}) => {
      for (const fn of listeners.get(type) || []) {
        fn({ currentTarget: el, target: el, preventDefault: () => {}, stopPropagation: () => {}, ...extra });
      }
    },
  };
  return el;
}

describe('Main Menu & Pause Menu Transitions', () => {
  it('routes every menu option, settings control, and pause transition to the expected screen/state', async () => {
    const elements = new Map();
    const getEl = (id) => {
      if (!elements.has(id)) elements.set(id, createMockEl(id));
      return elements.get(id);
    };

    const storeData = new Map();
    const rafQueue = [];

    const prevWin = globalThis.window;
    const prevDoc = globalThis.document;
    const prevRaf = globalThis.requestAnimationFrame;

    globalThis.window = {
      innerWidth: 1280,
      innerHeight: 720,
      localStorage: {
        getItem: (k) => storeData.get(k) ?? null,
        setItem: (k, v) => { storeData.set(k, String(v)); },
      },
      matchMedia: () => ({ matches: false }),
      navigator: {},
      addEventListener: () => {},
      removeEventListener: () => {},
    };
    globalThis.document = {
      hidden: false,
      activeElement: null,
      documentElement: createMockEl('html', 'html'),
      getElementById: getEl,
      createElement: (tag) => createMockEl('', tag),
      querySelectorAll: () => [],
      querySelector: () => null,
      addEventListener: () => {},
    };
    globalThis.requestAnimationFrame = (cb) => {
      rafQueue.push(cb);
      return rafQueue.length;
    };

    try {
      await import(`../src/main.js?menuTest=${Date.now()}`);

      // Pre-seed unlockedLevel = 3 in storage so Begin Expedition picks Act 3
      storeData.set(
        'g1721_eclipse_astrolabe_save_v1',
        JSON.stringify({ unlockedLevel: 3, siteBriefingSeen: true, bestScores: { 1: 2400 }, bestStars: { 1: 3 } })
      );

      // 1. Begin Expedition opens Intro for unlockedLevel (Act 3)
      getEl('btn-play').trigger('click');
      assert.equal(getEl('menu-screen').classList.contains('hidden'), true);
      assert.equal(getEl('intro-screen').classList.contains('hidden'), false);
      assert.equal(getEl('intro-title').textContent, 'The Umbra Labyrinth');

      // Back returns to Main Menu
      getEl('btn-intro-back').trigger('click');
      assert.equal(getEl('menu-screen').classList.contains('hidden'), false);
      assert.equal(getEl('intro-screen').classList.contains('hidden'), true);

      // 2. Select Observatory opens Level Grid and clicking Act 2 opens Act 2 Intro
      getEl('btn-levels').trigger('click');
      assert.equal(getEl('dialog-levels').open, true);
      const cards = getEl('level-grid').children;
      assert.equal(cards.length, 4);
      cards[1].trigger('click');
      assert.equal(getEl('dialog-levels').open, false);
      assert.equal(getEl('intro-title').textContent, 'The Shattered Balconies');

      // 3. Enter Observatory starts gameplay & shows HUD
      getEl('btn-intro-start').trigger('click');
      assert.equal(getEl('intro-screen').classList.contains('hidden'), true);
      assert.equal(getEl('hud').classList.contains('hidden'), false);

      // Step one frame so session updates HUD
      rafQueue.shift()?.(32);
      assert.match(getEl('hud-level-name').textContent, /Act 2/);

      // 4. Pause button opens Pause Dialog on next frame
      getEl('btn-hud-pause').trigger('click');
      rafQueue.shift()?.(48);
      assert.equal(getEl('dialog-pause').open, true);

      // 5. Pause -> How to Play & Audio Settings open their dialogs
      getEl('btn-pause-how').trigger('click');
      assert.equal(getEl('dialog-how').open, true);
      getEl('dialog-how').close();

      getEl('btn-pause-settings').trigger('click');
      assert.equal(getEl('dialog-settings').open, true);
      getEl('vol-master').value = '40';
      getEl('vol-master').trigger('input');
      assert.equal(getEl('val-master').textContent, '40%');
      getEl('chk-briefing-always').checked = true;
      getEl('chk-briefing-always').trigger('change');

      // 6. Pause -> Main Menu cleanly closes all dialogs & returns to Main Menu
      getEl('btn-pause-menu').trigger('click');
      assert.equal(getEl('dialog-pause').open, false);
      assert.equal(getEl('dialog-settings').open, false);
      assert.equal(getEl('hud').classList.contains('hidden'), true);
      assert.equal(getEl('menu-screen').classList.contains('hidden'), false);
    } finally {
      globalThis.window = prevWin;
      globalThis.document = prevDoc;
      globalThis.requestAnimationFrame = prevRaf;
    }
  });
});
