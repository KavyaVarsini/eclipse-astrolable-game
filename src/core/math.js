/**
 * Mathematical utilities for 2D vectors, angle normalization, ray-segment optics,
 * and least-squares star-bearing triangulation.
 */

export const TAU = Math.PI * 2;
export const DEG_TO_RAD = Math.PI / 180;
export const RAD_TO_DEG = 180 / Math.PI;

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

/**
 * Normalize an angle in degrees to [0, 360).
 */
export function normalizeDeg(deg) {
  const m = deg % 360;
  return m < 0 ? m + 360 : m;
}

/**
 * Shortest signed angular difference (target - current) in [-180, 180].
 */
export function shortestAngleDiffDeg(current, target) {
  let diff = normalizeDeg(target) - normalizeDeg(current);
  if (diff > 180) diff -= 360;
  if (diff < -180) diff += 360;
  return diff;
}

export function degToRad(deg) {
  return deg * DEG_TO_RAD;
}

export function radToDeg(rad) {
  return rad * RAD_TO_DEG;
}

export function dist(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

/**
 * Intersect ray P + t*D (t >= 0) with line segment A -> B (u in [0, 1]).
 * D should be normalized; returns { t, u, x, y } or null.
 */
export function intersectRaySegment(px, py, dx, dy, ax, ay, bx, by) {
  const sx = bx - ax;
  const sy = by - ay;
  const denom = dx * sy - dy * sx;
  if (Math.abs(denom) < 1e-8) return null;

  const qpx = ax - px;
  const qpy = ay - py;
  const t = (qpx * sy - qpy * sx) / denom;
  const u = (qpx * dy - qpy * dx) / denom;

  if (t > 1e-4 && u >= 0 && u <= 1) {
    return {
      t,
      u,
      x: px + t * dx,
      y: py + t * dy,
    };
  }
  return null;
}

/**
 * Intersect ray P + t*D (t >= 0) with a circle centered at (cx, cy) of radius r.
 * Returns closest positive { t, x, y } or null.
 */
export function intersectRayCircle(px, py, dx, dy, cx, cy, r) {
  const fx = px - cx;
  const fy = py - cy;
  const a = dx * dx + dy * dy;
  const b = 2 * (fx * dx + fy * dy);
  const c = fx * fx + fy * fy - r * r;
  const disc = b * b - 4 * a * c;
  if (disc < 0) return null;

  const sqrtDisc = Math.sqrt(disc);
  const t1 = (-b - sqrtDisc) / (2 * a);
  const t2 = (-b + sqrtDisc) / (2 * a);
  const t = t1 > 1e-4 ? t1 : t2 > 1e-4 ? t2 : -1;
  if (t <= 1e-4) return null;

  return {
    t,
    x: px + t * dx,
    y: py + t * dy,
  };
}

/**
 * Intersect ray with axis-aligned bounding box { x, y, w, h }.
 * Returns { t, x, y } or null.
 */
export function intersectRayRect(px, py, dx, dy, rect) {
  const edges = [
    [rect.x, rect.y, rect.x + rect.w, rect.y],
    [rect.x + rect.w, rect.y, rect.x + rect.w, rect.y + rect.h],
    [rect.x + rect.w, rect.y + rect.h, rect.x, rect.y + rect.h],
    [rect.x, rect.y + rect.h, rect.x, rect.y],
  ];
  let best = null;
  for (const [ax, ay, bx, by] of edges) {
    const hit = intersectRaySegment(px, py, dx, dy, ax, ay, bx, by);
    if (hit && (!best || hit.t < best.t)) {
      best = hit;
    }
  }
  return best;
}

/**
 * Reflect normalized direction vector (dx, dy) across unit normal (nx, ny).
 */
export function reflectVector(dx, dy, nx, ny) {
  const dot = dx * nx + dy * ny;
  return {
    dx: dx - 2 * dot * nx,
    dy: dy - 2 * dot * ny,
  };
}

/**
 * Compute intersection of two 2D bearing lines given station points and angles (in degrees,
 * where 0° = North/Up (0, -1), 90° = East/Right (1, 0), clockwise astronomical azimuth).
 * Returns { x, y } or null if lines are nearly parallel.
 */
export function intersectBearings(p1, deg1, p2, deg2) {
  const r1 = degToRad(deg1);
  const r2 = degToRad(deg2);
  // Astronomical azimuth: 0° = up (0, -1), 90° = right (1, 0)
  const d1x = Math.sin(r1);
  const d1y = -Math.cos(r1);
  const d2x = Math.sin(r2);
  const d2y = -Math.cos(r2);

  const denom = d1x * d2y - d1y * d2x;
  if (Math.abs(denom) < 1e-4) return null;

  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const t = (dx * d2y - dy * d2x) / denom;
  const s = (dx * d1y - dy * d1x) / denom;
  if (t < 0 || s < 0) return null;

  return {
    x: p1.x + t * d1x,
    y: p1.y + t * d1y,
  };
}

/**
 * Compute triangulated celestial target coordinates from >= 2 recorded bearing observations:
 * observations: [{ stationX, stationY, azimuthDeg }, ...]
 * Uses all forward pairwise intersections and computes centroid + RMS spread.
 */
export function triangulateBearings(observations) {
  if (!observations || observations.length < 2) {
    return { valid: false, point: null, spread: Infinity, intersections: [] };
  }

  const intersections = [];
  for (let i = 0; i < observations.length; i++) {
    for (let j = i + 1; j < observations.length; j++) {
      const a = observations[i];
      const b = observations[j];
      const hit = intersectBearings(
        { x: a.stationX, y: a.stationY },
        a.azimuthDeg,
        { x: b.stationX, y: b.stationY },
        b.azimuthDeg
      );
      if (hit) intersections.push(hit);
    }
  }

  if (intersections.length === 0) {
    return { valid: false, point: null, spread: Infinity, intersections: [] };
  }

  const cx = intersections.reduce((sum, p) => sum + p.x, 0) / intersections.length;
  const cy = intersections.reduce((sum, p) => sum + p.y, 0) / intersections.length;

  let variance = 0;
  for (const p of intersections) {
    const d = dist(cx, cy, p.x, p.y);
    variance += d * d;
  }
  const spread = Math.sqrt(variance / intersections.length);

  return {
    valid: true,
    point: { x: cx, y: cy },
    spread,
    intersections,
  };
}

/**
 * Convert an astronomical azimuth (0° = North/Up, clockwise) to direction vector.
 */
export function azimuthToVector(deg) {
  const r = degToRad(deg);
  return { dx: Math.sin(r), dy: -Math.cos(r) };
}

/**
 * Convert direction vector (dx, dy) to astronomical azimuth in [0, 360).
 */
export function vectorToAzimuth(dx, dy) {
  return normalizeDeg(radToDeg(Math.atan2(dx, -dy)));
}
