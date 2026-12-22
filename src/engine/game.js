/**
 * Main Game Session State Machine.
 * Connects physics, optical mirror reflections, astrolabe triangulation,
 * umbra/penumbra hazards, dawn countdown, checkpoints, and scoring.
 */

import { GAME_STATES, LOGICAL_VIEWPORT, PHYSICS, SCORING } from '../core/constants.js';
import { clamp, dist } from '../core/math.js';
import {
  createAstrolabeState,
  recordStarBearing,
  rotateAstrolabeRing,
  tryValidateAstrolabeStage,
} from './astrolabe.js';
import {
  aimMirrorNormalToward,
  rotateMirror,
  traceOpticalNetwork,
} from './optics.js';
import { ParticleSystem } from './particles.js';
import {
  createPlayer,
  resetCrumblingTiles,
  stepPlayerPhysics,
  updateCrumblingTiles,
  updateMovingPlatforms,
} from './physics.js';
import { checkPlayerShadowState, evaluateShadows } from './shadows.js';

export class GameSession {
  constructor(levelConfig, audio = null) {
    this.config = structuredClone(levelConfig);
    this.audio = audio;
    this.state = GAME_STATES.LEVEL_INTRO;
    this.elapsed = 0;
    this.dawnTimeTotal = this.config.dawnDuration;
    this.dawnTimeLeft = this.config.dawnDuration;

    this.player = createPlayer(this.config.spawn.x, this.config.spawn.y);
    this.platforms = this.config.platforms.map((p) => ({
      ...p,
      originX: p.x,
      originY: p.y,
      dx: 0,
      dy: 0,
    }));
    this.crumblingTiles = (this.config.crumblingTiles || []).map((t) => ({
      ...t,
      state: 'stable',
      timer: 0,
      shakeX: 0,
    }));
    this.ladders = this.config.ladders || [];
    this.fragments = (this.config.fragments || []).map((f) => ({
      ...f,
      collected: false,
    }));
    this.checkpoints = (this.config.checkpoints || []).map((c, idx) => ({
      ...c,
      activated: idx === 0,
    }));
    this.telescopes = (this.config.telescopes || []).map((t) => ({ ...t }));
    this.emitters = (this.config.emitters || []).map((e) => ({ ...e }));
    this.mirrors = (this.config.mirrors || []).map((m) => ({ ...m }));
    this.apertures = (this.config.apertures || []).map((a) => ({
      ...a,
      activated: false,
    }));
    this.blockers = (this.config.blockers || []).map((b) => ({ ...b }));
    this.shadowZones = (this.config.shadowZones || []).map((s) => ({ ...s }));
    this.beacon = { ...this.config.beacon, activated: false };

    this.astrolabe = createAstrolabeState(this.config.astrolabe);
    this.subAstrolabe = this.config.subAstrolabe
      ? createAstrolabeState(this.config.subAstrolabe)
      : null;

    this.particles = new ParticleSystem();
    this.evaluatedShadows = [];
    this.shadowStatus = {
      inUmbra: false,
      inPenumbra: false,
      nearWarning: false,
      obscuredTelescopeIds: new Set(),
    };
    this.opticsResult = { segments: [], activatedApertureIds: new Set(), mirrorHits: new Set() };

    this.activeTelescope = null;
    this.activeAstrolabe = this.astrolabe;
    this.nearbyInteractable = null;
    this.selectedMirrorId = null;

    this.score = 0;
    this.umbraHits = 0;
    this.autoClimb = true;
    this.toastMessage = '';
    this.toastTimer = 0;
    this.tutorialText = '';
    this.prevActivatedApertures = new Set();
    this.cinematicTimer = 0;

    this.camera = {
      x: clamp(this.player.x - LOGICAL_VIEWPORT.width * 0.4, 0, Math.max(0, this.config.bounds.maxX - LOGICAL_VIEWPORT.width)),
      y: clamp(this.player.y - LOGICAL_VIEWPORT.height * 0.55, 0, Math.max(0, this.config.bounds.maxY - LOGICAL_VIEWPORT.height)),
    };

    this._recomputeOptics();
  }

