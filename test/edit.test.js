import { test, eq, ok } from './lib.js';
import { normalize, plainText } from '../src/events.js';
import { buildEditPayload, formCanEdit, formFromEvent, sameForm, updateForm } from '../src/form.js';

const D = (y, m, d, h = 0, mi = 0) => new Date(y, m - 1, d, h, mi);
const timed = (extra = {}) => normalize({
  summary: 'Swim', uid: 'u1', location: 'Pool', description: 'Bring <b>goggles</b><br>and towel',
  start: { dateTime: D(2026, 11, 28, 9, 30).toISOString() }, end: { dateTime: D(2026, 11, 28, 10, 45).toISOString() }, ...extra,
}, 1);

test('form prefilled from a timed event', () => {
  const e = timed();
  const f = formFromEvent(e, plainText(e.description));
  eq([f.title, f.ci, f.date, f.allDay, f.start, f.end, f.dur, f.loc], ['Swim', 1, '2026-11-28', false, '09:30', '10:45', 75, 'Pool']);
  eq(f.notes, 'Bring goggles\nand towel');
});

test('form prefilled from a multi-day all-day event', () => {
  const e = normalize({ summary: 'Trip', uid: 'u2', start: { date: '2026-12-04' }, end: { date: '2026-12-08' } }, 0);
  const f = formFromEvent(e, '');
  eq([f.allDay, f.date, f.endDate], [true, '2026-12-04', '2026-12-07']);
});

test('event ending exactly at midnight becomes 23:59 on the same day', () => {
  const e = timed({ start: { dateTime: D(2026, 11, 28, 21).toISOString() }, end: { dateTime: D(2026, 11, 29, 0).toISOString() } });
  ok(formCanEdit(e));
  eq(formFromEvent(e, '').end, '23:59');
});

test('overnight timed events cannot use the single-day form', () => {
  const e = timed({ start: { dateTime: D(2026, 11, 28, 22).toISOString() }, end: { dateTime: D(2026, 11, 29, 6).toISOString() } });
  ok(!formCanEdit(e));
});

test('unchanged form is detected; any edit is not', () => {
  const e = timed();
  const f = formFromEvent(e, plainText(e.description));
  ok(sameForm(f, { ...f, title: ' Swim ' }));
  ok(!sameForm(f, updateForm(f, { start: '10:00' })));
  ok(!sameForm(f, { ...f, ci: 0 }));
});

test('untouched notes keep the original HTML description', () => {
  const e = timed();
  const text = plainText(e.description);
  const r = buildEditPayload({ ...formFromEvent(e, text), title: 'Swim lesson' }, e, text);
  eq(r.event.description, 'Bring <b>goggles</b><br>and towel');
  eq(r.event.summary, 'Swim lesson');
  eq(r.event.dtstart, '2026-11-28T09:30:00');
});

test('edited notes replace the description', () => {
  const e = timed();
  const text = plainText(e.description);
  const r = buildEditPayload({ ...formFromEvent(e, text), notes: 'Just goggles' }, e, text);
  eq(r.event.description, 'Just goggles');
});

test('one date of a repeating event never gets its own repeat rule', () => {
  const e = timed({ recurrence_id: 'u1_20261128', rrule: 'FREQ=WEEKLY' });
  const r = buildEditPayload({ ...formFromEvent(e, ''), rep: 'FREQ=WEEKLY' }, e, '');
  ok(!('rrule' in r.event));
});
