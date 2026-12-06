/**
 * Optical Mirror and Light Ray Physics System.
 * Performs accurate 2D ray-casting, specular reflection across rotatable silvered mirrors,
 * solid/shutter occlusion, and target aperture activation.
 */

import {
  degToRad,
  intersectRayCircle,
  intersectRayRect,
  intersectRaySegment,
  normalizeDeg,
  radToDeg,
  reflectVector,
} from '../core/math.js';

/**
 * Compute the two endpoints and unit normal of a mirror centered at (m.x, m.y).
 * m.angleDeg is the mirror plate orientation angle in degrees (0° = horizontal plate).
 */
export function getMirrorGeometry(mirror) {
  const halfLen = mirror.halfLength || 28;
  const rad = degToRad(mirror.angleDeg);
  const tx = Math.cos(rad);
  const ty = Math.sin(rad);
  return {
    ax: mirror.x - tx * halfLen,
    ay: mirror.y - ty * halfLen,
    bx: mirror.x + tx * halfLen,
    by: mirror.y + ty * halfLen,
    nx: -ty,
    ny: tx,
  };
}

/**
 * Rotate a mirror by deltaDeg (clamped/normalized to [0, 360)).
 */
export function rotateMirror(mirror, deltaDeg) {
  if (!mirror.rotatable) return;
  mirror.angleDeg = normalizeDeg(mirror.angleDeg + deltaDeg);
}

/**
 * Aim a mirror so that its normal points toward target (tx, ty) or plate aligns cleanly.
 */
export function aimMirrorNormalToward(mirror, tx, ty) {
  if (!mirror.rotatable) return;
  const dx = tx - mirror.x;
  const dy = ty - mirror.y;
  if (Math.hypot(dx, dy) < 2) return;
  const normalAngle = radToDeg(Math.atan2(dy, dx));
  mirror.angleDeg = normalizeDeg(normalAngle + 90);
}

/**
 * Trace all active starlight emitters through rotatable mirrors, solid blockers, and apertures.
 * @returns {{ segments: Array, activatedApertureIds: Set<string>, mirrorHits: Set<string> }}
 */
export function traceOpticalNetwork(
  emitters,
  mirrors,
  apertures,
  blockers = [],
  maxBounces = 8,
  maxRayLen = 2200
) {
  const segments = [];
  const activatedApertureIds = new Set();
  const mirrorHits = new Set();

  for (const ap of apertures) {
    ap.activated = false;
  }

  for (const emitter of emitters) {
    if (!emitter.active) continue;

    let px = emitter.x;
    let py = emitter.y;
    const initRad = degToRad(emitter.angleDeg);
    let dx = Math.cos(initRad);
    let dy = Math.sin(initRad);
    let lastMirrorId = null;

    for (let bounce = 0; bounce <= maxBounces; bounce++) {
      let bestHit = null;

      // 1. Check mirrors
      for (const mirror of mirrors) {
        if (mirror.id === lastMirrorId) continue;
        const geom = getMirrorGeometry(mirror);
        const hit = intersectRaySegment(px, py, dx, dy, geom.ax, geom.ay, geom.bx, geom.by);
        if (hit && hit.t > 0.5 && (!bestHit || hit.t < bestHit.t)) {
          bestHit = {
            kind: 'mirror',
            t: hit.t,
            x: hit.x,
            y: hit.y,
            mirror,
            geom,
          };
        }
      }

      // 2. Check target apertures
      for (const ap of apertures) {
        const hit = intersectRayCircle(px, py, dx, dy, ap.x, ap.y, ap.radius || 20);
        if (hit && hit.t > 0.5 && (!bestHit || hit.t < bestHit.t)) {
          bestHit = {
            kind: 'aperture',
            t: hit.t,
            x: hit.x,
            y: hit.y,
            aperture: ap,
          };
        }
      }

      // 3. Check solid blockers (platforms, gates, shadow shields)
      for (const block of blockers) {
        if (block.disabled || block.transparentToLight) continue;
        const hit = intersectRayRect(px, py, dx, dy, block);
        if (hit && hit.t > 0.5 && (!bestHit || hit.t < bestHit.t)) {
          bestHit = {
            kind: 'blocker',
            t: hit.t,
            x: hit.x,
            y: hit.y,
          };
        }
      }

      if (!bestHit || bestHit.t > maxRayLen) {
        segments.push({
          x1: px,
          y1: py,
          x2: px + dx * maxRayLen,
          y2: py + dy * maxRayLen,
          color: emitter.color,
          emitterId: emitter.id,
          bounce,
        });
        break;
      }

      segments.push({
        x1: px,
        y1: py,
        x2: bestHit.x,
        y2: bestHit.y,
        color: emitter.color,
        emitterId: emitter.id,
        bounce,
      });

      if (bestHit.kind === 'aperture') {
        const ap = bestHit.aperture;
        if (!ap.requiredColor || ap.requiredColor === emitter.color) {
          ap.activated = true;
          activatedApertureIds.add(ap.id);
        }
        break;
      }

      if (bestHit.kind === 'blocker') {
        break;
      }

      if (bestHit.kind === 'mirror') {
        const { geom, mirror } = bestHit;
        mirrorHits.add(mirror.id);
        // Ensure normal opposes incoming ray for clean double-sided silvered reflection
        let nx = geom.nx;
        let ny = geom.ny;
        if (dx * nx + dy * ny > 0) {
          nx = -nx;
          ny = -ny;
        }
        const refl = reflectVector(dx, dy, nx, ny);
        const len = Math.hypot(refl.dx, refl.dy) || 1;
        dx = refl.dx / len;
        dy = refl.dy / len;
        px = bestHit.x;
        py = bestHit.y;
        lastMirrorId = mirror.id;
      }
    }
  }

  return { segments, activatedApertureIds, mirrorHits };
}
