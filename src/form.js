// The "New event" form as plain data: defaults, edits and the payload for
// calendar/event/create. No DOM, so it can be unit-tested.
import { addDays, fromMinutes, parseYmd, sod, toMinutes, ymd } from './dates.js';

export const DURATIONS = [[30, '30 min'], [60, '1 hr'], [90, '1½ hr'], [120, '2 hr']];
export const REPEATS = [
  ['', 'Does not repeat'],
  ['FREQ=WEEKLY', 'Every week'],
  ['FREQ=WEEKLY;INTERVAL=2', 'Every 2 weeks'],
  ['FREQ=MONTHLY', 'Every month'],
];
const LATEST = 23 * 60 + 55;

/** A fresh form for `date` ('YYYY-MM-DD'). Today starts at the next hour; other days at 9 AM. */
export function initialForm(date, ci, now) {
  const start = date === ymd(now) ? Math.min(22 * 60, (now.getHours() + 1) * 60) : 9 * 60;
  return {
    title: '', ci, date, allDay: false,
    start: fromMinutes(start), end: fromMinutes(start + 60), dur: 60,
    endDate: date, rep: '', loc: '', notes: '',
  };
}

/** Apply an edit, keeping related fields consistent. Returns a new form. */
export function updateForm(f, patch) {
  const n = { ...f, ...patch };
  if ('start' in patch && n.start) n.end = fromMinutes(Math.min(LATEST, toMinutes(n.start) + n.dur));
  if ('dur' in patch && n.start) n.end = fromMinutes(Math.min(LATEST, toMinutes(n.start) + n.dur));
  if ('end' in patch && n.start && n.end > n.start) n.dur = toMinutes(n.end) - toMinutes(n.start);
  if (n.endDate < n.date) n.endDate = n.date;
  return n;
}

/** Shortcut for the Today / Tomorrow chips. */
export const dayOffset = (now, days) => ymd(addDays(sod(now), days));

/**
 * Build the `event` for WS calendar/event/create, or explain what's missing.
 * Timed events are sent without a UTC offset; HA reads them in its own time zone.
 * @returns {{error: string} | {event: object, firstDay: Date}}
 */
export function buildCreatePayload(f) {
  const summary = (f.title || '').trim();
  if (!summary) return { error: 'Give the event a name first.' };
  const event = { summary };
  if (f.loc && f.loc.trim()) event.location = f.loc.trim();
  if (f.notes && f.notes.trim()) event.description = f.notes.trim();
  if (f.rep) event.rrule = f.rep;
  if (f.allDay) {
    if (f.endDate < f.date) return { error: 'The last day can’t be before the first day.' };
    event.dtstart = f.date;
    event.dtend = ymd(addDays(parseYmd(f.endDate), 1)); // exclusive
  } else {
    if (!f.start || !f.end) return { error: 'Pick a start and end time.' };
    if (f.end <= f.start) return { error: 'The end time needs to be after the start time.' };
    event.dtstart = `${f.date}T${f.start}:00`;
    event.dtend = `${f.date}T${f.end}:00`;
  }
  return { event, firstDay: parseYmd(f.date) };
}

const hhmm = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

/**
 * Can this event be edited with the single-day form? Timed events that cross
 * midnight can't be represented (the form has one date for timed events).
 */
export const formCanEdit = (e) => e.allDay || !e.multi; // ends-at-midnight events are not multi (see normalize)

/** Prefill the form from an existing event (see events.normalize). */
export function formFromEvent(e, notesText) {
  const date = ymd(e.first);
  const f = {
    title: e.summary, ci: e.ci, date, allDay: e.allDay,
    start: '09:00', end: '10:00', dur: 60,
    endDate: ymd(e.last), rep: '', loc: e.location || '', notes: notesText || '',
  };
  if (!e.allDay) {
    f.start = hhmm(e.start);
    // An event ending exactly at midnight ends at "24:00" on its own day.
    f.end = ymd(e.end) !== date && hhmm(e.end) === '00:00' ? '23:59' : hhmm(e.end);
    f.dur = Math.max(5, toMinutes(f.end) - toMinutes(f.start));
  }
  return f;
}

/** Fields that matter for "did anything change?". */
const FIELDS = ['title', 'ci', 'date', 'allDay', 'start', 'end', 'endDate', 'rep', 'loc', 'notes'];
export function sameForm(a, b) {
  return FIELDS.every((k) => (typeof a[k] === 'string' ? a[k].trim() === String(b[k]).trim() : a[k] === b[k]));
}

/**
 * Payload for saving an edited event. Same as a new event, except:
 *  - notes left untouched keep the original description exactly (Google
 *    descriptions can hold HTML/links that the plain-text box can't show);
 *  - one date of a repeating event never gets a repeat rule of its own.
 */
export function buildEditPayload(f, original, originalNotesText) {
  const r = buildCreatePayload({ ...f, rep: original.repeating ? '' : f.rep });
  if (r.error) return r;
  if (original.description && (f.notes || '').trim() === (originalNotesText || '').trim()) {
    r.event.description = original.description;
  }
  return r;
}
