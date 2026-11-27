import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isAvatarUrl, AVATAR_NAMES } from '../src/avatars.js';

test('avatars: built-in drawings and image URLs', () => {
  assert.deepEqual(AVATAR_NAMES, ['man', 'woman', 'boy', 'girl', 'grabs']);
  for (const u of ['/local/kids/leo.png', 'https://example.com/a.jpg', 'data:image/svg+xml;base64,AA==']) assert.ok(isAvatarUrl(u), u);
  for (const u of ['boy', '', null, undefined, 'javascript:alert(1)', 'local/x.png']) assert.ok(!isAvatarUrl(u), String(u));
});
