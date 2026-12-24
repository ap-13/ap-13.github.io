import { defineConfig, fontProviders } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { site } from './src/config/site';

// Both can be overridden at build time, for example:
//   SITE_URL=https://ap-13.github.io BASE_PATH=/atharvapatil npm run build
const origin = process.env.SITE_URL || site.origin;
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  site: origin,
  base,
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory' },
  devToolbar: { enabled: false },
  // Nothing links to /status/ or /toolkit/ yet. When Tools does, remove each from this filter, and its `noindex`.
  integrations: [sitemap({ filter: (page) => !page.endsWith('/status/') && !page.endsWith('/toolkit/') })],
  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Anek Latin',
      cssVariable: '--font-anek',
      fallbacks: ['system-ui', 'sans-serif'],
      options: {
        variants: [
          { src: ['./src/assets/fonts/anek-latin.woff2'], weight: '400 700', style: 'normal' },
        ],
      },
    },
  ],
});
