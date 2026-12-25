import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkList, fetchPlan } from '../scripts/sources.mjs';

const entry = { repo: 'magntre/core', folder: 'docs/operations', mount: 'core/operations', product: 'Core', label: 'Operations' };

test('a valid entry passes', () => {
  assert.deepEqual(checkList([entry]), []);
});

test('the repository must be in the organisation and a plain name', () => {
  for (const repo of ['other/core', 'magntre/core;rm', 'magntre/', 'Magntre', 'magntre/a b', 'https://github.com/magntre/core']) {
    assert.equal(checkList([{ ...entry, repo }]).length, 1, repo);
  }
});

test('the folder must be relative and stay inside the repository', () => {
  for (const folder of ['/docs', '../docs', 'docs/../x', 'docs//x', '', './docs', 'docs/ x']) {
    assert.equal(checkList([{ ...entry, folder }]).length, 1, folder);
  }
});

test('the mount must be lowercase words and not reserved', () => {
  for (const mount of ['', 'Core', '/core', 'core/', 'core//x', '_astro', 'pagefind/x', '404']) {
    assert.ok(checkList([{ ...entry, mount }]).length >= 1, mount);
  }
});

test('mounts must not be equal or nested', () => {
  const other = { ...entry, repo: 'magntre/ui' };
  assert.equal(checkList([entry, { ...other, mount: 'core/operations' }]).length, 1);
  assert.equal(checkList([entry, { ...other, mount: 'core' }]).length, 1);
  assert.equal(checkList([entry, { ...other, mount: 'core/operations/x' }]).length, 1);
  assert.deepEqual(checkList([entry, { ...other, mount: 'ui/operations' }]), []);
});

test('the product and label must not be empty and the list must be a list', () => {
  assert.equal(checkList([{ ...entry, product: ' ' }]).length, 1);
  assert.equal(checkList([{ ...entry, label: ' ' }]).length, 1);
  assert.equal(checkList({}).length, 1);
});

test('the fetch plan has one tab-separated line per source', () => {
  assert.equal(fetchPlan([entry]), 'magntre/core\tdocs/operations\tcore\n');
});

test('the fetch plan for no sources is empty', () => {
  assert.equal(fetchPlan([]), '');
});

test('the sources.json in this repository is valid', () => {
  assert.deepEqual(checkList(JSON.parse(readFileSync('sources.json', 'utf8')).sources), []);
});

test('redirects.json maps site paths to site paths', () => {
  for (const [from, to] of Object.entries(JSON.parse(readFileSync('redirects.json', 'utf8')))) {
    assert.match(from, /^\/.+\/$/);
    assert.match(to, /^\/.+\/$/);
  }
});
