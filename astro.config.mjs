import { defineConfig } from 'astro/config';
import { pagesAddress } from './src/lib/site.ts';

const pages = pagesAddress(process.env.GITHUB_REPOSITORY);

export default defineConfig({
  // SITE_URL dan BASE_PATH hanya perlu diisi untuk domain sendiri atau hosting selain GitHub Pages.
  site: process.env.SITE_URL || pages.site,
  base: process.env.BASE_PATH || pages.base,
  trailingSlash: 'ignore',
});
