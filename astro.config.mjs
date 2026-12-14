// @ts-check
import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import sitemap from '@astrojs/sitemap';
import rehypeAutolinkHeadings from 'rehype-autolink-headings';
import rehypeSlug from 'rehype-slug';
import rehypeFigures from './src/lib/rehype-figures.mjs';

// https://astro.build/config
export default defineConfig({
  // The live site's canonical URLs use www.
  site: 'https://www.josemunozmatos.com',
  trailingSlash: 'never',
  build: { format: 'file' },
  integrations: [sitemap()],
  // Images get responsive sizes (srcset) automatically, including inside posts.
  // Content is 630px wide, so 640 and 1280 cover normal and retina screens.
  image: { layout: 'constrained', breakpoints: [640, 1280] },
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
        rehypeFigures,
      ],
    }),
  },
});
