/**
 * 2D Character physics, platform collisions, moving astronomical platforms,
 * ladders, and exact 2.0-second crumbling floor tile state machine.
 */

import { PHYSICS } from '../core/constants.js';
import { clamp } from '../core/math.js';

export function createPlayer(spawnX, spawnY) {
  return {
    x: spawnX,
    y: spawnY,
    vx: 0,
    vy: 0,
    w: PHYSICS.playerWidth,
    h: PHYSICS.playerHeight,
    facing: 1,
    grounded: false,
    onLadder: false,
    ladderGrabCooldown: 0,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    ridingPlatformId: null,
    umbraExposure: 0,
    penumbraExposure: 0,
    animState: 'idle',
    animTime: 0,
    interactPulse: 0,
    spawnX,
    spawnY,
  };
}

/**
 * Advance moving platforms along their configured trajectory and record per-frame delta.
 */
export function updateMovingPlatforms(platforms, elapsed) {
  for (const p of platforms) {
    const prevX = p.x;
    const prevY = p.y;
    if (p.moveType === 'horizontal') {
      const t = Math.sin(elapsed * (p.speed || 1.1) + (p.phase || 0));
      p.x = p.originX + t * (p.rangeX || 0);
    } else if (p.moveType === 'vertical') {
      const t = Math.sin(elapsed * (p.speed || 1.1) + (p.phase || 0));
      p.y = p.originY + t * (p.rangeY || 0);
    } else if (p.moveType === 'orbit') {
      const ang = elapsed * (p.speed || 0.9) + (p.phase || 0);
      p.x = p.originX + Math.cos(ang) * (p.rangeX || 60);
      p.y = p.originY + Math.sin(ang) * (p.rangeY || 40);
    }
    p.dx = p.x - prevX;
    p.dy = p.y - prevY;
  }
}

/**
 * Advance all crumbling floor tiles.
 * - Stepping on a stable tile starts its 2.0s cracking countdown.
 * - At 2.0s it collapses and loses collision.
 * - After 6.5s (or checkpoint reset) it reforms.
 */
export function updateCrumblingTiles(tiles, dt, callbacks = {}) {
  for (const tile of tiles) {
    if (tile.state === 'cracking') {
      tile.timer += dt;
      tile.shakeX = (Math.random() - 0.5) * 4 * (tile.timer / PHYSICS.crumbleDuration);
      if (tile.timer >= PHYSICS.crumbleDuration) {
        tile.state = 'collapsed';
        tile.timer = 0;
        tile.shakeX = 0;
        callbacks.onCrumbleCollapse?.(tile);
      }
    } else if (tile.state === 'collapsed') {
      tile.timer += dt;
      if (tile.timer >= PHYSICS.crumbleReformTime) {
        tile.state = 'stable';
        tile.timer = 0;
        tile.shakeX = 0;
        callbacks.onCrumbleReform?.(tile);
      }
    } else {
      tile.shakeX = 0;
    }
  }
}

export function resetCrumblingTiles(tiles) {
  for (const tile of tiles) {
    tile.state = 'stable';
    tile.timer = 0;
    tile.shakeX = 0;
  }
}

function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

/**
 * Step player physics for a single frame (dt in seconds).
 */
