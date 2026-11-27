import { test } from 'node:test';
import assert from 'node:assert/strict';
import { googleSuggestion, photonSuggestion, suggestPlaces } from '../src/places.js';
import { normalizeConfig } from '../src/config.js';

const feat = (p) => ({ properties: p });

test('photon: street address in US short form', () => {
  const s = photonSuggestion(feat({ housenumber: '100', street: 'Main Street', city: 'Springfield', state: 'Illinois', postcode: '62701', countrycode: 'US', country: 'United States' }));
  assert.deepEqual(s, { main: '100 Main Street', secondary: 'Springfield, IL 62701', value: '100 Main Street, Springfield, IL 62701' });
});

test('photon: named place keeps the street', () => {
  const s = photonSuggestion(feat({ name: 'Town Library', housenumber: '5', street: 'Oak Ave', city: 'Springfield', state: 'Illinois', countrycode: 'US' }));
  assert.equal(s.value, 'Town Library, 5 Oak Ave, Springfield, IL');
  assert.equal(s.main, 'Town Library');
});

test('photon: outside the US shows the country; empty feature is skipped', () => {
  assert.equal(photonSuggestion(feat({ name: 'Gare du Nord', city: 'Paris', country: 'France', countrycode: 'FR' })).value, 'Gare du Nord, Paris, France');
  assert.equal(photonSuggestion(feat({})), null);
});

test('google: structured text, USA dropped', () => {
  const s = googleSuggestion({ placePrediction: { placeId: 'abc', text: { text: '100 Main St, Springfield, IL, USA' },
    structuredFormat: { mainText: { text: '100 Main St' }, secondaryText: { text: 'Springfield, IL, USA' } } } });
  assert.deepEqual(s, { main: '100 Main St', secondary: 'Springfield, IL', value: '100 Main St, Springfield, IL', id: 'abc' });
  assert.equal(googleSuggestion({ queryPrediction: {} }), null);
});

test('suggestPlaces: short text makes no request', async () => {
  const r = await suggestPlaces('ab', { fetch: () => { throw new Error('no'); } });
  assert.deepEqual(r.items, []);
});

test('suggestPlaces: photon request biased near home, repeats dropped', async () => {
  let url;
  const f = feat({ housenumber: '1', street: 'Elm St', city: 'X', countrycode: 'US' });
  const r = await suggestPlaces('1 elm', { near: { lat: 40.5, lon: -74.25 }, fetch: async (u) => { url = u; return { ok: true, json: async () => ({ features: [f, f] }) }; } });
  assert.match(url, /photon\.komoot\.io\/api\/\?q=1\+elm&.*lat=40\.5&lon=-74\.25/);
  assert.equal(r.source, 'photon');
  assert.equal(r.items.length, 1);
});

test('suggestPlaces: google request carries key, session and bias', async () => {
  let req;
  const r = await suggestPlaces('100 main', { key: 'K', session: 'S', near: { lat: 1, lon: 2 }, fetch: async (u, o) => { req = { u, o }; return { ok: true, json: async () => ({}) }; } });
  assert.equal(req.o.headers['X-Goog-Api-Key'], 'K');
  const body = JSON.parse(req.o.body);
  assert.equal(body.sessionToken, 'S');
  assert.deepEqual(body.locationBias.circle.center, { latitude: 1, longitude: 2 });
  assert.equal(r.source, 'google');
});

test('suggestPlaces: HTTP error throws (the box then stays a plain input)', async () => {
  await assert.rejects(suggestPlaces('100 main', { fetch: async () => ({ ok: false, status: 429 }) }), /429/);
});

test('config: places on by default, off with false, key validated', () => {
  const base = { calendars: [{ entity: 'calendar.a', name: 'A' }] };
  assert.deepEqual(normalizeConfig(base).places, {});
  assert.equal(normalizeConfig({ ...base, places: false }).places, null);
  assert.deepEqual(normalizeConfig({ ...base, places: { google_key: ' k ' } }).places, { google_key: 'k' });
  assert.throws(() => normalizeConfig({ ...base, places: { google_key: 5 } }), /google_key/);
});
