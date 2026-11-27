// Night mode schedule. Pure functions; no DOM.

/** 'HH:MM' -> minutes after midnight, or NaN. */
export function parseHHMM(s) {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(s || ''));
  return m ? Number(m[1]) * 60 + Number(m[2]) : NaN;
}

/**
 * Is `now` inside the night window? Windows may cross midnight
 * (21:30–06:30). start === end means never.
 */
export function isNight(now, start, end) {
  const s = parseHHMM(start), e = parseHHMM(end);
  if (Number.isNaN(s) || Number.isNaN(e) || s === e) return false;
  const t = now.getHours() * 60 + now.getMinutes();
  return s < e ? t >= s && t < e : t >= s || t < e;
}

/** Which day the night screen previews: tomorrow in the evening, today after midnight. */
export function previewDay(now) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return now.getHours() >= 12 ? { date: new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1), label: 'Tomorrow' } : { date: d, label: 'Today' };
}
