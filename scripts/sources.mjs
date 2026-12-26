const repository = /^magntre\/[A-Za-z0-9][A-Za-z0-9._-]*$/;
const folder = /^[A-Za-z0-9._-]+(?:\/[A-Za-z0-9._-]+)*$/;
const mount = /^[a-z0-9][a-z0-9-]*(?:\/[a-z0-9][a-z0-9-]*)*$/;
const reserved = new Set(['_astro', 'pagefind', '404']);
const page = /^(?:[a-z0-9][a-z0-9-]*\/)*(?:README|[a-z0-9][a-z0-9-]*)\.md$/;

export const repositoryName = (repo) => repo.split('/')[1];

export function checkList(list) {
  if (!Array.isArray(list)) {
    return ['sources.json: "sources" must be a list'];
  }
  const problems = [];
  list.forEach((source, index) => {
    const at = `sources.json entry ${index + 1}`;
    if (typeof source?.repo !== 'string' || !repository.test(source.repo)) {
      problems.push(`${at}: repo must be magntre/<name>`);
    }
    if (typeof source?.folder !== 'string' || !folder.test(source.folder) || source.folder.split('/').some((part) => part === '.' || part === '..')) {
      problems.push(`${at}: folder must be a relative path without . or ..`);
    }
    if (typeof source?.mount !== 'string' || !mount.test(source.mount)) {
      problems.push(`${at}: mount must be lowercase words joined by - and /`);
    } else if (reserved.has(source.mount.split('/')[0])) {
      problems.push(`${at}: mount ${source.mount} starts with a reserved name`);
    }
    if (typeof source?.product !== 'string' || source.product.trim() === '') {
      problems.push(`${at}: product must not be empty`);
    }
    if (typeof source?.label !== 'string' || source.label.trim() === '') {
      problems.push(`${at}: label must not be empty`);
    }
    const { pages } = source ?? {};
    if (pages !== undefined && !(Array.isArray(pages) && pages.length > 0 && pages.every((file) => typeof file === 'string' && page.test(file)))) {
      problems.push(`${at}: pages must be a list of page files, such as README.md`);
    }
  });
  const mounts = list.map((source) => source?.mount).filter((value) => typeof value === 'string');
  mounts.forEach((one, index) => {
    mounts.forEach((other, otherIndex) => {
      if (index < otherIndex && (one === other || one.startsWith(`${other}/`) || other.startsWith(`${one}/`))) {
        problems.push(`sources.json: mounts ${one} and ${other} overlap`);
      }
    });
  });
  return problems;
}

export function fetchPlan(list) {
  return list.map((source) => `${[source.repo, source.folder, repositoryName(source.repo)].join('\t')}\n`).join('');
}
