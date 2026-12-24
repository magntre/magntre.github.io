import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bodyOf, checkPage, entryId, nameProblems, outputFile, pageUrl, rewriteLinks, titleOf } from '../scripts/contract.mjs';

const files = new Set(['README.md', 'postgres-setup.md', 'tls/certificates.md', 'tls/shot.png']);
const problemsOf = (text, page = 'postgres-setup.md') => checkPage(text, page, files);

test('a plain page passes', () => {
  assert.deepEqual(problemsOf('# Postgres setup\n\nSee [the index](README.md) and [tls](tls/certificates.md#keys).\n'), []);
});

test('the first line must be a title', () => {
  assert.equal(problemsOf('Intro\n\n# Title\n').length, 1);
  assert.equal(problemsOf('```sh\n# create the role\n```\n# Title\n').length, 1);
  assert.equal(problemsOf('Title\n=====\n').length, 1);
  assert.equal(problemsOf('#Title\n').length, 1);
});

test('front matter is refused', () => {
  assert.match(problemsOf('---\ntitle: x\n---\n# Title\n')[0], /front matter/);
});

test('raw HTML is refused outside code, and autolinks and code are fine', () => {
  assert.equal(problemsOf('# T\n\n<script>alert(1)</script>\n').length, 1);
  assert.equal(problemsOf('# T\n\nline<br>break\n').length, 1);
  assert.equal(problemsOf('# T\n\n<!-- hidden -->\n').length, 1);
  assert.deepEqual(problemsOf('# T\n\n<https://example.com/a>, `<b>` and a < b\n\n```html\n<script></script>\n```\n'), []);
});

test('links must lead to a page or image in the same folder', () => {
  assert.equal(problemsOf('# T\n\n[x](missing.md)\n').length, 1);
  assert.equal(problemsOf('# T\n\n[x](../domain/README.md)\n').length, 1);
  assert.equal(problemsOf('# T\n\n[x](/core/operations/)\n').length, 1);
  assert.equal(problemsOf('# T\n\n[x](javascript:alert(1))\n').length, 1);
  assert.equal(problemsOf('# T\n\n[x](http://example.com)\n').length, 1);
  assert.equal(problemsOf('# T\n\n![x](README.md)\n').length, 1);
  assert.equal(problemsOf('# T\n\n[x](tls/shot.png)\n').length, 1);
  assert.equal(problemsOf('# T\n\n[x]: missing.md\n').length, 1);
  assert.deepEqual(problemsOf('# T\n\n![x](tls/shot.png) [y](https://example.com) [z](mailto:a@example.com) [w](#top)\n\n[ref]: README.md\n'), []);
});

test('a link may lead to another file of the repository, and an image may not', () => {
  const repository = { folder: 'docs/operations', files: new Set(['docs/spec/api.md', 'docs/spec/shot.png', 'docs/operations/example.json']) };
  const problems = (text) => checkPage(text, 'README.md', files, repository);
  assert.deepEqual(problems('# T\n\n[x](../spec/api.md) [y](example.json)\n\n[ref]: ../spec/api.md\n'), []);
  assert.equal(problems('# T\n\n![x](../spec/shot.png)\n').length, 1);
  assert.equal(problems('# T\n\n[ref]: ../spec/shot.png\n').length, 1);
  assert.equal(problems('# T\n\n[x](../spec/gone.md)\n').length, 1);
});

test('links inside code are not checked', () => {
  assert.deepEqual(problemsOf('# T\n\n`[x](missing.md)`\n\n```\n[x](missing.md)\n```\n'), []);
});

test('an email address or a home directory is refused, examples are not', () => {
  assert.equal(problemsOf('# T\n\nmail someone@company.io\n').length, 1);
  assert.equal(problemsOf('# T\n\n/Users/someone/work\n').length, 1);
  assert.deepEqual(problemsOf('# T\n\nuser@db.example.com, noreply@company.io and postgres://role@host/db\n'), []);
});

test('names must be lowercase words, with README the one exception', () => {
  assert.deepEqual(nameProblems('README.md'), []);
  assert.deepEqual(nameProblems('tls/certificates.md'), []);
  assert.deepEqual(nameProblems('tls/shot-1.png'), []);
  assert.equal(nameProblems('Postgres_Setup.md').length, 1);
  assert.equal(nameProblems('Tls/page.md').length, 1);
  assert.equal(nameProblems('readme.MD').length, 1);
});

test('a page link becomes the site URL and nothing else is rewritten', () => {
  const text = '# T\n\n[a](postgres-setup.md#keys) [b](README.md) [c](tls/certificates.md) ![d](tls/shot.png) [e](https://example.com/x.md)\n\n[ref]: tls/certificates.md\n\n`[f](postgres-setup.md)`\n';
  assert.equal(
    rewriteLinks(text, 'README.md', 'core/operations', files),
    '# T\n\n[a](/core/operations/postgres-setup/#keys) [b](/core/operations/) [c](/core/operations/tls/certificates/) ![d](tls/shot.png) [e](https://example.com/x.md)\n\n[ref]: /core/operations/tls/certificates/\n\n`[f](postgres-setup.md)`\n',
  );
});

test('links resolve from the folder of the page that holds them', () => {
  assert.equal(
    rewriteLinks('# T\n\n[a](../postgres-setup.md)\n', 'tls/certificates.md', 'core/operations', files),
    '# T\n\n[a](/core/operations/postgres-setup/)\n',
  );
});

test('urls, entry ids and output files', () => {
  assert.equal(pageUrl('core/operations', 'postgres-setup.md'), '/core/operations/postgres-setup/');
  assert.equal(pageUrl('core/operations', 'README.md'), '/core/operations/');
  assert.equal(entryId('core/operations', 'tls/README.md'), 'core/operations/tls');
  assert.equal(outputFile('README.md'), 'index.md');
  assert.equal(outputFile('tls/README.md'), 'tls/index.md');
  assert.equal(outputFile('postgres-setup.md'), 'postgres-setup.md');
});

test('title and body', () => {
  assert.equal(titleOf('# The title \n\nBody\n'), 'The title');
  assert.equal(bodyOf('# The title\n\nBody\n'), 'Body\n');
});
