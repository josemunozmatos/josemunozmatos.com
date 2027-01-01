// Export every Webflow CMS collection into Astro content collections.
//
// Re-runnable: each run rewrites the entries that come from Webflow and leaves
// everything else alone. Don't run it again: the site is live, and it would undo
// edits made since launch.
//
//   npm run export:webflow
//
// Needs WEBFLOW_TOKEN in .env (a read-only Webflow API token).

import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import GithubSlugger from 'github-slugger';
import TurndownService from 'turndown';
import { gfm } from 'turndown-plugin-gfm';

const ROOT = path.resolve(import.meta.dirname, '..');
const CONTENT = path.join(ROOT, 'src/content');
const CACHE = path.join(ROOT, '.cache/webflow-images');
const API = 'https://api.webflow.com/v2';
const SITE_HOST = /^https?:\/\/(www\.)?josemunozmatos\.com/i;
const MAX_WIDTH = 2400;

// Links in Webflow content that were already broken, mapped to where they should go.
const LINK_FIXES = {
  '/blog-post-test/apps-and-tech-i-use-to-help-me-finally-finish-video-games':
    '/blog/apps-and-tech-im-using-to-help-me-finish-more-video-games',
};

const COLLECTIONS = {
  pages: '63dfff3ce4e25ff2150d50a5', // body text of /about and /uses
  blog: '63dfff501693d1324908f722',
  tags: '640ccfacdb7cbcf9a2f002ac',
  years: '6421c9ae5e00f7a1643c9e93', // read only to name Lego years
  series: '63f17467d78aac5562066b39',
  categories: '658ace0a54e83033761a4150',
  bookmarks: '63e999c163db556d9f2d51a5',
  changelog: '6560f5fe45033320602ddee3',
  products: '64a9be7f096cb13826affa85',
  features: '64a9bb9a8d8065f123c834dd',
  lego: '6421c9a8fad3f75df5ac4d19',
  legoThemes: '6421c9b60a29f77f49e007e9', // read only to name Lego themes
  legoSubThemes: '6421c9be02820e40aeb7f42a', // read only to name Lego sub-themes
};

// ---------- Webflow API ----------

const token = process.env.WEBFLOW_TOKEN ?? (await readEnvToken());
if (!token) throw new Error('WEBFLOW_TOKEN is missing. Save it in .env first.');

async function readEnvToken() {
  if (!existsSync(path.join(ROOT, '.env'))) return undefined;
  const env = await readFile(path.join(ROOT, '.env'), 'utf8');
  return env.match(/^WEBFLOW_TOKEN=(.+)$/m)?.[1].trim();
}

async function api(url) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(`${API}${url}`, { headers: { Authorization: `Bearer ${token}` } });
    if (res.ok) return res.json();
    if (res.status === 429 && attempt < 5) {
      await new Promise((r) => setTimeout(r, 2000 * attempt));
      continue;
    }
    throw new Error(`Webflow API ${res.status} on ${url}: ${await res.text()}`);
  }
}

async function getCollection(id) {
  const schema = await api(`/collections/${id}`);
  const items = [];
  for (let offset = 0; ; offset += 100) {
    const page = await api(`/collections/${id}/items?limit=100&offset=${offset}`);
    items.push(...page.items);
    if (items.length >= page.pagination.total) break;
  }
  // Option fields come back as IDs: map them to their names.
  const options = {};
  for (const f of schema.fields) {
    if (f.type === 'Option') {
      options[f.slug] = Object.fromEntries(f.validations.options.map((o) => [o.id, o.name]));
    }
  }
  return { items: items.filter((i) => !i.isArchived), options };
}

// ---------- Images ----------

