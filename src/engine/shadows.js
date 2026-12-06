/**
 * Dynamic Solar Umbra & Penumbra Hazard Simulation.
 * Handles predictable eclipse cycles, telegraphed amber warnings, moving shadow cones/zones,
 * player hazard checks, and telescope observation-window obscuration.
 */

import { dist } from '../core/math.js';

/**
 * Evaluate the real-time state & geometry of all shadow zones at `elapsed` seconds.
 */
export function evaluateShadows(shadowZones, elapsed) {
  const evaluated = [];

  for (const zone of shadowZones) {
    const t = elapsed + (zone.phaseOffset || 0);
    let x = zone.x;
    let y = zone.y;

    if (zone.moveAmpX) {
      x += Math.sin(t * (zone.moveSpeed || 0.7)) * zone.moveAmpX;
    }
    if (zone.moveAmpY) {
      y += Math.cos(t * (zone.moveSpeed || 0.7)) * zone.moveAmpY;
    }

    let state = zone.kind === 'umbra' ? 'umbra' : 'penumbra';
    let intensity = 1;
    let cycleProgress = 0;

    if (zone.cyclePeriod && zone.cyclePeriod > 0) {
      const mod = ((t % zone.cyclePeriod) + zone.cyclePeriod) % zone.cyclePeriod;
      const activeDur = zone.activeDuration ?? zone.cyclePeriod * 0.45;
      const warnDur = zone.warningDuration ?? 1.6;
      const dormantDur = Math.max(0.2, zone.cyclePeriod - activeDur - warnDur);
      cycleProgress = mod / zone.cyclePeriod;

      if (mod < dormantDur) {
        state = 'dormant';
        intensity = 0;
      } else if (mod < dormantDur + warnDur) {
        state = 'warning';
        intensity = (mod - dormantDur) / warnDur;
      } else {
        state = zone.kind === 'oscillating_umbra' || zone.kind === 'umbra' ? 'umbra' : 'penumbra';
        intensity = 1;
      }
    }

    evaluated.push({
      ...zone,
      curX: x,
      curY: y,
      state,
      intensity,
      cycleProgress,
    });
  }

  return evaluated;
}

export function pointInShadowZone(px, py, zone) {
  if (zone.state === 'dormant' || zone.state === 'warning') return false;

  if (zone.shape === 'circle') {
    return dist(px, py, zone.curX, zone.curY) <= (zone.radius || 70);
  }
  // Default 'rect'
  return (
    px >= zone.curX &&
    px <= zone.curX + zone.w &&
    py >= zone.curY &&
    py <= zone.curY + zone.h
  );
}

/**
 * Evaluate shadow overlap against the player center and nearby warning proximity.
 */
export function checkPlayerShadowState(player, evaluatedZones, telescopes = []) {
  const cx = player.x + player.w * 0.5;
  const cy = player.y + player.h * 0.5;

  let inUmbra = false;
  let inPenumbra = false;
  let nearWarning = false;
  const obscuredTelescopeIds = new Set();

  for (const zone of evaluatedZones) {
    if (zone.state === 'warning') {
      // Check if player is inside warning region
      if (zone.shape === 'circle') {
        if (dist(cx, cy, zone.curX, zone.curY) <= (zone.radius || 70) + 18) {
          nearWarning = true;
        }
      } else if (
        cx >= zone.curX - 18 &&
        cx <= zone.curX + zone.w + 18 &&
        cy >= zone.curY - 18 &&
        cy <= zone.curY + zone.h + 18
      ) {
        nearWarning = true;
      }
    }

    if (pointInShadowZone(cx, cy, zone)) {
      if (zone.state === 'umbra') {
        inUmbra = true;
      } else if (zone.state === 'penumbra') {
        inPenumbra = true;
      }
    }

    // Check if shadow blocks telescope sightline
    for (const tel of telescopes) {
      if (pointInShadowZone(tel.x, tel.y - 24, zone)) {
        if (zone.state === 'umbra' || (zone.blocksTelescope && zone.state === 'penumbra')) {
          obscuredTelescopeIds.add(tel.id);
        }
      }
    }
  }

  return {
    inUmbra,
    inPenumbra,
    nearWarning,
    obscuredTelescopeIds,
  };
}
