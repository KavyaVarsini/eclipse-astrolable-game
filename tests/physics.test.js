import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { PHYSICS } from '../src/core/constants.js';
import {
  createPlayer,
  resetCrumblingTiles,
  stepPlayerPhysics,
  updateCrumblingTiles,
  updateMovingPlatforms,
} from '../src/engine/physics.js';

describe('Physics & Crumbling Floor Tiles', () => {
  it('moves player horizontally and resolves landing on solid platforms', () => {
    const player = createPlayer(100, 100);
    const platforms = [{ id: 'p1', x: 50, y: 200, w: 600, h: 30 }];
    const bounds = { minX: 0, maxX: 1000, minY: 0, maxY: 600, abyssY: 580 };

    // Simulate falling onto platform and walking right
    for (let i = 0; i < 60; i++) {
      stepPlayerPhysics(
        player,
        platforms,
        [],
        [],
        { right: true, left: false, jumpPressed: false, jumpHeld: false },
        bounds,
        { speedMultiplier: 1 },
        1 / 60
      );
    }

    assert.equal(player.grounded, true);
    assert.equal(player.y + player.h, 200);
    assert.ok(player.x > 150, 'player should have moved right');
  });

  it('triggers crumbling tile immediately when stepped on and collapses at 2.0s', () => {
    const tile = { id: 'c1', x: 80, y: 200, w: 100, h: 22, state: 'stable', timer: 0, shakeX: 0 };
    const player = createPlayer(110, 150);
    const bounds = { minX: 0, maxX: 1000, minY: 0, maxY: 600, abyssY: 580 };

    // Fall onto crumbling tile
    for (let i = 0; i < 20; i++) {
      stepPlayerPhysics(player, [], [tile], [], {}, bounds, {}, 1 / 60);
    }
    assert.equal(tile.state, 'cracking');

    // Step 1.5s -> still cracking, still solid
    updateCrumblingTiles([tile], 1.5);
    assert.equal(tile.state, 'cracking');

    // Step remaining 0.55s -> crosses 2.0s threshold and collapses
    let collapsed = false;
    updateCrumblingTiles([tile], 0.55, {
      onCrumbleCollapse: () => { collapsed = true; },
    });
    assert.equal(collapsed, true);
    assert.equal(tile.state, 'collapsed');

    // Reset restores tile immediately
    resetCrumblingTiles([tile]);
    assert.equal(tile.state, 'stable');
  });

  it('carries player smoothly on horizontal moving platform', () => {
    const plat = { id: 'm1', x: 100, y: 200, originX: 100, originY: 200, w: 120, h: 22, moveType: 'horizontal', rangeX: 80, speed: 1.5, dx: 0, dy: 0 };
    const player = createPlayer(130, 200 - PHYSICS.playerHeight);
    player.grounded = true;
    player.ridingPlatformId = 'm1';

    updateMovingPlatforms([plat], 0.25);
    const expectedDx = plat.dx;
    assert.ok(Math.abs(expectedDx) > 0);

    const startX = player.x;
    stepPlayerPhysics(player, [plat], [], [], {}, { minX: 0, maxX: 1000, abyssY: 580 }, {}, 1 / 60);
    assert.ok(Math.abs(player.x - (startX + expectedDx)) < 0.001);
  });

  it('auto-grabs ladder smoothly when airborne and respects jump-off cooldown', () => {
    const ladder = { id: 'lad1', x: 200, y: 100, w: 32, h: 160 };
    const bounds = { minX: 0, maxX: 1000, minY: 0, maxY: 600, abyssY: 580 };
    // Slightly off-center horizontally within forgiveness margin and falling gently
    const player = createPlayer(180, 140);
    player.grounded = false;
    player.vy = 20;

    stepPlayerPhysics(player, [], [], [ladder], {}, bounds, { autoClimb: true }, 1 / 60);
    assert.equal(player.onLadder, true);
    assert.equal(player.vy, 0);

    // Climbing up gently centers player toward ladder center
    const beforeX = player.x;
    stepPlayerPhysics(player, [], [], [ladder], { climbUp: true }, bounds, { autoClimb: true }, 1 / 60);
    assert.ok(player.x > beforeX, 'climbing should center player toward ladder center');

    // Jumping off ladder releases grab and sets cooldown so next frame does not re-grab immediately
    stepPlayerPhysics(player, [], [], [ladder], { jumpPressed: true }, bounds, { autoClimb: true }, 1 / 60);
    assert.equal(player.onLadder, false);
    assert.ok(player.ladderGrabCooldown > 0);
    assert.ok(player.vy < 0);
  });
});
