import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { GAME_STATES } from '../src/core/constants.js';
import { GameSession } from '../src/engine/game.js';
import { LEVEL_1 } from '../src/levels/level1.js';
import { InstrumentUI } from '../src/ui/modals.js';

describe('Interactive Game Elements', () => {
  it('verifies all in-game HUD, Telescope, and Astrolabe buttons exist in index.html', () => {
    const html = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8');
    for (const id of [
      'btn-hud-map',
      'btn-minimap-close',
      'btn-hud-fullscreen',
      'btn-hud-mute',
      'btn-hud-pause',
      'btn-tel-record',
      'btn-tel-close',
      'btn-astro-engage',
      'btn-astro-close',
      'astro-rings-controls',
    ]) {
      assert.match(html, new RegExp(`id="${id}"`), `Missing #${id}`);
    }
  });

  it('operates Telescope Record/Close and Astrolabe ring mini-buttons & Engage Alignment', () => {
    const prevDoc = globalThis.document;
    const prevWin = globalThis.window;
    const elements = new Map();

    const makeEl = (id = '', tag = 'div') => {
      const listeners = new Map();
      const el = {
        id,
        tagName: tag.toUpperCase(),
        open: false,
        width: 520,
        height: 400,
        textContent: '',
        innerHTML: '',
        className: '',
        dataset: {},
        children: [],
        showModal: () => { el.open = true; },
        close: () => { el.open = false; },
        appendChild: (c) => { el.children.push(c); return c; },
        closest: () => null,
        getBoundingClientRect: () => ({ left: 0, top: 0, width: 520, height: 400 }),
        getContext: () => new Proxy({
          createRadialGradient: () => ({ addColorStop: () => {} }),
          createLinearGradient: () => ({ addColorStop: () => {} }),
        }, {
          get(target, prop) {
            if (prop in target) return target[prop];
            return () => {};
          },
        }),
        addEventListener: (t, fn) => {
          if (!listeners.has(t)) listeners.set(t, []);
          listeners.get(t).push(fn);
        },
        click: () => {
          for (const fn of listeners.get('click') || []) fn({ target: el, currentTarget: el, preventDefault: () => {} });
        },
      };
      return el;
    };

    const getEl = (id) => {
      if (!elements.has(id)) elements.set(id, makeEl(id));
      return elements.get(id);
    };

    globalThis.window = { addEventListener: () => {} };
    globalThis.document = {
      getElementById: getEl,
      createElement: (tag) => makeEl('', tag),
    };

    try {
      let exited = 0;
      const ui = new InstrumentUI(null, () => { exited += 1; });
      const session = new GameSession(LEVEL_1);
      session.startPlaying();

      // Open Telescope and click Close
      session.interactWith({ kind: 'telescope', item: session.telescopes[0] });
      ui.syncWithSession(session);
      assert.equal(getEl('dialog-telescope').open, true);
      getEl('btn-tel-close').click();
      assert.equal(getEl('dialog-telescope').open, false);
      assert.equal(exited, 1);

      // Open Astrolabe, click Engage Alignment, and click Close
      session.interactWith({ kind: 'astrolabe', item: session.astrolabe });
      ui.syncWithSession(session);
      assert.equal(getEl('dialog-astrolabe').open, true);
      assert.equal(getEl('astro-rings-controls').children.length, session.astrolabe.rings.length);

      getEl('btn-astro-engage').click();
      assert.equal(session.astrolabe.solved, false); // prerequisites not met yet
      getEl('btn-astro-close').click();
      assert.equal(getEl('dialog-astrolabe').open, false);
      assert.equal(exited, 2);
    } finally {
      globalThis.document = prevDoc;
      globalThis.window = prevWin;
    }
  });
});
