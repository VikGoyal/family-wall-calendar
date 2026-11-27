// Turning what someone types into a month or a date, for the month/year picker.
// Pure functions; no DOM.
import { addMonths, longDate, monthStart, MONTHS, sod } from './dates.js';

/** Month index for a word ("mar", "sept", "December"), or -1. Needs 3+ letters. */
function monthIndex(word) {
  if (word.length < 3) return -1;
  return MONTHS.findIndex((m) => m.toLowerCase().startsWith(word));
}

const fullYear = (y) => (y < 100 ? 2000 + y : y);

/**
 * A month typed without a year means its closest occurrence to `now`:
 * in November 2026, "jan" is January 2027 but "sep" is September 2026.
 * Ties go to the future.
 */
export function nearestYear(month, now) {
  const here = now.getFullYear() * 12 + now.getMonth();
  let best = null;
  for (const y of [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1]) {
    const diff = y * 12 + month - here;
    if (!best || Math.abs(diff) < Math.abs(best.diff) || (Math.abs(diff) === Math.abs(best.diff) && diff > 0)) best = { y, diff };
  }
  return best.y;
}

function make(y, m, d) {
  if (!(m >= 0 && m <= 11) || y < 1900 || y > 2200) return null;
  if (d == null) return { date: new Date(y, m, 1), precision: 'month' };
  const date = new Date(y, m, d);
  if (date.getMonth() !== m || d < 1) return null; // e.g. Feb 30
  return { date, precision: 'day' };
}

/**
 * Parse free text into a month or a specific day.
 * Accepts: "March 2027", "mar", "dec 25", "25 December 2026", "3/14", "3/14/27",
 * "3/2027", "2027-03", "2027-03-14", "2027", "today", "this/next/last month",
 * "next/last year". US order for numbers (month first).
 * @returns {{date: Date, precision: 'month'|'day'} | null}
 */
export function parsePeriod(text, now = new Date()) {
  const s = String(text || '').trim().toLowerCase()
    .replace(/(\d)(st|nd|rd|th)\b/g, '$1')
    .replace(/[,]/g, ' ')
    .replace(/\s+/g, ' ');
  if (!s) return null;

  const words = {
    today: { date: sod(now), precision: 'day' },
    now: { date: sod(now), precision: 'day' },
    'this month': { date: monthStart(now), precision: 'month' },
    'next month': { date: addMonths(now, 1), precision: 'month' },
    'last month': { date: addMonths(now, -1), precision: 'month' },
    'previous month': { date: addMonths(now, -1), precision: 'month' },
    'next year': { date: addMonths(now, 12), precision: 'month' },
    'last year': { date: addMonths(now, -12), precision: 'month' },
  };
  if (words[s]) return words[s];

  let m;
  if ((m = s.match(/^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?$/))) return make(+m[1], +m[2] - 1, m[3] ? +m[3] : null);
  if ((m = s.match(/^(\d{1,2})[/.-](\d{4})$/))) return make(+m[2], +m[1] - 1, null);
  if ((m = s.match(/^(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2}|\d{4}))?$/))) {
    const month = +m[1] - 1;
    return make(m[3] ? fullYear(+m[3]) : nearestYear(month, now), month, +m[2]);
  }
  if ((m = s.match(/^(\d{4})$/))) return make(+m[1], now.getMonth(), null);

  // Words in any order: month name, optional day, optional year.
  let month = -1, day = null, year = null;
  for (const t of s.split(' ')) {
    if (/^\d{4}$/.test(t)) {
      if (year !== null) return null;
      year = +t;
    } else if (/^'\d{2}$/.test(t)) {
      year = 2000 + Number(t.slice(1));
    } else if (/^\d{1,2}$/.test(t)) {
      if (day === null) day = +t;
      else if (year === null) year = fullYear(+t);
      else return null;
    } else {
      const i = monthIndex(t);
      if (i < 0 || month >= 0) return null;
      month = i;
    }
  }
  if (month < 0) return null;
  return make(year === null ? nearestYear(month, now) : year, month, day);
}

/** "March 2027" or "Sunday, March 14, 2027". */
export function describePick(pick) {
  const d = pick.date;
  return pick.precision === 'month' ? `${MONTHS[d.getMonth()]} ${d.getFullYear()}` : `${longDate(d)}, ${d.getFullYear()}`;
}

/** Where the calendar should land: the exact day, today if it's this month, else the 1st. */
export function anchorForPick(pick, now) {
  if (pick.precision === 'day') return sod(pick.date);
  const d = pick.date;
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() ? sod(now) : monthStart(d);
}
