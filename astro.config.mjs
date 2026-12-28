import svelte from '@astrojs/svelte';
import { defineConfig } from 'astro/config';

const site = process.env.SITE_URL || 'https://ignorekit.omega-playground.workers.dev';

export default defineConfig({
  site,
  output: 'static',
  integrations: [svelte()],
  build: {
    format: 'directory',
  },
});
