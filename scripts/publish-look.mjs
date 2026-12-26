// Look at a post's photos without opening each one at full size, which is the
// most expensive part of publishing. Used by the publish command
// (.claude/skills/publish/SKILL.md).
//
//   node scripts/publish-look.mjs sheet <folder> <out.jpg> [--size 500] [--only 3,5]
//   node scripts/publish-look.mjs zoom <photo> <left,top,width,height> <out.jpg>
//
// sheet puts every image in the folder on one picture, each with its file name
// and its full size in pixels. It works on the originals, the finished photos and
// the before/after pictures. --size is the longest side of each one: 500 fits
// three in a row, 760 fits two. If they don't all fit, it makes more sheets
// (out-2.jpg…).
//
// zoom saves one part of a photo, for reading small text or exact positions.
// The numbers are pixels in the upright full-size photo, the same ones recipe.json
// uses, and it prints how to turn a spot in the zoom back into them.
//
// Nothing here changes a photo.

import { execFileSync } from 'node:child_process';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { parseArgs } from 'node:util';
import sharp from 'sharp';

const SIDE = 1560; // bigger pictures get shrunk before Claude sees them
const GAP = 10;
const LABEL = 24;
const IMAGES = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.heic', '.heif'];

const { values: opt, positionals } = parseArgs({
  allowPositionals: true,
  options: { size: { type: 'string', default: '500' }, only: { type: 'string' } },
});
const [mode, source, ...rest] = positionals;
if (mode === 'sheet' && rest.length === 1) await sheet(source, rest[0]);
else if (mode === 'zoom' && rest.length === 2) await zoom(source, rest[0].split(',').map(Number), rest[1]);
else {
  console.error('Usage: node scripts/publish-look.mjs sheet <folder> <out.jpg> [--size 500] [--only 3,5]\n       node scripts/publish-look.mjs zoom <photo> <left,top,width,height> <out.jpg>');
  process.exit(1);
}

async function sheet(folder, out) {
  const size = Math.min(Number(opt.size) || 500, SIDE);
  const only = opt.only?.split(',');
  // 3.jpg and 3-raw.png are number 3; so is my-post-3.jpg.
  const number = (name) => name.match(/(\d+)(-raw)?\.\w+$/i)?.[1];
  const all = (await readdir(folder)).filter((n) => !n.startsWith('.') && extname(n) && !n.endsWith('.md'));
  const names = all.filter((n) => IMAGES.includes(extname(n).toLowerCase()) && (!only || only.includes(number(n))));
  names.sort((a, b) => (number(a) ?? 0) - (number(b) ?? 0));
  const skipped = all.filter((n) => !IMAGES.includes(extname(n).toLowerCase()));
  if (skipped.length) console.log(`Not on the sheet: ${skipped.join(', ')}`);
  if (!names.length) throw new Error(`No images to show in ${folder}`);

  const columns = Math.max(1, Math.floor((SIDE + GAP) / (size + GAP)));
  const pages = [[]];
  let top = 0;
  for (let i = 0; i < names.length; i += columns) {
    const row = await Promise.all(names.slice(i, i + columns).map(async (name) => {
      const { data, width, height } = await open(join(folder, name));
      const small = await sharp(data).rotate().flatten({ background: '#fff' })
        .resize({ width: size, height: size, fit: 'inside', withoutEnlargement: true })
        .toBuffer({ resolveWithObject: true });
      return { label: `${name}  ${width}x${height}`, small };
    }));
    const height = LABEL + Math.max(...row.map((r) => r.small.info.height)) + GAP;
    if (top && top + height > SIDE) {
      pages.push([]);
      top = 0;
    }
    row.forEach(({ label, small }, c) => {
      const left = c * (size + GAP);
      pages.at(-1).push({ input: text(label, size), left, top }, { input: small.data, left, top: top + LABEL, bottom: top + height });
    });
    top += height;
  }
  for (const [i, parts] of pages.entries()) {
    const file = i ? out.replace(/(\.\w+)$/, `-${i + 1}$1`) : out;
    const height = Math.max(...parts.map((p) => p.bottom ?? 0));
    await sharp({ create: { width: columns * (size + GAP) - GAP, height, channels: 3, background: '#d8d8d8' } })
      .composite(parts.map(({ input, left, top }) => ({ input, left, top })))
      .jpeg({ quality: 85 })
      .toFile(file);
    console.log(file);
  }
}

async function zoom(photo, [left, top, width, height], out) {
  const { data, width: w, height: h } = await open(photo);
  if (![left, top, width, height].every(Number.isInteger) || left < 0 || top < 0 || width < 1 || height < 1 || left + width > w || top + height > h) {
    throw new Error(`That part doesn't fit: the photo is ${w}x${h}`);
  }
  const upright = await sharp(data).rotate().toBuffer();
  const { info } = await sharp(upright).extract({ left, top, width, height }).flatten({ background: '#fff' })
    .resize({ width: SIDE, height: SIDE, fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 90 })
    .toFile(out)
    .then((i) => ({ info: i }));
  const scale = width / info.width;
  console.log(`${out}: x = ${left} + ${scale.toFixed(3)} * zoom x, y = ${top} + ${scale.toFixed(3)} * zoom y`);
}

// The file, with its size the way it's seen (phones save photos sideways).
async function open(path) {
  let data;
  if (/\.hei[cf]$/i.test(path)) {
    const temp = await mkdtemp(join(tmpdir(), 'publish-look-'));
    execFileSync('sips', ['-s', 'format', 'jpeg', path, '--out', join(temp, 'photo.jpg')], { stdio: 'ignore' });
    data = await readFile(join(temp, 'photo.jpg'));
    await rm(temp, { recursive: true, force: true });
  } else data = await readFile(path);
  const { width, height, orientation } = await sharp(data).metadata();
  return orientation >= 5 ? { data, width: height, height: width } : { data, width, height };
}

function text(label, width) {
  const safe = label.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${LABEL}"><text x="4" y="17" font-family="Helvetica, Arial, sans-serif" font-size="15" font-weight="bold" fill="#111">${safe}</text></svg>`);
}
