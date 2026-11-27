// Made-up events for the dev harness, generated around the current month so
// every view has something to show. No real household data belongs here.
import { addDays, monthStart, sod, weekStart, ymd } from '../src/dates.js';

const iso = (d, h, m = 0) => { const x = new Date(d); x.setHours(h, m, 0, 0); return x.toISOString(); };
const timed = (summary, d, h, m, mins, extra = {}) => ({
  summary, start: { dateTime: iso(d, h, m) }, end: { dateTime: new Date(new Date(iso(d, h, m)).getTime() + mins * 60000).toISOString() }, ...extra,
});
const allDay = (summary, d, days = 1, extra = {}) => ({ summary, start: { date: ymd(d) }, end: { date: ymd(addDays(d, days)) }, ...extra });

let uid = 0;
const withUid = (e) => ({ uid: `fixture-${++uid}`, recurrence_id: null, rrule: null, description: '', location: '', ...e });

export function makeFixtures(now = new Date()) {
  const m0 = addDays(monthStart(now), -10);
  const today = sod(now);
  const parents = [], kids = [], school = [], birthdays = [], holidays = [];
  for (let w = 0; w < 10; w++) {
    const mon = addDays(weekStart(m0, 1), w * 7);
    parents.push(withUid(allDay('Trash pick-up', mon, 1, { rrule: 'FREQ=WEEKLY', recurrence_id: `trash_${ymd(mon)}` })));
    kids.push(withUid(timed("Leo's soccer", addDays(mon, 6), 13, 0, 45, { location: 'Town field, Main St', recurrence_id: `soccer_${ymd(mon)}` })));
    kids.push(withUid(timed('Maya music class', addDays(mon, 2), 16, 30, 45)));
  }
  // A busy day (forces "+N more"), a multi-day trip across a week boundary, overnight event.
  const busy = addDays(today, 2);
  kids.push(withUid(timed('Leo + Maya dentist', busy, 9, 0, 30, { description: 'Bring <b>insurance card</b><br>Floss!' })));
  parents.push(withUid(timed('Team lunch', busy, 12, 0, 60)));
  kids.push(withUid(timed('Maya swim lesson', busy, 15, 30, 60)));
  school.push(withUid(timed('Parent-teacher conference', busy, 18, 0, 30)));
  parents.push(withUid(timed('Book club', busy, 19, 30, 90)));
  const fri = addDays(weekStart(addDays(today, 7), 1), 4);
  parents.push(withUid(allDay('Ski trip', fri, 4, { location: 'Waterville Valley, NH' })));
  parents.push(withUid(timed('Red-eye flight', addDays(today, 9), 22, 0, 8 * 60)));
  school.push(withUid(allDay('No school', addDays(today, 1), 2)));
  school.push(withUid(allDay('Early release', addDays(today, -6))));
  birthdays.push(withUid(allDay("Grandma's birthday", addDays(today, 12))));
  holidays.push(withUid(allDay('Public holiday', addDays(today, 5))));

  // Chores (to-do items as HA's todo/item/subscribe sends them).
  const t = (n) => ymd(addDays(today, n));
  const todo = (summary, due, description, status = 'needs_action') => ({ uid: `todo-${++uid}`, summary, status, due, description });
  const todos = {
    'todo.sam_chores': [
      todo('Take out trash & recycling', t(0), 'Repeats: Mon, Wed\nBlue bin goes to the curb'),
      todo('Water the plants', t(2), `Repeats: Every day\nDone: ${t(0)}`),
      todo('Pay the utility bills', t(-2), null),
      todo('Clean the gutters', t(10), null),
      todo('Car wash', t(3), 'Repeats: Sat'),
      todo('Take vitamins', t(0), 'Repeats: Every day\nEnds: after 30 times (12 done)'),
    ],
    'todo.meal_plan': [
      todo('Tacos', t(-7), 'Ingredients: tortillas, black beans, avocado, salsa'),
      todo('Dal and rice', t(-3), 'Ingredients: toor dal, basmati rice, ghee'),
      todo('Pasta primavera', t(0), 'Ingredients: penne, zucchini, cherry tomatoes, parmesan'),
      todo('Tacos', t(2), 'Ingredients: tortillas, black beans, avocado, salsa'),
      todo('Pizza night', t(4), null),
    ],
    'todo.indian_grocery': [todo('Toor dal', undefined, null)],
    'todo.grocery_store': [
      todo('Milk', undefined, null),
      todo('Avocado', undefined, null),
      todo('Parmesan', undefined, null, 'completed'),
    ],
    'todo.up_for_grabs': [
      todo('Grocery shopping', t(0), 'Repeats: Sat'),
      todo('Return library books', t(1), null),
      todo('Schedule HVAC service', undefined, 'Before the first cold snap'),
    ],
    'todo.priya_chores': [
      todo('Laundry', t(0), 'Repeats: Tue, Sat'),
      todo('Pack lunches', t(1), `Repeats: Weekdays\nDone: ${t(0)}`),
      todo("Book Maya's checkup", undefined, null),
      todo('Grocery order', t(2), 'Repeats: Fri'),
      todo('Water the new seedlings', t(0), `Repeats: Mon, Wed, Fri\nEnds: ${t(20)}`),
    ],
  };

  const forecast = [...Array(6)].map((_, i) => ({
    datetime: `${ymd(addDays(today, i))}T17:00:00+00:00`,
    condition: ['sunny', 'partlycloudy', 'cloudy', 'rainy', 'snowy', 'fog'][i],
    temperature: 40 + i * 3, templow: 28 + i * 2,
  }));
  const cal = (entity, name, features) => [entity, { entity_id: entity, state: 'off', attributes: { friendly_name: name, supported_features: features } }];
  return {
    todos,
    events: {
      'calendar.parents_calendar': parents,
      'calendar.kids_events': kids,
      'calendar.district': school,
      'calendar.birthdays': birthdays,
      'calendar.holidays_in_united_states': holidays,
    },
    states: Object.fromEntries([
      ['zone.home', { entity_id: 'zone.home', state: '0', attributes: { latitude: 42.3550, longitude: -71.0656 } }], // Boston Common (not a real home)
      ['weather.forecast_home', { entity_id: 'weather.forecast_home', state: 'partlycloudy', attributes: { temperature: 41 } }],
      ['sensor.weather_forecast_daily', { entity_id: 'sensor.weather_forecast_daily', state: 'ok', attributes: { forecast } }],
      ...[['grocery_store', 'Grocery Store'], ['indian_grocery', 'Indian Grocery'], ['costco', 'Costco'], ['trader_joes', 'Trader Joe’s']]
        .map(([id, name]) => [`todo.${id}`, { entity_id: `todo.${id}`, state: '0', attributes: { friendly_name: name, supported_features: 71 } }]),
      cal('calendar.parents_calendar', 'Parents', 3),
      cal('calendar.kids_events', 'Kids', 3),
      cal('calendar.district', 'School', 0),
      cal('calendar.birthdays', 'Birthdays', 3),
      cal('calendar.holidays_in_united_states', 'Holidays', 0),
    ]),
  };
}
