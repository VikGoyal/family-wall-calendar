// Demo data for the website recordings: the dev fixtures (a made-up family:
// Leo and Maya, parents Sam and Priya) plus a few events later today, so the
// morning briefing and day view have something to show.
import { makeFixtures } from '/dev/fixtures.js';

function laterToday(summary, hoursFromNow, mins, extra = {}) {
  const s = new Date();
  s.setMinutes(0, 0, 0);
  s.setHours(Math.min(s.getHours() + hoursFromNow, 22));
  const e = new Date(s.getTime() + mins * 60000);
  return { uid: `demo-${summary}`, recurrence_id: null, rrule: null, description: '', location: '', summary,
    start: { dateTime: s.toISOString() }, end: { dateTime: e.toISOString() }, ...extra };
}

export default function demoData() {
  const d = makeFixtures();
  d.events['calendar.kids_events'].push(
    laterToday("Maya's piano lesson", 1, 45, { location: 'Harmony Music School, 12 Elm St' }),
    laterToday("Leo's soccer practice", 3, 60, { location: 'Riverside Park field 2' }),
  );
  d.events['calendar.parents_calendar'].push(
    laterToday('Call with the plumber', 2, 30),
    laterToday('Dinner with the Parkers', 5, 120, { location: 'Lucia Trattoria' }),
  );
  return d;
}
