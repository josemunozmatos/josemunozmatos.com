// Turn a photo-grid block in Markdown into rows of photos that share a height.
// Nothing is cropped: each photo's shape decides how wide it is in its row.
//
//   <div class="photo-grid">
//
//   ![alt](./post-1.jpg)
//   ![alt](./post-2.jpg)
//   ![alt](./post-3.jpg)
//
//   An optional caption for the whole group, [links](https://…) included.
//
//   </div>
//
// Photos on lines right after each other: the rows are picked here (up to 3 per row).
// Blank lines between photos: each group of lines is its own row, as written.
// The order never changes, and phones keep the same rows.
//
// <div class="photo-swipe"> takes the same content and makes one row to swipe through.
// The photos share a height and the next one always peeks in. Each photo can have its
// own caption, ![alt](./post-1.jpg "Caption"), next to or instead of the group's. The arrows and the
// counter come from photo-swipe.ts, so feed readers just get the photos.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { imageMetadata } from 'astro/assets/utils';
import { captionChildren } from './rehype-figures.mjs';

const OPEN = /^<div class="photo-(grid|swipe)">$/;
const CLOSE = /^<\/div>$/;
const MAX_PER_ROW = 3;
// The row height that looks best, as a share of the grid's width (about 300px of 630).
const IDEAL_HEIGHT = 0.47;
// Swipe row: the tallest it gets and the widest a photo gets, as shares of the row's width.
const SWIPE_HEIGHT = 0.75;
const SWIPE_WIDTH = 0.85;

const isSpace = (node) => node.type === 'text' && !node.value.trim();
const isRaw = (node, pattern) => node?.type === 'raw' && pattern.test(node.value.trim());

export default function rehypePhotoGroups() {
  return async (tree, file) => {
    for (let start = 0; start < tree.children.length; start++) {
      if (!isRaw(tree.children[start], OPEN)) continue;
      const end = tree.children.findIndex((node, i) => i > start && isRaw(node, CLOSE));
      if (end < 0) throw new Error(`${file.path}: a photo group needs a closing </div> with a blank line above it.`);
      const kind = tree.children[start].value.trim().match(OPEN)[1];
      const { photos, caption } = await readGroup(tree.children.slice(start + 1, end), file);
      const figure = kind === 'swipe' ? buildSwipe(photos.flat(), caption) : buildGrid(photos, caption, file);
      tree.children.splice(start, end - start + 1, figure);
    }
  };
}

const element = (tagName, properties, children) => ({ type: 'element', tagName, properties, children });
const figure = (kind, properties, children, caption) =>
  element('figure', { className: [`photo-${kind}`] }, [
    element('div', { className: [`photo-${kind}-photos`], ...properties }, children),
    ...(caption ? [element('figcaption', {}, caption)] : []),
  ]);

// The photos, in the groups they were written in, and the caption.
async function readGroup(blocks, file) {
  const groups = [];
  let caption;
  for (const block of blocks.filter((node) => !isSpace(node))) {
    const kids = (block.children ?? []).filter((node) => !isSpace(node) && node.tagName !== 'br');
    if (block.tagName === 'p' && kids.length && kids.every((node) => node.tagName === 'img')) {
      if (caption) throw new Error(`${file.path}: the caption of a photo group goes after its last photo.`);
      groups.push(kids);
    } else if (block.tagName === 'p' && !caption && !kids.some((node) => node.tagName === 'img')) {
      caption = block.children;
    } else {
      throw new Error(`${file.path}: a photo group can only hold photos and one caption paragraph.`);
    }
  }
  if (!groups.length) throw new Error(`${file.path}: a photo group has no photos.`);

  const photos = await Promise.all(groups.map((group) => Promise.all(group.map((img) => measure(img, file)))));
  return { photos, caption };
}

function buildGrid(photos, caption, file) {
  // One group: pick the rows. Several: each one is a row.
  const rows = photos.length === 1 ? pickRows(photos[0]) : photos;
  for (const row of rows) {
    for (const { img, ratio } of row) {
      const share = ratio / sum(row);
      if (img.properties.title) throw new Error(`${file.path}: photos in a photo-grid can't have their own captions. Use one caption for the group, or a photo-swipe.`);
      img.properties.style = `--share:${floor(share)};--gaps:${row.length - 1}`;
      img.properties.sizes = `(max-width: 767px) ${Math.ceil(share * 100)}vw, ${Math.ceil(share * 630)}px`;
    }
  }

  return figure('grid', {}, photos.flat().map(({ img }) => img), caption);
}

function buildSwipe(photos, caption) {
  const height = Math.min(SWIPE_HEIGHT, SWIPE_WIDTH / Math.max(...photos.map(({ ratio }) => ratio)));
  const items = photos.map(({ img, ratio }) => {
    const share = height * ratio;
    const text = img.properties.title;
    delete img.properties.title;
    img.properties.sizes = `(max-width: 767px) ${Math.ceil(share * 100)}vw, ${Math.ceil(share * 630)}px`;
    const style = `--share:${floor(share)}`;
    return text
      ? element('figure', { style }, [img, element('figcaption', {}, captionChildren(String(text)))])
      : element('div', { style }, [img]);
  });
  // Focusable, so the arrow keys scroll it.
  return figure('swipe', { tabIndex: 0, role: 'group', ariaLabel: `${photos.length} photos, scroll sideways` }, items, caption);
}

async function measure(img, file) {
  const src = decodeURI(String(img.properties.src));
  if (/^(https?:)?\/\//.test(src)) throw new Error(`${file.path}: grouped photos must be files in the post's folder (${src}).`);
  const { width, height } = await imageMetadata(await readFile(path.resolve(path.dirname(file.path), src)), src);
  return { img, ratio: width / height };
}

const sum = (row) => row.reduce((total, photo) => total + photo.ratio, 0);
// Rounded down, so a row never adds up to more than 100% and wraps.
const floor = (share) => Math.floor(share * 1e5) / 1e5;

// Try every way to split the photos into rows, in order, and keep the one
// whose row heights are closest to the ideal.
function pickRows(photos) {
  const best = [{ cost: 0, rows: [] }];
  for (let end = 1; end <= photos.length; end++) {
    for (let size = 1; size <= Math.min(MAX_PER_ROW, end); size++) {
      const row = photos.slice(end - size, end);
      const before = best[end - size];
      const cost = before.cost + Math.log(1 / sum(row) / IDEAL_HEIGHT) ** 2;
      if (!best[end] || cost < best[end].cost) best[end] = { cost, rows: [...before.rows, row] };
    }
  }
  return best[photos.length].rows;
}
