// Address suggestions for the "Where" field, so events carry a real street
// address (travel-time sensors and "leave by" reminders need one).
//
//   google   Places API (New) autocomplete, when config `places.google_key` is set.
//            Browser key: restrict it to the Places API (New) and to the HA URLs.
//   photon   OpenStreetMap search by Komoot (no key), used otherwise.
//
// Both are biased to `near` (home), so "Town Field" finds the local one.

const GOOGLE_URL = 'https://places.googleapis.com/v1/places:autocomplete';
const PHOTON_URL = 'https://photon.komoot.io/api/';
export const MIN_CHARS = 3;
const LIMIT = 4;

const US_STATES = {
  alabama: 'AL', alaska: 'AK', arizona: 'AZ', arkansas: 'AR', california: 'CA', colorado: 'CO', connecticut: 'CT',
  delaware: 'DE', 'district of columbia': 'DC', florida: 'FL', georgia: 'GA', hawaii: 'HI', idaho: 'ID', illinois: 'IL',
  indiana: 'IN', iowa: 'IA', kansas: 'KS', kentucky: 'KY', louisiana: 'LA', maine: 'ME', maryland: 'MD',
  massachusetts: 'MA', michigan: 'MI', minnesota: 'MN', mississippi: 'MS', missouri: 'MO', montana: 'MT', nebraska: 'NE',
  nevada: 'NV', 'new hampshire': 'NH', 'new jersey': 'NJ', 'new mexico': 'NM', 'new york': 'NY', 'north carolina': 'NC',
  'north dakota': 'ND', ohio: 'OH', oklahoma: 'OK', oregon: 'OR', pennsylvania: 'PA', 'rhode island': 'RI',
  'south carolina': 'SC', 'south dakota': 'SD', tennessee: 'TN', texas: 'TX', utah: 'UT', vermont: 'VT', virginia: 'VA',
  washington: 'WA', 'west virginia': 'WV', wisconsin: 'WI', wyoming: 'WY',
};

/** A Photon feature as {main, secondary, value}; value is the full address line. */
export function photonSuggestion(feature) {
  const p = (feature && feature.properties) || {};
  const street = [p.housenumber, p.street].filter(Boolean).join(' ');
  const us = p.countrycode === 'US';
  const state = us && p.state ? US_STATES[p.state.toLowerCase()] || p.state : p.state;
  const region = [state, p.postcode].filter(Boolean).join(' ');
  const town = p.city || p.town || p.village || p.district || p.county;
  const place = p.name && p.name !== street ? p.name : '';
  const main = place || street || town || '';
  const rest = [place ? street : '', place || street ? town : '', region, us ? '' : p.country].filter(Boolean);
  if (!main) return null;
  return { main, secondary: rest.join(', '), value: [main, ...rest].join(', ') };
}

/** A Places API (New) suggestion as {main, secondary, value}. */
export function googleSuggestion(s) {
  const p = s && s.placePrediction;
  if (!p) return null;
  const sf = p.structuredFormat || {};
  const main = (sf.mainText && sf.mainText.text) || (p.text && p.text.text) || '';
  const secondary = ((sf.secondaryText && sf.secondaryText.text) || '').replace(/, USA$/, '');
  if (!main) return null;
  return { main, secondary, value: secondary ? `${main}, ${secondary}` : main, id: p.placeId };
}

/** Drop repeats (same full address). */
function uniq(list) {
  const seen = new Set();
  return list.filter((s) => s && !seen.has(s.value.toLowerCase()) && seen.add(s.value.toLowerCase()));
}

/** A random token tying one form's keystrokes into one Google billing session. */
export function sessionToken() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 3) | 8).toString(16);
  });
}

/**
 * Suggestions for what was typed so far.
 * @param {{key?: string, near?: {lat:number, lon:number}, session?: string, signal?: AbortSignal, fetch?: Function}} o
 * @returns {Promise<{source: 'google'|'photon', items: {main, secondary, value}[]}>}
 */
export async function suggestPlaces(query, o = {}) {
  const q = String(query || '').trim();
  const f = o.fetch || fetch;
  const source = o.key ? 'google' : 'photon';
  if (q.length < MIN_CHARS) return { source, items: [] };
  if (o.key) {
    const body = { input: q, includedRegionCodes: ['us'] };
    if (o.session) body.sessionToken = o.session;
    if (o.near) body.locationBias = { circle: { center: { latitude: o.near.lat, longitude: o.near.lon }, radius: 50000 } };
    const r = await f(GOOGLE_URL, {
      method: 'POST', signal: o.signal, body: JSON.stringify(body),
      headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': o.key },
    });
    if (!r.ok) throw new Error(`Google Places: HTTP ${r.status}`);
    const j = await r.json();
    return { source, items: uniq((j.suggestions || []).map(googleSuggestion)).slice(0, LIMIT) };
  }
  const params = new URLSearchParams({ q, limit: String(LIMIT + 3), lang: 'en' });
  if (o.near) {
    params.set('lat', String(o.near.lat));
    params.set('lon', String(o.near.lon));
  }
  const r = await f(`${PHOTON_URL}?${params}`, { signal: o.signal });
  if (!r.ok) throw new Error(`Photon: HTTP ${r.status}`);
  const j = await r.json();
  return { source, items: uniq((j.features || []).map(photonSuggestion)).slice(0, LIMIT) };
}
