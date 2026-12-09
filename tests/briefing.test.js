import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { GAME_STATES } from '../src/core/constants.js';
import { GameSession } from '../src/engine/game.js';
import { LEVEL_1 } from '../src/levels/level1.js';
import { SITE_BRIEFING_STEPS, SiteBriefing } from '../src/ui/briefing.js';

function createBriefingDomMock() {
  const elements = new Map();
  const winListeners = [];

  const makeEl = (id = '', tag = 'div') => {
    const listeners = new Map();
    const classes = new Set(id === 'site-briefing' ? ['hidden'] : []);
    const el = {
      id,
      tagName: tag.toUpperCase(),
      textContent: '',
      innerHTML: '',
      disabled: false,
      className: '',
      children: [],
      style: {},
      classList: {
        add: (...cls) => cls.forEach((c) => classes.add(c)),
        remove: (...cls) => cls.forEach((c) => classes.delete(c)),
        contains: (c) => classes.has(c),
      },
      setAttribute: () => {},
      appendChild: (c) => { el.children.push(c); return c; },
      contains: (node) => node === el || el.children.includes(node) || [
        'btn-briefing-prev',
        'btn-briefing-next',
        'btn-briefing-skip',
      ].includes(node?.id),
      closest: (sel) => (sel === 'button' && el.tagName === 'BUTTON' ? el : null),
      getBoundingClientRect: () => ({ left: 20, top: 20, width: 320, height: 120, right: 340, bottom: 140 }),
      addEventListener: (type, fn) => {
        if (!listeners.has(type)) listeners.set(type, []);
        listeners.get(type).push(fn);
      },
      click: () => {
        for (const fn of listeners.get('click') || []) fn({ target: el, currentTarget: el });
      },
    };
    return el;
  };

  for (const id of [
    'site-briefing',
    'briefing-spotlight',
    'briefing-card',
    'briefing-tag',
    'briefing-title',
    'briefing-body',
    'briefing-dots',
  ]) {
    elements.set(id, makeEl(id, 'div'));
  }
  for (const id of ['btn-briefing-prev', 'btn-briefing-next', 'btn-briefing-skip']) {
    elements.set(id, makeEl(id, 'button'));
  }

  return {
    elements,
    winListeners,
    doc: {
      getElementById: (id) => elements.get(id) || null,
      createElement: (tag) => makeEl('', tag),
      querySelector: () => makeEl('target'),
    },
    win: {
      innerWidth: 1280,
      innerHeight: 720,
      addEventListener: (type, fn, capture) => {
        winListeners.push({ type, fn, capture });
      },
    },
  };
}

describe('Site Briefing Pre-Game Interactive Tutorial', () => {
  it('defines 5 structured spotlight steps', () => {
    assert.equal(SITE_BRIEFING_STEPS.length, 5);
    for (const step of SITE_BRIEFING_STEPS) {
      assert.ok(step.id && step.title && step.tag);
      assert.ok(step.selector || typeof step.getSelector === 'function');
      assert.equal(typeof step.body, 'function');
    }
  });

  it('pauses dawn timer and player movement during SITE_BRIEFING until gameplay starts', () => {
    const session = new GameSession(LEVEL_1, null);
    session.startSiteBriefing();
    assert.equal(session.state, GAME_STATES.SITE_BRIEFING);

    const initialDawn = session.dawnTimeLeft;
    const initialX = session.player.x;
    const mockInput = {
      isDown: () => true,
      wasPressed: () => false,
      mouse: { down: false, justClicked: false, logicalX: 0, logicalY: 0 },
    };

    for (let i = 0; i < 30; i++) {
      session.update(0.05, mockInput);
    }

    assert.equal(session.dawnTimeLeft, initialDawn);
    assert.equal(session.player.x, initialX);

    session.startPlaying();
    assert.equal(session.state, GAME_STATES.PLAYING);
    session.update(0.05, mockInput);
    assert.ok(session.dawnTimeLeft < initialDawn);
  });

  it('supports interactive step navigation, step dots, replay/restart, skip/exit, and focused button Enter/Space', () => {
    const prevWindow = globalThis.window;
    const prevDocument = globalThis.document;
    const mock = createBriefingDomMock();
    globalThis.window = mock.win;
    globalThis.document = mock.doc;

    try {
      const session = new GameSession(LEVEL_1, null);
      let completedCount = 0;
      const briefing = new SiteBriefing(null, () => {
        completedCount += 1;
        session.startPlaying();
      });

      // Start tutorial
      session.startSiteBriefing();
      briefing.syncWithSession(session);
      assert.equal(briefing.active, true);
      assert.equal(briefing.stepIndex, 0);
      assert.equal(mock.elements.get('site-briefing').classList.contains('hidden'), false);
      assert.equal(mock.elements.get('btn-briefing-prev').disabled, true);
      assert.equal(mock.elements.get('briefing-dots').children.length, 5);

      // Next & Back navigation
      mock.elements.get('btn-briefing-next').click();
      assert.equal(briefing.stepIndex, 1);
      assert.equal(mock.elements.get('btn-briefing-prev').disabled, false);

      mock.elements.get('btn-briefing-prev').click();
      assert.equal(briefing.stepIndex, 0);

      // Jump via step dot to final step
      mock.elements.get('briefing-dots').children[4].click();
      assert.equal(briefing.stepIndex, 4);
      assert.equal(mock.elements.get('btn-briefing-next').textContent, 'Launch Expedition');

      // Pressing Enter while focused on Skip activates Skip instead of advancing Next
      const keyHandler = mock.winListeners.find((l) => l.type === 'keydown').fn;
      let prevented = false;
      let stopped = false;
      keyHandler({
        code: 'Enter',
        target: mock.elements.get('btn-briefing-skip'),
        preventDefault: () => { prevented = true; },
        stopPropagation: () => { stopped = true; },
      });
      assert.equal(prevented, true);
      assert.equal(stopped, true);
      assert.equal(briefing.active, false);
      assert.equal(completedCount, 1);
      assert.equal(session.state, GAME_STATES.PLAYING);

      // Replay / Restart tutorial resets stepIndex to 0
      session.startSiteBriefing();
      briefing.syncWithSession(session);
      assert.equal(briefing.active, true);
      assert.equal(briefing.stepIndex, 0);

      // Keyboard ArrowRight advances and Escape exits back into gameplay
      keyHandler({
        code: 'ArrowRight',
        target: null,
        preventDefault: () => {},
        stopPropagation: () => {},
      });
      assert.equal(briefing.stepIndex, 1);

      keyHandler({
        code: 'Escape',
        target: null,
        preventDefault: () => {},
        stopPropagation: () => {},
      });
      assert.equal(briefing.active, false);
      assert.equal(completedCount, 2);
      assert.equal(session.state, GAME_STATES.PLAYING);
    } finally {
      globalThis.window = prevWindow;
      globalThis.document = prevDocument;
    }
  });
});
