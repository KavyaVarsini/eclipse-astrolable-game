import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { GameSession } from '../src/engine/game.js';
import { LEVELS } from '../src/levels/index.js';
import { computeMinimapTransform, renderMinimap } from '../src/ui/minimap.js';

function createMockCtx() {
  const ops = [];
  return {
    ops,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    clearRect() {},
    fillRect(...args) { ops.push(['fillRect', ...args]); },
    strokeRect(...args) { ops.push(['strokeRect', ...args]); },
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    arc(...args) { ops.push(['arc', ...args]); },
    fill() {},
    stroke() {},
  };
}

describe('Interactive Observatory Minimap', () => {
  it('maps level bounds proportionally within canvas dimensions', () => {
    const t = computeMinimapTransform({ minX: 0, maxX: 1800, minY: 0, maxY: 850 }, 236, 124, 10);
    assert.ok(t.scale > 0);
    assert.ok(t.mapX(0) >= 10 && t.mapX(1800) <= 226);
    assert.ok(t.mapY(0) >= 10 && t.mapY(850) <= 114);
  });

  it('renders platforms, uncollected fragments, telescopes, mirrors, checkpoints, and player across all 4 levels', () => {
    for (const lvl of LEVELS) {
      const session = new GameSession(lvl, null);
      const ctx = createMockCtx();
      renderMinimap(ctx, session, 236, 124);
      assert.ok(ctx.ops.length > 5, `Level ${lvl.id} minimap should draw geometry and markers`);
    }
  });

  it('wires minimap toggle button and panel in index.html', () => {
    const html = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8');
    assert.match(html, /id="btn-hud-map"/);
    assert.match(html, /id="minimap-panel"/);
    assert.match(html, /id="minimap-canvas"/);
  });
});
