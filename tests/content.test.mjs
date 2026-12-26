import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile, access } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { run } from '../scripts/content.mjs';
import { missing } from '../scripts/verify.mjs';

const commit = 'a'.repeat(40);
const now = new Date('2026-12-21T09:05:30Z');
let root;

const exists = (file) => access(file).then(() => true, () => false);
const put = async (file, text) => {
  await mkdir(path.dirname(path.join(root, file)), { recursive: true });
  await writeFile(path.join(root, file), text);
};
const configure = (sources) => put('sources.json', JSON.stringify({ sources }));
const core = { repo: 'magntre/core', folder: 'docs/operations', mount: 'core/operations', product: 'Core', label: 'Operations' };

beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), 'site-'));
  await put('src/content/docs/index.md', '---\ntitle: Home\n---\n');
  await put('.sources/core.commit', `${commit}\n`);
  await put('.sources/core.files', 'docs\ndocs/spec\ndocs/spec/api.md\ndocs/operations/README.md\n');
  await configure([core]);
});

afterEach(() => rm(root, { recursive: true, force: true }));

test('pages are copied under the mount with a title, rewritten links and a stamp', async () => {
  await put('.sources/core/docs/operations/README.md', '# Operations\n\nSee [setup](postgres-setup.md).\n');
  await put('.sources/core/docs/operations/postgres-setup.md', '# Postgres setup\n\nBack to [the index](README.md#top).\n');
  await put('.sources/core/docs/operations/other.txt', 'ignored');

  const result = await run({ root, now });

  assert.deepEqual(result, { problems: [], pages: 2 });
  assert.equal(
    await readFile(path.join(root, 'src/content/docs/core/operations/postgres-setup.md'), 'utf8'),
    '---\ntitle: "Postgres setup"\nsidebar:\n  order: 1\n---\n\nBack to [the index](/core/operations/#top).\n',
  );
  assert.match(await readFile(path.join(root, 'src/content/docs/core/operations/index.md'), 'utf8'), /\[setup\]\(\/core\/operations\/postgres-setup\/\)/);
  assert.equal(await exists(path.join(root, 'src/content/docs/core/operations/other.txt')), false);
  const stamps = JSON.parse(await readFile(path.join(root, 'src/generated/stamps.json'), 'utf8'));
  assert.deepEqual(stamps['core/operations/postgres-setup'], { repo: 'magntre/core', commit, time: '2026-12-21 09:05 UTC' });
  assert.deepEqual(Object.keys(stamps).sort(), ['core/operations', 'core/operations/postgres-setup']);
});

test('a link to another file of the repository leads to it at the built commit', async () => {
  await put('.sources/core/docs/operations/README.md', '# Operations\n\n[api](../spec/api.md#mint) [all](../spec/)\n');

  assert.deepEqual((await run({ root, now })).problems, []);
  assert.equal(
    await readFile(path.join(root, 'src/content/docs/core/operations/index.md'), 'utf8'),
    `---\ntitle: "Operations"\n---\n\n[api](https://github.com/magntre/core/blob/${commit}/docs/spec/api.md#mint) [all](https://github.com/magntre/core/blob/${commit}/docs/spec)\n`,
  );
});

test('a source with a page list publishes those pages and links the others to the repository', async () => {
  await put('.sources/core/docs/operations/README.md', '# Operations\n\n[ready](ready.md) [draft](draft.md#part)\n');
  await put('.sources/core/docs/operations/ready.md', '# Ready\n');
  await put('.sources/core/docs/operations/draft.md', 'no title, and nobody reads it here\n');
  await put('.sources/core.files', 'docs/operations/draft.md\n');
  await configure([{ ...core, pages: ['README.md', 'ready.md'] }]);

  assert.deepEqual(await run({ root, now }), { problems: [], pages: 2 });
  assert.match(
    await readFile(path.join(root, 'src/content/docs/core/operations/index.md'), 'utf8'),
    new RegExp(`\\[ready\\]\\(/core/operations/ready/\\) \\[draft\\]\\(https://github.com/magntre/core/blob/${commit}/docs/operations/draft.md#part\\)`),
  );
  assert.equal(await exists(path.join(root, 'src/content/docs/core/operations/draft.md')), false);
});

test('a listed page that the folder does not have fails the run', async () => {
  await put('.sources/core/docs/operations/README.md', '# Operations\n');
  await configure([{ ...core, pages: ['README.md', 'gone.md'] }]);

  assert.deepEqual((await run({ root, now })).problems, ['magntre/core/docs/operations: the listed page gone.md does not exist']);
});

test('a link to a file that the repository does not have fails the run', async () => {
  await put('.sources/core/docs/operations/README.md', '# Operations\n\n[x](../spec/gone.md) [y](missing.md) [z](../../../x.md)\n');

  assert.equal((await run({ root, now })).problems.length, 3);
});

