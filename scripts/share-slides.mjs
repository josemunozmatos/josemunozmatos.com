// Make the Instagram pictures for a blog post, in José's Instagram look.
// Used by the share command (.claude/skills/share/SKILL.md).
//
//   node scripts/share-slides.mjs <slides.json>
//
// slides.json:
//   { "photos": "src/content/blog/<slug>",
//     "handle": "@josemunozmatos",
//     "title": "<post title>",
//     "text": { "photos": { "note": "…", "caption": "…" }, … },   (for preview.html)
//     "sets": { "photos": [ …slides ], "slides": [ …slides ], "story": [ …slides ] } }
//
// Each set becomes a folder of JPEGs next to slides.json (photos/1.jpg…).
// It also makes preview.html, a page to swipe through them like on Instagram.
// The "story" set is 1080×1920, the others 1080×1350.
//
// It only reads the post's published photos, which already have private things
// blurred and the location removed. PNGs are screenshots and diagrams, so it
// won't crop them.

import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import sharp from 'sharp';

const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const SETS = ['photos', 'slides', 'story'];
const TEMPLATES = ['photo', 'stack', 'fit', 'card', 'text', 'list', 'quote', 'fig', 'duo', 'step', 'check', 'cards', 'cta'];

const [file] = process.argv.slice(2);
if (!file) fail('Usage: node scripts/share-slides.mjs <slides.json>');
const { photos, handle = '@josemunozmatos', title = 'Instagram preview', text = {}, sets } = JSON.parse(await readFile(file, 'utf8'));
const out = dirname(resolve(file));

// Check everything first, so it never stops halfway.
const problems = [];
for (const [set, slides] of Object.entries(sets)) {
  if (!SETS.includes(set)) problems.push(`"${set}" isn't one of: ${SETS.join(', ')}`);
  if (slides.length > 20) problems.push(`${set}: Instagram takes up to 20 pictures`);
  slides.forEach((slide, i) => {
    const where = `${set} ${i + 1}`;
    if (!TEMPLATES.includes(slide.tpl)) problems.push(`${where}: no template called "${slide.tpl}"`);
    for (const name of [slide.img, ...(slide.imgs ?? [])].filter(Boolean)) {
      if (!existsSync(resolve(photos, name))) problems.push(`${where}: ${name} isn't in ${photos}`);
      const crops = ['photo', 'stack'].includes(slide.tpl) || (slide.tpl === 'card' && !slide.whole);
      if (crops && /\.png$/i.test(name)) problems.push(`${where}: ${name} is a screenshot or diagram. Use "fit", or "whole": true on a card`);
    }
  });
}
if (problems.length) fail(problems.map((p) => `PROBLEM ${p}`).join('\n'));

const here = join(dirname(fileURLToPath(import.meta.url)), 'share');
const fill = (html, data) => html.replace('/*DATA*/null', () => JSON.stringify(data).replaceAll('<', '\\u003c'));
const template = await readFile(join(here, 'slides.html'), 'utf8');
const temp = await mkdtemp(join(tmpdir(), 'share-'));
const link = (name) => pathToFileURL(resolve(photos, name)).href;
try {
  for (const [set, slides] of Object.entries(sets)) {
    const story = set === 'story';
    const size = { width: 1080, height: story ? 1920 : 1350 };
    await rm(join(out, set), { recursive: true, force: true });
    await mkdir(join(out, set), { recursive: true });
    for (const [index, slide] of slides.entries()) {
      const data = {
        slide: { ...slide, img: slide.img && link(slide.img), imgs: slide.imgs?.map(link) },
        index,
        total: slides.length,
        handle,
        story,
      };
      const page = join(temp, 'slide.html');
      const shot = join(temp, 'slide.png');
      await writeFile(page, fill(template, data));
      await rm(shot, { force: true });
      execFileSync(CHROME, [
        '--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files',
        `--user-data-dir=${join(temp, 'chrome')}`, `--window-size=${size.width},${size.height}`,
        '--virtual-time-budget=6000', `--screenshot=${shot}`, pathToFileURL(page).href,
      ], { stdio: 'ignore', timeout: 60_000 });
      const done = join(out, set, `${index + 1}.jpg`);
      await sharp(shot).resize(size.width, size.height, { fit: 'cover', position: 'top' }).jpeg({ quality: 92 }).toFile(done);
      console.log(done);
    }
  }
  const NAMES = { photos: 'Photo carousel', slides: 'Designed slides', story: 'Story' };
  const preview = {
    title,
    sets: Object.entries(sets).map(([set, slides]) => ({
      name: NAMES[set],
      ...text[set],
      images: slides.map((_, i) => `${set}/${i + 1}.jpg`),
    })),
  };
  await writeFile(join(out, 'preview.html'), fill(await readFile(join(here, 'preview.html'), 'utf8'), preview));
  console.log(join(out, 'preview.html'));
} finally {
  await rm(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}

function fail(message) {
  console.error(message);
  process.exit(1);
}