// Download an image once (cached by URL), resize to at most 2400px wide and
// strip EXIF/GPS, then save it into the entry's folder. Returns "./file.ext".
async function saveImage(url, dir, used) {
  const key = createHash('sha1').update(url).digest('hex');
  const cached = path.join(CACHE, key);
  let buffer;
  if (existsSync(cached)) {
    buffer = await readFile(cached);
  } else {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Image ${res.status}: ${url}`);
    buffer = Buffer.from(await res.arrayBuffer());
    await mkdir(CACHE, { recursive: true });
    await writeFile(cached, buffer);
  }

  let format = 'bin';
  try {
    format = (await sharp(buffer).metadata()).format;
  } catch {
    if (buffer.subarray(0, 200).toString().includes('<svg')) format = 'svg';
  }
  const ext = { jpeg: 'jpg', heif: 'avif' }[format] ?? format;

  let out = buffer;
  if (['jpeg', 'png', 'webp', 'avif', 'heif'].includes(format)) {
    out = await sharp(buffer)
      .rotate()
      .resize({ width: MAX_WIDTH, withoutEnlargement: true })
      .keepIccProfile()
      .toBuffer();
  }

  const name = uniqueName(fileName(url, ext), used);
  await writeFile(path.join(dir, name), out);
  return `./${name}`;
}

function fileName(url, ext) {
  let base = url.split('/').pop().split('?')[0];
  for (let i = 0; i < 3; i++) {
    try {
      base = decodeURIComponent(base);
    } catch {
      break;
    }
  }
  base = base
    .replace(/\.[a-z0-9]+$/i, '') // extension
    .replace(/\.(png|jpe?g|gif|webp)$/i, '') // double extensions like .png.avif
    .replace(/^([0-9a-f]{24}_)+/i, '') // Webflow asset ID prefixes
    .replace(/-p-\d+$/i, '') // Webflow responsive size suffix
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${base || 'image'}.${ext}`;
}

function uniqueName(name, used) {
  let candidate = name;
  for (let n = 2; used.has(candidate); n++) candidate = name.replace(/(\.[^.]+)$/, `-${n}$1`);
  used.add(candidate);
  return candidate;
}

// ---------- Rich text → Markdown ----------

const EMBED_TITLES = { 'open.spotify.com': 'Spotify player' };

function cleanHtml(html) {
  return html
    .replace(/<!DOCTYPE html>/gi, '')
    .replace(/ id=""/g, '')
    .replace(/<a [^>]*class="heading-anchor"[\s\S]*?<\/a>/g, '') // anchor icons; the new site adds its own
    .replace(/<a [^>]*class="hide-rss"[\s\S]*?<\/a>/g, '') // RSS-only "Reply via email"; the new layout adds it to every post
    .replace(/<div data-rt-embed-type='true'>([\s\S]*?)<\/div>/g, '$1'); // Webflow embed wrapper
}

function localHref(href) {
  if (!href) return href;
  let out = href.replace(SITE_HOST, '');
  if (out === '') out = '/';
  if (out.startsWith('/') && out.length > 1) out = out.replace(/\/(?=$|[?#])/, '');
  out = LINK_FIXES[out] ?? out;
  if (/^www\./i.test(out)) out = `https://${out}`; // links typed without https://
  return out.replace(/ /g, '%20');
}

// Tables of contents in two posts link to Webflow's random heading IDs
// (/blog/slug#5e70b3…). They follow the order of the post's ## headings, so point
// each one, in order, at that heading's new ID (the one rehype-slug gives it).
function fixOldAnchors(md, slug) {
  const slugger = new GithubSlugger();
  const ids = [...md.matchAll(/^## (.+)$/gm)].map((m) => slugger.slug(m[1].replace(/[*_`]/g, '')));
  const old = [...new Set([...md.matchAll(new RegExp(`/blog/${slug}#([0-9a-f]{32})`, 'g'))].map((m) => m[1]))];
  if (!old.length) return md;
  old.forEach((hex, i) => {
    if (ids[i]) md = md.replaceAll(`/blog/${slug}#${hex}`, `#${ids[i]}`);
  });
  return md.replace(/(<a href="#[^"]+") target="_blank"/g, '$1');
}

// Convert one rich-text field. Images are downloaded into `dir`.
async function toMarkdown(html, dir, used) {
  if (!html) return '';
  const cleaned = cleanHtml(html);

  // Download images first (turndown rules are synchronous).
  const srcs = [...cleaned.matchAll(/<img [^>]*src="([^"]+)"/g)].map((m) => m[1]);
  const local = {};
  for (const src of new Set(srcs)) local[src] = await saveImage(src.replace(/&amp;/g, '&'), dir, used);

  const td = new TurndownService({
    headingStyle: 'atx',
    bulletListMarker: '-',
    codeBlockStyle: 'fenced',
    emDelimiter: '_',
    hr: '---',
  });
  td.use(gfm);
  td.keep((node) => node.classList?.contains('callout'));

  const image = (img, caption) => {
    const src = local[img.getAttribute('src')] ?? img.getAttribute('src');
    // Webflow often used the file name as alt text ("IMG_3976.jpeg"): drop it.
    let alt = img.getAttribute('alt') || '';
    if (/^[\w\s.-]+\.(png|jpe?g|gif|webp|heic|avif)$/i.test(alt)) alt = caption || '';
    alt = alt.replace(/[[\]]/g, '');
    const title = caption ? ` "${caption.replace(/"/g, '\\"')}"` : '';
    return `![${alt}](${src}${title})`;
  };
  td.addRule('figure', {
    filter: 'figure',
    replacement: (_content, node) => {
      const img = node.querySelector('img');
      if (!img) return _content;
      const caption = node.querySelector('figcaption')?.textContent.trim();
      const md = image(img, caption);
      // Webflow floated pairs of images left and right; they show side by side.
      const floats = (el, side) => el?.nodeName === 'FIGURE' && el.className.includes(`w-richtext-align-float${side}`);
      if (floats(node, 'left') && floats(node.nextElementSibling, 'right'))
        return `\n\n<div class="image-pair">\n\n${md}\n\n`;
      if (floats(node, 'right') && floats(node.previousElementSibling, 'left')) return `\n\n${md}\n\n</div>\n\n`;
      return `\n\n${md}\n\n`;
    },
  });
  td.addRule('image', { filter: 'img', replacement: (_c, node) => image(node) });
  // Embeds (a Spotify player on /about) stay as HTML, with a title for screen readers.
  td.addRule('iframe', {
    filter: 'iframe',
    replacement: (_c, node) => {
      const host = new URL(node.getAttribute('src')).hostname;
      if (!node.getAttribute('title')) node.setAttribute('title', EMBED_TITLES[host] ?? `Embedded content from ${host}`);
      return `\n\n${node.outerHTML}\n\n`;
    },
  });
  td.addRule('link', {
    filter: (node) =>
      node.nodeName === 'A' && node.getAttribute('href'),
    replacement: (content, node) => `[${content}](${localHref(node.getAttribute('href'))})`,
  });

  // Rewrite links inside kept HTML (callouts) too.
  let md = td.turndown(cleaned);
  md = md.replace(/href="(https?:\/\/(www\.)?josemunozmatos\.com[^"]*)"/gi, (_m, h) => `href="${localHref(h)}"`);
  return md.trim();
}

// ---------- Writing entries ----------

function frontmatter(data) {
  const lines = ['---'];
  for (const [key, value] of Object.entries(data)) {
    if (value === null || value === undefined || value === false || value === '') continue;
    if (Array.isArray(value) && value.length === 0) continue;
    if (value instanceof DateOnly) lines.push(`${key}: ${value.text}`);
    else lines.push(`${key}: ${JSON.stringify(value)}`);
  }
  lines.push('---');
  return lines.join('\n');
}

class DateOnly {
  constructor(iso) {
    this.text = iso.slice(0, 10);
  }
}
const day = (iso) => (iso ? new DateOnly(iso) : undefined);

// Entries with images get a folder (slug/index.md); the rest are slug.md.
async function writeEntry(collection, slug, data, body, { folder = false } = {}) {
  const text = `${frontmatter(data)}\n${body ? `\n${body}\n` : ''}`;
  if (folder) {
    await writeFile(path.join(CONTENT, collection, slug, 'index.md'), text);
  } else {
    await mkdir(path.join(CONTENT, collection), { recursive: true });
    await writeFile(path.join(CONTENT, collection, `${slug}.md`), text);
  }
}

// The body of an entry already on disk, unless it is missing or still the error.
async function restoredBody(collection, slug) {
  const text = await readFile(path.join(CONTENT, collection, slug, 'index.md'), 'utf8').catch(() => '');
  const body = text.replace(/^---\n[\s\S]*?\n---\n/, '').trim();
  return body && !body.includes('"name":"ProbeError"') ? body : undefined;
}

async function entryDir(collection, slug) {
  const dir = path.join(CONTENT, collection, slug);
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  return dir;
}

// ---------- Export ----------

console.log('Reading Webflow…');
const wf = {};
for (const [name, id] of Object.entries(COLLECTIONS)) wf[name] = await getCollection(id);

const slugOf = (name) => Object.fromEntries(wf[name].items.map((i) => [i.id, i.fieldData.slug]));
const nameOf = (name) => Object.fromEntries(wf[name].items.map((i) => [i.id, i.fieldData.name]));
const slugs = {
  blog: slugOf('blog'),
  tags: slugOf('tags'),
  series: slugOf('series'),
  categories: slugOf('categories'),
};
const names = { years: nameOf('years'), themes: nameOf('legoThemes'), subThemes: nameOf('legoSubThemes') };
const option = (name, field, id) => (id ? wf[name].options[field][id] : undefined);
const base = (item) => ({ id: item.id, title: item.fieldData.name });
const draft = (item) => (item.isDraft ? { draft: true } : {});
const counts = {};
const count = (c) => (counts[c] = (counts[c] ?? 0) + 1);

for (const item of wf.blog.items) {
  const f = item.fieldData;
  // A failed Notion sync left some Webflow bodies as an error message. Those
  // posts were restored by hand from Notion: keep their folder and body.
  const broken = /"name":"ProbeError"/.test(f['post-body'] ?? '');
  const restored = broken ? await restoredBody('blog', f.slug) : undefined;
  if (broken && !restored) console.warn(`! ${f.slug}: Webflow body is an error message; restore it from Notion`);
  const dir = restored ? path.join(CONTENT, 'blog', f.slug) : await entryDir('blog', f.slug);
  const used = new Set(restored ? ['feature-image.jpg'] : []);
  const image = f['main-image']?.url
    ? restored
      ? `./${(await readdir(dir)).find((n) => n.startsWith('feature-image'))}`
      : await saveImage(f['main-image'].url, dir, used)
    : undefined;
  const body = restored ?? fixOldAnchors(await toMarkdown(f['post-body'], dir, used), f.slug);
  await writeEntry(
    'blog',
    f.slug,
    {
      ...base(item),
      date: day(f['published-date']),
      excerpt: f.excerpt,
      rssDescription: f['seo-rss-description'],
      image,
      imageAlt: f['main-image']?.alt,
      showImage: f['show-featured-image-in-blog-post'],
      showExcerpt: f['show-summary-in-blog-post'],
      featured: f.featured,
      designPost: f['design-post'],
      tags: (f.tags ?? []).map((id) => slugs.tags[id]).filter(Boolean),
      category: slugs.categories[f['category-2']],
      series: slugs.series[f.series],
      showSeriesCard: f['show-series-card'],
      mastodonUrl: f['mastodon-post-url'],
      threadsUrl: f['threads-post-url'],
      views: f.views,
      notionId: f['notion-id'],
      ...draft(item),
    },
    body,
    { folder: true },
  );
  count('blog');
}

for (const [collection, extra] of [
  ['tags', (f) => ({ description: f.description, notionId: f['notion-id'] })],
  ['series', (f) => ({ notionId: f['notion-id'] })],
  ['categories', (f) => ({ notionId: f['notion-id'] })],
]) {
  for (const item of wf[collection].items) {
    await writeEntry(collection, item.fieldData.slug, { ...base(item), ...extra(item.fieldData), ...draft(item) });
    count(collection);
  }
}

for (const item of wf.bookmarks.items) {
  const f = item.fieldData;
  const used = new Set();
  const noImages = path.join(CONTENT, 'bookmarks'); // bookmarks have no images
  await mkdir(noImages, { recursive: true });
  const comment = await toMarkdown(f.comment, noImages, used);
  const highlight = await toMarkdown(f.highlight2, noImages, used);
  await writeEntry(
    'bookmarks',
    f.slug,
    {
      ...base(item),
      date: item.createdOn,
      // Links to this site's old webflow.io address stop working when Webflow is cancelled.
      url: f.url?.replace(/^https:\/\/josemunozmatos\.webflow\.io/, 'https://www.josemunozmatos.com'),
      author: f.author,
      highlight: f.highlight,
      comment,
      ...draft(item),
    },
    highlight,
  );
  count('bookmarks');
}

for (const item of wf.changelog.items) {
  const f = item.fieldData;
  const dir = path.join(CONTENT, 'changelog');
  await mkdir(dir, { recursive: true });
  const body = await toMarkdown(f.changes, dir, new Set());
  await writeEntry('changelog', f.slug, { ...base(item), date: day(f.date), ...draft(item) }, body);
  count('changelog');
}

for (const item of wf.products.items) {
  const f = item.fieldData;
  const dir = await entryDir('products', f.slug);
  const used = new Set();
  const image = f['image-thumbnail']?.url ? await saveImage(f['image-thumbnail'].url, dir, used) : undefined;
  const body = await toMarkdown(f.description, dir, used);
  await writeEntry(
    'products',
    f.slug,
    {
      ...base(item),
      type: option('products', 'type', f.type),
      category: option('products', 'category', f.category),
      device: option('products', 'device', f.device),
      summary: f['description-plain-text'],
      url: f.url,
      linkText: f['link-text'],
      buttonText: f['button-text'],
      image,
      imageAlt: f['image-thumbnail']?.alt,
      trackingId: f['tracking-id'],
      showInUses: f['show-in-uses-page'],
      ...draft(item),
    },
    body,
    { folder: true },
  );
  count('products');
}

for (const item of wf.pages.items) {
  const f = item.fieldData;
  const dir = await entryDir('pages', f.slug);
  const body = await toMarkdown(f.content, dir, new Set());
  // The page shows the month in the item's name ("Uses March 2023") as its last update.
  const named = f.name.match(/([A-Z][a-z]+ \d{4})$/)?.[1];
  const updated = named ? new DateOnly(new Date(`1 ${named} UTC`).toISOString()) : day(item.createdOn);
  await writeEntry('pages', f.slug, { ...base(item), updated, ...draft(item) }, body, {
    folder: true,
  });
  count('pages');
}

for (const item of wf.features.items) {
  const f = item.fieldData;
  await writeEntry('features', f.slug, {
    ...base(item),
    date: day(f.date),
    url: f.url,
    relatedPost: slugs.blog[f['related-blog-post']],
    featured: f['featured-on-homepage'],
    ...draft(item),
  });
  count('features');
}

for (const item of wf.lego.items) {
  const f = item.fieldData;
  const dir = await entryDir('lego', f.slug);
  const image = f.image?.url ? await saveImage(f.image.url, dir, new Set()) : undefined;
  await writeEntry(
    'lego',
    f.slug,
    {
      ...base(item),
      setNumber: f['set-number'],
      year: names.years[f.year] ? Number(names.years[f.year]) : undefined,
      theme: names.themes[f.theme],
      subTheme: names.subThemes[f['sub-theme']],
      status: option('lego', 'status', f.status),
      favorite: f.favorite,
      image,
      imageAlt: f.image?.alt,
      officialImageUrl: f['image-url'],
      setUrl: f['set-url'],
      reviews: (f.review ?? []).map((id) => slugs.blog[id]).filter(Boolean),
      ...draft(item),
    },
    '',
    { folder: true },
  );
  count('lego');
}

console.log('Done:', counts);