test('a source whose commits are SHA-256 is accepted', async () => {
  await put('.sources/core.commit', `${'b'.repeat(64)}\n`);
  await put('.sources/core/docs/operations/README.md', '# Operations\n');

  assert.deepEqual(await run({ root, now }), { problems: [], pages: 1 });
});

test('pages take the order in which their folder page links to them', async () => {
  await put('.sources/core/docs/operations/README.md', '# Operations\n\n[c](setup.md) then [a](backup.md#now), [c again](setup.md)\n');
  for (const name of ['backup', 'setup', 'unlisted']) {
    await put(`.sources/core/docs/operations/${name}.md`, `# ${name}\n`);
  }

  assert.deepEqual((await run({ root, now })).problems, []);
  const order = async (name) =>
    (await readFile(path.join(root, `src/content/docs/core/operations/${name}.md`), 'utf8')).match(/order: (\d+)/)?.[1];
  assert.deepEqual(await Promise.all(['index', 'setup', 'backup', 'unlisted'].map(order)), ['0', '1', '2', undefined]);
});

test('images are copied beside the pages', async () => {
  await put('.sources/core/docs/operations/README.md', '# Operations\n\n![shot](shot.png)\n');
  await put('.sources/core/docs/operations/shot.png', 'png');

  assert.deepEqual((await run({ root, now })).problems, []);
  assert.equal(await readFile(path.join(root, 'src/content/docs/core/operations/shot.png'), 'utf8'), 'png');
});

test('a symbolic link fails the run and nothing is written', async () => {
  await put('.sources/core/docs/operations/README.md', '# Operations\n');
  await put('.sources/core/secret.md', '# Secret\n');
  await symlink('../../secret.md', path.join(root, '.sources/core/docs/operations/leak.md'));

  const { problems } = await run({ root, now });

  assert.equal(problems.length, 1);
  assert.match(problems[0], /leak\.md: symbolic links are not allowed/);
  assert.deepEqual((await readdir(path.join(root, 'src/content/docs'))).sort(), ['index.md']);
  assert.equal(await exists(path.join(root, 'src/generated/stamps.json')), false);
});

test('a symbolic link to a folder fails the run', async () => {
  await put('.sources/core/docs/operations/README.md', '# Operations\n');
  await put('.sources/core/outside/x.md', '# X\n');
  await symlink('../../outside', path.join(root, '.sources/core/docs/operations/folder'));

  assert.match((await run({ root, now })).problems[0], /folder: symbolic links/);
});

test('a missing folder, an empty folder and a missing commit each fail the run', async () => {
  assert.match((await run({ root, now })).problems[0], /the folder does not exist/);

  await mkdir(path.join(root, '.sources/core/docs/operations'), { recursive: true });
  assert.match((await run({ root, now })).problems.join('\n'), /the folder has no pages/);

  await put('.sources/core/docs/operations/README.md', '# Operations\n');
  await rm(path.join(root, '.sources/core.commit'));
  assert.match((await run({ root, now })).problems.join('\n'), /no commit was recorded/);
});

test('problems from every page and source are reported together', async () => {
  await configure([core, { repo: 'magntre/ui', folder: 'docs/operations', mount: 'ui/operations', product: 'UI', label: 'Operations' }]);
  await put('.sources/ui.commit', `${commit}\n`);
  await put('.sources/ui.files', '');
  await put('.sources/core/docs/operations/README.md', 'no title\n');
  await put('.sources/core/docs/operations/Bad_Name.md', '# T\n');
  await put('.sources/ui/docs/operations/README.md', '# T\n\n<script></script>\n');

  const { problems } = await run({ root, now });

  assert.equal(problems.length, 3);
});

test('pages pulled earlier are removed, and the pages of this repository stay', async () => {
  await put('src/content/docs/old/operations/page.md', '# Old\n');
  await put('.sources/core/docs/operations/README.md', '# Operations\n');

  await run({ root, now });

  assert.equal(await exists(path.join(root, 'src/content/docs/old')), false);
  assert.equal(await exists(path.join(root, 'src/content/docs/index.md')), true);
});

test('with no sources nothing is pulled and the stamp file is empty', async () => {
  await configure([]);

  assert.deepEqual(await run({ root, now }), { problems: [], pages: 0 });
  assert.equal(await readFile(path.join(root, 'src/generated/stamps.json'), 'utf8'), '{}\n');
});

test('a promised URL that the build did not produce is reported', async () => {
  await put('promised-urls.txt', '/core/operations/postgres-setup/\n/core/operations/missing/\n/Bad/\nno-slash\n');
  await put('dist/core/operations/postgres-setup/index.html', '<html></html>');

  assert.deepEqual(await missing(root), ['/core/operations/missing/', '/Bad/', 'no-slash']);
});

test('an empty promise list promises nothing', async () => {
  await put('promised-urls.txt', '');

  assert.deepEqual(await missing(root), []);
});
