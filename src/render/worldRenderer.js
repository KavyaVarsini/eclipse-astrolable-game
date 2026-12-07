/**
 * World Architecture Renderer:
 * Floating marble balconies, moving brass lifts, crumbling stone tiles with exact crack
 * progression, ladders, checkpoints, star-chart fragments, astrolabe pedestals, and beacons.
 */

import { PALETTE, PHYSICS } from '../core/constants.js';
import { degToRad } from '../core/math.js';

export function renderWorld(ctx, session) {
  const { platforms, crumblingTiles, ladders, checkpoints, fragments, blockers, beacon, elapsed } = session;

  // 1. Ladders / Celestial Stairs
  for (const lad of ladders) {
    ctx.save();
    ctx.strokeStyle = 'rgba(234, 182, 150, 0.72)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(lad.x + 5, lad.y);
    ctx.lineTo(lad.x + 5, lad.y + lad.h);
    ctx.moveTo(lad.x + lad.w - 5, lad.y);
    ctx.lineTo(lad.x + lad.w - 5, lad.y + lad.h);
    ctx.stroke();

    ctx.lineWidth = 2;
    for (let y = lad.y + 14; y < lad.y + lad.h - 4; y += 22) {
      ctx.beginPath();
      ctx.moveTo(lad.x + 5, y);
      ctx.lineTo(lad.x + lad.w - 5, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2. Dynamic Light Blockers / Gates
  for (const b of blockers) {
    if (b.disabled) continue;
    ctx.save();
    ctx.fillStyle = '#3d1020';
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeStyle = '#ff9642';
    ctx.lineWidth = 2;
    ctx.strokeRect(b.x, b.y, b.w, b.h);
    ctx.restore();
  }

  // 3. Solid & Moving Platforms
  for (const p of platforms) {
    if (p.disabled) continue;
    ctx.save();
    if (p.style === 'brass_lift') {
      // Moving astronomical platform
      const grad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
      grad.addColorStop(0, '#d49b7c');
      grad.addColorStop(1, '#662f21');
      ctx.fillStyle = grad;
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.strokeStyle = PALETTE.electricCyan;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(p.x + 1, p.y + 1, p.w - 2, p.h - 2);
      // Center crystal core
      ctx.fillStyle = PALETTE.electricCyan;
      ctx.beginPath();
      ctx.arc(p.x + p.w * 0.5, p.y + p.h * 0.5, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.style === 'energy_bridge') {
      ctx.fillStyle = 'rgba(255, 77, 109, 0.28)';
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.strokeStyle = PALETTE.electricCyan;
      ctx.lineWidth = 2;
      ctx.strokeRect(p.x, p.y, p.w, p.h);
    } else if (p.oneWay) {
      // Ornate floating stone ledge
      const grad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
      grad.addColorStop(0, '#683b4c');
      grad.addColorStop(1, '#2b131e');
      ctx.fillStyle = grad;
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = PALETTE.antiqueGold;
      ctx.fillRect(p.x, p.y, p.w, 3);
    } else {
      // Main Observatory Balcony with carved under-corbels
      const grad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
      grad.addColorStop(0, '#6e4050');
      grad.addColorStop(0.3, '#381826');
      grad.addColorStop(1, '#180810');
      ctx.fillStyle = grad;
      ctx.fillRect(p.x, p.y, p.w, p.h);

      // Rose-gold top trim
      ctx.fillStyle = PALETTE.antiqueGold;
      ctx.fillRect(p.x, p.y, p.w, 4);

      // Decorative stone arch ribs beneath
      ctx.strokeStyle = 'rgba(248, 233, 238, 0.14)';
      ctx.lineWidth = 1.5;
      for (let x = p.x + 28; x < p.x + p.w - 20; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, p.y + 8);
        ctx.lineTo(x, p.y + p.h - 4);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // 4. Crumbling Floor Tiles (2.0s collapse indicator)
  for (const tile of crumblingTiles) {
    ctx.save();
    const tx = tile.x + (tile.shakeX || 0);
    if (tile.state === 'collapsed') {
      // Ghost reformation silhouette
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = 'rgba(140, 148, 184, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(tile.x, tile.y, tile.w, tile.h);
      ctx.restore();
      continue;
    }

    const ratio = tile.state === 'cracking' ? Math.min(1, tile.timer / PHYSICS.crumbleDuration) : 0;
    ctx.fillStyle = tile.state === 'cracking' ? '#6e2e3c' : '#573240';
    ctx.fillRect(tx, tile.y, tile.w, tile.h);

    // Top warning strip
    ctx.fillStyle = tile.state === 'cracking' ? PALETTE.solarAmber : '#a68492';
    ctx.fillRect(tx, tile.y, tile.w, 3);

    // Progressive cracks
    ctx.strokeStyle = tile.state === 'cracking' ? '#ffae52' : 'rgba(255, 140, 58, 0.35)';
    ctx.lineWidth = tile.state === 'cracking' ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(tx + tile.w * 0.25, tile.y + 2);
    ctx.lineTo(tx + tile.w * 0.35, tile.y + tile.h * 0.6);
    ctx.lineTo(tx + tile.w * 0.28, tile.y + tile.h);
    if (ratio > 0.35 || tile.state === 'stable') {
      ctx.moveTo(tx + tile.w * 0.68, tile.y + 2);
      ctx.lineTo(tx + tile.w * 0.58, tile.y + tile.h * 0.55);
      ctx.lineTo(tx + tile.w * 0.72, tile.y + tile.h);
    }
    ctx.stroke();

    // Countdown progress bar above cracking tile
    if (tile.state === 'cracking') {
      const rem = 1 - ratio;
      ctx.fillStyle = 'rgba(17, 5, 9, 0.78)';
      ctx.fillRect(tx + 6, tile.y - 8, tile.w - 12, 4);
      ctx.fillStyle = rem < 0.35 ? PALETTE.crimsonUmbra : PALETTE.solarAmber;
      ctx.fillRect(tx + 6, tile.y - 8, (tile.w - 12) * rem, 4);
    }
    ctx.restore();
  }

  // 5. Checkpoints (Celestial Braziers)
  for (const cp of checkpoints) {
    ctx.save();
    ctx.fillStyle = '#4e2736';
    ctx.fillRect(cp.x - 10, cp.y - 26, 20, 26);
    ctx.fillStyle = PALETTE.antiqueGold;
    ctx.fillRect(cp.x - 14, cp.y - 30, 28, 6);

    if (cp.activated) {
      const pulse = 1 + Math.sin(elapsed * 6) * 0.15;
      const g = ctx.createRadialGradient(cp.x, cp.y - 40, 2, cp.x, cp.y - 40, 24 * pulse);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.35, PALETTE.electricCyan);
      g.addColorStop(1, 'rgba(255, 77, 109, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cp.x, cp.y - 40, 24 * pulse, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 6. Star-Chart Fragments
  for (const frag of fragments) {
    if (frag.collected) continue;
    ctx.save();
    const bob = Math.sin(elapsed * 2.8 + frag.x * 0.02) * 5;
    const fx = frag.x;
    const fy = frag.y + bob;

    const glow = ctx.createRadialGradient(fx, fy, 2, fx, fy, 24);
    glow.addColorStop(0, 'rgba(234, 182, 150, 0.75)');
    glow.addColorStop(1, 'rgba(234, 182, 150, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(fx, fy, 24, 0, Math.PI * 2);
    ctx.fill();

    // Diamond star-chart emblem
    ctx.translate(fx, fy);
    ctx.rotate(elapsed * 0.9);
    ctx.strokeStyle = PALETTE.antiqueGold;
    ctx.lineWidth = 2;
    ctx.strokeRect(-9, -9, 18, 18);
    ctx.fillStyle = PALETTE.electricCyan;
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 7. In-World Astrolabe Pedestals (Main + optional Sub-Astrolabe)
  _drawAstrolabePedestal(ctx, session.config.astrolabePos, session.astrolabe, elapsed, false);
  if (session.subAstrolabe && session.config.subAstrolabePos) {
    _drawAstrolabePedestal(ctx, session.config.subAstrolabePos, session.subAstrolabe, elapsed, true);
  }

  // 8. Observatory Control Beacon
  ctx.save();
  const bx = beacon.x;
  const by = beacon.y;
  ctx.fillStyle = '#381826';
  ctx.fillRect(bx - 22, by - 14, 44, 14);
  ctx.fillStyle = PALETTE.antiqueGold;
  ctx.fillRect(bx - 16, by - 22, 32, 8);

  // Obelisk crystal
  const ready = session.astrolabe.solved && session.areAllAperturesActivated();
  ctx.beginPath();
  ctx.moveTo(bx, by - 92);
  ctx.lineTo(bx + 15, by - 52);
  ctx.lineTo(bx + 10, by - 22);
  ctx.lineTo(bx - 10, by - 22);
  ctx.lineTo(bx - 15, by - 52);
  ctx.closePath();
  ctx.fillStyle = beacon.activated
    ? '#4ce6a6'
    : ready
      ? PALETTE.electricCyan
      : '#5e3244';
  ctx.fill();
  ctx.strokeStyle = PALETTE.antiqueGold;
  ctx.lineWidth = 2;
  ctx.stroke();

  if (beacon.activated || ready) {
    const beamAlpha = beacon.activated ? 0.55 : 0.18 + Math.sin(elapsed * 4) * 0.08;
    const beamGrad = ctx.createLinearGradient(bx, by - 90, bx, 0);
    beamGrad.addColorStop(0, `rgba(255, 77, 109, ${beamAlpha})`);
    beamGrad.addColorStop(1, 'rgba(255, 77, 109, 0)');
    ctx.fillStyle = beamGrad;
    ctx.fillRect(bx - 14, 0, 28, by - 90);
  }
  ctx.restore();
}

function _drawAstrolabePedestal(ctx, pos, astrolabe, elapsed, isSub) {
  if (!pos || !astrolabe) return;
  ctx.save();
  const cx = pos.x;
  const cy = pos.y - (isSub ? 52 : 66);
  const baseRadius = isSub ? 28 : 42;

  // Stone & brass pedestal stand
  ctx.fillStyle = '#381826';
  ctx.fillRect(pos.x - 20, pos.y - 26, 40, 26);
  ctx.fillStyle = PALETTE.antiqueGold;
  ctx.fillRect(pos.x - 24, pos.y - 30, 48, 5);

  // Aura if solved
  if (astrolabe.solved) {
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, baseRadius + 24);
    g.addColorStop(0, 'rgba(61, 230, 156, 0.5)');
    g.addColorStop(1, 'rgba(61, 230, 156, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, baseRadius + 24, 0, Math.PI * 2);
    ctx.fill();
  }

  // Live concentric rings mirroring actual angles
  astrolabe.rings.forEach((ring, idx) => {
    const r = baseRadius - idx * (isSub ? 8 : 8.5);
    if (r <= 4) return;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(degToRad(ring.angleDeg));
    ctx.strokeStyle = ring.color;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // Pointer notch
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, -r, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Core star
  ctx.fillStyle = astrolabe.solved ? PALETTE.emeraldValid : PALETTE.antiqueGold;
  ctx.beginPath();
  ctx.arc(cx, cy, 4 + Math.sin(elapsed * 3) * 0.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
