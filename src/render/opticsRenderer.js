/**
 * Telescopes, Starlight Emitters, Rotatable Optical Mirrors, Spectral Light Rays,
 * and Photonic Target Apertures Renderer.
 */

import { PALETTE } from '../core/constants.js';
import { getMirrorGeometry } from '../engine/optics.js';

export function renderOpticsAndTelescopes(ctx, session) {
  const { telescopes, emitters, mirrors, apertures, opticsResult, shadowStatus, elapsed } = session;

  // 1. Telescopes
  for (const tel of telescopes) {
    const obscured = shadowStatus.obscuredTelescopeIds.has(tel.id);
    ctx.save();
    const tx = tel.x;
    const ty = tel.y;

    // Brass tripod legs
    ctx.strokeStyle = '#c98c6b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(tx, ty - 26);
    ctx.lineTo(tx - 14, ty);
    ctx.moveTo(tx, ty - 26);
    ctx.lineTo(tx + 14, ty);
    ctx.moveTo(tx, ty - 26);
    ctx.lineTo(tx, ty);
    ctx.stroke();

    // Angled telescope barrel pointing skyward
    ctx.save();
    ctx.translate(tx, ty - 28);
    ctx.rotate(-0.62);
    ctx.fillStyle = obscured ? '#4a2030' : '#e0a888';
    ctx.fillRect(-16, -6, 36, 12);
    ctx.fillStyle = obscured ? '#ff1f44' : PALETTE.electricCyan;
    ctx.fillRect(18, -7, 5, 14);
    ctx.restore();

    if (obscured) {
      ctx.fillStyle = 'rgba(255, 59, 92, 0.9)';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ECLIPSED', tx, ty - 52);
    }
    ctx.restore();
  }

  // 2. Spectral Light Rays (Multi-pass glow)
  for (const seg of opticsResult.segments) {
    ctx.save();
    ctx.lineCap = 'round';
    // Outer soft beam
    ctx.strokeStyle = seg.color;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(seg.x1, seg.y1);
    ctx.lineTo(seg.x2, seg.y2);
    ctx.stroke();

    // Inner bright core
    ctx.globalAlpha = 0.92;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(seg.x1, seg.y1);
    ctx.lineTo(seg.x2, seg.y2);
    ctx.stroke();

    // Travelling starlight pulse dot
    const len = Math.hypot(seg.x2 - seg.x1, seg.y2 - seg.y1);
    if (len > 10) {
      const t = ((elapsed * 180) % len) / len;
      const px = seg.x1 + (seg.x2 - seg.x1) * t;
      const py = seg.y1 + (seg.y2 - seg.y1) * t;
      ctx.fillStyle = seg.color;
      ctx.beginPath();
      ctx.arc(px, py, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 3. Light Emitters
  for (const em of emitters) {
    ctx.save();
    ctx.fillStyle = em.active ? em.color : '#542d3d';
    ctx.beginPath();
    ctx.arc(em.x, em.y, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.antiqueGold;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  // 4. Rotatable Silvered Mirrors
  for (const m of mirrors) {
    const geom = getMirrorGeometry(m);
    const isNear = session.nearbyInteractable?.item?.id === m.id;
    ctx.save();

    // Brass pedestal ring
    ctx.strokeStyle = isNear ? PALETTE.electricCyan : 'rgba(234, 182, 150, 0.55)';
    ctx.lineWidth = isNear ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.arc(m.x, m.y, 18, 0, Math.PI * 2);
    ctx.stroke();

    // Mirror backing + silvered reflective face
    ctx.strokeStyle = '#c98c6b';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(geom.ax, geom.ay);
    ctx.lineTo(geom.bx, geom.by);
    ctx.stroke();

    ctx.strokeStyle = '#ffe8ee';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(geom.ax, geom.ay);
    ctx.lineTo(geom.bx, geom.by);
    ctx.stroke();

    // Small normal tick
    ctx.strokeStyle = PALETTE.antiqueGold;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(m.x, m.y);
    ctx.lineTo(m.x + geom.nx * 14, m.y + geom.ny * 14);
    ctx.stroke();
    ctx.restore();
  }

  // 5. Target Apertures / Receptors
  for (const ap of apertures) {
    ctx.save();
    const r = ap.radius || 22;
    if (ap.activated) {
      const g = ctx.createRadialGradient(ap.x, ap.y, 3, ap.x, ap.y, r * 1.8);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.45, ap.requiredColor || PALETTE.electricCyan);
      g.addColorStop(1, 'rgba(255, 77, 109, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(ap.x, ap.y, r * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = ap.activated ? '#4ce6a6' : (ap.requiredColor || PALETTE.antiqueGold);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ap.x, ap.y, r * 0.72, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = ap.activated ? '#4ce6a6' : '#2b101b';
    ctx.beginPath();
    ctx.arc(ap.x, ap.y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
