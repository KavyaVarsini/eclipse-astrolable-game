import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { InputManager } from '../src/core/input.js';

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
});
