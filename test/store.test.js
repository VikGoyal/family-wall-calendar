import { test, eq, ok } from './lib.js';
import { CalendarStore } from '../src/store.js';

const cals = [{ i: 0, entity: 'calendar.a', name: 'A' }, { i: 1, entity: 'calendar.b', name: 'B' }];
const nov = new Date(2026, 10, 1), dec = new Date(2026, 11, 1);
const spanning = { summary: 'Across months', uid: 'x', start: { date: '2026-11-30' }, end: { date: '2026-12-02' } };

function fakeFetch(behaviour = {}) {
  const calls = [];
  const fn = async (entity, s) => {
    calls.push(`${entity}@${s.slice(0, 7)}`);
    if (behaviour.fail && behaviour.fail(entity)) throw new Error('boom');
    return entity === 'calendar.a' ? [spanning] : [];
  };
  return { fn, calls };
}

test('caches months within the TTL and refetches when forced', async () => {
  let t = 1000;
  const f = fakeFetch();
  const s = new CalendarStore(f.fn, { ttlMs: 60000, now: () => t });
  await s.ensure([nov], cals);
  await s.ensure([nov], cals);
  eq(f.calls.length, 2, 'second ensure served from cache');
  await s.ensure([nov], cals, { force: true });
  eq(f.calls.length, 4);
  t += 61000;
  await s.ensure([nov], cals);
  eq(f.calls.length, 6, 'stale after TTL');
});

test('concurrent requests for a month share one fetch', async () => {
  const f = fakeFetch();
  const s = new CalendarStore(f.fn, { ttlMs: 60000 });
  await Promise.all([s.ensure([nov], cals), s.ensure([nov], cals)]);
  eq(f.calls.length, 2);
});

test('events spanning two months are returned once', async () => {
  const s = new CalendarStore(fakeFetch().fn, { ttlMs: 60000 });
  await s.ensure([nov, dec], cals);
  eq(s.eventsIn(new Date(2026, 10, 23), new Date(2026, 11, 7)).length, 1);
});

test('a failing calendar is reported, keeps old events and stays stale', async () => {
  let failing = false;
  const f = fakeFetch({ fail: (e) => failing && e === 'calendar.a' });
  const s = new CalendarStore(f.fn, { ttlMs: 60000 });
  ok(await s.ensure([nov], cals));
  failing = true;
  ok(!(await s.ensure([nov], cals, { force: true })), 'ensure reports failure');
  eq(s.errorsFor([nov]), ['A']);
  eq(s.eventsIn(nov, dec).length, 1, 'previous events kept');
  const before = f.calls.length;
  failing = false;
  ok(await s.ensure([nov], cals), 'retried because the month stayed stale');
  ok(f.calls.length > before);
  eq(s.errorsFor([nov]), []);
});

test('invalidateAll and prune', async () => {
  const f = fakeFetch();
  const s = new CalendarStore(f.fn, { ttlMs: 60000 });
  await s.ensure([nov], cals);
  s.invalidateAll();
  await s.ensure([nov], cals);
  eq(f.calls.length, 4);
  await s.ensure([new Date(2027, 6, 1)], cals);
  s.prune(nov, 2);
  eq(s.eventsIn(new Date(2027, 6, 1), new Date(2027, 7, 1)).length, 0);
  eq(s.eventsIn(nov, dec).length, 1);
});
