/**
 * Entry point for G1721 – Eclipse Astrolabe.
 * Orchestrates menus, modal screens, responsive Canvas rendering, audio, and game loop.
 */

import { AudioEngine } from './core/audio.js';
import { GAME_STATES } from './core/constants.js';
import { InputManager } from './core/input.js';
import { loadSaveData, persistSaveData, recordLevelCompletion } from './core/storage.js';
import { GameSession } from './engine/game.js';
import { getLevelById, LEVELS } from './levels/index.js';
import { renderCharacter } from './render/characterRenderer.js';
import { renderOpticsAndTelescopes } from './render/opticsRenderer.js';
import { renderParticles, renderWorldOverlay } from './render/overlayRenderer.js';
import { renderShadows } from './render/shadowRenderer.js';
import { renderSkyAndBackground } from './render/skyRenderer.js';
import { renderWorld } from './render/worldRenderer.js';
import { updateHud } from './ui/hud.js';
import { MenuBackground } from './ui/menuBg.js';
import { ObservatoryMinimap } from './ui/minimap.js';
import { InstrumentUI } from './ui/modals.js';
import { initPwaInstall } from './ui/pwaInstall.js';
import { copySummaryText, formatVictorySummary } from './ui/shareSummary.js';
import { TouchControls } from './ui/touchControls.js';
import { SiteBriefing } from './ui/briefing.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const menuBg = new MenuBackground(document.getElementById('menu-bg-canvas'));

let save = loadSaveData();
const audio = new AudioEngine(save.audio);
const input = new InputManager(canvas);
const touchControls = new TouchControls(input);
touchControls.setMode(save.touchControls || 'auto');
touchControls.applyLayout({ scale: save.touchScale ?? 1.0, opacity: save.touchOpacity ?? 0.85 });
const minimap = new ObservatoryMinimap();

let session = null;
let currentLevelId = 1;
let lastTime = performance.now();
let menuTime = 0;

const instrumentUI = new InstrumentUI(audio, () => {
  if (session && (session.state === GAME_STATES.TELESCOPE || session.state === GAME_STATES.ASTROLABE)) {
    session.state = GAME_STATES.PLAYING;
    session.activeTelescope = null;
  }
});

const siteBriefing = new SiteBriefing(audio, () => {
  save.siteBriefingSeen = true;
  persistSaveData(save);
  if (session && session.state === GAME_STATES.SITE_BRIEFING) {
    session.startPlaying();
  }
});

// Screens & Dialogs
const menuScreen = document.getElementById('menu-screen');
const introScreen = document.getElementById('intro-screen');
const dialogLevels = document.getElementById('dialog-levels');
const dialogHow = document.getElementById('dialog-how');
const dialogSettings = document.getElementById('dialog-settings');
const dialogPause = document.getElementById('dialog-pause');
const dialogComplete = document.getElementById('dialog-complete');
const dialogGameover = document.getElementById('dialog-gameover');
const dialogVictory = document.getElementById('dialog-victory');

function closeAllResultModals() {
  [dialogPause, dialogComplete, dialogGameover, dialogVictory].forEach((d) => {
    if (d.open) d.close();
  });
}

function showMainMenu() {
  closeAllResultModals();
  instrumentUI.closeAll();
  siteBriefing.stop();
  session = null;
  document.getElementById('hud').classList.add('hidden');
  introScreen.classList.add('hidden');
  menuScreen.classList.remove('hidden');
}

