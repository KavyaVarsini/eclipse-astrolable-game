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
});
