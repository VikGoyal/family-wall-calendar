// Calendar events: normalizing HA's API shape and describing events in text.
import {
  addDays, dayDiff, fmtTime, fmtTimeRange, longDate, medDate, parseYmd, sod,
} from './dates.js';

/**
 * Convert one event from GET /api/calendars/<entity> into our shape.
 * All-day events use exclusive end dates in HA; `last` is the final day shown.
 * @param {object} raw  {summary, start:{date|dateTime}, end:{...}, uid, recurrence_id, rrule, ...}
 * @param {number} ci   index of the calendar in config.calendars
 */
export function normalize(raw, ci) {
  const allDay = !!(raw.start && raw.start.date);
  const start = allDay ? parseYmd(raw.start.date) : new Date(raw.start.dateTime);
  const end = allDay ? parseYmd(raw.end.date) : new Date(raw.end.dateTime);
  const first = sod(start);
  let last = allDay ? addDays(end, -1) : sod(new Date(end.getTime() - 1));
  if (last < first) last = first;
  return {
    id: `${ci}|${raw.uid || ''}|${raw.recurrence_id || ''}|${start.getTime()}|${raw.summary || ''}`,
    ci,
    summary: raw.summary || '(No title)',
    description: raw.description || '',
    location: raw.location || '',
    uid: raw.uid || null,
    rid: raw.recurrence_id || null,
    repeating: !!(raw.rrule || raw.recurrence_id),
    allDay, start, end, first, last,
    multi: dayDiff(first, last) > 0,
  };
}

/** Shown as a bar (all-day or crossing midnight) rather than a timed line. */
export const isSpan = (e) => e.allDay || e.multi;

/** Bars first, then by start time, then by title. */
export const byTime = (a, b) => (isSpan(b) - isSpan(a)) || (a.start - b.start) || a.summary.localeCompare(b.summary);

/** Events touching day d, sorted for display. */
export const eventsOn = (list, d) => list.filter((e) => e.first <= d && e.last >= d).sort(byTime);

/** Events touching [start, end). */
export const eventsIn = (list, start, end) => list.filter((e) => e.first < end && e.last >= start);

/** Drop repeated ids (an event that spans two cached months comes back twice). */
export function dedupe(list) {
  const seen = new Set();
  return list.filter((e) => (seen.has(e.id) ? false : (seen.add(e.id), true)));
}

/** Has the event finished before `now`? All-day events count as past from the next day. */
export const isPast = (e, now) => (e.allDay ? e.last < sod(now) : e.end <= now);

/** Short time text for cards: "All day", "Nov 24 – Nov 26", "9 – 10 AM". */
export function whenShort(e) {
  if (e.allDay) return e.multi ? `${medDate(e.first)} – ${medDate(e.last)}` : 'All day';
  if (e.multi) return `${medDate(e.start)} ${fmtTime(e.start)} – ${medDate(e.end)} ${fmtTime(e.end)}`;
  return fmtTimeRange(e.start, e.end);
}

/** Full time text for the details dialog. */
export function whenLong(e) {
  if (e.allDay) return e.multi ? `${longDate(e.first)} – ${longDate(e.last)} · All day` : `${longDate(e.first)} · All day`;
  if (e.multi) return `${longDate(e.start)}, ${fmtTime(e.start)} – ${longDate(e.end)}, ${fmtTime(e.end)}`;
  return `${longDate(e.start)} · ${fmtTimeRange(e.start, e.end)}`;
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", apos: "'", nbsp: ' ' };

/**
 * Google descriptions can contain HTML; reduce them to plain text. The result
 * is only ever rendered as text (Lit escapes it), so this never runs markup —
 * it just makes tags and entities read nicely.
 */
export function plainText(html) {
  if (!html) return '';
  if (!/[<&]/.test(html)) return html;
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li)>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&(amp|lt|gt|quot|#39|apos|nbsp);/g, (_, k) => ENTITIES[k])
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
