// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import sitemap from '@astrojs/sitemap';
import rehypeAutolinkHeadings from 'rehype-autolink-headings';
import rehypeSlug from 'rehype-slug';
import rehypeAffiliateLinks from './src/lib/affiliate-links.mjs';
import rehypeFigures from './src/lib/rehype-figures.mjs';
import rehypeImageSizes from './src/lib/rehype-image-sizes.mjs';
import rehypePhotoGroups from './src/lib/rehype-photo-groups.mjs';

// https://astro.build/config
export default defineConfig({
  // The live site's canonical URLs use www.
  site: 'https://www.josemunozmatos.com',
  trailingSlash: 'never',
  build: { format: 'file' },
  integrations: [sitemap()],
  // Images get responsive sizes (srcset) automatically, including inside posts.
  // Content is 630px wide: 640 for normal screens, 960 for phones, 1280 for retina.
  // Letterboxd posters on /now are downloaded at build time, so no image is loaded from their site.
  image: { layout: 'constrained', breakpoints: [640, 960, 1280], domains: ['a.ltrbxd.com'] },
  // Inter, self-hosted from the @fontsource-variable/inter package. Only the
  // Latin file (every character the site uses but one) and only upright: italics
  // stay browser-slanted, as on the live site. Astro preloads it and makes a
  // size-matched fallback so text doesn't jump when Inter arrives.
  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Inter',
      cssVariable: '--font-inter',
      fallbacks: ['system-ui', 'sans-serif'],
      options: {
        variants: [
          {
            src: ['@fontsource-variable/inter/files/inter-latin-wght-normal.woff2'],
            weight: '100 900',
            style: 'normal',
            display: 'swap',
          },
        ],
      },
    },
  ],
  markdown: {
    shikiConfig: { theme: 'github-dark' },
    // The remark/rehype processor, for the caption and heading-link plugins.
    // SmartyPants is off so imported text stays exactly as written.
    processor: unified({
      smartypants: false,
      rehypePlugins: [
        rehypeSlug,
        [
          rehypeAutolinkHeadings,
          {
            behavior: 'prepend',
            test: ['h2', 'h3', 'h4'],
            properties: {
              class: 'heading-anchor',
              ariaHidden: 'true',
              tabIndex: -1,
            },
            content: { type: 'text', value: '#' },
          },
        ],
        rehypePhotoGroups,
        rehypeFigures,
        rehypeAffiliateLinks,
        rehypeImageSizes,
      ],
    }),
  },
});
