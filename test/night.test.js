import { test, eq, ok, throws } from './lib.js';
import { isNight, parseHHMM, previewDay } from '../src/night.js';
import { normalizeConfig } from '../src/config.js';

const at = (h, m = 0) => new Date(2026, 10, 25, h, m);

test('parseHHMM', () => {
  eq(parseHHMM('21:30'), 1290);
  eq(parseHHMM('00:00'), 0);
  ok(Number.isNaN(parseHHMM('24:00')));
  ok(Number.isNaN(parseHHMM('9:30')));
});

test('window crossing midnight', () => {
  ok(isNight(at(21, 30), '21:30', '06:30'));
  ok(isNight(at(23, 59), '21:30', '06:30'));
  ok(isNight(at(3), '21:30', '06:30'));
  ok(!isNight(at(6, 30), '21:30', '06:30'));
  ok(!isNight(at(12), '21:30', '06:30'));
  ok(!isNight(at(21, 29), '21:30', '06:30'));
});

test('same-day window and disabled window', () => {
  ok(isNight(at(14), '13:00', '15:00'));
  ok(!isNight(at(16), '13:00', '15:00'));
  ok(!isNight(at(3), '22:00', '22:00'));
});

test('preview day: tomorrow in the evening, today after midnight', () => {
  eq(previewDay(at(22)).label, 'Tomorrow');
  eq(previewDay(at(22)).date, new Date(2026, 10, 26));
  eq(previewDay(at(2)).label, 'Today');
  eq(previewDay(at(2)).date, new Date(2026, 10, 25));
});

test('night config: defaults, off switch, validation', () => {
  const base = { calendars: ['calendar.a'] };
  eq(normalizeConfig(base).night, { start: '21:30', end: '06:30', wake_minutes: 2, brightness: 10 });
  eq(normalizeConfig({ ...base, night: false }).night, null);
  eq(normalizeConfig({ ...base, night: { start: '22:00', brightness: null } }).night.brightness, null);
  throws(() => normalizeConfig({ ...base, night: { start: '9pm' } }), /night.start/);
  throws(() => normalizeConfig({ ...base, night: { brightness: 300 } }), /brightness/);
  throws(() => normalizeConfig({ ...base, night: { wake_minutes: 0 } }), /wake_minutes/);
});
