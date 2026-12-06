/**
 * Eclipse Astrolabe & Star-Bearing Triangulation Engine.
 * Manages multi-ring independent rotations, observed star bearings from telescope stations,
 * geometric ray-intersection triangulation, and alignment validation.
 */

import { dist, normalizeDeg, shortestAngleDiffDeg, triangulateBearings } from '../core/math.js';

export function createAstrolabeState(config) {
  const stages = config.stages
    ? config.stages.map((s) => ({
        ...s,
        ringTargets: [...s.ringTargets],
      }))
    : [
        {
          id: 'stage-1',
          label: config.stageLabel || 'Primary Celestial Alignment',
          ringTargets: config.rings.map((r) => r.targetDeg),
        },
      ];

  return {
    id: config.id || 'main-astrolabe',
    name: config.name || 'Eclipse Astrolabe',
    rings: config.rings.map((r, idx) => ({
      id: r.id || `ring-${idx}`,
      name: r.name,
      angleDeg: normalizeDeg(r.initialDeg ?? 0),
      targetDeg: normalizeDeg(stages[0].ringTargets[idx] ?? r.targetDeg ?? 0),
      toleranceDeg: r.toleranceDeg ?? 8,
      stepDeg: r.stepDeg ?? 15,
      color: r.color,
      radiusScale: r.radiusScale ?? 1 - idx * 0.22,
    })),
    activeRingIndex: 0,
    requiredBearings: config.requiredBearings ?? 3,
    observations: [], // [{ starId, starName, stationId, stationX, stationY, azimuthDeg, targetX, targetY }]
    triangulationTarget: config.triangulationTarget || { x: 0, y: -120, toleranceRadius: 45 },
    triangulationResult: { valid: false, point: null, spread: Infinity, intersections: [] },
    triangulatedLocked: false,
    stages,
    currentStageIndex: 0,
    solved: false,
    subAstrolabeSolved: false,
  };
}

/**
 * Record or update a star bearing observation from a telescope station.
 */
export function recordStarBearing(astrolabe, observation) {
  const existingIdx = astrolabe.observations.findIndex(
    (o) => o.starId === observation.starId && o.stationId === observation.stationId
  );
  const isNew = existingIdx === -1;
  if (isNew) {
    astrolabe.observations.push({ ...observation });
  } else {
    astrolabe.observations[existingIdx] = { ...observation };
  }

  astrolabe.triangulationResult = evaluateTriangulation(astrolabe);
  if (astrolabe.triangulationResult.converged) {
    astrolabe.triangulatedLocked = true;
  }

  return { isNew, triangulation: astrolabe.triangulationResult };
}

/**
 * Compute bearing intersections and verify convergence near the hidden target coordinates.
 */
export function evaluateTriangulation(astrolabe) {
  const obs = astrolabe.observations;
  if (obs.length < 2) {
    return {
      valid: false,
      converged: false,
      point: null,
      spread: Infinity,
      intersections: [],
      count: obs.length,
    };
  }

  const res = triangulateBearings(obs);
  if (!res.valid || !res.point) {
    return {
      ...res,
      converged: false,
      count: obs.length,
    };
  }

  const tgt = astrolabe.triangulationTarget;
  const errToTarget = dist(res.point.x, res.point.y, tgt.x, tgt.y);
  const converged =
    obs.length >= astrolabe.requiredBearings &&
    res.spread <= tgt.toleranceRadius &&
    errToTarget <= tgt.toleranceRadius * 1.4;

  return {
    ...res,
    errToTarget,
    converged,
    count: obs.length,
  };
}

export function rotateAstrolabeRing(astrolabe, ringIndex, deltaDeg) {
  const ring = astrolabe.rings[ringIndex];
  if (!ring || astrolabe.solved) return false;
  ring.angleDeg = normalizeDeg(ring.angleDeg + deltaDeg);
  return true;
}

export function setAstrolabeRingAngle(astrolabe, ringIndex, angleDeg) {
  const ring = astrolabe.rings[ringIndex];
  if (!ring || astrolabe.solved) return false;
  ring.angleDeg = normalizeDeg(angleDeg);
  return true;
}

export function isRingAligned(ring) {
  return Math.abs(shortestAngleDiffDeg(ring.angleDeg, ring.targetDeg)) <= ring.toleranceDeg;
}

export function areAllRingsAligned(astrolabe) {
  return astrolabe.rings.every((ring) => isRingAligned(ring));
}

/**
 * Attempt to lock / validate the current astrolabe stage.
 * Requires triangulation locked + required optical apertures active + all rings aligned.
 */
export function tryValidateAstrolabeStage(astrolabe, opticsOk = true) {
  if (astrolabe.solved) {
    return { success: true, reason: 'already_solved', stageAdvanced: false };
  }
  if (!astrolabe.triangulatedLocked) {
    return { success: false, reason: 'missing_triangulation' };
  }
  if (!opticsOk) {
    return { success: false, reason: 'missing_optics' };
  }
  if (!areAllRingsAligned(astrolabe)) {
    return { success: false, reason: 'rings_misaligned' };
  }

  // Advance stage or complete!
  if (astrolabe.currentStageIndex < astrolabe.stages.length - 1) {
    astrolabe.currentStageIndex += 1;
    const nextStage = astrolabe.stages[astrolabe.currentStageIndex];
    astrolabe.rings.forEach((r, idx) => {
      r.targetDeg = normalizeDeg(nextStage.ringTargets[idx] ?? r.targetDeg);
    });
    return { success: true, stageAdvanced: true, stageIndex: astrolabe.currentStageIndex };
  }

  astrolabe.solved = true;
  return { success: true, stageAdvanced: false, completedAllStages: true };
}
