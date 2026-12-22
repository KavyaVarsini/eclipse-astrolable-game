import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { InputManager } from '../src/core/input.js';
import { TouchControls } from '../src/ui/touchControls.js';

describe('InputManager Virtual Touch Controls', () => {
  it('tracks virtual key press, hold, release, and clearVirtualKeys', () => {
    const prevWindow = globalThis.window;
    globalThis.window = {
      addEventListener() {},
      removeEventListener() {},
    };

    try {
      const input = new InputManager(null);

      // Press virtual Right key
      input.setVirtualKey('KeyD', true);
      assert.equal(input.isDown(['KeyD', 'ArrowRight']), true);
      assert.equal(input.wasPressed(['KeyD']), true);

      // Next frame: still held, no longer justPressed
      input.endFrame();
      assert.equal(input.isDown(['KeyD']), true);
      assert.equal(input.wasPressed(['KeyD']), false);

      // Simultaneous Jump tap while holding Right
      input.setVirtualKey('Space', true);
      assert.equal(input.isDown(['KeyD']), true);
      assert.equal(input.wasPressed(['Space']), true);

      // Release Space, then clear all virtual keys
      input.setVirtualKey('Space', false);
      assert.equal(input.isDown(['Space']), false);
      assert.equal(input.isDown(['KeyD']), true);

      input.clearVirtualKeys();
      assert.equal(input.isDown(['KeyD']), false);

      input.destroy();
    } finally {
      globalThis.window = prevWindow;
    }
  });

  it('applies and clamps TouchControls scale/opacity CSS variables and exposes settings in index.html', () => {
    const prevDoc = globalThis.document;
    const prevWin = globalThis.window;
    const cssProps = {};
    const fakeRoot = {
      style: { setProperty: (k, v) => { cssProps[k] = v; } },
      querySelectorAll: () => [],
      classList: { toggle() {} },
    };

    globalThis.window = { addEventListener() {}, removeEventListener() {} };
    globalThis.document = {
      getElementById: (id) => (id === 'touch-controls' ? fakeRoot : null),
      addEventListener() {},
    };

    try {
      const tc = new TouchControls({ setVirtualKey() {}, clearVirtualKeys() {} });
      tc.applyLayout({ scale: 1.5, opacity: 0.2 });
      assert.equal(cssProps['--touch-scale'], '1.35');
      assert.equal(cssProps['--touch-opacity'], '0.35');

      tc.applyLayout({ scale: 1.15, opacity: 0.7 });
      assert.equal(cssProps['--touch-scale'], '1.15');
      assert.equal(cssProps['--touch-opacity'], '0.7');
    } finally {
      globalThis.document = prevDoc;
      globalThis.window = prevWin;
    }

    const html = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8');
    assert.match(html, /id="rng-touch-size"/);
    assert.match(html, /id="rng-touch-opacity"/);
    assert.match(html, /id="chk-auto-climb"/);
  });

  it('handles keyboard events, mouse logical coordinate mapping, and blur state reset', () => {
    const prevWin = globalThis.window;
    const prevDoc = globalThis.document;
    const winHandlers = {};
    const canvasHandlers = {};

    globalThis.window = {
      addEventListener: (ev, fn) => { winHandlers[ev] = fn; },
      removeEventListener: (ev) => { delete winHandlers[ev]; },
    };
    globalThis.document = { activeElement: null };

    const fakeCanvas = {
      getBoundingClientRect: () => ({ left: 100, top: 50, width: 640, height: 360 }),
      addEventListener: (ev, fn) => { canvasHandlers[ev] = fn; },
      removeEventListener: (ev) => { delete canvasHandlers[ev]; },
    };
    globalThis.document.activeElement = fakeCanvas;

    try {
      const input = new InputManager(fakeCanvas);

      // Keyboard press & release
      let prevented = false;
      winHandlers.keydown({ code: 'Space', preventDefault: () => { prevented = true; } });
      assert.equal(prevented, true);
      assert.equal(input.isDown(['Space']), true);
      assert.equal(input.wasPressed(['Space']), true);

      input.endFrame();
      assert.equal(input.wasPressed(['Space']), false);
      winHandlers.keyup({ code: 'Space' });
      assert.equal(input.isDown(['Space']), false);

      // Mouse pointer mapping (640x360 canvas -> 1280x720 logical)
      canvasHandlers.pointerdown({ clientX: 420, clientY: 230, button: 0, pointerType: 'mouse' });
      assert.equal(input.mouse.logicalX, 640);
      assert.equal(input.mouse.logicalY, 360);
      assert.equal(input.mouse.down, true);
      assert.equal(input.mouse.justClicked, true);

      input.endFrame();
      assert.equal(input.mouse.justClicked, false);

      // Blur clears all held keys & mouse down
      winHandlers.keydown({ code: 'KeyA', preventDefault: () => {} });
      winHandlers.blur();
      assert.equal(input.isDown(['KeyA']), false);
      assert.equal(input.mouse.down, false);

      input.destroy();
    } finally {
      globalThis.window = prevWin;
      globalThis.document = prevDoc;
    }
  });
});
