import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { GAME_STATES } from '../src/core/constants.js';
import { vectorToAzimuth } from '../src/core/math.js';
import { setAstrolabeRingAngle } from '../src/engine/astrolabe.js';
import { GameSession } from '../src/engine/game.js';
import { LEVELS } from '../src/levels/index.js';

/**
 * Full end-to-end puzzle solvability & progression verification for all 4 levels.
 */
describe('All 4 Levels Solvability & Progression', () => {
  const mirrorSolutions = {
    1: { l1_m1: 135 },
    2: { l2_m1: 45, l2_m2: 45 },
    3: { l3_m1: 45, l3_m2: 45, l3_m3: 45 },
    4: { l4_m1: 135, l4_m2: 135, l4_m3: 45, l4_m4: 45 },
  };

  for (const level of LEVELS) {
    it(`Level ${level.id} (${level.name}) has valid star triangulation, mirror solutions, and completable beacon`, () => {
      const session = new GameSession(level);
      session.startPlaying();
      assert.equal(session.state, GAME_STATES.PLAYING);

      // 1. Collect all star-chart fragments
      for (const frag of session.fragments) {
        frag.collected = true;
      }

      // 2. Observe all target stars from their matching telescope stations
      const targetStars = level.skyChart.stars.filter((s) => s.isTarget);
      assert.ok(targetStars.length >= level.astrolabe.requiredBearings);

      targetStars.forEach((star, idx) => {
        const tel = level.telescopes[Math.min(idx, level.telescopes.length - 1)];
        session.activeTelescope = tel;
        const originX = tel.skyOriginX + (star.stationOffsetX || 0);
        const originY = tel.skyOriginY + (star.stationOffsetY || 0);
        const az = vectorToAzimuth(star.x - originX, star.y - originY);
        const res = session.recordTelescopeObservation(star, az);
        assert.equal(res.recorded, true);
      });

      assert.equal(
        session.astrolabe.triangulatedLocked,
        true,
        `Level ${level.id} triangulation failed to lock`
      );

      // 3. If level has sub-astrolabe, solve it first
      if (session.subAstrolabe) {
        session.activeAstrolabe = session.subAstrolabe;
        session.subAstrolabe.rings.forEach((r, idx) => {
          setAstrolabeRingAngle(session.subAstrolabe, idx, r.targetDeg);
        });
        const subRes = session.validateActiveAstrolabe();
        assert.equal(subRes.success, true);
        assert.equal(session.subAstrolabe.solved, true);
      }

      // 4. Apply exact mirror solution angles & verify all optical apertures activate
      const solAngles = mirrorSolutions[level.id];
      for (const mirror of session.mirrors) {
        assert.ok(solAngles[mirror.id] !== undefined, `Missing test angle for ${mirror.id}`);
        mirror.angleDeg = solAngles[mirror.id];
      }
      session._recomputeOptics();
      assert.equal(
        session.areAllAperturesActivated(),
        true,
        `Level ${level.id} optical apertures did not all activate`
      );

      // 5. Solve all stages of main astrolabe
      session.activeAstrolabe = session.astrolabe;
      for (let s = 0; s < session.astrolabe.stages.length; s++) {
        session.astrolabe.rings.forEach((r, idx) => {
          setAstrolabeRingAngle(session.astrolabe, idx, r.targetDeg);
        });
        const astroRes = session.validateActiveAstrolabe();
        assert.equal(astroRes.success, true);
      }
      assert.equal(session.astrolabe.solved, true);

      // 6. Activate control beacon -> transitions to LEVEL_COMPLETE (1-3) or VICTORY_CINEMATIC (4)
      session.interactWith({ kind: 'beacon', item: session.beacon });
      if (level.id === 4) {
        assert.equal(session.state, GAME_STATES.VICTORY_CINEMATIC);
      } else {
        assert.equal(session.state, GAME_STATES.LEVEL_COMPLETE);
      }
      assert.ok(session.score > 0);
    });
  }
});
