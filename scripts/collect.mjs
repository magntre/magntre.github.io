import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { imageExtensions } from './contract.mjs';

export async function collect(root) {
  const files = [];
  const problems = [];
  async function walk(directory, prefix) {
    const entries = await readdir(directory, { withFileTypes: true });
    for (const entry of entries) {
      const relative = prefix === '' ? entry.name : `${prefix}/${entry.name}`;
      if (entry.isSymbolicLink()) {
        problems.push(`${relative}: symbolic links are not allowed`);
      } else if (entry.isDirectory()) {
        await walk(path.join(directory, entry.name), relative);
      } else if (entry.isFile() && (entry.name.endsWith('.md') || imageExtensions.includes(path.extname(entry.name).toLowerCase()))) {
        files.push(relative);
      }
    }
  }
  try {
    await walk(root, '');
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') {
      return { files: [], problems: ['the folder does not exist'] };
    }
    throw error;
  }
  return { files: files.sort(), problems };
}
