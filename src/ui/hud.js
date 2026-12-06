/**
 * Gameplay HUD controller.
 */

export function updateHud(session, audio) {
  const hud = document.getElementById('hud');
  if (!session) {
    hud.classList.add('hidden');
    return;
  }

  document.getElementById('hud-level-name').textContent = `Act ${session.config.id} · ${session.config.name}`;
  document.getElementById('hud-objective').textContent = session.getCurrentObjectiveText();

  // Dawn timer MM:SS
  const secs = Math.ceil(session.dawnTimeLeft);
  const mm = String(Math.floor(secs / 60)).padStart(2, '0');
  const ss = String(secs % 60).padStart(2, '0');
  const timerEl = document.getElementById('hud-dawn-time');
  timerEl.textContent = `${mm}:${ss}`;
  timerEl.style.color = secs <= 45 ? '#ff3b5c' : secs <= 90 ? '#ff8c3a' : '#ffffff';

  const ratio = Math.max(0, Math.min(1, session.dawnTimeLeft / session.dawnTimeTotal));
  document.getElementById('hud-dawn-fill').style.width = `${(ratio * 100).toFixed(1)}%`;

  // Shadow status pill
  const shadowPill = document.getElementById('hud-shadow-pill');
  if (session.shadowStatus.inUmbra) {
    shadowPill.className = 'shadow-pill umbra';
    shadowPill.textContent = 'SHADOW: UMBRA DANGER!';
  } else if (session.shadowStatus.nearWarning) {
    shadowPill.className = 'shadow-pill warning';
    shadowPill.textContent = 'SHADOW: UMBRA APPROACHING';
  } else if (session.shadowStatus.inPenumbra) {
    shadowPill.className = 'shadow-pill penumbra';
    shadowPill.textContent = 'SHADOW: PENUMBRA';
  } else {
    shadowPill.className = 'shadow-pill clear';
    shadowPill.textContent = 'SHADOW: CLEAR';
  }

  // Counters
  const fragsDone = session.fragments.filter((f) => f.collected).length;
  document.getElementById('hud-charts').textContent = `${fragsDone}/${session.fragments.length}`;
  document.getElementById('hud-bearings').textContent = `${session.astrolabe.observations.length}/${session.astrolabe.requiredBearings}`;
  const apDone = session.apertures.filter((a) => a.activated).length;
  document.getElementById('hud-optics').textContent = `${apDone}/${session.apertures.length}`;
  document.getElementById('hud-astrolabe').textContent = session.astrolabe.solved
    ? 'Aligned'
    : session.astrolabe.triangulatedLocked
      ? 'Ready'
      : 'Locked';
  const cpDone = session.checkpoints.filter((c) => c.activated).length;
  document.getElementById('hud-checkpoint').textContent = `${cpDone}/${session.checkpoints.length}`;
  document.getElementById('hud-score').textContent = String(session.score);

  const muteBtn = document.getElementById('btn-hud-mute');
  if (audio) {
    muteBtn.textContent = audio.settings.muted ? '🔇' : '🔊';
  }

  // Tutorial & Toast
  const tutEl = document.getElementById('hud-tutorial');
  if (session.tutorialText) {
    tutEl.textContent = session.tutorialText;
    tutEl.classList.remove('hidden');
  } else {
    tutEl.classList.add('hidden');
  }

  const toastEl = document.getElementById('hud-toast');
  if (session.toastTimer > 0 && session.toastMessage) {
    toastEl.textContent = session.toastMessage;
    toastEl.classList.remove('hidden');
  } else {
    toastEl.classList.add('hidden');
  }
}
