import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { checkList, fetchPlan } from './sources.mjs';

export async function run(root = '.') {
  const list = JSON.parse(await readFile(`${root}/sources.json`, 'utf8')).sources;
  const problems = checkList(list);
  if (problems.length === 0) {
    await mkdir(`${root}/.sources`, { recursive: true });
    await writeFile(`${root}/.sources/plan.tsv`, `${fetchPlan(list)}\n`);
  }
  return problems;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const problems = await run();
  if (problems.length > 0) {
    console.error(problems.join('\n'));
    process.exit(1);
  }
}
