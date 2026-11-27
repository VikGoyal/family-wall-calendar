import { test, eq, ok } from './lib.js';
import { buildCreatePayload, initialForm, updateForm, dayOffset } from '../src/form.js';

const now = new Date(2026, 10, 25, 14, 20); // Wed 2:20 PM

test('initial form: today starts at the next hour, other days at 9 AM', () => {
  const t = initialForm('2026-11-25', 0, now);
  eq([t.start, t.end, t.dur], ['15:00', '16:00', 60]);
  const o = initialForm('2026-11-28', 2, now);
  eq([o.start, o.end, o.ci], ['09:00', '10:00', 2]);
  eq(initialForm('2026-11-25', 0, new Date(2026, 10, 25, 23, 10)).start, '22:00'); // capped late at night
});

test('changing start keeps the duration; duration chips move the end', () => {
  let f = initialForm('2026-11-28', 0, now);
  f = updateForm(f, { dur: 90 });
  eq(f.end, '10:30');
  f = updateForm(f, { start: '13:15' });
  eq(f.end, '14:45');
  f = updateForm(f, { end: '15:15' });
  eq(f.dur, 120);
  eq(updateForm(f, { start: '23:30' }).end, '23:55'); // never past midnight
});

test('moving the day forward drags an earlier last day along', () => {
  const f = updateForm(initialForm('2026-11-28', 0, now), { date: '2026-12-02' });
  eq(f.endDate, '2026-12-02');
});

test('payload: timed event', () => {
  const f = { ...initialForm('2026-11-28', 0, now), title: '  Swim  ', loc: 'Pool', rep: 'FREQ=WEEKLY' };
  const r = buildCreatePayload(f);
  eq(r.event, { summary: 'Swim', location: 'Pool', rrule: 'FREQ=WEEKLY', dtstart: '2026-11-28T09:00:00', dtend: '2026-11-28T10:00:00' });
  eq(r.firstDay, new Date(2026, 10, 28));
});

test('payload: all-day uses an exclusive end date', () => {
  const f = { ...initialForm('2026-11-28', 0, now), title: 'Trip', allDay: true, endDate: '2026-11-30' };
  eq(buildCreatePayload(f).event, { summary: 'Trip', dtstart: '2026-11-28', dtend: '2026-12-01' });
});

test('payload: validation messages', () => {
  const base = initialForm('2026-11-28', 0, now);
  ok(/name/.test(buildCreatePayload(base).error));
  ok(/after/.test(buildCreatePayload({ ...base, title: 'x', end: '08:00' }).error));
  ok(/last day/.test(buildCreatePayload({ ...base, title: 'x', allDay: true, endDate: '2026-11-27' }).error));
});

test('dayOffset', () => {
  eq(dayOffset(now, 0), '2026-11-25');
  eq(dayOffset(now, 1), '2026-11-26');
});
