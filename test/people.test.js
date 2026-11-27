import { test, eq, throws } from './lib.js';
import { peopleMatcher } from '../src/people.js';
import { normalizeConfig, PERSON_PALETTE } from '../src/config.js';

const cfg = normalizeConfig({
  calendars: ['calendar.a'],
  people: [{ name: 'Leo', avatar: 'boy' }, { name: 'Maya', match: ['Maya', 'Mimi'] }],
});
const who = peopleMatcher(cfg.people);

test('names in titles, possessives and any case', () => {
  eq(who("Leo's Soccer"), [0]);
  eq(who('Well visit - MAYA'), [1]);
  eq(who('Maya + Leo swim'), [0, 1]);
  eq(who('Mimi nap time'), [1]);
  eq(who('Dentist'), []);
  eq(who(''), []);
});

test('whole words only', () => {
  eq(who('Mayata birthday'), []);
  eq(who('Leoxyz'), []);
  eq(who('(Leo)'), [0]);
});

test('people config: defaults and validation', () => {
  eq(cfg.people[0].bg, PERSON_PALETTE[0].bg);
  eq(cfg.people[1].avatar, null);
  eq(normalizeConfig({ calendars: ['calendar.a'] }).people, []);
  throws(() => normalizeConfig({ calendars: ['calendar.a'], people: [{}] }), /name is required/);
  throws(() => normalizeConfig({ calendars: ['calendar.a'], people: [{ name: 'X', ink: 'blue' }] }), /colors/);
  throws(() => normalizeConfig({ calendars: ['calendar.a'], people: [{ name: 'X', match: [] }] }), /match/);
});

test('people.calendar maps to a configured calendar index', () => {
  const c = normalizeConfig({ calendars: ['calendar.parents', 'calendar.kids'], people: [{ name: 'V', calendar: 'calendar.kids' }, { name: 'A' }] });
  eq([c.people[0].ci, c.people[1].ci], [1, null]);
  throws(() => normalizeConfig({ calendars: ['calendar.a'], people: [{ name: 'V', calendar: 'calendar.nope' }] }), /configured calendars/);
});

import { setPeopleInTitle } from '../src/people.js';
const P = cfg.people; // Leo (0), Maya (1, also "Mimi")
const set = (t, sel) => setPeopleInTitle(t, P, sel);

test('who chips: adding names builds the usual prefix', () => {
  eq(set('', [0]), "Leo's ");
  eq(set('swim', [0]), "Leo's swim");
  eq(set("Leo's swim", [0, 1]), "Leo & Maya's swim");
  eq(set('dentist', [1, 0]), "Leo & Maya's dentist");
});

test('who chips: removing names', () => {
  eq(set("Leo & Maya's swim", [1]), "Maya's swim");
  eq(set("Leo's swim", []), 'swim');
  eq(set('Swim with Maya', []), 'Swim');
  eq(set('Maya: music class', []), 'music class');
});

test('who chips: names already in the title are kept, not doubled', () => {
  eq(set('Swim with Maya', [0, 1]), "Leo's Swim with Maya");
  eq(set("Mimi's nap", [1]), "Maya's nap");
  eq(set('Dentist', []), 'Dentist');
  eq(who(set('Team lunch', [0, 1])), [0, 1]);
});