function showLevelIntro(levelId) {
  currentLevelId = levelId;
  const lvl = getLevelById(levelId);
  audio.startMusic();
  closeAllResultModals();
  menuScreen.classList.add('hidden');
  introScreen.classList.remove('hidden');

  document.getElementById('intro-badge').textContent = `${lvl.difficulty.toUpperCase()} · ACT ${lvl.id}`;
  document.getElementById('intro-subtitle').textContent = lvl.subtitle;
  document.getElementById('intro-title').textContent = lvl.name;
  document.getElementById('intro-desc').textContent = lvl.description;

  const mins = Math.floor(lvl.dawnDuration / 60);
  const objEl = document.getElementById('intro-objectives');
  objEl.innerHTML = `
    <strong>Observatory Mission Briefing:</strong><br/>
    • Collect <strong>${lvl.fragments.length}</strong> Star-Chart Fragments<br/>
    • Record <strong>${lvl.astrolabe.requiredBearings}</strong> Star Bearings across <strong>${lvl.telescopes.length}</strong> Telescope Station(s)<br/>
    • Align <strong>${lvl.mirrors.length}</strong> Optical Mirror(s) to power <strong>${lvl.apertures.length}</strong> Receptor(s)<br/>
    • Synchronize the <strong>${lvl.astrolabe.rings.length}-Ring</strong> Astrolabe before Sunrise (${mins} min)
  `;
}

function startLevel(levelId, forceBriefing = false) {
  currentLevelId = levelId;
  handledOutcomeState = null;
  const lvl = getLevelById(levelId);
  closeAllResultModals();
  introScreen.classList.add('hidden');
  menuScreen.classList.add('hidden');
  document.getElementById('hud').classList.remove('hidden');

  session = new GameSession(lvl, audio);
  session.autoClimb = save.autoClimb !== false;
  if (forceBriefing || !save.siteBriefingSeen || save.siteBriefingAlways) {
    session.startSiteBriefing();
  } else {
    session.startPlaying();
  }
}

function populateLevelGrid() {
  save = loadSaveData();
  const grid = document.getElementById('level-grid');
  grid.innerHTML = '';
  for (const lvl of LEVELS) {
    const bestScore = save.bestScores[lvl.id] || 0;
    const bestStars = save.bestStars[lvl.id] || 0;
    const starsStr = '★'.repeat(bestStars) + '☆'.repeat(3 - bestStars);

    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'level-card';
    card.innerHTML = `
      <div class="level-card-top">
        <span>ACT ${lvl.id}</span>
        <span>${lvl.difficulty}</span>
      </div>
      <h3>${lvl.name}</h3>
      <p>${lvl.subtitle}</p>
      <div class="level-card-stats">
        <span>${starsStr}</span>
        <span>Best: ${bestScore}</span>
      </div>
    `;
    card.addEventListener('click', () => {
      dialogLevels.close();
      showLevelIntro(lvl.id);
    });
    grid.appendChild(card);
  }
}

function syncSettingsControls() {
  const m = Math.round(audio.settings.master * 100);
  const mu = Math.round(audio.settings.music * 100);
  const sf = Math.round(audio.settings.sfx * 100);
  document.getElementById('vol-master').value = m;
  document.getElementById('val-master').textContent = `${m}%`;
  document.getElementById('vol-music').value = mu;
  document.getElementById('val-music').textContent = `${mu}%`;
  document.getElementById('vol-sfx').value = sf;
  document.getElementById('val-sfx').textContent = `${sf}%`;
  document.getElementById('chk-mute').checked = audio.settings.muted;
  document.getElementById('sel-touch-controls').value = save.touchControls || 'auto';
  const tScale = Math.round((save.touchScale ?? 1.0) * 100);
  const tOpacity = Math.round((save.touchOpacity ?? 0.85) * 100);
  document.getElementById('rng-touch-size').value = tScale;
  document.getElementById('val-touch-size').textContent = `${tScale}%`;
  document.getElementById('rng-touch-opacity').value = tOpacity;
  document.getElementById('val-touch-opacity').textContent = `${tOpacity}%`;
  document.getElementById('chk-auto-climb').checked = save.autoClimb !== false;
  document.getElementById('chk-briefing-always').checked = Boolean(save.siteBriefingAlways);
  syncFullscreenButtons();
}

function persistAudioSettings() {
  save.audio = { ...audio.settings };
  persistSaveData(save);
}

// Button Bindings
document.getElementById('btn-play').addEventListener('click', () => {
  showLevelIntro(save.unlockedLevel || 1);
});

