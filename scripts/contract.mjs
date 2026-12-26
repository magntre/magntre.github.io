import path from 'node:path';

export const imageExtensions = ['.png', '.jpg', '.jpeg', '.gif', '.webp'];

const segment = /^[a-z0-9][a-z0-9-]*$/;
const pageFile = /^(?:README|[a-z0-9][a-z0-9-]*)\.md$/;
const imageFile = /^[a-z0-9][a-z0-9-]*\.(?:png|jpe?g|gif|webp)$/;
const exampleDomain = /(?:^|\.)(?:example\.(?:com|org|net)|example|invalid|test|localhost)$/;

export function nameProblems(file) {
  const parts = file.split('/');
  const name = parts.pop();
  const problems = parts
    .filter((part) => !segment.test(part))
    .map((part) => `${file}: folder name ${part} must be lowercase letters, digits and hyphens`);
  const accepted = name.endsWith('.md') ? pageFile.test(name) : imageFile.test(name);
  if (!accepted) {
    problems.push(`${file}: file name must be lowercase letters, digits and hyphens (README.md is allowed)`);
  }
  return problems;
}

export function mask(text) {
  const blank = (match) => match.replace(/[^\n]/g, ' ');
  return text
    .replace(/^ {0,3}(`{3,}|~{3,})[^\n]*\n[\s\S]*?(?:\n {0,3}\1[`~]*[ \t]*(?=\n|(?![\s\S]))|(?![\s\S]))/gm, blank)
    .replace(/(`+)[^`\n]+?\1/g, blank);
}

export function* linksIn(text) {
  const masked = mask(text);
  for (const match of masked.matchAll(/(!?)\[[^\]\n]*\]\(\s*([^)\s]+)(?:\s+"[^"\n]*")?\s*\)/dg)) {
    yield { target: match[2], start: match.indices[2][0], end: match.indices[2][1], image: match[1] === '!' };
  }
  for (const match of masked.matchAll(/^ {0,3}\[[^\]\n]+\]:[ \t]*(\S+)/dgm)) {
    yield { target: match[1], start: match.indices[1][0], end: match.indices[1][1], image: null };
  }
}

export function classify(target, page, files, image, repository) {
  if (target.startsWith('#')) {
    return { kind: 'fragment' };
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(target)) {
    return /^(?:https|mailto):/i.test(target)
      ? { kind: 'external' }
      : { kind: 'bad', problem: `link ${target} must be https or mailto` };
  }
  if (target.startsWith('/')) {
    return { kind: 'bad', problem: `link ${target} must be relative` };
  }
  const [location, ...rest] = target.split(/(?=[#?])/);
  const suffix = rest.join('');
  const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(page), location));
  if (resolved.startsWith('..') || !files.has(resolved)) {
    const file = repository && path.posix.join(repository.folder, path.posix.dirname(page), location).replace(/\/$/, '');
    if (image !== true && repository?.files.has(file) && !imageExtensions.includes(path.posix.extname(file).toLowerCase())) {
      return { kind: 'repository', path: file, suffix };
    }
    return { kind: 'bad', problem: `link ${target} does not lead to a page or image in the same folder or to another file of the repository` };
  }
  const isImage = !resolved.endsWith('.md');
  if (image === true && !isImage) {
    return { kind: 'bad', problem: `image ${target} is not an image file` };
  }
  if (image === false && isImage) {
    return { kind: 'bad', problem: `link ${target} must lead to a page, not an image` };
  }
  return { kind: isImage ? 'image' : 'page', resolved, suffix };
}

function leaks(text) {
  const found = [];
  for (const [address] of text.matchAll(/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g)) {
    const [name, domain] = address.split('@');
    if (name !== 'noreply' && !exampleDomain.test(domain)) {
      found.push(`contains the email address ${address}`);
    }
  }
  if (/\/Users\/|[A-Za-z]:\\Users\\/.test(text)) {
    found.push('contains a home directory path');
  }
  return found;
}

export function checkPage(text, page, files, repository) {
  const problems = [];
  if (text.startsWith('---')) {
    problems.push('must not start with front matter');
  } else if (!/^# +\S/.test(text)) {
    problems.push('must start with a "# Title" line');
  }
  if (/<(?!https?:\/\/[^\s>]+>)[A-Za-z!/?]/.test(mask(text))) {
    problems.push('must not contain raw HTML');
  }
  for (const { target, image } of linksIn(text)) {
    const result = classify(target, page, files, image, repository);
    if (result.kind === 'bad') {
      problems.push(result.problem);
    }
  }
  problems.push(...leaks(text));
  return problems.map((problem) => `${page}: ${problem}`);
}

export function titleOf(text) {
  return text.split('\n', 1)[0].replace(/^# +/, '').trim();
}

export function bodyOf(text) {
  return text.slice(text.indexOf('\n') + 1).replace(/^\s*\n/, '');
}

function stemParts(resolved) {
  const parts = resolved.replace(/\.md$/, '').split('/');
  if (parts[parts.length - 1] === 'README') {
    parts.pop();
  }
  return parts;
}

export const entryId = (mount, resolved) => [mount, ...stemParts(resolved)].join('/');

export const pageUrl = (mount, resolved) => `/${entryId(mount, resolved)}/`;

export const outputFile = (resolved) => resolved.replace(/(^|\/)README\.md$/, '$1index.md');

export function readingOrder(text, page, files) {
  const linked = [...linksIn(text)]
    .map(({ target, image }) => classify(target, page, files, image))
    .filter(({ kind, resolved }) => kind === 'page' && resolved !== page)
    .map(({ resolved }) => resolved);
  return [...new Set(linked)];
}

export function rewriteLinks(text, page, mount, files, repository) {
  const edits = [];
  for (const { target, start, end, image } of linksIn(text)) {
    const result = classify(target, page, files, image, repository);
    if (result.kind === 'page') {
      edits.push([start, end, pageUrl(mount, result.resolved) + result.suffix]);
    } else if (result.kind === 'repository') {
      edits.push([start, end, `${repository.url}/${result.path}${result.suffix}`]);
    }
  }
  return edits
    .sort((a, b) => b[0] - a[0])
    .reduce((current, [start, end, replacement]) => current.slice(0, start) + replacement + current.slice(end), text);
}