  startSiteBriefing() {
    this.state = GAME_STATES.SITE_BRIEFING;
  }

  startPlaying() {
    this.state = GAME_STATES.PLAYING;
    this.showToast(`Level ${this.config.id}: ${this.config.name}`, 3.0);
  }

  showToast(msg, duration = 2.6) {
    this.toastMessage = msg;
    this.toastTimer = duration;
  }

  getDawnProgress() {
    // 0 = midnight, 1 = sunrise reached
    return clamp(1 - this.dawnTimeLeft / this.dawnTimeTotal, 0, 1);
  }

  getRequiredAperturesCount() {
    return this.apertures.length;
  }

  areAllAperturesActivated() {
    return this.apertures.every((a) => a.activated);
  }

  getCurrentObjectiveText() {
    const fragsCollected = this.fragments.filter((f) => f.collected).length;
    const totalFrags = this.fragments.length;
    if (this.beacon.activated) {
      return 'Observatory Beacon Activated!';
    }
    if (!this.astrolabe.triangulatedLocked) {
      const rem = this.astrolabe.requiredBearings - this.astrolabe.observations.length;
      if (fragsCollected < totalFrags && this.astrolabe.observations.length === 0) {
        return `Explore & collect star-chart fragments (${fragsCollected}/${totalFrags}) and locate a Telescope.`;
      }
      return `Use Telescopes to record ${Math.max(0, rem)} more star bearing(s) (${this.astrolabe.observations.length}/${this.astrolabe.requiredBearings}).`;
    }
    if (this.subAstrolabe && !this.subAstrolabe.solved) {
      return `Align the Secondary Conduit Astrolabe (${this.subAstrolabe.name}).`;
    }
    if (!this.areAllAperturesActivated()) {
      const done = this.apertures.filter((a) => a.activated).length;
      return `Rotate Optical Mirrors (Q/R or Mouse) to activate apertures (${done}/${this.apertures.length}).`;
    }
    if (!this.astrolabe.solved) {
      const stage = this.astrolabe.stages[this.astrolabe.currentStageIndex];
      return `Align the ${this.astrolabe.name} (${stage.label}) with triangulated coordinates.`;
    }
    return 'Reach the Observatory Control Beacon and press E to restore it!';
  }

  _recomputeOptics() {
    // Gate emitters if tied to subAstrolabe or astrolabe
    for (const em of this.emitters) {
      if (em.requiresSubAstrolabe && this.subAstrolabe) {
        em.active = this.subAstrolabe.solved;
      }
    }

    // Dynamic blockers (e.g., gates unlocked when subAstrolabe solved)
    for (const b of this.blockers) {
      if (b.opensOnSubAstrolabe && this.subAstrolabe) {
        b.disabled = this.subAstrolabe.solved;
      }
    }
    for (const p of this.platforms) {
      if (p.opensOnSubAstrolabe && this.subAstrolabe) {
        p.disabled = !this.subAstrolabe.solved;
      }
      if (p.opensOnApertureId) {
        const ap = this.apertures.find((a) => a.id === p.opensOnApertureId);
        p.disabled = !(ap && ap.activated);
      }
    }

    this.opticsResult = traceOpticalNetwork(
      this.emitters,
      this.mirrors,
      this.apertures,
      [...this.platforms.filter((p) => !p.disabled && p.blocksLight), ...this.blockers]
    );

    // Check newly activated apertures
    for (const apId of this.opticsResult.activatedApertureIds) {
      if (!this.prevActivatedApertures.has(apId)) {
        const ap = this.apertures.find((a) => a.id === apId);
        if (ap) {
          this.score += SCORING.apertureActivated;
          this.particles.emitBurst(ap.x, ap.y, '#ff4d6d', 22, 160);
          this.audio?.playRayActivate();
          this.showToast(`Optical Aperture Activated: ${ap.label} (+${SCORING.apertureActivated})`, 2.5);
        }
      }
    }
    this.prevActivatedApertures = new Set(this.opticsResult.activatedApertureIds);
  }

