// Content collections. Every entry is one Markdown file with flat frontmatter.
// Entries with images live in a folder (slug/index.md) next to their images.
// `id` is the Webflow item ID for imported entries; new entries can hold a
// Notion page ID or any other stable ID. The file name is the URL slug.
//
// Imported from Webflow by scripts/export-webflow.mjs. False booleans and
// empty fields are left out of the files, so they default here.

import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const md = (folder: string) => glob({ pattern: '**/*.md', base: `./src/content/${folder}` });

const common = {
  id: z.string(),
  title: z.string(),
  draft: z.boolean().default(false),
};

const blog = defineCollection({
  loader: md('blog'),
  schema: ({ image }) =>
    z
      .strictObject({
        ...common,
        date: z.coerce.date().optional(), // required once published
        excerpt: z.string().optional(),
        rssDescription: z.string().optional(),
        image: image().optional(),
        imageAlt: z.string().optional(),
        showImage: z.boolean().default(false),
        showExcerpt: z.boolean().default(false),
        featured: z.boolean().default(false), // homepage "Writing" list
        designPost: z.boolean().default(false),
        tags: z.array(reference('tags')).default([]),
        category: reference('categories').optional(),
        series: reference('series').optional(),
        showSeriesCard: z.boolean().default(false),
        mastodonUrl: z.url().optional(),
        threadsUrl: z.url().optional(),
        views: z.number().optional(),
        notionId: z.string().optional(),
      })
      .refine((post) => post.draft || post.date, { message: 'Published posts need a date', path: ['date'] }),
});

const tags = defineCollection({
  loader: md('tags'),
  schema: z.strictObject({
    ...common,
    description: z.string().optional(),
    notionId: z.string().optional(),
  }),
});

const series = defineCollection({
  loader: md('series'),
  schema: z.strictObject({ ...common, notionId: z.string().optional() }),
});

const categories = defineCollection({
  loader: md('categories'),
  schema: z.strictObject({ ...common, notionId: z.string().optional() }),
});

// Body: the highlighted passage. `comment` is my note on it (Markdown).
const bookmarks = defineCollection({
  loader: md('bookmarks'),
  schema: z.strictObject({
    ...common,
    date: z.coerce.date(),
    url: z.url().optional(),
    author: z.string().optional(),
    highlight: z.string().optional(),
    comment: z.string().optional(),
  }),
});

// One entry per day. The entries from Webflow (up to October 2024) list their
// changes in the body; the ones from the Site Log in `new`, `improved` and
// `fixed`, one plain sentence per change.
const changes = z.array(z.string()).default([]);
const changelog = defineCollection({
  loader: md('changelog'),
  schema: z.strictObject({ ...common, date: z.coerce.date(), new: changes, improved: changes, fixed: changes }),
});

// "Made by Me" products and the Uses page. Body: the description.
const products = defineCollection({
  loader: md('products'),
  schema: ({ image }) =>
    z.strictObject({
      ...common,
      type: z.enum(['App', 'Product', 'Shortcut', 'My Digital Product']).optional(),
      category: z.enum(['Desk', 'Office', 'Utility', 'Home']).optional(),
      device: z.enum(['Mac OS', 'iOS']).optional(),
      summary: z.string().optional(),
      url: z.url().optional(),
      linkText: z.string().optional(),
      buttonText: z.string().optional(),
      image: image().optional(),
      imageAlt: z.string().optional(),
      trackingId: z.string().optional(),
      showInUses: z.boolean().default(false),
    }),
});

// Body text of standalone pages (/about, /uses). The file name is the page's URL.
const pages = defineCollection({
  loader: md('pages'),
  schema: z.strictObject({ ...common, updated: z.coerce.date() }),
});

// Press mentions.
const features = defineCollection({
  loader: md('features'),
  schema: z.strictObject({
    ...common,
    date: z.coerce.date(),
    url: z.url().optional(),
    relatedPost: reference('blog').optional(),
    featured: z.boolean().default(false), // shown on the homepage
  }),
});

const lego = defineCollection({
  loader: md('lego'),
  schema: ({ image }) =>
    z.strictObject({
      ...common,
      setNumber: z.string().optional(),
      year: z.number().int().optional(),
      theme: z.string().optional(),
      subTheme: z.string().optional(),
      status: z.enum(['On Display', 'In Storage', 'In Box', 'Building']).optional(),
      favorite: z.boolean().default(false),
      image: image().optional(),
      imageAlt: z.string().optional(),
      officialImageUrl: z.url().optional(),
      setUrl: z.url().optional(),
      reviews: z.array(reference('blog')).default([]),
    }),
});

// One row each on /work. No body: `url` is where the row goes, a page on this
// site ("/about#career") or another site's address.
const work = defineCollection({
  loader: md('work'),
  schema: z
    .strictObject({
      ...common,
      section: z.enum(['Work', 'Self-initiated']),
      roles: z.array(z.string()).min(1),
      url: z.union([z.url(), z.string().startsWith('/')]),
      startYear: z.number().int().optional(), // without it the row shows no year
      endYear: z.number().int().optional(), // only if it ran longer than a year
      current: z.boolean().default(false), // still going: shows "2017–now", and comes first
    })
    .refine((w) => !(w.current && w.endYear), { message: 'Use current or endYear, not both', path: ['endYear'] }),
});

export const collections = { pages, blog, tags, series, categories, bookmarks, changelog, products, features, lego, work };