document.getElementById('btn-levels').addEventListener('click', () => {
  populateLevelGrid();
  dialogLevels.showModal();
});

document.getElementById('btn-how').addEventListener('click', () => dialogHow.showModal());
document.getElementById('btn-settings').addEventListener('click', () => {
  syncSettingsControls();
  dialogSettings.showModal();
});

document.querySelectorAll('[data-close]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const dlg = document.getElementById(btn.dataset.close);
    if (dlg?.open) dlg.close();
  });
});

document.getElementById('btn-intro-back').addEventListener('click', showMainMenu);
document.getElementById('btn-intro-briefing').addEventListener('click', () => startLevel(currentLevelId, true));
document.getElementById('btn-intro-start').addEventListener('click', () => startLevel(currentLevelId));

// Settings sliders
document.getElementById('vol-master').addEventListener('input', (e) => {
  const val = Number(e.target.value) / 100;
  audio.setSettings({ master: val });
  document.getElementById('val-master').textContent = `${e.target.value}%`;
  persistAudioSettings();
});
document.getElementById('vol-music').addEventListener('input', (e) => {
  const val = Number(e.target.value) / 100;
  audio.setSettings({ music: val });
  document.getElementById('val-music').textContent = `${e.target.value}%`;
  persistAudioSettings();
});
document.getElementById('vol-sfx').addEventListener('input', (e) => {
  const val = Number(e.target.value) / 100;
  audio.setSettings({ sfx: val });
  document.getElementById('val-sfx').textContent = `${e.target.value}%`;
  persistAudioSettings();
});
document.getElementById('chk-mute').addEventListener('change', (e) => {
  audio.setSettings({ muted: e.target.checked });
  persistAudioSettings();
});
document.getElementById('sel-touch-controls').addEventListener('change', (e) => {
  save.touchControls = e.target.value;
  touchControls.setMode(save.touchControls);
  persistSaveData(save);
});
document.getElementById('rng-touch-size').addEventListener('input', (e) => {
  const pct = Number(e.target.value);
  save.touchScale = pct / 100;
  document.getElementById('val-touch-size').textContent = `${pct}%`;
  touchControls.applyLayout({ scale: save.touchScale });
  persistSaveData(save);
});
document.getElementById('rng-touch-opacity').addEventListener('input', (e) => {
  const pct = Number(e.target.value);
  save.touchOpacity = pct / 100;
  document.getElementById('val-touch-opacity').textContent = `${pct}%`;
  touchControls.applyLayout({ opacity: save.touchOpacity });
  persistSaveData(save);
});
document.getElementById('chk-auto-climb').addEventListener('change', (e) => {
  save.autoClimb = e.target.checked;
  if (session) session.autoClimb = save.autoClimb;
  persistSaveData(save);
});
document.getElementById('chk-briefing-always').addEventListener('change', (e) => {
  save.siteBriefingAlways = e.target.checked;
  persistSaveData(save);
});

// HUD, Fullscreen & Pause actions
function isFullscreenActive() {
  return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
}

function syncFullscreenButtons() {
  const active = isFullscreenActive();
  const hudBtn = document.getElementById('btn-hud-fullscreen');
  const menuBtn = document.getElementById('btn-menu-fullscreen');
  const settingsBtn = document.getElementById('btn-toggle-fullscreen');

  [hudBtn, menuBtn].forEach((btn) => {
    if (!btn) return;
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    btn.title = active ? 'Exit Fullscreen' : 'Enter Fullscreen';
    btn.textContent = active ? '🗗' : '⛶';
  });

  if (settingsBtn) {
    settingsBtn.textContent = active ? 'Exit Fullscreen' : 'Enter Fullscreen';
  }
}

