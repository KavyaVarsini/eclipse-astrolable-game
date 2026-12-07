/**
 * Particles, In-World Prompts, Off-Screen Objective Pointers,
 * and Level 4 Grand Eclipse Activation Cinematic Renderer.
 */

import { GAME_STATES, LOGICAL_VIEWPORT, PALETTE } from '../core/constants.js';
import { clamp, dist } from '../core/math.js';

export function renderParticles(ctx, particles, camera) {
  ctx.save();
  // Ambient cosmic dust (screen-space parallax)
  for (const a of particles.ambient) {
    ctx.globalAlpha = a.alpha;
    ctx.fillStyle = a.color;
    ctx.beginPath();
    ctx.arc((a.x - camera.x * 0.35 + LOGICAL_VIEWPORT.width * 2) % LOGICAL_VIEWPORT.width, a.y % LOGICAL_VIEWPORT.height, a.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // World-space burst & stone particles
  ctx.translate(-camera.x, -camera.y);
  for (const p of particles.particles) {
    const alpha = 1 - p.life / p.maxLife;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function renderWorldOverlay(ctx, session) {
  const { nearbyInteractable, camera } = session;

  // In-world interaction prompt above nearby instrument
  if (nearbyInteractable && session.state === GAME_STATES.PLAYING) {
    const sx = nearbyInteractable.x - camera.x;
    const sy = nearbyInteractable.y - camera.y - 54;
    const text = `[E] ${nearbyInteractable.label}`;

    ctx.save();
    ctx.font = '600 13px system-ui, -apple-system, sans-serif';
    const w = ctx.measureText(text).width + 24;
    const x = Math.max(12, Math.min(LOGICAL_VIEWPORT.width - w - 12, sx - w * 0.5));
    const y = Math.max(66, sy);

    ctx.fillStyle = 'rgba(10, 14, 34, 0.88)';
    ctx.strokeStyle = PALETTE.electricCyan;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, 30, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PALETTE.moonlightSilver;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + w * 0.5, y + 15);
    ctx.restore();
  }

  // Off-screen objective pointer
  if (session.state === GAME_STATES.PLAYING) {
    renderOffscreenObjectivePointer(ctx, session);
  }

  // Penumbra / Umbra vignette feedback
  if (session.player.umbraExposure > 0 || session.player.penumbraExposure > 0.1) {
    ctx.save();
    const { width: W, height: H } = LOGICAL_VIEWPORT;
    const intensity = Math.min(0.75, session.player.umbraExposure * 1.4 + session.player.penumbraExposure * 0.28);
    const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, H * 0.25, W * 0.5, H * 0.5, W * 0.7);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, session.player.umbraExposure > 0 ? `rgba(255, 59, 92, ${intensity})` : `rgba(44, 22, 84, ${intensity})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  // Level 4 Grand Constellation Activation Cinematic
  if (session.state === GAME_STATES.VICTORY_CINEMATIC) {
    renderVictoryCinematic(ctx, session.cinematicTimer);
  }
}

export function getPrimaryObjectiveTarget(session) {
  if (!session || session.beacon?.activated) return null;

  const px = session.player.x + session.player.w * 0.5;
  const py = session.player.y + session.player.h * 0.5;
  const nearest = (items) => {
    let best = null;
    let bestD = Infinity;
    for (const item of items) {
      const d = dist(px, py, item.x, item.y);
      if (d < bestD) {
        bestD = d;
        best = item;
      }
    }
    return best;
  };

  if (!session.astrolabe.triangulatedLocked) {
    const remainingFrags = (session.fragments || []).filter((f) => !f.collected);
    if (remainingFrags.length > 0 && session.astrolabe.observations.length === 0) {
      const f = nearest(remainingFrags);
      if (f) return { x: f.x, y: f.y, label: 'Chart', color: PALETTE.antiqueGold };
    }
    const tel = nearest(session.telescopes || []);
    if (tel) return { x: tel.x, y: tel.y - 20, label: 'Telescope', color: PALETTE.electricCyan };
  }

  if (session.subAstrolabe && !session.subAstrolabe.solved && session.config.subAstrolabePos) {
    const p = session.config.subAstrolabePos;
    return { x: p.x, y: p.y, label: 'Conduit', color: PALETTE.solarAmber };
  }

  if (!session.areAllAperturesActivated()) {
    const rotMirrors = (session.mirrors || []).filter((m) => m.rotatable);
    const m = nearest(rotMirrors);
    if (m) return { x: m.x, y: m.y, label: 'Mirror', color: PALETTE.electricCyan };
  }

  if (!session.astrolabe.solved && session.config.astrolabePos) {
    const p = session.config.astrolabePos;
    return { x: p.x, y: p.y, label: 'Astrolabe', color: PALETTE.antiqueGold };
  }

  return { x: session.beacon.x, y: session.beacon.y, label: 'Beacon', color: PALETTE.emeraldValid };
}

function renderOffscreenObjectivePointer(ctx, session) {
  const target = getPrimaryObjectiveTarget(session);
  if (!target) return;

  const { width: W, height: H } = LOGICAL_VIEWPORT;
  const sx = target.x - session.camera.x;
  const sy = target.y - session.camera.y;

  // Only show pointer when the objective lies outside the visible viewport
  if (sx >= 28 && sx <= W - 28 && sy >= 70 && sy <= H - 28) {
    return;
  }

  const cx = W * 0.5;
  const cy = H * 0.52;
  const angle = Math.atan2(sy - cy, sx - cx);
  const pulse = 0.85 + 0.15 * Math.sin(session.elapsed * 4.5);

  const px = clamp(sx, 54, W - 54);
  const py = clamp(sy, 96, H - 56);

  ctx.save();
  ctx.globalAlpha = pulse;

  // Direction chevron
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(angle);
  ctx.fillStyle = target.color;
  ctx.strokeStyle = 'rgba(7, 11, 26, 0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-9, -9);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-9, 9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Compact label pill
  ctx.font = '700 11px system-ui, -apple-system, sans-serif';
  const tw = ctx.measureText(target.label).width + 14;
  const lx = clamp(px - tw * 0.5, 10, W - tw - 10);
  const ly = py > H - 90 ? py - 34 : py + 16;

  ctx.fillStyle = 'rgba(9, 13, 33, 0.88)';
  ctx.strokeStyle = target.color;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.roundRect(lx, ly, tw, 20, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#e2eafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(target.label, lx + tw * 0.5, ly + 10.5);

  ctx.restore();
}

function renderVictoryCinematic(ctx, t) {
  const { width: W, height: H } = LOGICAL_VIEWPORT;
  const p = Math.min(1, t / 5.0);
  ctx.save();

  // Celestial radiance overlay
  const rad = ctx.createRadialGradient(W * 0.5, H * 0.42, 10, W * 0.5, H * 0.42, 480 * p + 60);
  rad.addColorStop(0, `rgba(242, 193, 90, ${0.42 * p})`);
  rad.addColorStop(0.5, `rgba(56, 232, 255, ${0.22 * p})`);
  rad.addColorStop(1, 'rgba(7, 11, 26, 0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, W, H);

  // Massive Constellation Pattern Forming Across the Heavens
  const nodes = [
    [W * 0.5, H * 0.2],
    [W * 0.36, H * 0.34],
    [W * 0.64, H * 0.34],
    [W * 0.28, H * 0.55],
    [W * 0.5, H * 0.46],
    [W * 0.72, H * 0.55],
    [W * 0.5, H * 0.68],
  ];
  const edges = [[0, 1], [0, 2], [1, 4], [2, 4], [1, 3], [2, 5], [4, 6], [3, 6], [5, 6]];

  ctx.strokeStyle = PALETTE.electricCyan;
  ctx.lineWidth = 2.5;
  ctx.globalAlpha = Math.min(1, p * 1.4);
  const drawEdges = Math.floor(edges.length * Math.min(1, p * 1.3));
  for (let i = 0; i < drawEdges; i++) {
    const [a, b] = edges[i];
    ctx.beginPath();
    ctx.moveTo(nodes[a][0], nodes[a][1]);
    ctx.lineTo(nodes[b][0], nodes[b][1]);
    ctx.stroke();
  }

  for (const [nx, ny] of nodes) {
    ctx.fillStyle = PALETTE.antiqueGold;
    ctx.beginPath();
    ctx.arc(nx, ny, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Spinning giant astrolabe rings
  ctx.translate(W * 0.5, H * 0.44);
  for (let rIdx = 0; rIdx < 4; rIdx++) {
    ctx.save();
    ctx.rotate(t * (0.4 + rIdx * 0.22) * (rIdx % 2 === 0 ? 1 : -1));
    ctx.strokeStyle = rIdx % 2 === 0 ? PALETTE.antiqueGold : PALETTE.electricCyan;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 75 + rIdx * 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}
