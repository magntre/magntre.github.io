import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isApproved, unapproved, approved } from '../scripts/licences.mjs';

test('a single approved identifier passes and another fails', () => {
  assert.equal(isApproved('MIT'), true);
  assert.equal(isApproved('GPL-3.0-only'), false);
});

test('OR needs one approved side and AND needs every side', () => {
  assert.equal(isApproved('(MIT OR GPL-3.0-only)'), true);
  assert.equal(isApproved('GPL-2.0-only OR GPL-3.0-only'), false);
  assert.equal(isApproved('MIT AND Apache-2.0'), true);
  assert.equal(isApproved('Apache-2.0 AND LGPL-3.0-or-later'), true);
  assert.equal(isApproved('MIT AND GPL-3.0-only'), false);
});

test('a missing licence is not approved', () => {
  assert.equal(isApproved(''), false);
});

test('every package in the lockfile has an approved licence', () => {
  assert.deepEqual(unapproved('package-lock.json'), []);
});

test('the approved list is the one in docs/dependencies.md', () => {
  const page = readFileSync('docs/dependencies.md', 'utf8');
  for (const identifier of approved) {
    assert.ok(page.includes(`\`${identifier}\``), identifier);
  }
});
