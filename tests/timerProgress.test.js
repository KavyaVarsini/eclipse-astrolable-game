import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { GAME_STATES } from '../src/core/constants.js';
import { GameSession } from '../src/engine/game.js';
import { LEVEL_1 } from '../src/levels/level1.js';

const idleInput = {
  isDown: () => false,
  wasPressed: () => false,
  mouse: { down: false, justClicked: false, logicalX: 0, logicalY: 0 },
};

describe('Timer & Progress Tracking', () => {
  it('tracks dawn countdown accuracy, pause/resume freezing, and getDawnProgress()', () => {
    const session = new GameSession(LEVEL_1);
    session.startPlaying();

    const total = session.dawnTimeTotal;
    assert.equal(session.getDawnProgress(), 0);

    // Advance 1.0s (20 frames * 0.05s)
    for (let i = 0; i < 20; i++) session.update(0.05, idleInput);
    assert.ok(Math.abs(session.dawnTimeLeft - (total - 1.0)) < 1e-6);
    assert.ok(Math.abs(session.getDawnProgress() - 1.0 / total) < 1e-6);

    // Pause freezes countdown
    const pausedTime = session.dawnTimeLeft;
    session.state = GAME_STATES.PAUSED;
    for (let i = 0; i < 20; i++) session.update(0.05, idleInput);
    assert.equal(session.dawnTimeLeft, pausedTime);

    // Resume continues countdown
    session.state = GAME_STATES.PLAYING;
    session.update(0.05, idleInput);
    assert.ok(session.dawnTimeLeft < pausedTime);
  });

  it('updates objective progress text across fragments, bearings, optics, astrolabe, and beacon', () => {
    const session = new GameSession(LEVEL_1);
    session.startPlaying();

    assert.match(session.getCurrentObjectiveText(), /star-chart fragments/i);

    session.astrolabe.observations.push({ starId: 'polaris', stationId: 's1', stationX: 0, stationY: 0, azimuthDeg: 0 });
    assert.match(session.getCurrentObjectiveText(), /more star bearing/i);

    session.astrolabe.triangulatedLocked = true;
    assert.match(session.getCurrentObjectiveText(), /Rotate Optical Mirrors/i);

    session.apertures.forEach((a) => { a.activated = true; });
    assert.match(session.getCurrentObjectiveText(), /Align the/i);

    session.astrolabe.solved = true;
    assert.match(session.getCurrentObjectiveText(), /Control Beacon/i);

    session.beacon.activated = true;
    assert.match(session.getCurrentObjectiveText(), /Beacon Activated/i);
  });
});