async function toggleFullscreen() {
  const target = document.documentElement;
  try {
    if (isFullscreenActive()) {
      if (document.exitFullscreen) {
        await document.exitFullscreen();
      } else if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      }
    } else if (target.requestFullscreen) {
      await target.requestFullscreen({ navigationUI: 'hide' });
    } else if (target.webkitRequestFullscreen) {
      target.webkitRequestFullscreen();
    } else {
      session?.showToast?.('Use Share → Add to Home Screen for fullscreen on this browser.', 3.2);
    }
  } catch {
    session?.showToast?.('Fullscreen unavailable — try Add to Home Screen.', 3.0);
  } finally {
    syncFullscreenButtons();
  }
}

document.getElementById('btn-hud-fullscreen')?.addEventListener('click', toggleFullscreen);
document.getElementById('btn-menu-fullscreen')?.addEventListener('click', toggleFullscreen);
document.getElementById('btn-toggle-fullscreen')?.addEventListener('click', toggleFullscreen);
document.addEventListener('fullscreenchange', syncFullscreenButtons);
document.addEventListener('webkitfullscreenchange', syncFullscreenButtons);
syncFullscreenButtons();

document.getElementById('btn-hud-mute').addEventListener('click', () => {
  audio.setSettings({ muted: !audio.settings.muted });
  persistAudioSettings();
});
document.getElementById('btn-hud-pause').addEventListener('click', () => {
  if (session && session.state === GAME_STATES.PLAYING) {
    session.state = GAME_STATES.PAUSED;
  }
});
document.getElementById('btn-resume').addEventListener('click', () => {
  if (session) session.state = GAME_STATES.PLAYING;
  if (dialogPause.open) dialogPause.close();
});
document.getElementById('btn-restart').addEventListener('click', () => startLevel(currentLevelId));
document.getElementById('btn-pause-briefing').addEventListener('click', () => {
  if (dialogPause.open) dialogPause.close();
  if (session) {
    session.startSiteBriefing();
  }
});
document.getElementById('btn-pause-how').addEventListener('click', () => dialogHow.showModal());
document.getElementById('btn-pause-settings').addEventListener('click', () => {
  syncSettingsControls();
  dialogSettings.showModal();
});
document.getElementById('btn-pause-menu').addEventListener('click', showMainMenu);

// Result screen actions
document.getElementById('btn-next-level').addEventListener('click', () => {
  const nextId = Math.min(LEVELS.length, currentLevelId + 1);
  showLevelIntro(nextId);
});
document.getElementById('btn-complete-replay').addEventListener('click', () => startLevel(currentLevelId));
document.getElementById('btn-complete-menu').addEventListener('click', showMainMenu);

document.getElementById('btn-retry').addEventListener('click', () => startLevel(currentLevelId));
document.getElementById('btn-gameover-menu').addEventListener('click', showMainMenu);

document.getElementById('btn-victory-replay').addEventListener('click', () => showLevelIntro(1));
document.getElementById('btn-victory-menu').addEventListener('click', showMainMenu);

function resetCopyButton(btn) {
  if (!btn) return;
  btn.classList.remove('copied');
  btn.textContent = '📋 Copy Result';
}

async function handleCopySummary(btn, isFinalVictory) {
  if (!session || !btn) return;
  const text = formatVictorySummary(session, { isFinalVictory });
  const ok = await copySummaryText(text);
  if (ok) {
    audio.playFragment?.();
    btn.classList.add('copied');
    btn.textContent = '✓ Copied to Clipboard!';
    setTimeout(() => resetCopyButton(btn), 2200);
  } else {
    btn.textContent = 'Copy Unavailable';
    setTimeout(() => resetCopyButton(btn), 2000);
  }
}

document.getElementById('btn-complete-copy')?.addEventListener('click', (e) => {
  handleCopySummary(e.currentTarget, false);
});
document.getElementById('btn-victory-copy')?.addEventListener('click', (e) => {
  handleCopySummary(e.currentTarget, true);
});

// Pause dialog Esc resume
dialogPause.addEventListener('cancel', (e) => {
  e.preventDefault();
  if (session && session.state === GAME_STATES.PAUSED) {
    session.state = GAME_STATES.PLAYING;
    dialogPause.close();
  }
});

