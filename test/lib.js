// Thin wrappers over Node's built-in test runner, so the tests read the same
// as before: test(), eq(), ok(), throws(). Run with `npm test`.
import nodeTest from 'node:test';
import assert from 'node:assert/strict';

export const test = nodeTest;
export const eq = (actual, expected, msg) => assert.deepStrictEqual(actual, expected, msg);
export const ok = (cond, msg) => assert.ok(cond, msg);
export const throws = (fn, pattern) => assert.throws(fn, pattern);