  _findNearbyInteractable() {
    const px = this.player.x + this.player.w * 0.5;
    const py = this.player.y + this.player.h * 0.5;
    let best = null;
    let bestDist = PHYSICS.interactRadius;

    const consider = (kind, item, x, y, label) => {
      const d = dist(px, py, x, y);
      if (d <= bestDist) {
        bestDist = d;
        best = { kind, item, x, y, label, dist: d };
      }
    };

    for (const tel of this.telescopes) {
      consider('telescope', tel, tel.x, tel.y - 20, `Operate ${tel.name}`);
    }
    for (const m of this.mirrors) {
      if (m.rotatable) {
        consider('mirror', m, m.x, m.y, `Adjust ${m.label || 'Optical Mirror'} (Q/R or Aim)`);
      }
    }
    consider('astrolabe', this.astrolabe, this.config.astrolabePos.x, this.config.astrolabePos.y, `Operate ${this.astrolabe.name}`);
    if (this.subAstrolabe && this.config.subAstrolabePos) {
      consider(
        'sub_astrolabe',
        this.subAstrolabe,
        this.config.subAstrolabePos.x,
        this.config.subAstrolabePos.y,
        `Operate ${this.subAstrolabe.name}`
      );
    }
    if (!this.beacon.activated) {
      consider('beacon', this.beacon, this.beacon.x, this.beacon.y, 'Activate Observatory Beacon');
    }

    return best;
  }

