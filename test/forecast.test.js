import { test, eq } from './lib.js';
import { forecastMap } from '../src/forecast.js';

test('forecast days come from the timestamp date, not local conversion', () => {
  const m = forecastMap({ attributes: { forecast: [
    { datetime: '2026-11-25T17:00:00+00:00', condition: 'sunny', temperature: 41.6, templow: 30.2 },
    { datetime: '2026-11-26T00:00:00+00:00', condition: 'rainy', temperature: 50 }, // would be Nov 25 in US time
  ] } });
  eq(m['2026-11-25'], { c: 'sunny', hi: 42, lo: 30 });
  eq(m['2026-11-26'], { c: 'rainy', hi: 50, lo: null });
});

test('missing sensor or attribute gives an empty map', () => {
  eq(forecastMap(undefined), {});
  eq(forecastMap({ attributes: {} }), {});
});
