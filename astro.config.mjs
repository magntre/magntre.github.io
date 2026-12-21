import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

export default defineConfig({
  site: 'https://magntre.github.io',
  integrations: [
    starlight({
      title: 'Magntre',
    }),
  ],
});