  update(dt, input) {
    if (this.state === GAME_STATES.PAUSED ||
        this.state === GAME_STATES.MENU ||
        this.state === GAME_STATES.LEVEL_INTRO ||
        this.state === GAME_STATES.SITE_BRIEFING ||
        this.state === GAME_STATES.LEVEL_COMPLETE ||
        this.state === GAME_STATES.GAME_OVER ||
        this.state === GAME_STATES.VICTORY) {
      return;
    }

    if (this.state === GAME_STATES.VICTORY_CINEMATIC) {
      this.cinematicTimer += dt;
      this.particles.update(dt);
      if (this.cinematicTimer >= 5.2) {
        this.state = GAME_STATES.VICTORY;
      }
      return;
    }

    const safeDt = Math.min(dt, 0.05);
    this.elapsed += safeDt;

    if (this.toastTimer > 0) {
      this.toastTimer = Math.max(0, this.toastTimer - safeDt);
    }

    // Dawn countdown runs during PLAY, TELESCOPE, and ASTROLABE
    this.dawnTimeLeft = Math.max(0, this.dawnTimeLeft - safeDt);
    if (this.dawnTimeLeft <= 0) {
      this.state = GAME_STATES.GAME_OVER;
      this.audio?.playGameOver();
      return;
    }

    // Update moving platforms, crumbling tiles, shadows, particles
    updateMovingPlatforms(this.platforms, this.elapsed);
    updateCrumblingTiles(this.crumblingTiles, safeDt, {
      onCrumbleStart: () => this.audio?.playCrumbleWarning(),
      onCrumbleCollapse: (tile) => {
        this.audio?.playCrumbleCollapse();
        this.particles.emitStoneDebris(tile.x, tile.y, tile.w);
      },
    });

    this.evaluatedShadows = evaluateShadows(this.shadowZones, this.elapsed);
    this.shadowStatus = checkPlayerShadowState(this.player, this.evaluatedShadows, this.telescopes);

    // Handle active umbra exposure even in instrument views so shadows matter!
    if (this.shadowStatus.inUmbra) {
      this.player.umbraExposure += safeDt;
      if (this.player.umbraExposure >= PHYSICS.umbraGraceTime) {
        this._respawnAtCheckpoint('Consumed by Solar Umbra! Returned to last checkpoint.');
        return;
      }
    } else {
      this.player.umbraExposure = Math.max(0, this.player.umbraExposure - safeDt * 2.5);
    }

    if (this.shadowStatus.inPenumbra) {
      this.player.penumbraExposure = Math.min(1, this.player.penumbraExposure + safeDt * 1.4);
    } else {
      this.player.penumbraExposure = Math.max(0, this.player.penumbraExposure - safeDt * 2.0);
    }

    this.particles.update(safeDt);

    // Pause / Back with Escape
    if (input.wasPressed(['Escape'])) {
      if (this.state === GAME_STATES.TELESCOPE || this.state === GAME_STATES.ASTROLABE) {
        this.state = GAME_STATES.PLAYING;
        this.activeTelescope = null;
        return;
      }
      if (this.state === GAME_STATES.PLAYING) {
        this.state = GAME_STATES.PAUSED;
        return;
      }
    }

    if (this.state !== GAME_STATES.PLAYING) {
      return;
    }

    // Step player physics
    const inputState = {
      left: input.isDown(['KeyA', 'ArrowLeft']),
      right: input.isDown(['KeyD', 'ArrowRight']),
      climbUp: input.isDown(['KeyW', 'ArrowUp']),
      climbDown: input.isDown(['KeyS', 'ArrowDown']),
      jumpPressed: input.wasPressed(['Space']),
      jumpHeld: input.isDown(['Space']),
    };

    const speedMult = this.shadowStatus.inPenumbra ? PHYSICS.penumbraSpeedFactor : 1;

    stepPlayerPhysics(
      this.player,
      this.platforms,
      this.crumblingTiles,
      this.ladders,
      inputState,
      this.config.bounds,
      { speedMultiplier: speedMult, autoClimb: this.autoClimb },
      safeDt,
      {
        onJump: () => this.audio?.playJump(),
        onLand: () => this.audio?.playLand(),
        onAbyssFall: () => this._respawnAtCheckpoint('Fell into the cloud abyss! Restored at checkpoint.'),
      }
    );

    // Checkpoints
    const px = this.player.x + this.player.w * 0.5;
    const py = this.player.y + this.player.h * 0.5;
    for (const cp of this.checkpoints) {
      if (dist(px, py, cp.x, cp.y) < 42) {
        this.player.spawnX = cp.x - this.player.w * 0.5;
        this.player.spawnY = cp.y - this.player.h;
        if (!cp.activated) {
          cp.activated = true;
          this.audio?.playCheckpoint();
          this.particles.emitBurst(cp.x, cp.y - 20, '#eab696', 18, 120);
          this.showToast('Celestial Checkpoint Activated', 2.0);
        }
      }
    }

    // Star-Chart Fragment Pickups
    for (const frag of this.fragments) {
      if (!frag.collected && dist(px, py, frag.x, frag.y) < 38) {
        frag.collected = true;
        this.score += SCORING.starFragment;
        this.audio?.playFragment();
        this.particles.emitBurst(frag.x, frag.y, '#eab696', 20, 140);
        this.showToast(`Star-Chart Fragment: ${frag.clueName} (+${SCORING.starFragment})`, 3.0);
      }
    }

    // Contextual tutorial zones
    this.tutorialText = '';
    if (this.config.tutorials) {
      for (const tut of this.config.tutorials) {
        if (px >= tut.x1 && px <= tut.x2) {
          this.tutorialText = tut.text;
          break;
        }
      }
    }

    // Nearby interactable detection
    this.nearbyInteractable = this._findNearbyInteractable();

    // Direct Q/R mirror or astrolabe adjustment when standing beside it
    if (this.nearbyInteractable?.kind === 'mirror') {
      const m = this.nearbyInteractable.item;
      const rotRate = 75 * safeDt;
      let changed = false;
      if (input.isDown(['KeyQ'])) {
        rotateMirror(m, -rotRate);
        changed = true;
      }
      if (input.isDown(['KeyR'])) {
        rotateMirror(m, rotRate);
        changed = true;
      }
      if (input.mouse.down && input.wasPressed(['KeyE']) === false) {
        // Allow aiming mirror directly toward mouse world cursor when clicking nearby
        const worldMouseX = input.mouse.logicalX + this.camera.x;
        const worldMouseY = input.mouse.logicalY + this.camera.y;
        if (dist(worldMouseX, worldMouseY, m.x, m.y) > 18 && input.mouse.justClicked) {
          aimMirrorNormalToward(m, worldMouseX, worldMouseY);
          changed = true;
        }
      }
      if (changed) {
        this.player.interactPulse = 0.25;
        this._recomputeOptics();
      }
    } else if (this.nearbyInteractable?.kind === 'astrolabe' || this.nearbyInteractable?.kind === 'sub_astrolabe') {
      const ast = this.nearbyInteractable.item;
      if (input.wasPressed(['KeyQ'])) {
        rotateAstrolabeRing(ast, ast.activeRingIndex, -ast.rings[ast.activeRingIndex].stepDeg);
        this.audio?.playAstrolabeTick();
        this.player.interactPulse = 0.25;
      }
      if (input.wasPressed(['KeyR'])) {
        rotateAstrolabeRing(ast, ast.activeRingIndex, ast.rings[ast.activeRingIndex].stepDeg);
        this.audio?.playAstrolabeTick();
        this.player.interactPulse = 0.25;
      }
    }

    // Interact with E
    if (input.wasPressed(['KeyE']) && this.nearbyInteractable) {
      this.interactWith(this.nearbyInteractable);
    }

    // Recompute optics continuously (e.g., if moving platform or shutter changes)
    this._recomputeOptics();

    // Smooth camera follow
    const targetCamX = clamp(
      px - LOGICAL_VIEWPORT.width * 0.45,
      0,
      Math.max(0, this.config.bounds.maxX - LOGICAL_VIEWPORT.width)
    );
    const targetCamY = clamp(
      py - LOGICAL_VIEWPORT.height * 0.55,
      0,
      Math.max(0, this.config.bounds.maxY - LOGICAL_VIEWPORT.height)
    );
    const camLerp = 1 - Math.exp(-7.5 * safeDt);
    this.camera.x += (targetCamX - this.camera.x) * camLerp;
    this.camera.y += (targetCamY - this.camera.y) * camLerp;
  }

