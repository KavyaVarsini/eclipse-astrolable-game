/**
 * Sky, Dawn Transition, Twinkling Starfield, Eclipsed Sun/Moon,
 * Parallax Cloud Sea, and Ancient Observatory Architecture Renderer.
 */

import { LOGICAL_VIEWPORT } from '../core/constants.js';
import { lerp } from '../core/math.js';

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerpColor(c1, c2, t) {
  const [r1, g1, b1] = hexToRgb(c1);
  const [r2, g2, b2] = hexToRgb(c2);
  const r = Math.round(lerp(r1, r2, t));
  const g = Math.round(lerp(g1, g2, t));
  const b = Math.round(lerp(b1, b2, t));
  return `rgb(${r}, ${g}, ${b})`;
}

// Deterministic background starfield
const BG_STARS = Array.from({ length: 150 }, (_, i) => ({
  x: ((i * 397) % 1400),
  y: ((i * 223) % 520),
  r: 0.8 + ((i * 19) % 10) * 0.16,
  phase: (i * 0.73) % (Math.PI * 2),
  speed: 1.2 + (i % 5) * 0.45,
  tint: i % 7 === 0 ? '#ff4d6d' : i % 11 === 0 ? '#eab696' : '#f8e9ee',
}));

export function renderSkyAndBackground(ctx, session) {
  const { width: W, height: H } = LOGICAL_VIEWPORT;
  const theme = session.config.theme;
  const dawn = session.getDawnProgress(); // 0 -> 1
  const elapsed = session.elapsed;
  const camX = session.camera.x;

  // 1. Dynamic Dawn Sky Gradient
  let topCol = theme.skyTop;
  let midCol = theme.skyMid;
  let horCol = theme.skyHorizon;

  if (dawn > 0.35) {
    const t = Math.min(1, (dawn - 0.35) / 0.4);
    topCol = lerpColor(theme.skyTop, '#240814', t);
    midCol = lerpColor(theme.skyMid, '#581529', t);
    horCol = lerpColor(theme.skyHorizon, '#b83244', t);
  }
  if (dawn > 0.75) {
    const t = Math.min(1, (dawn - 0.75) / 0.25);
    topCol = lerpColor(topCol, '#3b1120', t);
    midCol = lerpColor(midCol, '#8c2838', t);
    horCol = lerpColor(horCol, '#ff9642', t);
  }

  const skyGrad = ctx.createLinearGradient(0, 0, 0, H);
  skyGrad.addColorStop(0, topCol);
  skyGrad.addColorStop(0.58, midCol);
  skyGrad.addColorStop(1, horCol);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, W, H);

  // 2. Twinkling Starfield (fades subtly as dawn rises)
  const starVis = Math.max(0.12, 1 - dawn * 0.85);
  for (const s of BG_STARS) {
    const sx = ((s.x - camX * 0.08) % W + W) % W;
    const twinkle = 0.55 + 0.45 * Math.sin(elapsed * s.speed + s.phase);
    ctx.globalAlpha = starVis * twinkle;
    ctx.fillStyle = s.tint;
    ctx.beginPath();
    ctx.arc(sx, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // 3. Blood Moon / Eclipsed Sun Corona
  const sunX = W * 0.78 - camX * 0.04;
  const sunY = lerp(130, 310, dawn * 0.6);
  const coronaGrad = ctx.createRadialGradient(sunX, sunY, 22, sunX, sunY, 130);
  coronaGrad.addColorStop(0, dawn > 0.65 ? 'rgba(255, 150, 66, 0.6)' : 'rgba(255, 77, 109, 0.48)');
  coronaGrad.addColorStop(0.45, 'rgba(234, 182, 150, 0.16)');
  coronaGrad.addColorStop(1, 'rgba(17, 5, 9, 0)');
  ctx.fillStyle = coronaGrad;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 130, 0, Math.PI * 2);
  ctx.fill();

  // Blood Moon eclipse ring & dark lunar disc
  ctx.strokeStyle = dawn > 0.7 ? '#ff9642' : '#ff4d6d';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#120408';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 31, 0, Math.PI * 2);
  ctx.fill();

  // 4. Distant Ancient Observatory Dome Silhouettes & Orbital Rings
  ctx.save();
  const paraX = -camX * 0.18;
  ctx.strokeStyle = 'rgba(234, 182, 150, 0.14)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 3; i++) {
    const dx = ((i * 580 + paraX + 260) % (W + 400)) - 150;
    const dy = H - 140;
    ctx.fillStyle = 'rgba(20, 6, 12, 0.62)';
    ctx.beginPath();
    ctx.arc(dx, dy, 130, Math.PI, 0);
    ctx.lineTo(dx + 130, H);
    ctx.lineTo(dx - 130, H);
    ctx.closePath();
    ctx.fill();

    // Giant rotating celestial armillary silhouette
    ctx.save();
    ctx.translate(dx, dy - 60);
    ctx.rotate(elapsed * (0.08 + i * 0.03));
    ctx.beginPath();
    ctx.arc(0, 0, 105, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, 105, 32, 0.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // 5. Drifting Parallax Sea of Clouds
  ctx.fillStyle = theme.cloudColor;
  for (let layer = 0; layer < 2; layer++) {
    const speed = layer === 0 ? 8 : 15;
    const baseY = layer === 0 ? H - 115 : H - 55;
    for (let i = -1; i < 8; i++) {
      const cx = ((i * 240 - elapsed * speed - camX * (0.2 + layer * 0.12)) % (W + 480) + (W + 480)) % (W + 480) - 200;
      const cy = baseY + Math.sin(elapsed * 0.4 + i) * 8;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 150, 38 + layer * 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