export function stepPlayerPhysics(
  player,
  platforms,
  crumblingTiles,
  ladders,
  inputState,
  worldBounds,
  hazardModifiers,
  dt,
  callbacks = {}
) {
  const wasGrounded = player.grounded;
  player.animTime += dt;
  if (player.interactPulse > 0) {
    player.interactPulse = Math.max(0, player.interactPulse - dt);
  }
  if (player.ladderGrabCooldown > 0) {
    player.ladderGrabCooldown = Math.max(0, player.ladderGrabCooldown - dt);
  }

  // Carry player if riding a moving platform
  if (player.grounded && player.ridingPlatformId) {
    const plat = platforms.find((p) => p.id === player.ridingPlatformId);
    if (plat) {
      player.x += plat.dx || 0;
      player.y += plat.dy || 0;
    }
  }

  // Check ladder overlap (with generous horizontal grab margin for mobile/touch)
  let touchingLadder = null;
  if (ladders && ladders.length > 0) {
    const cx = player.x + player.w * 0.5;
    const cy = player.y + player.h * 0.5;
    for (const lad of ladders) {
      const margin = player.onLadder ? 12 : 10;
      if (cx >= lad.x - margin && cx <= lad.x + lad.w + margin && cy >= lad.y - 8 && cy <= lad.y + lad.h + 8) {
        touchingLadder = lad;
        break;
      }
    }
  }

  const autoClimb = Boolean(hazardModifiers?.autoClimb);
  const canAutoGrab = autoClimb && !player.grounded && (player.ladderGrabCooldown || 0) <= 0 && player.vy >= -40;

  if (touchingLadder && (inputState.climbUp || inputState.climbDown || canAutoGrab)) {
    if (!player.onLadder && canAutoGrab) {
      player.vy = 0;
    }
    player.onLadder = true;
    player.grounded = false;
  } else if (!touchingLadder) {
    player.onLadder = false;
  }

  // Smoothly align player horizontally toward ladder center while climbing
  if (player.onLadder && touchingLadder && (inputState.climbUp || inputState.climbDown)) {
    const targetX = touchingLadder.x + touchingLadder.w * 0.5 - player.w * 0.5;
    const dx = targetX - player.x;
    const step = 120 * dt;
    if (Math.abs(dx) <= step) {
      player.x = targetX;
    } else {
      player.x += Math.sign(dx) * step;
    }
  }

  // Horizontal movement
  const moveDir = (inputState.right ? 1 : 0) - (inputState.left ? 1 : 0);
  if (moveDir !== 0) {
    player.facing = moveDir;
  }

  const speedMult = hazardModifiers?.speedMultiplier ?? 1;
  const maxSpd = PHYSICS.maxSpeed * speedMult;
  const accel = (player.grounded ? PHYSICS.moveAccel : PHYSICS.moveAccel * PHYSICS.airControl) * speedMult;
  const decel = player.grounded ? PHYSICS.moveDecel : PHYSICS.moveDecel * 0.45;

  if (moveDir !== 0) {
    player.vx = clamp(player.vx + moveDir * accel * dt, -maxSpd, maxSpd);
  } else {
    if (Math.abs(player.vx) <= decel * dt) {
      player.vx = 0;
    } else {
      player.vx -= Math.sign(player.vx) * decel * dt;
    }
  }

  // Coyote & Jump Buffer
  if (player.grounded) {
    player.coyoteTimer = PHYSICS.coyoteTime;
  } else {
    player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
  }

  if (inputState.jumpPressed) {
    player.jumpBufferTimer = PHYSICS.jumpBufferTime;
  } else {
    player.jumpBufferTimer = Math.max(0, player.jumpBufferTimer - dt);
  }

  // Vertical movement (ladder vs gravity)
  if (player.onLadder) {
    const climbDir = (inputState.climbDown ? 1 : 0) - (inputState.climbUp ? 1 : 0);
    player.vy = climbDir * 175;
    if (inputState.jumpPressed) {
      player.onLadder = false;
      player.ladderGrabCooldown = 0.24;
      player.vy = PHYSICS.jumpVelocity;
      player.jumpBufferTimer = 0;
      callbacks.onJump?.();
    }
  } else {
    if (player.jumpBufferTimer > 0 && player.coyoteTimer > 0) {
      player.vy = PHYSICS.jumpVelocity;
      player.grounded = false;
      player.coyoteTimer = 0;
      player.jumpBufferTimer = 0;
      player.ridingPlatformId = null;
      callbacks.onJump?.();
    }
    player.vy = Math.min(PHYSICS.maxFallSpeed, player.vy + PHYSICS.gravity * dt);
  }

  // Build active solid colliders (normal platforms + non-collapsed crumbling tiles)
  const activePlatforms = [];
  for (const p of platforms) {
    if (p.disabled) continue;
    activePlatforms.push({ ...p, isCrumble: false });
  }
  for (const t of crumblingTiles) {
    if (t.state !== 'collapsed') {
      activePlatforms.push({ ...t, isCrumble: true, tileRef: t });
    }
  }

  // Move X and resolve solid horizontal collisions (skip one-way platforms)
  player.x += player.vx * dt;
  player.x = clamp(player.x, worldBounds.minX, worldBounds.maxX - player.w);

  for (const col of activePlatforms) {
    if (col.oneWay) continue;
    if (rectsOverlap(player.x, player.y, player.w, player.h, col.x, col.y, col.w, col.h)) {
      if (player.vx > 0) {
        player.x = col.x - player.w;
        player.vx = 0;
      } else if (player.vx < 0) {
        player.x = col.x + col.w;
        player.vx = 0;
      }
    }
  }

  // Move Y and resolve vertical collisions
  const prevBottom = player.y + player.h;
  player.y += player.vy * dt;
  player.grounded = false;
  player.ridingPlatformId = null;

  for (const col of activePlatforms) {
    if (!rectsOverlap(player.x, player.y, player.w, player.h, col.x, col.y, col.w, col.h)) {
      continue;
    }

    if (col.oneWay) {
      // Only collide from above if falling and previously above platform top
      if (player.vy >= 0 && prevBottom <= col.y + 10 + Math.abs(col.dy || 0)) {
        player.y = col.y - player.h;
        player.vy = 0;
        player.grounded = true;
        player.ridingPlatformId = col.id;
      }
    } else if (player.vy >= 0) {
      // Landing on top
      if (prevBottom <= col.y + 16 + Math.abs(col.dy || 0)) {
        player.y = col.y - player.h;
        player.vy = 0;
        player.grounded = true;
        player.ridingPlatformId = col.id;
        if (col.isCrumble && col.tileRef.state === 'stable') {
          col.tileRef.state = 'cracking';
          col.tileRef.timer = 0;
          callbacks.onCrumbleStart?.(col.tileRef);
        }
      }
    } else if (player.vy < 0) {
      player.y = col.y + col.h;
      player.vy = 0;
    }
  }

  if (!wasGrounded && player.grounded) {
    callbacks.onLand?.();
  }

  // Update animation state
  if (player.interactPulse > 0) {
    player.animState = 'interact';
  } else if (player.onLadder) {
    player.animState = Math.abs(player.vy) > 5 ? 'climb' : 'idle';
  } else if (!player.grounded) {
    player.animState = player.vy < 0 ? 'jump' : 'fall';
  } else if (Math.abs(player.vx) > 190) {
    player.animState = 'run';
  } else if (Math.abs(player.vx) > 12) {
    player.animState = 'walk';
  } else {
    player.animState = 'idle';
  }

  // Check fell below abyss
  if (player.y > worldBounds.abyssY) {
    callbacks.onAbyssFall?.();
  }
}
