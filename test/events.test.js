import { test, eq, ok } from './lib.js';
import { normalize, dedupe, eventsOn, isPast, whenShort, plainText, byTime } from '../src/events.js';
import { ymd } from '../src/dates.js';

const D = (y, m, d, h = 0, mi = 0) => new Date(y, m - 1, d, h, mi);
const timed = (summary, s, e, extra = {}) => normalize({ summary, start: { dateTime: s.toISOString() }, end: { dateTime: e.toISOString() }, ...extra }, 0);

test('all-day: exclusive end date becomes inclusive last day', () => {
  const e = normalize({ summary: 'Trip', start: { date: '2026-11-27' }, end: { date: '2026-11-30' } }, 1);
  eq(ymd(e.first), '2026-11-27');
  eq(ymd(e.last), '2026-11-29');
  ok(e.allDay && e.multi);
  eq(whenShort(e), 'Nov 27 – Nov 29');
});

test('single all-day event is not multi-day', () => {
  const e = normalize({ summary: 'X', start: { date: '2026-11-27' }, end: { date: '2026-11-28' } }, 0);
  ok(!e.multi);
  eq(ymd(e.last), '2026-11-27');
  eq(whenShort(e), 'All day');
});

test('timed event ending exactly at midnight stays on its day', () => {
  const e = timed('Late', D(2026, 11, 25, 22), D(2026, 11, 26, 0));
  ok(!e.multi);
  eq(ymd(e.last), '2026-11-25');
});

test('overnight timed event spans two days', () => {
  const e = timed('Red-eye', D(2026, 11, 25, 22), D(2026, 11, 26, 6));
  ok(e.multi);
  eq(eventsOn([e], D(2026, 11, 26)).length, 1);
});

test('ids are stable and dedupe removes repeats', () => {
  const raw = { summary: 'A', uid: 'u1', start: { date: '2026-11-30' }, end: { date: '2026-12-02' } };
  const a = normalize(raw, 0), b = normalize(raw, 0);
  eq(a.id, b.id);
  eq(dedupe([a, b]).length, 1);
});

test('repeating flag from rrule or recurrence_id', () => {
  ok(normalize({ summary: 'S', start: { date: '2026-11-01' }, end: { date: '2026-11-02' }, recurrence_id: 'x_1' }, 0).repeating);
  ok(!normalize({ summary: 'S', start: { date: '2026-11-01' }, end: { date: '2026-11-02' } }, 0).repeating);
});

test('sorting: bars first, then by start time', () => {
  const bar = normalize({ summary: 'Holiday', start: { date: '2026-11-26' }, end: { date: '2026-11-27' } }, 0);
  const early = timed('Early', D(2026, 11, 26, 8), D(2026, 11, 26, 9));
  const late = timed('Late', D(2026, 11, 26, 18), D(2026, 11, 26, 19));
  eq([late, early, bar].sort(byTime).map((e) => e.summary), ['Holiday', 'Early', 'Late']);
});

test('isPast', () => {
  const now = D(2026, 11, 25, 12);
  ok(isPast(timed('a', D(2026, 11, 25, 9), D(2026, 11, 25, 10)), now));
  ok(!isPast(timed('b', D(2026, 11, 25, 11), D(2026, 11, 25, 13)), now));
  ok(!isPast(normalize({ summary: 'c', start: { date: '2026-11-25' }, end: { date: '2026-11-26' } }, 0), now));
});

test('plainText strips markup and decodes entities', () => {
  eq(plainText('Bring <b>card</b><br>Floss'), 'Bring card\nFloss');
  eq(plainText('<img src=x onerror="alert(1)">hi'), 'hi');
  eq(plainText('Tom &amp; Jerry &lt;3'), 'Tom & Jerry <3');
  eq(plainText('<p>one</p><p>two</p>'), 'one\ntwo');
  eq(plainText('plain'), 'plain');
});
