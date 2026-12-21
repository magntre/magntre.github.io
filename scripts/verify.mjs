import { access, readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

export async function missing(root = '.') {
  const promised = (await readFile(`${root}/promised-urls.txt`, 'utf8')).split('\n').filter((line) => line !== '');
  const absent = [];
  for (const url of promised) {
    const wellFormed = /^\/(?:[a-z0-9][a-z0-9-]*\/)*$/.test(url);
    const found = wellFormed && (await access(`${root}/dist${url}index.html`).then(() => true, () => false));
    if (!found) {
      absent.push(url);
    }
  }
  return absent;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const absent = await missing();
  if (absent.length > 0) {
    console.error(`promised URLs missing from the build:\n${absent.join('\n')}`);
    process.exit(1);
  }
}
