import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const directory = '.github/workflows';
const workflows = readdirSync(directory)
  .filter((name) => name.endsWith('.yml'))
  .map((name) => ({ name, text: readFileSync(`${directory}/${name}`, 'utf8') }));

test('there is at least one workflow', () => {
  assert.notEqual(workflows.length, 0);
});

test('every action is pinned to a full commit sha', () => {
  for (const { name, text } of workflows) {
    for (const [, reference] of text.matchAll(/^\s*-?\s*uses:\s*(\S+)/gm)) {
      assert.match(reference, /@[0-9a-f]{40}$/, `${name}: ${reference}`);
    }
  }
});

test('every checkout drops its credentials', () => {
  for (const { name, text } of workflows) {
    const checkouts = [...text.matchAll(/uses:\s*actions\/checkout@/g)].length;
    const dropped = [...text.matchAll(/persist-credentials:\s*false/g)].length;
    assert.equal(dropped, checkouts, name);
  }
});

test('no workflow runs untrusted pull request code with secrets', () => {
  for (const { name, text } of workflows) {
    assert.doesNotMatch(text, /pull_request_target/, name);
  }
});

test('write permissions exist only on the deploy job', () => {
  for (const { name, text } of workflows) {
    const [head, ...jobs] = text.split(/^  deploy:\s*$/m);
    assert.doesNotMatch(head, /:\s*write\b/, `${name}: outside the deploy job`);
    assert.ok(jobs.length <= 1, name);
  }
});
