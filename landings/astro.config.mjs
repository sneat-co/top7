import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import sitemap from '@astrojs/sitemap';

const PRODUCT =
  process.env.TOP7_PRODUCT === 'top7forme' ? 'top7forme' : 'mytop7';
const SITE_URL =
  process.env.PUBLIC_SITE_URL ||
  (PRODUCT === 'top7forme' ? 'https://top7for.me' : 'https://mytop7.team');

export default defineConfig({
  site: SITE_URL,
  output: 'server',
  outDir: './dist',
  adapter: cloudflare({
    imageService: 'compile',
    configPath: './wrangler.build.jsonc',
  }),
  integrations: [
    sitemap({
      filter: (page) =>
        PRODUCT !== 'top7forme' ||
        new URL(page).pathname.replace(/\/+$/, '') !== '/methodology',
    }),
  ],
});
