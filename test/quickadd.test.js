import { test, eq } from './lib.js';
import { parseQuick } from '../src/quickadd.js';

const now = new Date(2026, 10, 25, 15); // Wednesday Nov 25, 3 PM
const calendars = [{ i: 0, name: 'Parents' }, { i: 1, name: 'Kids' }, { i: 3, name: 'Birthdays' }];
const q = (t) => parseQuick(t, now, { calendars, firstDay: 1 });

test('title, weekday and time', () => {
  eq(q('Maya pediatrician Tue 10am'), { title: 'Maya pediatrician', fields: { date: '2026-12-01', start: '10:00', end: '11:00', dur: 60, allDay: false } });
  eq(q('dentist next wed at 9:30 for 30 min').fields, { date: '2026-12-02', start: '09:30', end: '10:00', dur: 30, allDay: false });
  eq(q('Book club wednesday 7pm').fields.date, '2026-11-25'); // today counts
  eq(q('Lunch with Sam friday noon').fields.start, '12:00');
});

test('ranges and bare hours', () => {
  eq(q('Soccer sat 3-4pm').fields, { date: '2026-11-28', start: '15:00', end: '16:00', dur: 60, allDay: false });
  eq(q('Brunch sun 11-1pm').fields.start, '11:00');
  eq(q('Call 9:15 to 10').fields.end, '10:00');
  eq(q('Pickup at 3').fields.start, '15:00');
  eq(q('Run at 7').fields.start, '07:00');
  eq(q('3-4 kids playdate').fields, {}); // not a time
  eq(q('3-4 kids playdate').title, '3-4 kids playdate');
});

test('dates in other forms', () => {
  eq(q('Recital Dec 5th').fields, { date: '2026-12-05' });
  eq(q('Trip 5 Jan').fields.date, '2027-01-05');
  eq(q('Party on 12/20').fields.date, '2026-12-20');
  eq(q('Checkup 3/4/27').fields.date, '2027-03-04');
  eq(q('Haircut tomorrow at 4:30').fields, { date: '2026-11-26', start: '16:30', end: '17:30', dur: 60, allDay: false });
  eq(q('Movie tonight').fields, { date: '2026-11-25', start: '19:00', end: '20:00', dur: 60, allDay: false });
  eq(q('Oil change in 2 weeks').fields.date, '2026-12-09');
  eq(q('Rent due on the 1st').fields.date, '2026-12-01');
  eq(q('Feb 30 thing').fields, {});
});

test('repeats, all day, calendar tag, place', () => {
  eq(q('Swim every Tue 5pm #kids'), { title: 'Swim', fields: { ci: 1, rep: 'FREQ=WEEKLY', date: '2026-12-01', start: '17:00', end: '18:00', dur: 60, allDay: false } });
  eq(q('Piano every other week thu 4pm').fields.rep, 'FREQ=WEEKLY;INTERVAL=2');
  eq(q('Book club monthly').fields.rep, 'FREQ=MONTHLY');
  eq(q('Grandma visiting all day Sat').fields, { allDay: true, date: '2026-11-28' });
  eq(q('Dinner at Olive Garden friday 7pm'), { title: 'Dinner', fields: { start: '19:00', end: '20:00', dur: 60, allDay: false, date: '2026-11-27', loc: 'Olive Garden' } });
  eq(q('Leo soccer sat 9am at Town Field, Main St').fields.loc, 'Town Field, Main St');
  eq(q('Party #nope').title, 'Party #nope');
});

test('leaves plain titles alone', () => {
  eq(q('Pay the water bill'), { title: 'Pay the water bill', fields: {} });
  eq(q(''), { title: '', fields: {} });
});
