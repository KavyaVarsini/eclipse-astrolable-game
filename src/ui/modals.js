/**
 * Interactive Telescope Observation Interface, Eclipse Astrolabe Console,
 * and Modal Dialog Controllers.
 */

import { GAME_STATES, PALETTE } from '../core/constants.js';
import {
  azimuthToVector,
  degToRad,
  dist,
  normalizeDeg,
  radToDeg,
  vectorToAzimuth,
} from '../core/math.js';
import {
  isRingAligned,
  rotateAstrolabeRing,
  setAstrolabeRingAngle,
} from '../engine/astrolabe.js';

export class InstrumentUI {
  constructor(audio, onExitInstrument) {
    this.audio = audio;
    this.onExitInstrument = onExitInstrument;

    // Telescope state
    this.telDialog = document.getElementById('dialog-telescope');
    this.telCanvas = document.getElementById('telescope-canvas');
    this.telCtx = this.telCanvas.getContext('2d');
    this.triCanvas = document.getElementById('triangulation-canvas');
    this.triCtx = this.triCanvas.getContext('2d');
    this.reticleX = 260;
    this.reticleY = 200;
    this.telPointerDownPos = null;
    this.currentSession = null;

    // Astrolabe state
    this.astroDialog = document.getElementById('dialog-astrolabe');
    this.astroCanvas = document.getElementById('astrolabe-canvas');
    this.astroCtx = this.astroCanvas.getContext('2d');
    this.draggingRing = false;

    this._bindEvents();
  }

