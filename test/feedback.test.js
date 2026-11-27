import { test } from 'node:test';
import assert from 'node:assert/strict';
import { feedbackItem, parseFeedback } from '../src/feedback.js';
import { normalizeConfig } from '../src/config.js';

const ctx = { screen: 'week view, Nov 23 – 29, 2026', version: '2.15.0', display: '1280×800', now: new Date(2026, 10, 27, 16, 5) };

test('feedback: item title and notes with the screen it came from', () => {
  const r = feedbackItem({ kind: 'problem', from: 'Priya', text: '  Swim class shows on Tuesday\nIt moved to Wednesday last week.  ' }, ctx);
  assert.equal(r.item, 'Problem: Swim class shows on Tuesday');
  assert.equal(r.description, 'Swim class shows on Tuesday\nIt moved to Wednesday last week.\n\n---\nKind: Problem\nFrom: Priya\n'
    + 'Screen: week view, Nov 23 – 29, 2026\nVersion: 2.15.0\nDisplay: 1280×800\nSent: 2026-11-27 16:05');
  assert.equal(feedbackItem({ kind: 'idea', text: 'Show who is home' }, ctx).item, 'Idea: Show who is home');
  assert.ok(!feedbackItem({ kind: 'idea', text: 'Show more' }, ctx).description.includes('From:'), 'no From line when nobody picked');
});

test('feedback: long first lines are shortened on a word', () => {
  const r = feedbackItem({ kind: 'idea', text: 'It would be really nice if the morning screen could also show the school lunch menu for today' }, ctx);
  assert.equal(r.item, 'Idea: It would be really nice if the morning screen could also show the…');
  assert.ok(r.item.length <= 77);
});

test('feedback: needs a kind and some text', () => {
  assert.ok(feedbackItem({ kind: 'idea', text: '  ' }, ctx).error);
  assert.ok(feedbackItem({ kind: 'idea', text: 'ok' }, ctx).error);
  assert.ok(feedbackItem({ kind: 'nope', text: 'Something broke' }, ctx).error);
  assert.ok(feedbackItem({ kind: 'problem', text: 'x'.repeat(2001) }, ctx).error);
});

test('feedback: parse the notes back', () => {
  const r = feedbackItem({ kind: 'problem', from: 'Sam', text: 'Line one\n\nLine two' }, ctx);
  const p = parseFeedback(r.description);
  assert.equal(p.kind, 'problem');
  assert.equal(p.from, 'Sam');
  assert.equal(p.text, 'Line one\n\nLine two');
  assert.equal(p.meta.version, '2.15.0');
  assert.deepEqual(parseFeedback('just text'), { kind: null, from: null, text: 'just text', meta: {} });
});

test('feedback: config', () => {
  const base = { calendars: ['calendar.a'] };
  assert.equal(normalizeConfig(base).feedback, null);
  assert.equal(normalizeConfig({ ...base, feedback: false }).feedback, null);
  assert.deepEqual(normalizeConfig({ ...base, feedback: { todo: 'todo.fb', from: [' Sam ', 'Priya'] } }).feedback, { todo: 'todo.fb', from: ['Sam', 'Priya'] });
  assert.deepEqual(normalizeConfig({ ...base, feedback: { todo: 'todo.fb' } }).feedback, { todo: 'todo.fb', from: [] });
  assert.throws(() => normalizeConfig({ ...base, feedback: { todo: 'calendar.x' } }), /feedback.todo/);
  assert.throws(() => normalizeConfig({ ...base, feedback: { todo: 'todo.fb', from: 'Sam' } }), /feedback.from/);
});
