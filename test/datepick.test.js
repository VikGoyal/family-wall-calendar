import { test, eq } from './lib.js';
import { parsePeriod, nearestYear, describePick, anchorForPick } from '../src/datepick.js';

const now = new Date(2026, 10, 25, 15, 0); // Wed Nov 25 2026
const P = (s) => {
  const r = parsePeriod(s, now);
  return r && `${r.precision}:${r.date.getFullYear()}-${r.date.getMonth() + 1}-${r.date.getDate()}`;
};

test('month names, with and without year', () => {
  eq(P('March 2027'), 'month:2027-3-1');
  eq(P('mar'), 'month:2027-3-1');
  eq(P('sept'), 'month:2026-9-1');
  eq(P('December'), 'month:2026-12-1');
  eq(P("dec '27"), 'month:2027-12-1');
  eq(P('2027 jan'), 'month:2027-1-1');
});

test('nearest year: closest occurrence, ties to the future', () => {
  eq(nearestYear(0, now), 2027); // Jan: +2 months vs -10
  eq(nearestYear(8, now), 2026); // Sep: -2 months
  eq(nearestYear(4, now), 2027); // May: +6 vs -6 -> future
});

test('specific days', () => {
  eq(P('dec 25'), 'day:2026-12-25');
  eq(P('25 December 2026'), 'day:2026-12-25');
  eq(P('March 14th, 2027'), 'day:2027-3-14');
  eq(P('jan 5 27'), 'day:2027-1-5');
});

test('numeric forms (US month-first)', () => {
  eq(P('3/14'), 'day:2027-3-14');
  eq(P('3/14/27'), 'day:2027-3-14');
  eq(P('12/25/2026'), 'day:2026-12-25');
  eq(P('3/2027'), 'month:2027-3-1');
  eq(P('2027-03'), 'month:2027-3-1');
  eq(P('2027-03-14'), 'day:2027-3-14');
  eq(P('2028'), 'month:2028-11-1');
});

test('relative words', () => {
  eq(P('today'), 'day:2026-11-25');
  eq(P('next month'), 'month:2026-12-1');
  eq(P('last month'), 'month:2026-10-1');
  eq(P('next year'), 'month:2027-11-1');
});

test('rejects nonsense and impossible dates', () => {
  for (const s of ['', 'xyz', 'ma', '27', '2/30', '13/2027', 'feb 30 2027', 'march april', '2027-13']) eq(P(s), null, s);
});

test('describe and land', () => {
  eq(describePick(parsePeriod('March 2027', now)), 'March 2027');
  eq(describePick(parsePeriod('3/14/27', now)), 'Sunday, March 14, 2027');
  eq(anchorForPick(parsePeriod('this month', now), now), new Date(2026, 10, 25));
  eq(anchorForPick(parsePeriod('March 2027', now), now), new Date(2027, 2, 1));
  eq(anchorForPick(parsePeriod('3/14/27', now), now), new Date(2027, 2, 14));
});