// Toggle Observatory Minimap with M during gameplay
window.addEventListener('keydown', (e) => {
  if (e.code !== 'KeyM' || e.repeat) return;
  if (!session || session.state !== GAME_STATES.PLAYING) return;
  if (document.querySelector('dialog[open]')) return;
  minimap.toggle();
});

let handledOutcomeState = null;

function handleSessionModals() {
  if (!session) return;

  if (session.state === GAME_STATES.PAUSED && !dialogPause.open) {
    dialogPause.showModal();
  } else if (session.state !== GAME_STATES.PAUSED && dialogPause.open) {
    dialogPause.close();
  }

  if (session.state === GAME_STATES.LEVEL_COMPLETE && handledOutcomeState !== 'complete') {
    handledOutcomeState = 'complete';
    const stars = session.computeStarRating();
    save = recordLevelCompletion(session.config.id, session.score, stars, LEVELS.length);
    document.getElementById('complete-title').textContent = `${session.config.name} Restored!`;
    document.getElementById('complete-stars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    document.getElementById('complete-summary').innerHTML = `
      <div><strong>Final Score:</strong> ${session.score}</div>
      <div><strong>Dawn Remaining:</strong> ${Math.ceil(session.dawnTimeLeft)}s</div>
      <div><strong>Star-Chart Fragments:</strong> ${session.fragments.filter((f) => f.collected).length}/${session.fragments.length}</div>
      <div><strong>Umbra Incidents:</strong> ${session.umbraHits}</div>
    `;
    resetCopyButton(document.getElementById('btn-complete-copy'));
    dialogComplete.showModal();
  } else if (session.state === GAME_STATES.GAME_OVER && handledOutcomeState !== 'gameover') {
    handledOutcomeState = 'gameover';
    dialogGameover.showModal();
  } else if (session.state === GAME_STATES.VICTORY && handledOutcomeState !== 'victory') {
    handledOutcomeState = 'victory';
    const stars = session.computeStarRating();
    save = recordLevelCompletion(session.config.id, session.score, stars, LEVELS.length);
    document.getElementById('victory-stars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    document.getElementById('victory-summary').innerHTML = `
      <div><strong>Sanctuary Score:</strong> ${session.score}</div>
      <div><strong>Dawn Remaining:</strong> ${Math.ceil(session.dawnTimeLeft)}s</div>
      <div><strong>Observatories Restored:</strong> 4 / 4</div>
    `;
    resetCopyButton(document.getElementById('btn-victory-copy'));
    dialogVictory.showModal();
  } else if (session.state === GAME_STATES.PLAYING) {
    handledOutcomeState = null;
  }
}

function renderGameplay() {
  if (!session) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  renderSkyAndBackground(ctx, session);

  ctx.save();
  ctx.translate(-session.camera.x, -session.camera.y);
  renderWorld(ctx, session);
  renderOpticsAndTelescopes(ctx, session);
  renderCharacter(ctx, session.player);
  renderShadows(ctx, session);
  ctx.restore();

  renderParticles(ctx, session.particles, session.camera);
  renderWorldOverlay(ctx, session);
}

function frame(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now;

  if (!menuScreen.classList.contains('hidden')) {
    menuTime += dt;
    menuBg.render(menuTime);
  }

  if (session) {
    session.update(dt, input);
    renderGameplay();
    updateHud(session, audio);
    minimap.update(session);
    touchControls.update(session);
    siteBriefing.syncWithSession(session);
    instrumentUI.syncWithSession(session);
    handleSessionModals();
  } else {
    minimap.update(null);
    touchControls.update(null);
    siteBriefing.syncWithSession(null);
  }

  input.endFrame();
  requestAnimationFrame(frame);

initPwaInstall(document.getElementById('btn-install'));

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Ignore registration failure in unsupported/private contexts
    });
  });
}
}

requestAnimationFrame(frame);

initPwaInstall(document.getElementById('btn-install'));

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Ignore registration failure in unsupported/private contexts
    });
  });
}
