// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  site: 'https://josemunozmatos.com',
  // Webflow URLs have no trailing slash. Keep them identical: /about, never /about/.
  trailingSlash: 'never',
  build: {
    // Emit about.html instead of about/index.html, so Cloudflare serves /about without a redirect.
    format: 'file',
  },
});
