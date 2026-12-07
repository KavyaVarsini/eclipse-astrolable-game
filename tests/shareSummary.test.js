import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { GameSession } from '../src/engine/game.js';
import { LEVEL_1 } from '../src/levels/level1.js';
import { LEVEL_4 } from '../src/levels/level4.js';
import { copySummaryText, formatVictorySummary } from '../src/ui/shareSummary.js';

describe('Shareable Victory Summary Card', () => {
  it('formats observatory, stars, score, dawn time left, and umbra hits for level complete & final victory', () => {
    const s1 = new GameSession(LEVEL_1, null);
    s1.score = 3450;
    s1.dawnTimeLeft = 112.4;
    s1.umbraHits = 0;
    for (const f of s1.fragments) f.collected = true;

    const text1 = formatVictorySummary(s1);
    assert.match(text1, /Act 1 · The Forgotten Observatory/);
    assert.match(text1, /★★★/);
    assert.match(text1, /Score: 3,450/);
    assert.match(text1, /Dawn Time Left: 113s/);
    assert.match(text1, /Star Charts: 3\/3/);
    assert.match(text1, /Umbra Hits: 0/);

    const s4 = new GameSession(LEVEL_4, null);
    s4.score = 5200;
    s4.dawnTimeLeft = 65;
    s4.umbraHits = 1;
    const text4 = formatVictorySummary(s4, { isFinalVictory: true });
    assert.match(text4, /Act 4 · The Eclipse Sanctuary/);
    assert.match(text4, /All 4 Observatories Restored!/);
    assert.match(text4, /Umbra Hits: 1/);
  });

  it('copies summary text via navigator.clipboard when available', async () => {
    let copied = '';
    const ok = await copySummaryText('Test Summary', {
      nav: {
        clipboard: {
          writeText: async (val) => { copied = val; },
        },
      },
      doc: null,
    });
    assert.equal(ok, true);
    assert.equal(copied, 'Test Summary');
  });

  it('wires Copy Result buttons in Level Complete and Final Victory modals', () => {
    const html = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8');
    assert.match(html, /id="btn-complete-copy"/);
    assert.match(html, /id="btn-victory-copy"/);
  });
});
