// Card configuration: defaults, validation and derived colors.
// Everything household-specific lives in the dashboard config; these defaults
// only exist so the card still renders if a field is left out.

export const VIEWS = ['day', 'week', 'month'];

/** Soft Skylight-style pastels, used in order when a calendar has no colors. */
export const PALETTE = [
  { bg: '#E9E4FB', ink: '#6B55C7' }, // lavender
  { bg: '#FFE2D3', ink: '#D9693A' }, // peach
  { bg: '#D7F1E4', ink: '#2F8F68' }, // mint
  { bg: '#FCDFEA', ink: '#C9497A' }, // rose
  { bg: '#FFF0C4', ink: '#B08415' }, // butter
  { bg: '#DCEBFB', ink: '#3D7BC4' }, // sky
];

/** Person colors, used in order when a person has none. */
export const PERSON_PALETTE = [
  { bg: '#DBEAFB', ink: '#2F72C0' }, // sky
  { bg: '#F9DDEE', ink: '#B83C8C' }, // orchid
  { bg: '#DDF1F4', ink: '#2A8A99' }, // teal
  { bg: '#FBE8D6', ink: '#B8732E' }, // apricot
];

export const DEFAULTS = {
  title: 'Family Calendar',
  fonts_base: '/local/family-calendar/fonts/',
  weather: 'weather.forecast_home',
  forecast: 'sensor.weather_forecast_daily',
  first_day: 1,
  default_view: 'month',
  idle_reset_minutes: 3,
  refresh_minutes: 5,
  fullscreen: true,
  calendars: [],
  people: [],
  chores: [],
  night: {},
  morning: {},
  meals: null,
  places: {},
  feedback: null,
};

const HEX = /^#[0-9a-f]{6}$/i;
/** Default colors for the shared "Up for grabs" chores list. */
const POOL_COLORS = { bg: '#ECEBF4', ink: '#6C6890' };
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Night mode defaults (see night.js). brightness: Fully Kiosk 0–255, or null to leave it alone. */
export const NIGHT_DEFAULTS = { start: '21:30', end: '06:30', wake_minutes: 2, brightness: 10 };

/** Morning briefing: shown in this window whenever the screen has been left alone for idle_minutes. */
export const MORNING_DEFAULTS = { start: '06:30', end: '09:00', idle_minutes: 3 };

/** Mix a #rrggbb color with white. amt = share of white (0..1). */
export function tint(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => Math.round(c + (255 - c) * amt));
  return `rgb(${ch.join(',')})`;
}

const fail = (msg) => { throw new Error(`family-wall-calendar: ${msg}`); };

/**
 * Validate and complete a card config. Throws a readable Error on bad input;
 * Home Assistant shows that message on the dashboard instead of a blank card.
 */
