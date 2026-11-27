import { test, eq, ok } from './lib.js';
import {
  parseRepeat, repeatLabel, parseDescription, formatDescription, nextDue, firstDue,
  toChore, tickPatch, endsLabel, movePayload, untickPatch, choreMeta, chorePayload, choreOrder,
} from '../src/chores.js';

const D = (y, m, d) => new Date(y, m - 1, d);
const today = new Date(2026, 10, 25, 15); // Wednesday

test('repeat text round-trips', () => {
  eq(parseRepeat('daily'), [0, 1, 2, 3, 4, 5, 6]);
  eq(parseRepeat('Weekdays'), [1, 2, 3, 4, 5]);
  eq(parseRepeat('Mon, Wed, Fri'), [1, 3, 5]);
  eq(parseRepeat('every sun tue'), [0, 2]);
  eq(parseRepeat('someday'), null);
  eq(repeatLabel([1, 3, 5]), 'Mon, Wed, Fri');
  eq(repeatLabel([0, 3]), 'Wed, Sun'); // Monday-first order
  eq(repeatLabel([0, 6]), 'Weekends');
});

test('description lines: repeats, done and free notes', () => {
  const p = parseDescription('Repeats: Mon, Thu\nDone: 2026-11-24\nUse the blue bin');
  eq(p, { repeat: [1, 4], ends: null, done: '2026-11-24', notes: 'Use the blue bin' });
  eq(formatDescription(p), 'Repeats: Mon, Thu\nDone: 2026-11-24\nUse the blue bin');
  eq(formatDescription({ repeat: null, done: null, notes: '' }), null);
  eq(parseDescription(null), { repeat: null, ends: null, done: null, notes: '' });
});

test('next and first due day', () => {
  eq(nextDue([1, 4], today), D(2026, 11, 26)); // Wed -> Thu
  eq(nextDue([3], today), D(2026, 12, 2)); // Wed -> next Wed
  eq(firstDue([3], today), D(2026, 11, 25));
  eq(firstDue([1], today), D(2026, 11, 30));
});

test('states for repeating chores', () => {
  const rep = (due, done) => toChore({ uid: 'u', summary: 'Trash', status: 'needs_action', due, description: `Repeats: Mon, Thu${done ? `\nDone: ${done}` : ''}` }, today);
  eq(rep('2026-11-25').state, 'today');
  eq(rep('2026-11-23').state, 'overdue');
  eq(rep('2026-11-26').state, 'later');
  eq(rep('2026-11-26', '2026-11-25').state, 'done');
  eq(rep(undefined).state, 'today');
});

test('states for one-time chores', () => {
  const one = (status, due, desc) => toChore({ uid: 'u', summary: 'Fix gate', status, due, description: desc }, today).state;
  eq(one('needs_action', undefined), 'today');
  eq(one('needs_action', '2026-11-20'), 'overdue');
  eq(one('needs_action', '2026-11-28'), 'later');
  eq(one('completed', undefined, 'Done: 2026-11-25'), 'done');
  eq(one('completed', undefined, 'Done: 2026-11-20'), 'hidden');
  eq(one('completed', undefined, null), 'hidden');
});

test('tick and untick a repeating chore', () => {
  const c = toChore({ uid: 'u', summary: 'Trash', status: 'needs_action', due: '2026-11-25', description: 'Repeats: Mon, Wed\nBlue bin' }, today);
  eq(tickPatch(c, today), { due_date: '2026-11-30', description: 'Repeats: Mon, Wed\nDone: 2026-11-25\nBlue bin' });
  const ticked = toChore({ uid: 'u', summary: 'Trash', status: 'needs_action', due: '2026-11-30', description: 'Repeats: Mon, Wed\nDone: 2026-11-25\nBlue bin' }, today);
  eq(ticked.state, 'done');
  eq(untickPatch(ticked, today), { due_date: '2026-11-25', description: 'Repeats: Mon, Wed\nBlue bin' });
});

