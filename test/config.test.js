import { existsSync, readFileSync } from 'node:fs';
import { test, eq, throws } from './lib.js';
import { normalizeConfig, PALETTE } from '../src/config.js';

test('fills defaults and palette colors', () => {
  const c = normalizeConfig({ calendars: [{ entity: 'calendar.a' }, 'calendar.b'] });
  eq(c.first_day, 1);
  eq(c.calendars[0].name, 'a');
  eq(c.calendars[1].bg, PALETTE[1].bg);
  eq(c.calendars[1].i, 1);
});

test('rejects bad config with readable messages', () => {
  throws(() => normalizeConfig({}), /at least one calendar/);
  throws(() => normalizeConfig({ calendars: [{ entity: 'sensor.x' }] }), /calendar\.\* entity/);
  throws(() => normalizeConfig({ calendars: ['calendar.a'], first_day: 7 }), /first_day/);
  throws(() => normalizeConfig({ calendars: [{ entity: 'calendar.a', bg: 'red' }] }), /colors/);
  throws(() => normalizeConfig({ calendars: ['calendar.a'], default_view: 'year' }), /default_view/);
});

test('the demo config is valid', () => {
  const c = normalizeConfig(JSON.parse(readFileSync(new URL('../dev/config.json', import.meta.url))));
  eq(c.calendars.length, 5);
});

// Our own dashboard config is kept out of git; check it when it's here.
const own = new URL('../dashboard.json', import.meta.url);
if (existsSync(own)) {
  test('the deployed dashboard config is valid', () => {
    normalizeConfig(JSON.parse(readFileSync(own)).views[0].cards[0]);
  });
}

test('chores pool list', () => {
  const cals = [{ entity: 'calendar.a' }];
  const c = normalizeConfig({ calendars: cals, chores: [{ todo: 'todo.pool', pool: true }, { todo: 'todo.sam', name: 'Sam' }] });
  eq([c.chores[0].pool, c.chores[0].name, c.chores[0].avatar, c.chores[0].ink], [true, 'Up for grabs', 'grabs', '#6C6890']);
  eq([c.chores[1].pool, c.chores[1].avatar], [false, null]);
  throws(() => normalizeConfig({ calendars: cals, chores: [{ todo: 'todo.a', pool: true }, { todo: 'todo.b', pool: true }] }), /pool/);
});

test('morning and meals', () => {
  const cals = [{ entity: 'calendar.a' }];
  const c = normalizeConfig({ calendars: cals });
  eq(c.morning, { start: '06:30', end: '09:00', idle_minutes: 3 });
  eq(c.meals, null);
  eq(normalizeConfig({ calendars: cals, morning: false }).morning, null);
  eq(normalizeConfig({ calendars: cals, morning: { end: '10:00' } }).morning.end, '10:00');
  throws(() => normalizeConfig({ calendars: cals, morning: { start: '6:30' } }), /morning.start/);
  eq(normalizeConfig({ calendars: cals, meals: { todo: 'todo.meal_plan' } }).meals, { todo: 'todo.meal_plan', shopping: [] });
  eq(normalizeConfig({ calendars: cals, meals: { todo: 'todo.m', shopping: 'todo.s' } }).meals.shopping, ['todo.s']);
  eq(normalizeConfig({ calendars: cals, meals: { todo: 'todo.m', shopping: ['todo.a', 'todo.b'] } }).meals.shopping, ['todo.a', 'todo.b']);
  throws(() => normalizeConfig({ calendars: cals, meals: { todo: 'todo.m', shopping: ['todo.a', 'b'] } }), /shopping/);
  throws(() => normalizeConfig({ calendars: cals, meals: { todo: 'meal' } }), /meals.todo/);
});