export function normalizeConfig(raw) {
  const c = { ...DEFAULTS, ...(raw || {}) };
  if (!Array.isArray(c.calendars) || c.calendars.length === 0) fail('"calendars" must list at least one calendar');
  c.calendars = c.calendars.map((x, i) => {
    const entity = typeof x === 'string' ? x : x && x.entity;
    if (typeof entity !== 'string' || !entity.startsWith('calendar.')) fail(`calendars[${i}].entity must be a calendar.* entity`);
    const pal = PALETTE[i % PALETTE.length];
    const bg = (x && x.bg) || pal.bg;
    const ink = (x && x.ink) || pal.ink;
    if (!HEX.test(bg) || !HEX.test(ink)) fail(`calendars[${i}] colors must look like #a1b2c3`);
    return { i, entity, name: (x && x.name) || entity.slice(9), bg, ink, soft: tint(bg, 0.35) };
  });
  if (!Array.isArray(c.people)) fail('"people" must be a list');
  c.people = c.people.map((p, i) => {
    if (!p || typeof p.name !== 'string' || !p.name.trim()) fail(`people[${i}].name is required`);
    const pal = PERSON_PALETTE[i % PERSON_PALETTE.length];
    const bg = p.bg || pal.bg;
    const ink = p.ink || pal.ink;
    if (!HEX.test(bg) || !HEX.test(ink)) fail(`people[${i}] colors must look like #a1b2c3`);
    const match = p.match == null ? [p.name.trim()] : p.match;
    if (!Array.isArray(match) || !match.length || match.some((m) => typeof m !== 'string' || !m.trim())) {
      fail(`people[${i}].match must be a list of names`);
    }
    // Calendar to switch the add/edit form to when this person is picked.
    let ci = null;
    if (p.calendar != null) {
      ci = c.calendars.findIndex((cal) => cal.entity === p.calendar);
      if (ci < 0) fail(`people[${i}].calendar must be one of the configured calendars`);
    }
    return { i, name: p.name.trim(), avatar: p.avatar || null, bg, ink, soft: tint(bg, 0.35), match: match.map((m) => m.trim()), ci };
  });
  if (!Array.isArray(c.chores)) fail('"chores" must be a list');
  c.chores = c.chores.map((x, i) => {
    if (!x || typeof x.todo !== 'string' || !x.todo.startsWith('todo.')) fail(`chores[${i}].todo must be a todo.* entity`);
    const pal = PERSON_PALETTE[(i + 2) % PERSON_PALETTE.length];
    const pool = !!x.pool;
    const bg = x.bg || (pool ? POOL_COLORS.bg : pal.bg);
    const ink = x.ink || (pool ? POOL_COLORS.ink : pal.ink);
    if (!HEX.test(bg) || !HEX.test(ink)) fail(`chores[${i}] colors must look like #a1b2c3`);
    return {
      i, name: x.name || (pool ? 'Up for grabs' : x.todo.slice(5)), todo: x.todo,
      avatar: x.avatar || (pool ? 'grabs' : null), bg, ink, soft: tint(bg, 0.35), pool,
    };
  });
  if (c.chores.filter((x) => x.pool).length > 1) fail('only one chores list can be the "pool"');
  if (c.night === false || c.night === null) {
    c.night = null;
  } else {
    const n = { ...NIGHT_DEFAULTS, ...(typeof c.night === 'object' ? c.night : {}) };
    for (const k of ['start', 'end']) if (!HHMM.test(n[k])) fail(`night.${k} must be a time like "21:30"`);
    if (typeof n.wake_minutes !== 'number' || !(n.wake_minutes > 0)) fail('night.wake_minutes must be a positive number');
    if (n.brightness !== null && !(Number.isInteger(n.brightness) && n.brightness >= 0 && n.brightness <= 255)) {
      fail('night.brightness must be 0–255 (Fully Kiosk) or null');
    }
    c.night = { start: n.start, end: n.end, wake_minutes: n.wake_minutes, brightness: n.brightness };
  }
  if (c.morning === false || c.morning === null) {
    c.morning = null;
  } else {
    const m = { ...MORNING_DEFAULTS, ...(typeof c.morning === 'object' ? c.morning : {}) };
    for (const k of ['start', 'end']) if (!HHMM.test(m[k])) fail(`morning.${k} must be a time like "06:30"`);
    if (typeof m.idle_minutes !== 'number' || !(m.idle_minutes > 0)) fail('morning.idle_minutes must be a positive number');
    c.morning = { start: m.start, end: m.end, idle_minutes: m.idle_minutes };
  }
  if (c.meals != null) {
    const m = c.meals;
    if (typeof m !== 'object' || typeof m.todo !== 'string' || !m.todo.startsWith('todo.')) fail('meals.todo must be a todo.* entity');
    const shopping = m.shopping == null ? [] : Array.isArray(m.shopping) ? m.shopping : [m.shopping];
    if (shopping.some((x) => typeof x !== 'string' || !x.startsWith('todo.'))) fail('meals.shopping must be a todo.* entity or a list of them');
    c.meals = { todo: m.todo, shopping };
  }
  if (c.places === false || c.places === null) {
    c.places = null;
  } else {
    const p = typeof c.places === 'object' ? c.places : {};
    if (p.google_key != null && (typeof p.google_key !== 'string' || !p.google_key.trim())) fail('places.google_key must be a Google API key');
    c.places = p.google_key ? { google_key: p.google_key.trim() } : {};
  }
  if (c.feedback != null && c.feedback !== false) {
    const f = c.feedback;
    if (typeof f !== 'object' || typeof f.todo !== 'string' || !f.todo.startsWith('todo.')) fail('feedback.todo must be a todo.* entity');
    const from = f.from == null ? [] : f.from;
    if (!Array.isArray(from) || from.some((n) => typeof n !== 'string' || !n.trim())) fail('feedback.from must be a list of names');
    c.feedback = { todo: f.todo, from: from.map((n) => n.trim()) };
  } else {
    c.feedback = null;
  }
  if (!Number.isInteger(c.first_day) || c.first_day < 0 || c.first_day > 6) fail('"first_day" must be 0 (Sunday) to 6 (Saturday)');
  if (!VIEWS.includes(c.default_view)) fail(`"default_view" must be one of ${VIEWS.join(', ')}`);
  for (const k of ['idle_reset_minutes', 'refresh_minutes']) {
    if (typeof c[k] !== 'number' || !(c[k] > 0)) fail(`"${k}" must be a positive number`);
  }
  return c;
}
