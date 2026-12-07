/**
 * Solar Umbra & Penumbra Hazard Renderer.
 * Draws animated partial-shadow penumbras, deep obsidian-crimson umbra cores,
 * and telegraphed amber warning outlines before shadow zones engage.
 */

export function renderShadows(ctx, session) {
  const { evaluatedShadows, elapsed } = session;

  for (const zone of evaluatedShadows) {
    if (zone.state === 'dormant') continue;
    ctx.save();

    if (zone.state === 'warning') {
      const pulse = 0.4 + 0.6 * Math.abs(Math.sin(elapsed * 8));
      ctx.strokeStyle = `rgba(255, 140, 58, ${0.45 + 0.45 * pulse})`;
      ctx.fillStyle = `rgba(255, 140, 58, ${0.08 + 0.08 * zone.intensity})`;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([8, 6]);
      _traceShape(ctx, zone);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      continue;
    }

    if (zone.state === 'penumbra') {
      ctx.fillStyle = 'rgba(64, 14, 30, 0.52)';
      ctx.strokeStyle = 'rgba(201, 91, 123, 0.6)';
      ctx.lineWidth = 2;
      _traceShape(ctx, zone);
      ctx.fill();
      ctx.stroke();

      // Animated diagonal eclipse shimmer
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = '#c95b7b';
      const offset = (elapsed * 24) % 24;
      if (zone.shape === 'rect') {
        ctx.fillRect(zone.curX + offset * 0.4, zone.curY, Math.max(8, zone.w - 16), 4);
      }
    } else if (zone.state === 'umbra') {
      // Deep obsidian-void umbra core with molten ember rim
      ctx.fillStyle = 'rgba(4, 1, 3, 0.88)';
      _traceShape(ctx, zone);
      ctx.fill();

      ctx.strokeStyle = '#ff1f44';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 150, 66, 0.78)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([10, 6]);
      ctx.stroke();
    }

    ctx.restore();
  }
}

function _traceShape(ctx, zone) {
  ctx.beginPath();
  if (zone.shape === 'circle') {
    ctx.arc(zone.curX, zone.curY, zone.radius || 70, 0, Math.PI * 2);
  } else {
    ctx.roundRect(zone.curX, zone.curY, zone.w, zone.h, 12);
  }
}
