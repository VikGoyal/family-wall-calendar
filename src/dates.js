// Pure date helpers. All dates are local-time Date objects; "day" values are
// local midnight. Day arithmetic goes through the Date constructor so it is
// safe across daylight-saving changes.

export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December'];

export const pad = (n) => String(n).padStart(2, '0');
export const short3 = (s) => s.slice(0, 3);

/** 'YYYY-MM-DD' for a local date. */
export const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** Local midnight of the given date. */
export const sod = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
/** Whole days from a to b (b - a), ignoring time of day; DST-safe. */
export const dayDiff = (a, b) => Math.round((sod(b) - sod(a)) / 864e5);
export const parseYmd = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };

export const monthStart = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
export const addMonths = (d, n) => new Date(d.getFullYear(), d.getMonth() + n, 1);
export const monthKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;

/** First days of every month that overlaps [start, end). */
export function monthsCovering(start, end) {
  const out = [];
  for (let m = monthStart(start); m < end; m = addMonths(m, 1)) out.push(m);
  return out;
}

/** Start of the week containing d. firstDay: 0 = Sunday, 1 = Monday, ... */
export const weekStart = (d, firstDay) => addDays(sod(d), -((d.getDay() - firstDay + 7) % 7));

/** The visible grid for the month containing `anchor`: whole weeks only. */
export function monthGrid(anchor, firstDay) {
  const first = monthStart(anchor);
  const start = weekStart(first, firstDay);
  const daysInMonth = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0).getDate();
  const weeks = Math.ceil((dayDiff(start, first) + daysInMonth) / 7);
  return { start, end: addDays(start, weeks * 7), weeks };
}

/** [start, end) of what a view shows for a given anchor date. */
export function viewRange(view, anchor, firstDay) {
  if (view === 'month') { const g = monthGrid(anchor, firstDay); return { start: g.start, end: g.end }; }
  if (view === 'week') { const s = weekStart(anchor, firstDay); return { start: s, end: addDays(s, 7) }; }
  const s = sod(anchor);
  return { start: s, end: addDays(s, 1) };
}

/** The anchor one step forward (dir = 1) or back (dir = -1) in a view. */
export function stepAnchor(view, anchor, dir) {
  if (view === 'month') return addMonths(anchor, dir);
  return addDays(anchor, dir * (view === 'week' ? 7 : 1));
}

/** ISO 8601 with the local UTC offset, e.g. 2026-11-25T00:00:00-05:00. */
export function isoLocal(d) {
  const o = -d.getTimezoneOffset(), s = o >= 0 ? '+' : '-', a = Math.abs(o);
  return `${ymd(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}:00${s}${pad(Math.floor(a / 60))}:${pad(a % 60)}`;
}

// ---- formatting (12-hour clock, English) ----
const hm = (d) => { const h = d.getHours() % 12 || 12, m = d.getMinutes(); return m ? `${h}:${pad(m)}` : `${h}`; };
const ap = (d) => (d.getHours() < 12 ? 'AM' : 'PM');
/** "3 PM", "3:30 PM" */
export const fmtTime = (d) => `${hm(d)} ${ap(d)}`;
/** "3p", "3:30a" — for tight month cells. */
export const fmtTimeShort = (d) => `${hm(d)}${ap(d) === 'AM' ? 'a' : 'p'}`;
/** "9 – 10 AM", "11 AM – 1 PM" */
export const fmtTimeRange = (s, e) => (ap(s) === ap(e) && dayDiff(s, e) === 0
  ? `${hm(s)} – ${hm(e)} ${ap(e)}` : `${fmtTime(s)} – ${fmtTime(e)}`);
/** "Wednesday, November 25" */
export const longDate = (d) => `${DAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`;
/** "Nov 25" */
export const medDate = (d) => `${short3(MONTHS[d.getMonth()])} ${d.getDate()}`;

/** Header label for a view: "November 2026", "Nov 23 – 29, 2026", "Wednesday, November 25". */
export function periodLabel(view, anchor, firstDay) {
  if (view === 'month') return `${MONTHS[anchor.getMonth()]} ${anchor.getFullYear()}`;
  if (view === 'week') {
    const ws = weekStart(anchor, firstDay), we = addDays(ws, 6);
    return ws.getMonth() === we.getMonth()
      ? `${short3(MONTHS[ws.getMonth()])} ${ws.getDate()} – ${we.getDate()}, ${we.getFullYear()}`
      : `${medDate(ws)} – ${medDate(we)}, ${we.getFullYear()}`;
  }
  return longDate(anchor);
}

// ---- 'HH:MM' strings ----
export const toMinutes = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
export const fromMinutes = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
