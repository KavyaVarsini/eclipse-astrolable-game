/**
 * Original Celestial Cartographer Character Renderer.
 * Renders procedural animated cloak, brass astrolabe satchel, glowing cyan lantern,
 * cartographer hood/goggles, and animations for idle, walk, run, jump, fall, climb, and interact.
 */

import { PALETTE } from '../core/constants.js';

export function renderCharacter(ctx, player) {
  ctx.save();
  const cx = player.x + player.w * 0.5;
  const bottomY = player.y + player.h;
  const t = player.animTime;

  ctx.translate(cx, bottomY);
  ctx.scale(player.facing, 1);

  // Subtle squash/stretch based on vertical state
  let scaleX = 1;
  let scaleY = 1;
  let lean = 0;
  let stride = 0;
  let bobY = 0;

  if (player.animState === 'idle') {
    bobY = Math.sin(t * 2.6) * 1.4;
  } else if (player.animState === 'walk') {
    stride = Math.sin(t * 10) * 5;
    bobY = Math.abs(Math.cos(t * 10)) * -2;
    lean = 0.06;
  } else if (player.animState === 'run') {
    stride = Math.sin(t * 15) * 8;
    bobY = Math.abs(Math.cos(t * 15)) * -3;
    lean = 0.14;
  } else if (player.animState === 'jump') {
    scaleX = 0.92;
    scaleY = 1.08;
    stride = 4;
  } else if (player.animState === 'fall') {
    scaleX = 0.95;
    scaleY = 1.05;
    stride = -3;
  } else if (player.animState === 'climb') {
    stride = Math.sin(t * 11) * 4;
  }

  ctx.rotate(lean);
  ctx.scale(scaleX, scaleY);
  ctx.translate(0, bobY);

  // Shadow underneath when grounded
  if (player.grounded) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
    ctx.beginPath();
    ctx.ellipse(0, -bobY, 13, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Legs
  ctx.strokeStyle = '#1b2040';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, -14);
  ctx.lineTo(-4 - stride, -2);
  ctx.moveTo(4, -14);
  ctx.lineTo(4 + stride, -2);
  ctx.stroke();

  // Flowing Celestial Cloak
  const capeWave = Math.sin(t * 8) * (player.animState === 'run' ? 5 : 2.5);
  ctx.fillStyle = '#2c1f54';
  ctx.beginPath();
  ctx.moveTo(-4, -34);
  ctx.lineTo(-15 - Math.abs(stride) * 0.4, -10 + capeWave);
  ctx.lineTo(6, -11);
  ctx.lineTo(7, -33);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.antiqueGold;
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // Cartographer Tunic & Brass Satchel
  ctx.fillStyle = '#1a274d';
  ctx.fillRect(-7, -33, 14, 19);
  ctx.strokeStyle = PALETTE.antiqueGold;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-6, -31);
  ctx.lineTo(6, -18);
  ctx.stroke();

  // Head & Astronomer Hood
  ctx.fillStyle = '#f3d9c6';
  ctx.beginPath();
  ctx.arc(1, -39, 7.2, 0, Math.PI * 2);
  ctx.fill();

  // Pointed Hood & Gold Goggles
  ctx.fillStyle = '#251a48';
  ctx.beginPath();
  ctx.arc(0, -40, 8, Math.PI * 0.9, Math.PI * 2.15);
  ctx.lineTo(-10, -35);
  ctx.closePath();
  ctx.fill();

  // Brass Telescope Goggle Lens
  ctx.fillStyle = PALETTE.electricCyan;
  ctx.beginPath();
  ctx.arc(5, -39, 2.3, 0, Math.PI * 2);
  ctx.fill();

  // Arm + Starlight Lantern (raised during interaction!)
  const armRaise = player.animState === 'interact' ? -10 : 0;
  ctx.strokeStyle = '#e2eafc';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(3, -29);
  ctx.lineTo(12, -21 + armRaise);
  ctx.stroke();

  // Glowing Lantern
  const lx = 13;
  const ly = -16 + armRaise;
  const lanternGlow = ctx.createRadialGradient(lx, ly, 1, lx, ly, 15);
  lanternGlow.addColorStop(0, 'rgba(56, 232, 255, 0.8)');
  lanternGlow.addColorStop(1, 'rgba(56, 232, 255, 0)');
  ctx.fillStyle = lanternGlow;
  ctx.beginPath();
  ctx.arc(lx, ly, 15, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = PALETTE.antiqueGold;
  ctx.fillRect(lx - 2.5, ly - 3, 5, 6);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(lx - 1.2, ly - 1.5, 2.4, 3);

  ctx.restore();
}
