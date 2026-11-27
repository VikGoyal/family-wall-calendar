// Chores on Home Assistant to-do lists, with repeats.
//
// One chore = one to-do item. Its due date is the next day it's due. Repeats
// and "done today" live as readable lines at the top of the item's notes, so
// the HA app shows them sensibly too:
//
//   Repeats: Mon, Wed, Fri
//   Ends: 2026-12-31            (or "Ends: after 10 times (3 done)")
//   Done: 2026-11-25
//   (any other notes)
//
// Ticking a repeating chore records "Done: <today>" and moves the due date to
// the next scheduled day; the item stays open, so lists don't fill up, until
// its end (date or number of times) is reached and it's marked completed.
// One-time chores are marked completed as usual.
import { addDays, parseYmd, sod, ymd, medDate, DAYS } from './dates.js';

const SHORT = DAYS.map((d) => d.slice(0, 3)); // Sun..Sat
const REPEAT_RE = /^repeats:\s*(.+)$/i;
const DONE_RE = /^done:\s*(\d{4}-\d{2}-\d{2})\s*$/i;
const ENDS_RE = /^ends:\s*(?:on\s+)?(?:(\d{4}-\d{2}-\d{2})|after\s+(\d+)\s*times?(?:\s*\((\d+)\s*done\))?)\s*$/i;
export const MAX_TIMES = 999;

/** "daily", "weekdays", "Mon, Wed" -> sorted day indexes (0 = Sunday), or null. */
export function parseRepeat(text) {
  const t = String(text || '').trim().toLowerCase();
  if (!t) return null;
  if (/^(daily|every ?day)$/.test(t)) return [0, 1, 2, 3, 4, 5, 6];
  if (t === 'weekdays') return [1, 2, 3, 4, 5];
  if (t === 'weekends') return [0, 6];
  const days = t.replace(/^every\s+/, '').split(/[\s,]+/).filter(Boolean)
    .map((w) => SHORT.findIndex((s) => w.startsWith(s.toLowerCase())));
  if (!days.length || days.includes(-1)) return null;
  return [...new Set(days)].sort((a, b) => a - b);
}

/** Day indexes -> "Every day" / "Weekdays" / "Weekends" / "Mon, Wed, Fri" (in week order). */
export function repeatLabel(days, firstDay = 1) {
  if (!days || !days.length) return '';
  const key = days.join(',');
  if (key === '0,1,2,3,4,5,6') return 'Every day';
  if (key === '1,2,3,4,5') return 'Weekdays';
  if (key === '0,6') return 'Weekends';
  return [...days].sort((a, b) => ((a - firstDay + 7) % 7) - ((b - firstDay + 7) % 7)).map((d) => SHORT[d]).join(', ');
}

/**
 * Split an item's description into {repeat, ends, done, notes}.
 * ends: null (never) | {on: 'YYYY-MM-DD'} | {times: N, count: done so far}
 */
export function parseDescription(desc) {
  let repeat = null, ends = null, done = null;
  const notes = [];
  for (const line of String(desc || '').split('\n')) {
    let m;
    if (!repeat && (m = REPEAT_RE.exec(line.trim()))) repeat = parseRepeat(m[1]);
    else if (!ends && (m = ENDS_RE.exec(line.trim()))) ends = m[1] ? { on: m[1] } : { times: +m[2], count: +(m[3] || 0) };
    else if (!done && (m = DONE_RE.exec(line.trim()))) done = m[1];
    else notes.push(line);
  }
  return { repeat, ends, done, notes: notes.join('\n').trim() };
}

function endsLine(ends) {
  if (!ends) return null;
  if (ends.on) return `Ends: ${ends.on}`;
  const n = ends.times;
  return `Ends: after ${n} ${n === 1 ? 'time' : 'times'}${ends.count ? ` (${ends.count} done)` : ''}`;
}

/** Inverse of parseDescription; null when there's nothing to store. */
export function formatDescription({ repeat, ends, done, notes }, firstDay = 1) {
  const lines = [];
  if (repeat && repeat.length) {
    lines.push(`Repeats: ${repeatLabel(repeat, firstDay)}`);
    if (ends) lines.push(endsLine(ends));
  }
  if (done) lines.push(`Done: ${done}`);
  if (notes && notes.trim()) lines.push(notes.trim());
  return lines.length ? lines.join('\n') : null;
}

/** First day strictly after `from` that falls on one of `days`. */
export function nextDue(days, from) {
  for (let i = 1; i <= 7; i++) {
    const d = addDays(sod(from), i);
    if (days.includes(d.getDay())) return d;
  }
  return addDays(sod(from), 1);
}

/** First day on or after `from` that falls on one of `days`. */
export const firstDue = (days, from) => (days.includes(from.getDay()) ? sod(from) : nextDue(days, from));

/**
 * A to-do item (from todo/item/subscribe) as a chore, with where it shows today:
 *  'overdue' | 'today' | 'done' (ticked today) | 'later' (due in the future) | 'hidden'
 */
export function toChore(item, today) {
  const { repeat, ends, done, notes } = parseDescription(item.description);
  const t = ymd(today);
  const due = item.due ? parseYmd(String(item.due).slice(0, 10)) : null;
  const doneToday = done === t;
  const completed = item.status === 'completed';
  let state;
  if (repeat) {
    if (doneToday) state = 'done';
    else if (completed) state = 'hidden'; // reached its end
    else if (ends && ends.on && due && ymd(due) > ends.on) state = 'hidden';
    else if (!due || due <= sod(today)) state = due && due < sod(today) ? 'overdue' : 'today';
    else state = 'later';
  } else if (item.status === 'completed') {
    state = doneToday ? 'done' : 'hidden';
  } else if (!due || +due === +sod(today)) {
    state = 'today';
  } else {
    state = due < sod(today) ? 'overdue' : 'later';
  }
  return { uid: item.uid, summary: item.summary, description: item.description || null, due, repeat, ends, done, notes, state, completed, oneOff: !repeat };
}

