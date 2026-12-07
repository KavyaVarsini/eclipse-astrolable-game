/**
 * Animated Celestial Observatory Canvas Background for the Main Menu.
 */

export class MenuBackground {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.stars = Array.from({ length: 120 }, (_, i) => ({
      x: ((i * 193) % 1280),
      y: ((i * 137) % 720),
      r: 0.8 + (i % 4) * 0.55,
      phase: i * 0.6,
      speed: 1.0 + (i % 5) * 0.4,
    }));
  }

  render(t) {
    const { ctx, canvas } = this;
    const W = canvas.width;
    const H = canvas.height;

    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#0c0307');
    grad.addColorStop(0.55, '#290915');
    grad.addColorStop(1, '#4a1223');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Twinkling stars
    for (const s of this.stars) {
      ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * s.speed + s.phase));
      ctx.fillStyle = s.r > 2 ? '#ff4d6d' : '#f8e9ee';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Giant rotating background astrolabe rings
    ctx.save();
    ctx.translate(W * 0.5, H * 0.48);
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate(t * (0.08 + i * 0.04) * (i % 2 === 0 ? 1 : -1));
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(234, 182, 150, 0.22)' : 'rgba(255, 77, 109, 0.18)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 140 + i * 70, 0, Math.PI * 2);
      ctx.stroke();

      // Tick marks
      const r = 140 + i * 70;
      for (let a = 0; a < 12; a++) {
        const ang = (a / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * (r - 6), Math.sin(ang) * (r - 6));
        ctx.lineTo(Math.cos(ang) * (r + 6), Math.sin(ang) * (r + 6));
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();

    // Observatory dome silhouette
    ctx.fillStyle = 'rgba(14, 4, 8, 0.88)';
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(0, H - 90);
    ctx.quadraticCurveTo(W * 0.25, H - 180, W * 0.5, H - 105);
    ctx.quadraticCurveTo(W * 0.75, H - 180, W, H - 90);
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();
  }
}