  interactWith(target) {
    this.player.interactPulse = 0.35;
    if (target.kind === 'telescope') {
      if (this.shadowStatus.obscuredTelescopeIds.has(target.item.id)) {
        this.audio?.playShadowWarning();
        this.showToast('Observation Window Blocked by Eclipse Shadow! Wait for it to pass.', 2.6);
        return;
      }
      this.activeTelescope = target.item;
      this.state = GAME_STATES.TELESCOPE;
    } else if (target.kind === 'astrolabe') {
      this.activeAstrolabe = this.astrolabe;
      this.state = GAME_STATES.ASTROLABE;
    } else if (target.kind === 'sub_astrolabe') {
      this.activeAstrolabe = this.subAstrolabe;
      this.state = GAME_STATES.ASTROLABE;
    } else if (target.kind === 'mirror') {
      // Quick 15° snap step on E press, or smooth Q/R & mouse aim
      rotateMirror(target.item, 15);
      this.audio?.playMirrorAdjust();
      this._recomputeOptics();
    } else if (target.kind === 'beacon') {
      this._tryActivateBeacon();
    }
  }

  recordTelescopeObservation(star, measuredAzimuthDeg) {
    if (!this.activeTelescope) return { recorded: false };
    const stationX = this.activeTelescope.skyOriginX + (star.stationOffsetX || 0);
    const stationY = this.activeTelescope.skyOriginY + (star.stationOffsetY || 0);
    const { isNew, triangulation } = recordStarBearing(this.astrolabe, {
      starId: star.id,
      starName: star.name,
      stationId: `${this.activeTelescope.id}:${star.stationOffsetX || 0}`,
      stationName: this.activeTelescope.name,
      stationX,
      stationY,
      azimuthDeg: measuredAzimuthDeg,
    });

    if (isNew) {
      this.score += SCORING.bearingDiscovered;
      this.audio?.playStarDiscovery();
      this.showToast(`Bearing Recorded: ${star.name} (${Math.round(measuredAzimuthDeg)}°) +${SCORING.bearingDiscovered}`, 2.8);
    } else {
      this.audio?.playStarDiscovery();
      this.showToast(`Bearing Updated: ${star.name} (${Math.round(measuredAzimuthDeg)}°)`, 2.2);
    }

    if (triangulation.converged) {
      this.score += SCORING.triangulationLock;
      this.dawnTimeLeft = Math.min(this.dawnTimeTotal, this.dawnTimeLeft + 15);
      this.showToast(`Triangulation Converged! Celestial Coordinates Unlocked (+15s Respite)`, 3.4);
    }

    return { recorded: true, isNew, triangulation };
  }

