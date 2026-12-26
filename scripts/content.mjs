import { mkdir, readFile, readdir, rm, writeFile, copyFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { collect } from './collect.mjs';
import { bodyOf, checkPage, entryId, nameProblems, outputFile, readingOrder, rewriteLinks, titleOf } from './contract.mjs';
import { checkList, repositoryName } from './sources.mjs';

const stampTime = (now) => `${now.toISOString().slice(0, 16).replace('T', ' ')} UTC`;

async function read(file) {
  try {
    return await readFile(file, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') {
      return null;
    }
    throw error;
  }
}

export async function run({ root = '.', now = new Date() } = {}) {
  const list = JSON.parse(await readFile(path.join(root, 'sources.json'), 'utf8')).sources;
  const problems = checkList(list);
  if (problems.length > 0) {
    return { problems };
  }
  const planned = [];
  for (const source of list) {
    const name = repositoryName(source.repo);
    const where = `${source.repo}/${source.folder}`;
    const folder = path.join(root, '.sources', name, source.folder);
    const { files: all, problems: found } = await collect(folder);
    problems.push(...found.map((problem) => `${where}: ${problem}`));
    const listed = source.pages && new Set(source.pages);
    const files = listed ? all.filter((file) => listed.has(file) || !file.endsWith('.md')) : all;
    if (listed && found.length === 0) {
      problems.push(...source.pages.filter((file) => !all.includes(file)).map((file) => `${where}: the listed page ${file} does not exist`));
    }
    const pages = files.filter((file) => file.endsWith('.md'));
    if (found.length === 0 && pages.length === 0) {
      problems.push(`${where}: the folder has no pages`);
    }
    const commit = (await read(path.join(root, '.sources', `${name}.commit`)))?.trim() ?? '';
    if (!/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/.test(commit)) {
      problems.push(`${where}: no commit was recorded for the checkout`);
    }
    const tree = await read(path.join(root, '.sources', `${name}.files`));
    if (tree === null) {
      problems.push(`${where}: no file list was recorded for the checkout`);
    }
    const repository = {
      folder: source.folder,
      files: new Set((tree ?? '').split('\n')),
      url: `https://github.com/${source.repo}/blob/${commit}`,
    };
    const known = new Set(files);
    const loaded = [];
    for (const file of files) {
      problems.push(...nameProblems(file).map((problem) => `${source.repo}/${source.folder}/${problem}`));
      if (file.endsWith('.md')) {
        const text = await readFile(path.join(folder, file), 'utf8');
        problems.push(...checkPage(text, file, known, repository).map((problem) => `${source.repo}/${source.folder}/${problem}`));
        loaded.push({ file, text });
      }
    }
    planned.push({ source, folder, files, loaded, commit, repository });
  }
  if (problems.length > 0) {
    return { problems };
  }

  const docs = path.join(root, 'src', 'content', 'docs');
  for (const entry of await readdir(docs, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      await rm(path.join(docs, entry.name), { recursive: true, force: true });
    }
  }
  const stamps = {};
  for (const { source, folder, files, loaded, commit, repository } of planned) {
    const known = new Set(files);
    const order = new Map();
    for (const { file, text } of loaded.filter((page) => path.posix.basename(page.file) === 'README.md')) {
      const listed = readingOrder(text, file, known);
      if (listed.length > 0) {
        order.set(file, 0);
        listed.forEach((page, index) => order.has(page) || order.set(page, index + 1));
      }
    }
    for (const { file, text } of loaded) {
      const place = order.has(file) ? `sidebar:\n  order: ${order.get(file)}\n` : '';
      const target = path.join(docs, source.mount, outputFile(file));
      await mkdir(path.dirname(target), { recursive: true });
      const body = rewriteLinks(bodyOf(text), file, source.mount, known, repository);
      await writeFile(target, `---\ntitle: ${JSON.stringify(titleOf(text))}\n${place}---\n\n${body}`);
      stamps[entryId(source.mount, file)] = { repo: source.repo, commit, time: stampTime(now) };
    }
    for (const file of files.filter((candidate) => !candidate.endsWith('.md'))) {
      const target = path.join(docs, source.mount, file);
      await mkdir(path.dirname(target), { recursive: true });
      await copyFile(path.join(folder, file), target);
    }
  }
  await mkdir(path.join(root, 'src', 'generated'), { recursive: true });
  await writeFile(path.join(root, 'src', 'generated', 'stamps.json'), `${JSON.stringify(stamps, null, 2)}\n`);
  return { problems: [], pages: Object.keys(stamps).length };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { problems, pages } = await run();
  if (problems.length > 0) {
    console.error(problems.join('\n'));
    process.exit(1);
  }
  console.log(`content: ${pages} pulled pages`);
}
