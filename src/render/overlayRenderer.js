/**
 * Particles, In-World Prompts, Off-Screen Objective Pointers,
 * and Level 4 Grand Eclipse Activation Cinematic Renderer.
 */

import { GAME_STATES, LOGICAL_VIEWPORT, PALETTE } from '../core/constants.js';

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
