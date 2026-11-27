import { test, eq } from './lib.js';
import {
  addDays, dayDiff, fmtTime, fmtTimeRange, fmtTimeShort, monthGrid, monthsCovering, periodLabel,
  stepAnchor, viewRange, weekStart, ymd, isoLocal,
} from '../src/dates.js';

const D = (y, m, d, h = 0, mi = 0) => new Date(y, m - 1, d, h, mi);

test('weekStart: Monday-first and Sunday-first', () => {
  eq(ymd(weekStart(D(2026, 11, 25), 1)), '2026-11-23'); // Wed -> Mon
  eq(ymd(weekStart(D(2026, 11, 29), 1)), '2026-11-23'); // Sun -> previous Mon
  eq(ymd(weekStart(D(2026, 11, 29), 0)), '2026-11-29'); // Sun-first
  eq(ymd(weekStart(D(2026, 11, 23), 1)), '2026-11-23'); // already Monday
});

test('day arithmetic is DST-safe (US fall back 2026-11-01, spring forward 2027-03-14)', () => {
  eq(ymd(addDays(D(2026, 10, 31), 1)), '2026-11-01');
  eq(ymd(addDays(D(2026, 11, 1), 1)), '2026-11-02');
  eq(dayDiff(D(2026, 10, 30), D(2026, 11, 3)), 4);
  eq(dayDiff(D(2027, 3, 13), D(2027, 3, 15)), 2);
  eq(ymd(addDays(D(2027, 3, 14), 1)), '2027-03-15');
});

test('monthGrid: November 2026 Monday-first is 6 weeks, Feb 2027 is 4–5', () => {
  const nov = monthGrid(D(2026, 11, 15), 1);
  eq(ymd(nov.start), '2026-10-26');
  eq(nov.weeks, 6);
  eq(ymd(nov.end), '2026-12-07');
  const feb = monthGrid(D(2027, 2, 10), 1); // Feb 1 2027 is a Monday
  eq(ymd(feb.start), '2027-02-01');
  eq(feb.weeks, 4);
});

test('monthsCovering spans every overlapping month', () => {
  eq(monthsCovering(D(2026, 10, 26), D(2026, 12, 7)).map(ymd), ['2026-10-01', '2026-11-01', '2026-12-01']);
  eq(monthsCovering(D(2026, 11, 23), D(2026, 11, 30)).map(ymd), ['2026-11-01']);
});

test('viewRange and stepAnchor', () => {
  eq(viewRange('week', D(2026, 11, 25), 1).start, D(2026, 11, 23));
  eq(viewRange('day', D(2026, 11, 25, 15), 1).end, D(2026, 11, 26));
  eq(ymd(stepAnchor('month', D(2026, 1, 31), 1)), '2026-02-01'); // no Jan 31 -> Mar 3 overflow
  eq(ymd(stepAnchor('week', D(2026, 11, 25), -1)), '2026-11-18');
});

test('time formatting', () => {
  eq(fmtTime(D(2026, 1, 1, 15, 0)), '3 PM');
  eq(fmtTime(D(2026, 1, 1, 0, 5)), '12:05 AM');
  eq(fmtTimeShort(D(2026, 1, 1, 9, 30)), '9:30a');
  eq(fmtTimeRange(D(2026, 1, 1, 9), D(2026, 1, 1, 10)), '9 – 10 AM');
  eq(fmtTimeRange(D(2026, 1, 1, 11), D(2026, 1, 1, 13)), '11 AM – 1 PM');
});

test('periodLabel', () => {
  eq(periodLabel('month', D(2026, 11, 25), 1), 'November 2026');
  eq(periodLabel('week', D(2026, 11, 25), 1), 'Nov 23 – 29, 2026');
  eq(periodLabel('week', D(2026, 12, 30), 1), 'Dec 28 – Jan 3, 2027');
  eq(periodLabel('day', D(2026, 11, 25), 1), 'Wednesday, November 25');
});

test('isoLocal carries the local offset', () => {
  const s = isoLocal(D(2026, 11, 25));
  eq(s.slice(0, 19), '2026-11-25T00:00:00');
  eq(new Date(s).getTime(), D(2026, 11, 25).getTime());
});
