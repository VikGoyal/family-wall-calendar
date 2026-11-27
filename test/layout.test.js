import { test, eq, ok } from './lib.js';
import { layoutWeek, slotsFor, MONTH_METRICS } from '../src/layout.js';
import { normalize } from '../src/events.js';

const D = (y, m, d, h = 0) => new Date(y, m - 1, d, h);
const ws = D(2026, 11, 23); // Monday
const allDay = (s, from, to) => normalize({ summary: s, start: { date: from }, end: { date: to } }, 0);
const at = (s, day, h) => normalize({ summary: s, start: { dateTime: D(2026, 11, day, h).toISOString() }, end: { dateTime: D(2026, 11, day, h + 1).toISOString() } }, 0);

test('slotsFor matches the CSS row sizes', () => {
  const fs = 16;
  const { dayHeader, item, gap } = MONTH_METRICS;
  const rowFor = (n) => (dayHeader + gap) * fs + n * (item + gap) * fs + 1;
  eq(slotsFor(rowFor(3), fs), 3);
  eq(slotsFor(rowFor(3) - 1, fs), 2);
  eq(slotsFor(108, 16), 3); // 6-week month on a 1280x800 tablet
  eq(slotsFor(10, 16), 1); // never zero
});

test('multi-day bar keeps one lane across its days', () => {
  const { shown } = layoutWeek([allDay('Trip', '2026-11-25', '2026-11-28'), at('Dentist', 26, 9)], ws, 4);
  const trip = shown.find((x) => x.e.summary === 'Trip');
  eq([trip.c0, trip.c1, trip.lane], [2, 4, 0]);
  eq(shown.find((x) => x.e.summary === 'Dentist').lane, 1);
});

test('bars continuing from last week / into next week are flagged', () => {
  const { shown } = layoutWeek([allDay('Long', '2026-11-20', '2026-12-02')], ws, 4);
  eq([shown[0].c0, shown[0].c1, shown[0].contLeft, shown[0].contRight], [0, 6, true, true]);
});

test('overflow: a full day keeps the last row for "+N more"', () => {
  const evs = [1, 2, 3, 4, 5].map((h) => at(`E${h}`, 25, 8 + h));
  const { shown, hidden } = layoutWeek(evs, ws, 3);
  eq(shown.length, 2);
  eq(hidden[2], 3);
  eq(hidden.reduce((a, b) => a + b), 3);
});

test('a day exactly at capacity shows everything', () => {
  const { shown, hidden } = layoutWeek([1, 2, 3].map((h) => at(`E${h}`, 25, 8 + h)), ws, 3);
  eq(shown.length, 3);
  eq(hidden[2], 0);
});

test('events outside the week are ignored', () => {
  const { shown } = layoutWeek([at('Before', 22, 9), at('After', 30, 9)], ws, 3);
  eq(shown.length, 0);
});

test('timed events fill gaps under shorter bars', () => {
  const { shown } = layoutWeek([allDay('Mon-Tue', '2026-11-23', '2026-11-25'), at('Thu', 26, 9)], ws, 3);
  ok(shown.every((x) => x.lane === 0), 'both fit on the first lane');
});
