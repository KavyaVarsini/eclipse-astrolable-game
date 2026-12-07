/**
 * Formats and copies a shareable expedition summary card for Level Complete / Final Victory modals.
 */

export function formatVictorySummary(session, { isFinalVictory = false } = {}) {
  if (!session) return '';
  const stars = typeof session.computeStarRating === 'function' ? session.computeStarRating() : 3;
  const starStr = '★'.repeat(stars) + '☆'.repeat(Math.max(0, 3 - stars));
  const fragsDone = (session.fragments || []).filter((f) => f.collected).length;
  const fragsTotal = (session.fragments || []).length;
  const dawnLeft = Math.max(0, Math.ceil(session.dawnTimeLeft || 0));
  const score = Number(session.score || 0).toLocaleString('en-US');
  const umbraHits = session.umbraHits || 0;

  const lines = [
    'G1721 – Eclipse Astrolabe',
    `Act ${session.config.id} · ${session.config.name} — ${starStr}`,
    `Score: ${score} · Dawn Time Left: ${dawnLeft}s`,
    `Star Charts: ${fragsDone}/${fragsTotal} · Umbra Hits: ${umbraHits}`,
  ];

  if (isFinalVictory) {
    lines.push('All 4 Observatories Restored!');
  }

  return lines.join('\n');
}

export async function copySummaryText(text, { nav = typeof navigator !== 'undefined' ? navigator : null, doc = typeof document !== 'undefined' ? document : null } = {}) {
  if (!text) return false;

  if (nav?.clipboard && typeof nav.clipboard.writeText === 'function') {
    try {
      await nav.clipboard.writeText(text);
      return true;
    } catch {
      // Fall back to execCommand copy below
    }
  }

  if (doc?.body && typeof doc.createElement === 'function') {
    try {
      const ta = doc.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      doc.body.appendChild(ta);
      ta.select();
      const ok = typeof doc.execCommand === 'function' ? doc.execCommand('copy') : false;
      doc.body.removeChild(ta);
      return Boolean(ok);
    } catch {
      return false;
    }
  }

  return false;
}