  validateActiveAstrolabe() {
    const isSub = this.activeAstrolabe === this.subAstrolabe;
    const opticsOk = isSub ? true : this.areAllAperturesActivated();
    if (isSub) {
      // Sub-astrolabe doesn't need full triangulation if configured with fixed sub-targets
      if (!this.subAstrolabe.triangulatedLocked) {
        this.subAstrolabe.triangulatedLocked = true;
      }
    }

    const res = tryValidateAstrolabeStage(this.activeAstrolabe, opticsOk);
    if (res.success) {
      this.audio?.playLevelComplete();
      if (res.stageAdvanced) {
        this.score += 500;
        this.showToast(`Stage ${res.stageIndex} Unlocked! Align next ring configuration.`, 3.0);
      } else {
        this.score += SCORING.astrolabeSolved;
        const burstPos = isSub && this.config.subAstrolabePos ? this.config.subAstrolabePos : this.config.astrolabePos;
        this.particles.emitBurst(
          burstPos.x,
          burstPos.y - 40,
          '#eab696',
          36,
          200
        );
        this.showToast(`${this.activeAstrolabe.name} Synchronized! (+${SCORING.astrolabeSolved})`, 3.2);
        this._recomputeOptics();
      }
    } else {
      this.audio?.playShadowWarning();
    }
    return res;
  }

  _tryActivateBeacon() {
    if (!this.astrolabe.triangulatedLocked) {
      this.showToast('Cannot activate beacon: Complete Telescope Star Triangulation first!', 2.6);
      this.audio?.playShadowWarning();
      return;
    }
    if (!this.areAllAperturesActivated()) {
      this.showToast('Cannot activate beacon: Align all Optical Mirrors to power apertures!', 2.6);
      this.audio?.playShadowWarning();
      return;
    }
    if (!this.astrolabe.solved) {
      this.showToast('Cannot activate beacon: Align the Eclipse Astrolabe rings first!', 2.6);
      this.audio?.playShadowWarning();
      return;
    }

    this.beacon.activated = true;
    const timeBonus = Math.round(this.dawnTimeLeft * SCORING.timeBonusPerSec);
    const safetyBonus = this.umbraHits === 0 ? SCORING.noHazardPenaltyBonus : 0;
    this.score += SCORING.levelBaseClear + timeBonus + safetyBonus;

    this.particles.emitBurst(this.beacon.x, this.beacon.y - 30, '#ff4d6d', 42, 230);

    if (this.config.id === 4) {
      this.state = GAME_STATES.VICTORY_CINEMATIC;
      this.cinematicTimer = 0;
      this.audio?.playVictory();
    } else {
      this.state = GAME_STATES.LEVEL_COMPLETE;
      this.audio?.playLevelComplete();
    }
  }

  computeStarRating() {
    const allFrags = this.fragments.every((f) => f.collected);
    const timeRatio = this.dawnTimeLeft / this.dawnTimeTotal;
    if (allFrags && timeRatio >= 0.35 && this.umbraHits <= 1) return 3;
    if (timeRatio >= 0.15) return 2;
    return 1;
  }

  _respawnAtCheckpoint(reason) {
    this.umbraHits += 1;
    this.player.x = this.player.spawnX;
    this.player.y = this.player.spawnY;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.umbraExposure = 0;
    this.player.penumbraExposure = 0;
    resetCrumblingTiles(this.crumblingTiles);
    if (this.state !== GAME_STATES.PLAYING) {
      this.state = GAME_STATES.PLAYING;
      this.activeTelescope = null;
    }
    this.audio?.playShadowWarning();
    this.showToast(reason, 2.8);
  }
}
