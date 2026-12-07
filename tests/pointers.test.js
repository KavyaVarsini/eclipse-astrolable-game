import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { GameSession } from '../src/engine/game.js';
import { LEVEL_1 } from '../src/levels/level1.js';
import { getPrimaryObjectiveTarget } from '../src/render/overlayRenderer.js';

describe('Off-Screen Objective Pointer Selection', () => {
  it('tracks progression from Chart -> Telescope -> Mirror -> Astrolabe -> Beacon', () => {
    const session = new GameSession(LEVEL_1, null);

    // 1. Starts pointing toward nearest uncollected star-chart fragment
    let target = getPrimaryObjectiveTarget(session);
    assert.equal(target.label, 'Chart');

    // 2. Collect all fragments -> points to Telescope
    for (const f of session.fragments) f.collected = true;
    target = getPrimaryObjectiveTarget(session);
    assert.equal(target.label, 'Telescope');

    // 3. Complete triangulation -> points to Mirror (before apertures active)
    session.astrolabe.triangulatedLocked = true;
    target = getPrimaryObjectiveTarget(session);
    assert.equal(target.label, 'Mirror');

    // 4. Activate apertures -> points to Astrolabe
    for (const a of session.apertures) a.activated = true;
    target = getPrimaryObjectiveTarget(session);
    assert.equal(target.label, 'Astrolabe');

    // 5. Solve Astrolabe -> points to Beacon
    session.astrolabe.solved = true;
    target = getPrimaryObjectiveTarget(session);
    assert.equal(target.label, 'Beacon');

    // 6. Activate Beacon -> no pointer needed
    session.beacon.activated = true;
    assert.equal(getPrimaryObjectiveTarget(session), null);
  });
});
