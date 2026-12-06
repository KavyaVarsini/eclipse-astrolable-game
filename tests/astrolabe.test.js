import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { vectorToAzimuth } from '../src/core/math.js';
import {
  createAstrolabeState,
  recordStarBearing,
  rotateAstrolabeRing,
  tryValidateAstrolabeStage,
} from '../src/engine/astrolabe.js';

describe('Eclipse Astrolabe & Star-Bearing Triangulation', () => {
  it('triangulates 3 bearing observations to target coordinates and validates multi-stage rings', () => {
    const astro = createAstrolabeState({
      name: 'Test Astrolabe',
      requiredBearings: 3,
      triangulationTarget: { x: 0, y: -110, toleranceRadius: 40 },
      stages: [
        { id: 's1', label: 'Stage 1', ringTargets: [45, 120] },
        { id: 's2', label: 'Stage 2', ringTargets: [90, 270] },
      ],
      rings: [
        { id: 'r1', name: 'Outer', initialDeg: 0, targetDeg: 45, toleranceDeg: 8, stepDeg: 15, color: '#f2c15a' },
        { id: 'r2', name: 'Inner', initialDeg: 0, targetDeg: 120, toleranceDeg: 8, stepDeg: 15, color: '#38e8ff' },
      ],
    });

    // Cannot validate before triangulation
    assert.equal(tryValidateAstrolabeStage(astro, true).reason, 'missing_triangulation');

    // Record 3 bearings pointing toward (0, -110)
    recordStarBearing(astro, {
      starId: 's1', starName: 'Polaris', stationId: 't1',
      stationX: -120, stationY: 80,
      azimuthDeg: vectorToAzimuth(0 - (-120), -110 - 80),
    });
    recordStarBearing(astro, {
      starId: 's2', starName: 'Vega', stationId: 't2',
      stationX: 0, stationY: 100,
      azimuthDeg: vectorToAzimuth(0, -110 - 100),
    });
    const r3 = recordStarBearing(astro, {
      starId: 's3', starName: 'Aldebaran', stationId: 't3',
      stationX: 120, stationY: 80,
      azimuthDeg: vectorToAzimuth(0 - 120, -110 - 80),
    });

    assert.equal(r3.triangulation.converged, true);
    assert.ok(Math.hypot(r3.triangulation.point.x - 0, r3.triangulation.point.y - (-110)) < 1e-3);

    // Misaligned rings fail
    assert.equal(tryValidateAstrolabeStage(astro, true).reason, 'rings_misaligned');

    // Rotate Stage 1 rings to (45, 120)
    rotateAstrolabeRing(astro, 0, 45);
    rotateAstrolabeRing(astro, 1, 120);
    const stage1Res = tryValidateAstrolabeStage(astro, true);
    assert.equal(stage1Res.success, true);
    assert.equal(stage1Res.stageAdvanced, true);

    // Rotate Stage 2 rings to (90, 270)
    rotateAstrolabeRing(astro, 0, 45);   // 45 -> 90
    rotateAstrolabeRing(astro, 1, 150);  // 120 -> 270
    const stage2Res = tryValidateAstrolabeStage(astro, true);
    assert.equal(stage2Res.success, true);
    assert.equal(stage2Res.completedAllStages, true);
    assert.equal(astro.solved, true);
  });
});
