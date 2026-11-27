// Event cache, one entry per calendar month. Views ask for the months they
// cover; months already fetched within the TTL come straight from memory, so
// flipping back and forth is instant and neighbours can be pre-loaded.
import { addMonths, isoLocal, monthKey, monthStart, monthsCovering } from './dates.js';
import { dedupe, eventsIn, normalize } from './events.js';

export class CalendarStore {
  /**
   * @param {(entity: string, startIso: string, endIso: string) => Promise<object[]>} fetchEvents
   * @param {{ttlMs: number, now?: () => number}} opts
   */
  constructor(fetchEvents, { ttlMs, now = Date.now }) {
    this._fetchEvents = fetchEvents;
    this._ttlMs = ttlMs;
    this._now = now;
    this._months = new Map(); // key -> {events, errors, fetchedAt, loading?}
    /** Bumped whenever cached data changes; views re-render on change. */
    this.version = 0;
  }

  /**
   * Make sure these months are loaded. Fresh months are skipped unless `force`.
   * Resolves true when every calendar loaded for every month.
   */
  async ensure(monthStarts, calendars, { force = false } = {}) {
    const results = await Promise.all(monthStarts.map((m) => this._load(monthStart(m), calendars, force)));
    return results.every(Boolean);
  }

  _load(m, calendars, force) {
    const key = monthKey(m);
    const entry = this._months.get(key);
    if (entry && entry.loading) return entry.loading;
    if (entry && !force && this._now() - entry.fetchedAt < this._ttlMs) return Promise.resolve(entry.errors.length === 0);

    const startIso = isoLocal(m), endIso = isoLocal(addMonths(m, 1));
    const loading = Promise.all(calendars.map((c) => this._fetchEvents(c.entity, startIso, endIso)
      .then((raw) => ({ c, events: (raw || []).map((x) => normalize(x, c.i)) }))
      .catch(() => ({ c, events: null }))))
      .then((results) => {
        const prev = this._months.get(key) || { events: [] };
        const errors = results.filter((r) => !r.events).map((r) => r.c.name);
        // A calendar that failed keeps its previous events rather than vanishing.
        const events = results.flatMap((r) => r.events || prev.events.filter((e) => e.ci === r.c.i));
        this._months.set(key, {
          events,
          errors,
          // Partial failures stay stale so the next ensure() tries again.
          fetchedAt: errors.length ? 0 : this._now(),
        });
        this.version++;
        return errors.length === 0;
      });
    this._months.set(key, { events: [], errors: [], fetchedAt: 0, ...entry, loading });
    return loading;
  }

  /** Cached events touching [start, end), without duplicates. */
  eventsIn(start, end) {
    const all = monthsCovering(start, end).flatMap((m) => (this._months.get(monthKey(m)) || {}).events || []);
    return eventsIn(dedupe(all), start, end);
  }

  /** Calendar names that failed to load for any of these months. */
  errorsFor(monthStarts) {
    const names = new Set();
    for (const m of monthStarts) for (const n of ((this._months.get(monthKey(m)) || {}).errors || [])) names.add(n);
    return [...names];
  }

  /** Mark everything stale (after adding/deleting; repeats can touch any month). */
  invalidateAll() {
    for (const entry of this._months.values()) entry.fetchedAt = 0;
  }

  /** Forget months far from `center` so the cache can't grow without bound. */
  prune(center, keepMonths = 4) {
    const c = center.getFullYear() * 12 + center.getMonth();
    for (const key of [...this._months.keys()]) {
      const [y, mo] = key.split('-').map(Number);
      if (Math.abs(y * 12 + mo - 1 - c) > keepMonths) this._months.delete(key);
    }
  }
}
