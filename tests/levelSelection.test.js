import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { loadSaveData, recordLevelCompletion } from '../src/core/storage.js';
import { LEVELS, getLevelById } from '../src/levels/index.js';

describe('Level Selection & Progression Controls', () => {
  it('retrieves all 4 levels by id and falls back to Act 1 for invalid ids', () => {
    assert.equal(LEVELS.length, 4);
    for (const lvl of LEVELS) {
      assert.equal(getLevelById(lvl.id).id, lvl.id);
    }
    assert.equal(getLevelById(99).id, 1);
    assert.equal(getLevelById(0).id, 1);
  });

  it('unlocks next level on completion, preserves best score/stars on replay, and marks completedAll on Act 4', () => {
    const store = new Map();
    const prevWin = globalThis.window;
    globalThis.window = {
      localStorage: {
        getItem: (k) => store.get(k) ?? null,
        setItem: (k, v) => { store.set(k, String(v)); },
      },
    };

    try {
      let save = loadSaveData();
      assert.equal(save.unlockedLevel, 1);
      assert.equal(save.completedAll, false);

      // Complete Act 1 with 2 stars, score 2100 -> unlocks Act 2
      save = recordLevelCompletion(1, 2100, 2, LEVELS.length);
      assert.equal(save.unlockedLevel, 2);
      assert.equal(save.bestScores[1], 2100);
      assert.equal(save.bestStars[1], 2);

      // Replay Act 1 with lower score (1500) & 1 star -> keeps 2100 and 2 stars
      save = recordLevelCompletion(1, 1500, 1, LEVELS.length);
      assert.equal(save.bestScores[1], 2100);
      assert.equal(save.bestStars[1], 2);

      // Replay Act 1 with higher score (3200) & 3 stars -> updates both
      save = recordLevelCompletion(1, 3200, 3, LEVELS.length);
      assert.equal(save.bestScores[1], 3200);
      assert.equal(save.bestStars[1], 3);

      // Complete Act 4 -> sets completedAll = true and does not exceed totalLevels
      save = recordLevelCompletion(4, 4800, 3, LEVELS.length);
      assert.equal(save.unlockedLevel, 2);
      assert.equal(save.completedAll, true);
    } finally {
      globalThis.window = prevWin;
    }
  });
});
