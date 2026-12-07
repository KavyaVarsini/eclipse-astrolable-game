/**
 * Persistent browser storage for high scores, star ratings, unlocked levels, and audio preferences.
 */

const STORAGE_KEY = 'g1721_eclipse_astrolabe_save_v1';

const DEFAULT_SAVE = {
  unlockedLevel: 1,
  bestScores: {},
  bestStars: {},
  audio: {
    master: 0.75,
    music: 0.55,
    sfx: 0.85,
    muted: false,
  },
  touchControls: 'auto',
  touchScale: 1.0,
  touchOpacity: 0.85,
  autoClimb: true,
  siteBriefingSeen: false,
  siteBriefingAlways: false,
  completedAll: false,
};

function getSafeStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Storage disabled in restricted context
  }
  return null;
}

export function loadSaveData() {
  const store = getSafeStorage();
  if (!store) return structuredClone(DEFAULT_SAVE);
  try {
    const raw = store.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_SAVE);
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(DEFAULT_SAVE),
      ...parsed,
      audio: {
        ...DEFAULT_SAVE.audio,
        ...(parsed.audio || {}),
      },
    };
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}

export function persistSaveData(data) {
  const store = getSafeStorage();
  if (!store) return;
  try {
    store.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export function recordLevelCompletion(levelId, score, stars, totalLevels = 4) {
  const save = loadSaveData();
  const prevScore = save.bestScores[levelId] || 0;
  const prevStars = save.bestStars[levelId] || 0;
  save.bestScores[levelId] = Math.max(prevScore, score);
  save.bestStars[levelId] = Math.max(prevStars, stars);
  if (levelId >= save.unlockedLevel && levelId < totalLevels) {
    save.unlockedLevel = levelId + 1;
  }
  if (levelId === totalLevels) {
    save.completedAll = true;
  }
  persistSaveData(save);
  return save;
}