test('tick and untick a one-time chore', () => {
  const c = toChore({ uid: 'u', summary: 'Gate', status: 'needs_action' }, today);
  eq(tickPatch(c, today), { status: 'completed', description: 'Done: 2026-11-25' });
  eq(untickPatch({ ...c, done: '2026-11-25' }, today), { status: 'needs_action', description: null });
});

test('meta text', () => {
  const mk = (due, desc, status = 'needs_action') => toChore({ uid: 'u', summary: 'x', status, due, description: desc }, today);
  eq(choreMeta(mk('2026-11-23', 'Repeats: Mon'), today), 'Overdue · was due Nov 23 · Mon');
  eq(choreMeta(mk('2026-11-26', 'Repeats: Thu'), today), 'Next: Tomorrow · Thu');
  eq(choreMeta(mk('2026-11-28', null), today), 'Due Saturday');
  eq(choreMeta(mk(undefined, null), today), 'Any time');
  eq(choreMeta(mk('2026-11-25', 'Repeats: daily'), today), 'Every day');
});

test('form payload', () => {
  eq(chorePayload({ title: ' Trash ', start: '2026-11-25', repeat: [1, 4], notes: '' }).data,
    { summary: 'Trash', due_date: '2026-11-26', description: 'Repeats: Mon, Thu', status: 'needs_action' });
  eq(chorePayload({ title: 'Gate', start: '2026-11-28', repeat: null, notes: 'hinge' }).data,
    { summary: 'Gate', due_date: '2026-11-28', description: 'hinge' });
  ok(/name/.test(chorePayload({ title: '', start: '2026-11-25' }).error));
  ok(/day/.test(chorePayload({ title: 'x', start: '2026-11-25', repeat: [] }).error));
});

test('ordering: overdue, today, done, later', () => {
  const s = (state, due) => ({ state, due, summary: state });
  eq([s('later', D(2026, 11, 27)), s('done'), s('today'), s('overdue', D(2026, 11, 20))].sort(choreOrder).map((c) => c.state),
    ['overdue', 'today', 'done', 'later']);
});

test('ends lines round-trip', () => {
  const on = parseDescription('Repeats: Mon\nEnds: 2026-12-31\nnote');
  eq(on.ends, { on: '2026-12-31' });
  eq(formatDescription(on), 'Repeats: Mon\nEnds: 2026-12-31\nnote');
  const n = parseDescription('Repeats: Mon\nEnds: after 10 times (3 done)\nDone: 2026-11-24');
  eq(n.ends, { times: 10, count: 3 });
  eq(formatDescription(n), 'Repeats: Mon\nEnds: after 10 times (3 done)\nDone: 2026-11-24');
  eq(parseDescription('Repeats: Mon\nEnds: after 1 time').ends, { times: 1, count: 0 });
  eq(formatDescription({ repeat: [1], ends: { times: 1, count: 0 } }), 'Repeats: Mon\nEnds: after 1 time');
  eq(formatDescription({ repeat: null, ends: { on: '2026-12-31' }, notes: 'x' }), 'x'); // one-time chores have no end
  eq(endsLabel({ on: '2026-12-31' }), 'until Dec 31');
  eq(endsLabel({ on: '2027-12-26' }, today), 'until Dec 26, 2027');
  eq(endsLabel({ times: 10, count: 3 }), '3 of 10 done');
  eq(endsLabel({ times: 5, count: 0 }), '5 times');
});

