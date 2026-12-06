import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { GAME_STATES } from '../src/core/constants.js';
import { GameSession } from '../src/engine/game.js';
import { checkPlayerShadowState, evaluateShadows } from '../src/engine/shadows.js';
import { LEVEL_3 } from '../src/levels/level3.js';

describe('Umbra/Penumbra Cycles & Dawn Countdown', () => {
  it('cycles oscillating umbra through dormant -> warning -> umbra and obscures telescope sightline', () => {
    const zone = {
      id: 'z1',
      kind: 'oscillating_umbra',
      shape: 'circle',
      x: 500,
      y: 400,
      radius: 70,
      cyclePeriod: 10,
      activeDuration: 3,
      warningDuration: 2,
      phaseOffset: 0,
      blocksTelescope: true,
    };
    const player = { x: 490, y: 380, w: 28, h: 46 };
    const telescopes = [{ id: 't1', x: 500, y: 420 }];

    // t=2s: dormant (0..5s)
    let evalZ = evaluateShadows([zone], 2.0);
    assert.equal(evalZ[0].state, 'dormant');
    assert.equal(checkPlayerShadowState(player, evalZ, telescopes).obscuredTelescopeIds.has('t1'), false);

    // t=6s: warning (5..7s)
    evalZ = evaluateShadows([zone], 6.0);
    assert.equal(evalZ[0].state, 'warning');
    assert.equal(checkPlayerShadowState(player, evalZ, telescopes).nearWarning, true);

    // t=8s: active umbra (7..10s)
    evalZ = evaluateShadows([zone], 8.0);
    assert.equal(evalZ[0].state, 'umbra');
    const st = checkPlayerShadowState(player, evalZ, telescopes);
    assert.equal(st.inUmbra, true);
    assert.equal(st.obscuredTelescopeIds.has('t1'), true);
  });

  it('triggers game over when dawn countdown reaches zero', () => {
    const session = new GameSession(LEVEL_3);
    session.startPlaying();
    session.dawnTimeLeft = 0.02;

    const mockInput = {
      isDown: () => false,
      wasPressed: () => false,
      mouse: { down: false, justClicked: false, logicalX: 0, logicalY: 0 },
    };

    session.update(0.05, mockInput);
    assert.equal(session.dawnTimeLeft, 0);
    assert.equal(session.state, GAME_STATES.GAME_OVER);
  });
});
