import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { GAME_STATES } from '../src/core/constants.js';
import { GameSession } from '../src/engine/game.js';
import { LEVEL_1 } from '../src/levels/level1.js';
import { LEVEL_3 } from '../src/levels/level3.js';

function makeInput(pressed = [], down = []) {
  const p = new Set(pressed);
  const d = new Set(down);
  return {
    isDown: (codes) => codes.some((c) => d.has(c)),
    wasPressed: (codes) => codes.some((c) => p.has(c)),
    mouse: { down: false, justClicked: false, logicalX: 0, logicalY: 0 },
  };
}

describe('Core Gameplay Mechanics', () => {
  it('collects star-chart fragments, snaps mirrors with E, and gates beacon until all prerequisites are met', () => {
    const session = new GameSession(LEVEL_1);
    session.startPlaying();

    // Move player onto first fragment -> collects it and awards score
    const frag = session.fragments[0];
    session.player.x = frag.x - session.player.w * 0.5;
    session.player.y = frag.y - session.player.h * 0.5;
    session.update(0.016, makeInput());
    assert.equal(frag.collected, true);
    assert.ok(session.score >= 250);

    // Stand beside mirror and press E -> rotates mirror by +15 degrees
    const mirror = session.mirrors[0];
    const startAngle = mirror.angleDeg;
    session.player.x = mirror.x - session.player.w * 0.5;
    session.player.y = mirror.y - session.player.h * 0.5;
    session.update(0.016, makeInput(['KeyE']));
    assert.equal(mirror.angleDeg, (startAngle + 15) % 360);

    // Beacon cannot activate before triangulation, optics, and astrolabe
    session.interactWith({ kind: 'beacon', item: session.beacon });
    assert.equal(session.beacon.activated, false);
    assert.equal(session.state, GAME_STATES.PLAYING);
  });

  it('supports Q/R ring rotation when standing beside sub-astrolabe in Act 3', () => {
    const session = new GameSession(LEVEL_3);
    session.startPlaying();

    const pos = session.config.subAstrolabePos;
    session.player.x = pos.x - session.player.w * 0.5;
    session.player.y = pos.y - session.player.h * 0.5;

    const initialAngle = session.subAstrolabe.rings[0].angleDeg;
    const step = session.subAstrolabe.rings[0].stepDeg;
    session.update(0.016, makeInput(['KeyR']));
    assert.equal(session.subAstrolabe.rings[0].angleDeg, (initialAngle + step) % 360);
  });
});
