import { readFileSync } from 'node:fs';

export const approved = new Set([
  'Apache-2.0',
  'MIT',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'ISC',
  'PostgreSQL',
  '0BSD',
  'BlueOak-1.0.0',
  'CC0-1.0',
  'MPL-2.0',
  'LGPL-3.0-or-later',
  'OFL-1.1',
]);

export function isApproved(expression, allowed = approved) {
  return expression
    .replace(/[()]/g, ' ')
    .split(/\s+OR\s+/)
    .some((alternative) =>
      alternative
        .split(/\s+AND\s+/)
        .map((identifier) => identifier.trim())
        .every((identifier) => allowed.has(identifier)),
    );
}

export function unapproved(lockfilePath, allowed = approved) {
  const lock = JSON.parse(readFileSync(lockfilePath, 'utf8'));
  return Object.entries(lock.packages)
    .filter(([path]) => path !== '')
    .map(([path, entry]) => ({ name: path.split('node_modules/').pop(), license: entry.license ?? '' }))
    .filter(({ license }) => license === '' || !isApproved(license, allowed));
}
