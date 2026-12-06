/**
 * Lightweight 2D cosmic & stone particle simulation.
 */

export class ParticleSystem {
  constructor() {
    this.particles = [];
    this.ambient = [];
    for (let i = 0; i < 55; i++) {
      this.ambient.push({
        x: Math.random() * 1400,
        y: Math.random() * 800,
        r: 1 + Math.random() * 2.2,
        vx: (Math.random() - 0.5) * 14,
        vy: -6 - Math.random() * 14,
        alpha: 0.25 + Math.random() * 0.55,
        color: Math.random() > 0.45 ? '#38e8ff' : '#f2c15a',
      });
    }
  }

  emitBurst(x, y, color, count = 16, speed = 130) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = speed * (0.4 + Math.random() * 0.8);
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 30,
        r: 2 + Math.random() * 3,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.45,
        color,
        gravity: 120,
      });
    }
  }

  emitStoneDebris(x, y, w) {
    for (let i = 0; i < 14; i++) {
      this.particles.push({
        x: x + Math.random() * w,
        y: y + Math.random() * 12,
        vx: (Math.random() - 0.5) * 90,
        vy: 20 + Math.random() * 60,
        r: 2.5 + Math.random() * 3.5,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.4,
        color: i % 2 === 0 ? '#8c94b8' : '#ff8c3a',
        gravity: 480,
      });
    }
  }

  update(dt) {
    for (const a of this.ambient) {
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      if (a.y < -10) a.y = 810;
      if (a.x < -10) a.x = 1410;
      if (a.x > 1410) a.x = -10;
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += (p.gravity || 0) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }
}
