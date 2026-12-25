import { readFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

interface Source {
  repo: string;
  folder: string;
  mount: string;
  label: string;
}

const { sources } = JSON.parse(readFileSync('./sources.json', 'utf8')) as { sources: Source[] };
const redirects = JSON.parse(readFileSync('./redirects.json', 'utf8')) as Record<string, string>;

export default defineConfig({
  site: 'https://magntre.github.io',
  redirects,
  integrations: [
    starlight({
      title: 'Magntre',
      description: 'Magntre is a decentralised, extensible system of plugins that call each other directly over gRPC, with a small core that keeps track of them and issues the permissions you grant.',
      logo: { light: './src/assets/mark-light.svg', dark: './src/assets/mark-dark.svg', alt: '' },
      favicon: '/favicon.svg',
      customCss: [
        '@fontsource-variable/geist/wght.css',
        '@fontsource-variable/geist-mono/wght.css',
        './src/styles/theme.css',
        './src/styles/home.css',
      ],
      social: [{ icon: 'github', label: 'Magntre on GitHub', href: 'https://github.com/magntre' }],
      components: { Footer: './src/components/Footer.astro' },
      sidebar: sources.length === 0 ? undefined : sources.map((source) => ({
        label: source.label,
        items: [{ autogenerate: { directory: source.mount } }],
      })),
    }),
  ],
});
