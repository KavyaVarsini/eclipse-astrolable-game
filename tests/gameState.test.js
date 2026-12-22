import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { GAME_STATES } from '../src/core/constants.js';
import { GameSession } from '../src/engine/game.js';
import { LEVEL_1 } from '../src/levels/level1.js';
import { LEVEL_4 } from '../src/levels/level4.js';

function makeInput(pressed = []) {
  const p = new Set(pressed);
  return {
    isDown: () => false,
    wasPressed: (codes) => codes.some((c) => p.has(c)),
    mouse: { down: false, justClicked: false, logicalX: 0, logicalY: 0 },
  };
}

describe('Game State Transitions', () => {
  it('transitions cleanly through LEVEL_INTRO -> SITE_BRIEFING -> PLAYING -> PAUSED -> TELESCOPE -> GAME_OVER', () => {
    const session = new GameSession(LEVEL_1);
    assert.equal(session.state, GAME_STATES.LEVEL_INTRO);

    session.startSiteBriefing();
    assert.equal(session.state, GAME_STATES.SITE_BRIEFING);

    session.startPlaying();
    assert.equal(session.state, GAME_STATES.PLAYING);

    // Escape pauses during PLAYING
    session.update(0.016, makeInput(['Escape']));
    assert.equal(session.state, GAME_STATES.PAUSED);

    // Resume to PLAYING
    session.state = GAME_STATES.PLAYING;
    session.interactWith({ kind: 'telescope', item: session.telescopes[0] });
    assert.equal(session.state, GAME_STATES.TELESCOPE);

    // Escape exits TELESCOPE back to PLAYING
    session.update(0.016, makeInput(['Escape']));
    assert.equal(session.state, GAME_STATES.PLAYING);
    assert.equal(session.activeTelescope, null);

    // Dawn expiration transitions to GAME_OVER
    session.dawnTimeLeft = 0.01;
    session.update(0.05, makeInput());
    assert.equal(session.state, GAME_STATES.GAME_OVER);
  });

  it('transitions Level 4 from VICTORY_CINEMATIC to VICTORY after cinematic duration', () => {
    const session = new GameSession(LEVEL_4);
    session.startPlaying();
    session.astrolabe.triangulatedLocked = true;
    session.apertures.forEach((a) => { a.activated = true; });
    session.astrolabe.solved = true;

    session.interactWith({ kind: 'beacon', item: session.beacon });
    assert.equal(session.state, GAME_STATES.VICTORY_CINEMATIC);

    for (let i = 0; i < 110; i++) {
      session.update(0.05, makeInput());
    }
    assert.equal(session.state, GAME_STATES.VICTORY);
  });
});