test('ticking counts towards "after N times" and finishes on the last one', () => {
  const mk = (desc, status = 'needs_action', due = '2026-11-25') => toChore({ uid: 'u', summary: 'Vitamins', status, due, description: desc }, today);
  eq(tickPatch(mk('Repeats: Mon, Wed\nEnds: after 3 times (1 done)'), today),
    { due_date: '2026-11-30', description: 'Repeats: Mon, Wed\nEnds: after 3 times (2 done)\nDone: 2026-11-25' });
  const last = mk('Repeats: Mon, Wed\nEnds: after 3 times (2 done)');
  eq(tickPatch(last, today), { status: 'completed', description: 'Repeats: Mon, Wed\nEnds: after 3 times (3 done)\nDone: 2026-11-25' });
  const fin = mk('Repeats: Mon, Wed\nEnds: after 3 times (3 done)\nDone: 2026-11-25', 'completed');
  eq(fin.state, 'done');
  eq(choreMeta(fin, today), 'Done today · all finished (3 of 3)');
  eq(untickPatch(fin, today), { status: 'needs_action', due_date: '2026-11-25', description: 'Repeats: Mon, Wed\nEnds: after 3 times (2 done)' });
  eq(mk('Repeats: Mon, Wed\nEnds: after 3 times (3 done)\nDone: 2026-11-23', 'completed').state, 'hidden');
  eq(choreMeta(mk('Repeats: Mon, Wed\nEnds: after 3 times (1 done)'), today), 'Mon, Wed · 1 of 3 done');
});

test('end date stops a chore after its last day', () => {
  const mk = (desc, due = '2026-11-25') => toChore({ uid: 'u', summary: 'Water lawn', status: 'needs_action', due, description: desc }, today);
  eq(tickPatch(mk('Repeats: Mon, Wed\nEnds: 2026-11-30'), today).due_date, '2026-11-30'); // Nov 30 is still in range
  eq(tickPatch(mk('Repeats: Mon, Wed\nEnds: 2026-11-29'), today).status, 'completed'); // next would be past the end
  eq(mk('Repeats: Mon\nEnds: 2026-11-29', '2026-11-30').state, 'hidden');
  eq(choreMeta(mk('Repeats: Mon, Wed\nEnds: 2026-12-31'), today), 'Mon, Wed · until Dec 31');
});

test('form payload with an end', () => {
  const base = { title: 'Vitamins', start: '2026-11-25', repeat: [1, 3], notes: '' };
  eq(chorePayload({ ...base, endMode: 'on', endOn: '2026-12-31' }).data.description, 'Repeats: Mon, Wed\nEnds: 2026-12-31');
  ok(/before/.test(chorePayload({ ...base, endMode: 'on', endOn: '2026-11-20' }).error));
  eq(chorePayload({ ...base, endMode: 'after', times: 10 }).data.description, 'Repeats: Mon, Wed\nEnds: after 10 times');
  eq(chorePayload({ ...base, endMode: 'after', times: 10, count: 4 }).data.description, 'Repeats: Mon, Wed\nEnds: after 10 times (4 done)');
  eq(chorePayload({ ...base, endMode: 'after', times: 4, count: 4 }).data.status, 'completed');
  ok(/how many/.test(chorePayload({ ...base, endMode: 'after', times: '' }).error));
  ok(/how many/.test(chorePayload({ ...base, endMode: 'after', times: 0 }).error));
  eq(chorePayload({ ...base, endMode: 'never', endOn: '2026-12-31' }).data.description, 'Repeats: Mon, Wed');
  eq(chorePayload({ title: 'Gate', start: '2026-11-25', repeat: null, endMode: 'after', times: 3 }).data.status, undefined);
});

test('moving a chore keeps its due date, notes and status', () => {
  const c = toChore({ uid: 'u', summary: 'Grocery shopping', status: 'needs_action', due: '2026-11-28', description: 'Repeats: Sat\nCostco' }, today);
  eq(movePayload(c), { add: { item: 'Grocery shopping', due_date: '2026-11-28', description: 'Repeats: Sat\nCostco' }, complete: false });
  const done = toChore({ uid: 'u', summary: 'Gate', status: 'completed', description: 'Done: 2026-11-25' }, today);
  eq(movePayload(done), { add: { item: 'Gate', description: 'Done: 2026-11-25' }, complete: true });
});
