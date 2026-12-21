import { readFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

const { sources } = JSON.parse(readFileSync('./sources.json', 'utf8'));
const redirects = JSON.parse(readFileSync('./redirects.json', 'utf8'));

export default defineConfig({
  site: 'https://magntre.github.io',
  redirects,
  integrations: [
    starlight({
      title: 'Magntre',
      components: { Footer: './src/components/Footer.astro' },
      sidebar: sources.length === 0 ? undefined : sources.map((source) => ({
        label: source.label,
        items: [{ autogenerate: { directory: source.mount } }],
      })),
    }),
  ],
});