const ORDER = { overdue: 0, today: 1, done: 2, later: 3, hidden: 4 };
/** Overdue, then due today, then ticked; later ones by date. */
export const choreOrder = (a, b) => (ORDER[a.state] - ORDER[b.state]) || ((a.due || 0) - (b.due || 0)) || a.summary.localeCompare(b.summary);

const bump = (ends, by) => (ends && ends.times ? { ...ends, count: Math.max(0, (ends.count || 0) + by) } : ends);

/** True when a repeating chore has no turns left after `next` (its next due day). */
const finished = (ends, next) => !!ends && (ends.times ? ends.count >= ends.times : ymd(next) > ends.on);

/** Service data (todo.update_item, minus `item`) to tick a chore off today. */
export function tickPatch(c, today, firstDay = 1) {
  const ends = bump(c.ends, 1);
  const description = formatDescription({ repeat: c.repeat, ends, done: ymd(today), notes: c.notes }, firstDay);
  if (!c.repeat) return { status: 'completed', description };
  const next = nextDue(c.repeat, today);
  if (finished(ends, next)) return { status: 'completed', description };
  return { due_date: ymd(next), description };
}

/** Service data to undo today's tick. */
export function untickPatch(c, today, firstDay = 1) {
  const description = formatDescription({ repeat: c.repeat, ends: bump(c.ends, -1), done: null, notes: c.notes }, firstDay);
  if (!c.repeat) return { status: 'needs_action', description };
  return c.completed ? { status: 'needs_action', due_date: ymd(today), description } : { due_date: ymd(today), description };
}

/** "until Dec 31" / "3 of 10 done" / '' */
export function endsLabel(ends, today = new Date()) {
  if (!ends) return '';
  if (ends.on) {
    const d = parseYmd(ends.on);
    return `until ${medDate(d)}${d.getFullYear() !== today.getFullYear() ? `, ${d.getFullYear()}` : ''}`;
  }
  return ends.count ? `${ends.count} of ${ends.times} done` : `${ends.times} ${ends.times === 1 ? 'time' : 'times'}`;
}

/**
 * Moving a chore to another list = add a copy there, then remove the original.
 * @returns {{add: object, complete: boolean}} todo.add_item data, and whether to
 *   mark the copy completed afterwards (add_item can't set the status).
 */
export function movePayload(c) {
  const add = { item: c.summary };
  if (c.due) add.due_date = ymd(c.due);
  if (c.description) add.description = c.description;
  return { add, complete: !!c.completed };
}

/** Small grey text under a chore. */
export function choreMeta(c, today, firstDay = 1) {
  const rep = c.repeat ? [repeatLabel(c.repeat, firstDay), endsLabel(c.ends, today)].filter(Boolean).join(' · ') : '';
  if (c.state === 'done' && c.completed && c.repeat) return `Done today · all finished${c.ends && c.ends.times ? ` (${c.ends.times} of ${c.ends.times})` : ''}`;
  if (c.state === 'overdue') return `Overdue · was due ${medDate(c.due)}${rep ? ` · ${rep}` : ''}`;
  if (c.state === 'later') {
    const days = Math.round((c.due - sod(today)) / 864e5);
    const when = days === 1 ? 'Tomorrow' : days < 7 ? DAYS[c.due.getDay()] : medDate(c.due);
    return rep ? `Next: ${when} · ${rep}` : `Due ${when}`;
  }
  if (c.state === 'done') return rep ? `Done today · ${rep}` : 'Done today';
  return rep || (c.due ? 'Due today' : 'Any time');
}

/**
 * Service data for todo.add_item / update_item from the chore form.
 * @param f {title, start: 'YYYY-MM-DD', repeat: number[]|null, notes, done?,
 *           endMode: 'never'|'on'|'after', endOn: 'YYYY-MM-DD', times: number, count?: times done so far}
 * @returns {{error: string} | {data: object}}  data.status is set for repeating chores (open unless all done)
 */
export function chorePayload(f, firstDay = 1) {
  const title = (f.title || '').trim();
  if (!title) return { error: 'Give the chore a name first.' };
  if (f.repeat && !f.repeat.length) return { error: 'Pick at least one day.' };
  const start = parseYmd(f.start);
  const due = f.repeat ? firstDue(f.repeat, start) : start;
  let ends = null;
  if (f.repeat && f.endMode === 'on') {
    if (!f.endOn) return { error: 'Pick the day it ends.' };
    if (f.endOn < ymd(due)) return { error: `The end date is before the first time it's due (${medDate(due)}).` };
    ends = { on: f.endOn };
  } else if (f.repeat && f.endMode === 'after') {
    const times = Number(f.times);
    if (!Number.isInteger(times) || times < 1 || times > MAX_TIMES) return { error: `Pick how many times (1–${MAX_TIMES}).` };
    ends = { times, count: Math.min(f.count || 0, times) };
  }
  const data = {
    summary: title,
    due_date: ymd(due),
    description: formatDescription({ repeat: f.repeat, ends, done: f.done || null, notes: f.notes }, firstDay),
  };
  if (f.repeat) data.status = ends && ends.times && ends.count >= ends.times ? 'completed' : 'needs_action';
  return { data };
}