  _bindEvents() {
    document.getElementById('btn-tel-close').addEventListener('click', () => {
      this.closeAll();
      this.onExitInstrument?.();
    });
    document.getElementById('btn-astro-close').addEventListener('click', () => {
      this.closeAll();
      this.onExitInstrument?.();
    });

    this.telDialog.addEventListener('cancel', (e) => {
      e.preventDefault();
      this.closeAll();
      this.onExitInstrument?.();
    });
    this.astroDialog.addEventListener('cancel', (e) => {
      e.preventDefault();
      this.closeAll();
      this.onExitInstrument?.();
    });

    // Telescope mouse + touch aiming & star bearing recording
    this.telCanvas.addEventListener('pointermove', (e) => {
      this._updateTelReticle(e);
    });
    this.telCanvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this._updateTelReticle(e);
      if (e.pointerType === 'mouse') {
        this._attemptRecordStar();
      } else {
        this.telPointerDownPos = { x: this.reticleX, y: this.reticleY };
        try {
          this.telCanvas.setPointerCapture(e.pointerId);
        } catch {
          // Ignore capture errors
        }
      }
    });
    this.telCanvas.addEventListener('pointerup', (e) => {
      if (e.pointerType === 'mouse' || !this.telPointerDownPos) return;
      this._updateTelReticle(e);
      const moved = dist(this.telPointerDownPos.x, this.telPointerDownPos.y, this.reticleX, this.reticleY);
      this.telPointerDownPos = null;
      if (moved < 18) {
        this._attemptRecordStar();
      }
    });
    this.telCanvas.addEventListener('pointercancel', () => {
      this.telPointerDownPos = null;
    });

    document.getElementById('btn-tel-record')?.addEventListener('click', () => {
      this._attemptRecordStar();
    });

    // Astrolabe canvas ring selection & drag (mouse + touch)
    this.astroCanvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (!this.currentSession) return;
      const astrolabe = this.currentSession.activeAstrolabe;
      const { x, y } = this._getAstroMouse(e);
      const r = Math.hypot(x - 230, y - 210);
      // Match nearest ring radius
      let bestIdx = 0;
      let bestDiff = Infinity;
      astrolabe.rings.forEach((_, idx) => {
        const ringR = 160 - idx * 32;
        const diff = Math.abs(r - ringR);
        if (diff < bestDiff) {
          bestDiff = diff;
          bestIdx = idx;
        }
      });
      if (bestDiff < 28) {
        astrolabe.activeRingIndex = bestIdx;
        this.draggingRing = true;
        try {
          this.astroCanvas.setPointerCapture(e.pointerId);
        } catch {
          // Ignore capture errors
        }
        this._dragAstroTo(x, y);
        this._refreshAstrolabeControls();
      }
    });

    this.astroCanvas.addEventListener('pointermove', (e) => {
      if (!this.draggingRing || !this.currentSession) return;
      const { x, y } = this._getAstroMouse(e);
      this._dragAstroTo(x, y);
      this._refreshAstrolabeControls();
    });

    const stopAstroDrag = () => {
      this.draggingRing = false;
    };
    window.addEventListener('pointerup', stopAstroDrag);
    window.addEventListener('pointercancel', stopAstroDrag);

    document.getElementById('btn-astro-engage').addEventListener('click', () => {
      if (!this.currentSession) return;
      const res = this.currentSession.validateActiveAstrolabe();
      this._refreshAstrolabeControls();
      if (res.success && !res.stageAdvanced) {
        setTimeout(() => {
          if (this.astroDialog.open) {
            this.closeAll();
            this.onExitInstrument?.();
          }
        }, 650);
      }
    });

    // Keyboard shortcuts inside open dialogs
    window.addEventListener('keydown', (e) => {
      if (!this.currentSession) return;
      if (this.currentSession.state === GAME_STATES.TELESCOPE) {
        if (e.code === 'Space' || e.code === 'KeyE') {
          e.preventDefault();
          this._attemptRecordStar();
        }
      } else if (this.currentSession.state === GAME_STATES.ASTROLABE) {
        const ast = this.currentSession.activeAstrolabe;
        if (e.code === 'KeyQ') {
          e.preventDefault();
          const step = ast.rings[ast.activeRingIndex].stepDeg;
          rotateAstrolabeRing(ast, ast.activeRingIndex, -step);
          this.audio?.playAstrolabeTick();
          this._refreshAstrolabeControls();
        } else if (e.code === 'KeyR') {
          e.preventDefault();
          const step = ast.rings[ast.activeRingIndex].stepDeg;
          rotateAstrolabeRing(ast, ast.activeRingIndex, step);
          this.audio?.playAstrolabeTick();
          this._refreshAstrolabeControls();
        } else if (['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(e.code)) {
          const idx = Number(e.code.replace('Digit', '')) - 1;
          if (idx < ast.rings.length) {
            ast.activeRingIndex = idx;
            this._refreshAstrolabeControls();
          }
        } else if (e.code === 'Enter') {
          e.preventDefault();
          document.getElementById('btn-astro-engage').click();
        }
      }
    });
  }

  _updateTelReticle(e) {
    const rect = this.telCanvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    this.reticleX = ((e.clientX - rect.left) / rect.width) * this.telCanvas.width;
    this.reticleY = ((e.clientY - rect.top) / rect.height) * this.telCanvas.height;
  }

  _getAstroMouse(e) {
    const rect = this.astroCanvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return { x: 230, y: 210 };
    return {
      x: ((e.clientX - rect.left) / rect.width) * this.astroCanvas.width,
      y: ((e.clientY - rect.top) / rect.height) * this.astroCanvas.height,
    };
  }

  _dragAstroTo(x, y) {
    const ast = this.currentSession.activeAstrolabe;
    const rawDeg = normalizeDeg(radToDeg(Math.atan2(x - 230, -(y - 210))));
    // Snap cleanly to 5-degree increments for tactile brass feel
    const snapped = Math.round(rawDeg / 5) * 5;
    setAstrolabeRingAngle(ast, ast.activeRingIndex, snapped);
  }

  syncWithSession(session) {
    this.currentSession = session;
    if (!session) {
      this.closeAll();
      return;
    }

    if (session.state === GAME_STATES.TELESCOPE) {
      if (!this.telDialog.open) {
        document.getElementById('tel-title').textContent = session.activeTelescope?.name || 'Telescope Eyepiece';
        document.getElementById('tel-hint').textContent = session.activeTelescope?.hint || '';
        this.telDialog.showModal();
      }
      this._renderTelescope();
      this._renderTriangulation();
    } else if (session.state === GAME_STATES.ASTROLABE) {
      if (!this.astroDialog.open) {
        const ast = session.activeAstrolabe;
        document.getElementById('astro-title').textContent = ast.name;
        this.astroDialog.showModal();
        this._refreshAstrolabeControls();
      }
      this._renderAstrolabeCanvas();
    } else {
      this.closeAll();
    }
  }

  closeAll() {
    if (this.telDialog.open) this.telDialog.close();
    if (this.astroDialog.open) this.astroDialog.close();
  }

  // Sky coordinate <-> Telescope Canvas coordinate mapping
  _skyToTel(sx, sy) {
    return { x: 260 + sx * 1.15, y: 245 + sy * 1.0 };
  }

  _telToSky(cx, cy) {
    return { x: (cx - 260) / 1.15, y: (cy - 245) / 1.0 };
  }

  _attemptRecordStar() {
    if (!this.currentSession || this.currentSession.state !== GAME_STATES.TELESCOPE) return;
    const stars = this.currentSession.config.skyChart.stars;
    const tel = this.currentSession.activeTelescope;
    let bestStar = null;
    let bestD = 26;

    for (const star of stars) {
      const p = this._skyToTel(star.x, star.y);
      const d = dist(this.reticleX, this.reticleY, p.x, p.y);
      if (d < bestD) {
        bestD = d;
        bestStar = star;
      }
    }

    if (!bestStar) {
      this.audio?.playTelescopeMove();
      return;
    }
    if (!bestStar.isTarget) {
      this.audio?.playShadowWarning();
      document.getElementById('tel-readout').textContent = `${bestStar.name} is a reference star—aim at one of the target constellation stars!`;
      return;
    }

    const originX = tel.skyOriginX + (bestStar.stationOffsetX || 0);
    const originY = tel.skyOriginY + (bestStar.stationOffsetY || 0);
    const skyPos = this._telToSky(this.reticleX, this.reticleY);
    // Use snapped star bearing if well-centered so triangulation converges accurately
    const exactAzimuth = vectorToAzimuth(bestStar.x - originX, bestStar.y - originY);
    const aimedAzimuth = vectorToAzimuth(skyPos.x - originX, skyPos.y - originY);
    const finalAzimuth = dist(skyPos.x, skyPos.y, bestStar.x, bestStar.y) < 16 ? exactAzimuth : aimedAzimuth;

    this.currentSession.recordTelescopeObservation(bestStar, finalAzimuth);
    this._renderTriangulation();
  }

  _renderTelescope() {
    const ctx = this.telCtx;
    const session = this.currentSession;
    const W = this.telCanvas.width;
    const H = this.telCanvas.height;
    const dawn = session.getDawnProgress();

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0c0307';
    ctx.fillRect(0, 0, W, H);

    // Circular eyepiece clip
    ctx.save();
    ctx.beginPath();
    ctx.arc(W * 0.5, H * 0.5, 185, 0, Math.PI * 2);
    ctx.clip();

    const grad = ctx.createRadialGradient(W * 0.5, H * 0.5, 20, W * 0.5, H * 0.5, 195);
    grad.addColorStop(0, dawn > 0.7 ? '#4d1424' : '#2b0b17');
    grad.addColorStop(1, '#0d0307');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Subtle azimuth grid
    ctx.strokeStyle = 'rgba(255, 77, 109, 0.16)';
    ctx.lineWidth = 1;
    for (const r of [60, 120, 175]) {
      ctx.beginPath();
      ctx.arc(W * 0.5, H * 0.5, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Draw stars
    const stars = session.config.skyChart.stars;
    const recordedIds = new Set(session.astrolabe.observations.map((o) => o.starId));

    let hoveredStar = null;
    for (const star of stars) {
      const p = this._skyToTel(star.x, star.y);
      const d = dist(this.reticleX, this.reticleY, p.x, p.y);
      if (d < 28) hoveredStar = star;
      const recorded = recordedIds.has(star.id);

      // Dawn obscures decoy faint stars first
      const alpha = !star.isTarget && dawn > 0.75 ? 0.25 : 0.95;
      ctx.globalAlpha = alpha;

      const glow = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, star.isTarget ? 18 : 10);
      glow.addColorStop(0, '#ffffff');
      glow.addColorStop(0.4, recorded ? PALETTE.emeraldValid : star.isTarget ? PALETTE.electricCyan : '#d6a4b5');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(p.x, p.y, star.isTarget ? 18 : 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, star.isTarget ? 3.5 : 2.2, 0, Math.PI * 2);
      ctx.fill();

      if (star.isTarget || d < 46) {
        ctx.fillStyle = recorded ? PALETTE.emeraldValid : PALETTE.antiqueGold;
        ctx.font = '600 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(recorded ? `✓ ${star.name}` : star.name, p.x, p.y - 14);
      }
      ctx.globalAlpha = 1;
    }

    // Reticle crosshairs
    ctx.strokeStyle = hoveredStar ? PALETTE.emeraldValid : PALETTE.antiqueGold;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(this.reticleX, this.reticleY, 18, 0, Math.PI * 2);
    ctx.moveTo(this.reticleX - 28, this.reticleY);
    ctx.lineTo(this.reticleX - 8, this.reticleY);
    ctx.moveTo(this.reticleX + 8, this.reticleY);
    ctx.lineTo(this.reticleX + 28, this.reticleY);
    ctx.moveTo(this.reticleX, this.reticleY - 28);
    ctx.lineTo(this.reticleX, this.reticleY - 8);
    ctx.moveTo(this.reticleX, this.reticleY + 8);
    ctx.lineTo(this.reticleX, this.reticleY + 28);
    ctx.stroke();

    ctx.restore();

    // Brass eyepiece bezel
    ctx.strokeStyle = PALETTE.antiqueGold;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(W * 0.5, H * 0.5, 185, 0, Math.PI * 2);
    ctx.stroke();

    // Live azimuth readout & shadow status inside eyepiece
    const tel = session.activeTelescope;
    const skyPos = this._telToSky(this.reticleX, this.reticleY);
    const az = vectorToAzimuth(skyPos.x - tel.skyOriginX, skyPos.y - tel.skyOriginY);
    const readout = document.getElementById('tel-readout');
    readout.textContent = hoveredStar
      ? `Target: ${hoveredStar.name} (${hoveredStar.constellation}) · Click or Space to Record`
      : `Bearing Azimuth: ${Math.round(az)}° · Sweep reticle onto target stars`;

    const shadowPill = document.getElementById('tel-shadow-alert');
    if (session.shadowStatus.nearWarning || session.shadowStatus.obscuredTelescopeIds.has(tel.id)) {
      shadowPill.className = 'shadow-pill warning';
      shadowPill.textContent = 'SHADOW APPROACHING!';
    } else {
      shadowPill.className = 'shadow-pill clear';
      shadowPill.textContent = 'SKY CLEAR';
    }
  }

  _renderTriangulation() {
    const ctx = this.triCtx;
    const ast = this.currentSession.astrolabe;
    const W = this.triCanvas.width;
    const H = this.triCanvas.height;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#110509';
    ctx.fillRect(0, 0, W, H);

    const mapX = (sx) => W * 0.5 + sx * 0.65;
    const mapY = (sy) => H * 0.62 + sy * 0.65;

    // Reference axes
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, mapY(0));
    ctx.lineTo(W, mapY(0));
    ctx.moveTo(mapX(0), 0);
    ctx.lineTo(mapX(0), H);
    ctx.stroke();

    // Draw bearing rays from each observation station
    for (const obs of ast.observations) {
      const ox = mapX(obs.stationX);
      const oy = mapY(obs.stationY);
      const v = azimuthToVector(obs.azimuthDeg);

      ctx.strokeStyle = PALETTE.electricCyan;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(ox + v.dx * 340, oy + v.dy * 340);
      ctx.stroke();

      ctx.fillStyle = PALETTE.antiqueGold;
      ctx.beginPath();
      ctx.arc(ox, oy, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Triangulated Intersection Marker
    const tri = ast.triangulationResult;
    if (tri && tri.point) {
      const ix = mapX(tri.point.x);
      const iy = mapY(tri.point.y);
      ctx.strokeStyle = tri.converged ? PALETTE.emeraldValid : PALETTE.solarAmber;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ix, iy, 9, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Update recorded list DOM
    const listEl = document.getElementById('tel-recorded-list');
    listEl.innerHTML = '';
    if (ast.observations.length === 0) {
      listEl.innerHTML = '<div class="muted-sub">No bearings recorded yet.</div>';
    } else {
      for (const obs of ast.observations) {
        const item = document.createElement('div');
        item.className = 'recorded-item';
        item.innerHTML = `<span>${obs.starName}</span><strong>${Math.round(obs.azimuthDeg)}°</strong>`;
        listEl.appendChild(item);
      }
    }
  }

  _refreshAstrolabeControls() {
    if (!this.currentSession) return;
    const session = this.currentSession;
    const ast = session.activeAstrolabe;
    const stage = ast.stages[ast.currentStageIndex];

    document.getElementById('astro-stage-label').textContent = stage.label;

    // Coordinate clue box
    const coordBox = document.getElementById('astro-coord-box');
    const isSub = ast === session.subAstrolabe;
    if (isSub || ast.triangulatedLocked) {
      const summary = ast.rings.map((r) => `${r.name.split(' ')[0]}: ${r.targetDeg}°`).join(' · ');
      coordBox.innerHTML = `<strong>Triangulated Target Coordinates:</strong><br/>${summary}`;
    } else {
      coordBox.innerHTML = `<strong>Triangulation Incomplete:</strong><br/>Record ${ast.requiredBearings} star bearings via Telescopes (${ast.observations.length}/${ast.requiredBearings}).`;
    }

    // Ring controls list
    const listEl = document.getElementById('astro-rings-controls');
    listEl.innerHTML = '';
    ast.rings.forEach((ring, idx) => {
      const aligned = isRingAligned(ring);
      const row = document.createElement('div');
      row.className = `ring-row ${idx === ast.activeRingIndex ? 'active' : ''} ${aligned ? 'aligned' : ''}`;
      row.innerHTML = `
        <span>${idx + 1}. ${ring.name}</span>
        <strong>${Math.round(ring.angleDeg)}°</strong>
        <button class="mini-btn" data-dir="-1" type="button">Q -${ring.stepDeg}°</button>
        <button class="mini-btn" data-dir="1" type="button">R +${ring.stepDeg}°</button>
      `;
      row.addEventListener('click', (e) => {
        const btn = e.target.closest('button');
        ast.activeRingIndex = idx;
        if (btn) {
          const dir = Number(btn.dataset.dir);
          rotateAstrolabeRing(ast, idx, dir * ring.stepDeg);
          this.audio?.playAstrolabeTick();
        }
        this._refreshAstrolabeControls();
      });
      listEl.appendChild(row);
    });

    // Prerequisites status
    const prereqEl = document.getElementById('astro-prereq-status');
    const opticsOk = isSub || session.areAllAperturesActivated();
    const triOk = isSub || ast.triangulatedLocked;
    if (!triOk) {
      prereqEl.className = 'prereq-status';
      prereqEl.textContent = 'Pending: Complete Telescope Star-Bearing Triangulation.';
    } else if (!opticsOk) {
      prereqEl.className = 'prereq-status';
      prereqEl.textContent = 'Pending: Align Optical Mirrors to activate all Prism Apertures.';
    } else if (ast.solved) {
      prereqEl.className = 'prereq-status ready';
      prereqEl.textContent = 'Astrolabe Synchronized! Proceed to Control Beacon.';
    } else {
      prereqEl.className = 'prereq-status ready';
      prereqEl.textContent = 'Bearings & Optics Ready! Align rings and press Engage Alignment.';
    }
  }

  _renderAstrolabeCanvas() {
    const ctx = this.astroCtx;
    const ast = this.currentSession.activeAstrolabe;
    const W = this.astroCanvas.width;
    const H = this.astroCanvas.height;
    const cx = W * 0.5;
    const cy = H * 0.5;

    ctx.clearRect(0, 0, W, H);
    const bg = ctx.createRadialGradient(cx, cy, 10, cx, cy, 220);
    bg.addColorStop(0, '#36101e');
    bg.addColorStop(1, '#0d0307');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Fixed outer degree compass
    ctx.strokeStyle = 'rgba(234, 182, 150, 0.3)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 185, 0, Math.PI * 2);
    ctx.stroke();

    for (let deg = 0; deg < 360; deg += 15) {
      const rad = degToRad(deg - 90);
      const r1 = deg % 45 === 0 ? 174 : 180;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(rad) * r1, cy + Math.sin(rad) * r1);
      ctx.lineTo(cx + Math.cos(rad) * 188, cy + Math.sin(rad) * 188);
      ctx.stroke();
      if (deg % 45 === 0) {
        ctx.fillStyle = 'rgba(226, 234, 252, 0.65)';
        ctx.font = '600 10px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${deg}°`, cx + Math.cos(rad) * 198, cy + Math.sin(rad) * 198);
      }
    }

    // Draw concentric interactive rings
    ast.rings.forEach((ring, idx) => {
      const r = 160 - idx * 32;
      const selected = idx === ast.activeRingIndex;
      const aligned = isRingAligned(ring);

      // Target marker ghost (shown once triangulated)
      if (ast.triangulatedLocked || ast === this.currentSession.subAstrolabe) {
        const trad = degToRad(ring.targetDeg - 90);
        ctx.strokeStyle = 'rgba(61, 230, 156, 0.65)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(trad) * r, cy + Math.sin(trad) * r, 7, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(degToRad(ring.angleDeg));

      ctx.strokeStyle = aligned ? PALETTE.emeraldValid : ring.color;
      ctx.lineWidth = selected ? 7 : 4.5;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();

      // Ring pointer gem at 0° local (top)
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, -r, selected ? 7 : 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = ring.color;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.restore();
    });

    // Central celestial sun emblem
    ctx.fillStyle = ast.solved ? PALETTE.emeraldValid : PALETTE.antiqueGold;
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.fill();
  }
}
