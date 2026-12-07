import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { GAME_STATES } from '../src/core/constants.js';
import { GameSession } from '../src/engine/game.js';
import { LEVEL_1 } from '../src/levels/level1.js';
import { SITE_BRIEFING_STEPS } from '../src/ui/briefing.js';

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
});
