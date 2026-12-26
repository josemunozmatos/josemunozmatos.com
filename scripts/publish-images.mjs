// Turn a post's original images into the ones on the site. Used by the publish
// command (.claude/skills/publish/SKILL.md).
//
//   node scripts/publish-images.mjs <originals folder> <post folder>
//     [--download urls.json] [--recipe recipe.json] [--compare folder] [--no-frame] [--all]
//
// The originals are named by their place in the post (1.jpg, 2.png, 3-raw.png…)
// and stay outside the repo. They are only read, never changed, so this can be
// run again after any change and always starts from the best quality. The results
// go to the post folder as <slug>-1.jpg, <slug>-2.png…, replacing earlier ones.
//
// --download fetches each URL in urls.json (a JSON array, in post order) into the
// originals folder first. Craft links expire, so do it right away. To fetch only
// some, use an object with the photo numbers: { "7": "https://…" }.
//
// Only new or changed images are processed. <post folder name>.photos.json, next to
// the originals folder, remembers each original, its recipe and its result. If none
// of them changed, the image is listed as unchanged. --all does every image again.
//
// Then each image goes through these steps:
//   1. HEIC becomes JPEG (macOS sips), because browsers can't show HEIC.
//   2. If the recipe has it: straighten, crop, brighten. recipe.json is
//      { "3": { "straighten": […], "keep": […], "ratio": "3:2", "light": true } },
//      by image number; scripts/publish-photos.mjs explains the fields.
//   3. If not, and it's an unedited device screenshot: an Apple device frame
//      (frames CLI). Not camera photos, and not files named <number>-raw.
//   4. Turned upright, shrunk to 2400px at most on the long side, and saved with
//      no metadata at all (no camera, date or GPS).
// GIFs are copied as they are; videos are listed but not touched.
//
// An image that could be a device screenshot but got no frame is in "warnings".
//
// --compare writes a before/after picture of every image it edits with the recipe.
// Prints one line per image, then a JSON report on the last line. "images" and
// "unchanged" have the final file names for the Markdown; "problems" must be empty before publishing.

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import sharp from 'sharp';
import { cleanPhoto } from './publish-photos.mjs';

const MAX = 2400;
const NO_FRAMES = 'Framing skipped: the frames CLI is missing';
const SHARP_WIDTH = 1260; // the post column (630px) on a sharp screen
const STILLS = ['.jpg', '.jpeg', '.png', '.webp'];
const TYPES = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif', 'image/heic': '.heic', 'image/heif': '.heic', 'video/mp4': '.mp4', 'video/quicktime': '.mov' };

const { values: opt, positionals } = parseArgs({
  allowPositionals: true,
  options: { download: { type: 'string' }, recipe: { type: 'string' }, compare: { type: 'string' }, 'no-frame': { type: 'boolean' }, all: { type: 'boolean' } },
});
const [originals, post] = positionals.map((p) => resolve(p));
if (!post || originals === post) {
  console.error('Usage: node scripts/publish-images.mjs <originals folder> <post folder> [--download urls.json] [--recipe recipe.json] [--compare folder] [--no-frame] [--all]');
  process.exit(1);
}
const slug = basename(post);
const report = { images: [], unchanged: [], warnings: [], problems: [] };
const temp = await mkdtemp(join(tmpdir(), 'publish-images-'));
for (const dir of [originals, post, opt.compare]) if (dir) await mkdir(dir, { recursive: true });

if (opt.download) await download(JSON.parse(await readFile(opt.download, 'utf8')));

const recipe = opt.recipe ? JSON.parse(await readFile(opt.recipe, 'utf8')) : {};
const hash = (...parts) => parts.reduce((h, part) => h.update(part).update('\0'), createHash('sha256')).digest('hex');
// A change to the scripts themselves also means doing the images again.
const code = hash(...(await Promise.all(['publish-images.mjs', 'publish-photos.mjs'].map((f) => readFile(new URL(f, import.meta.url))))));
const recordFile = join(dirname(originals), `${slug}.photos.json`);
const record = JSON.parse(await readFile(recordFile, 'utf8').catch(() => '{}'));
const files = (await readdir(originals)).filter((n) => !n.startsWith('.')).sort((a, b) => parseInt(a) - parseInt(b));
const numbers = files.map((n) => n.match(/^(\d+)(-raw)?\.\w+$/i)?.[1]);
for (const n of Object.keys(recipe)) if (!numbers.includes(n)) report.problems.push(`The recipe has "${n}", but there is no original with that number`);
for (const [i, name] of files.entries()) {
  try {
    if (!numbers[i]) throw new Error('name it by its place in the post, like 3.jpg or 3-raw.png');
    if (numbers.indexOf(numbers[i]) !== i) throw new Error(`there are two originals numbered ${numbers[i]}`);
    await publishIfChanged(name, numbers[i]);
  } catch (e) {
    report.problems.push(`${name}: ${e.message.split('\n')[0]}`);
  }
}
await rm(temp, { recursive: true, force: true });
await writeFile(recordFile, `${JSON.stringify(record, null, 2)}\n`);
if (report.unchanged.length) console.log(`Unchanged: ${report.unchanged.join(', ')}`);
console.log(JSON.stringify(report));
process.exitCode = report.problems.length ? 1 : 0;

// Skip an image when its original, recipe and result are the same as last time. Its
// warnings are repeated, so none gets lost.
async function publishIfChanged(name, n) {
  const input = hash(await readFile(join(originals, name)), name, JSON.stringify(recipe[n] ?? null), String(!!opt['no-frame']), code);
  const last = record[n];
  if (!opt.all && last?.input === input) {
    const now = await readFile(join(post, last.file)).catch(() => undefined);
    if (now && hash(now) === last.output) {
      report.unchanged.push(last.file);
      report.warnings.push(...last.warnings);
      return;
    }
  }
  delete record[n];
  const before = { warnings: report.warnings.length, problems: report.problems.length };
  await publishImage(name, n);
  // Not remembered if it has a problem or the frames CLI was missing: try again next time.
  if (report.problems.length > before.problems || report.warnings.includes(NO_FRAMES)) return;
  const { file } = report.images.at(-1);
  record[n] = { file, input, output: hash(await readFile(join(post, file))), warnings: report.warnings.slice(before.warnings) };
}

async function publishImage(name, n) {
  let path = join(originals, name);
  let ext = extname(name).toLowerCase();
  if (['.mp4', '.mov', '.m4v'].includes(ext)) throw new Error('video: not handled, ask José');
  if (ext === '.gif') {
    if (recipe[n]) throw new Error('a GIF can\'t be edited, take it out of the recipe');
    return save(n, ext, await readFile(path), ['GIF left as is']);
  }
  const did = [];

  if (['.heic', '.heif'].includes(ext)) {
    path = join(temp, `${n}.jpg`);
    execFileSync('sips', ['-s', 'format', 'jpeg', join(originals, name), '--out', path], { stdio: 'ignore' });
    ext = '.jpg';
    did.push('HEIC to JPEG');
  }
  if (!STILLS.includes(ext)) throw new Error('not an image the site can show');

  const original = await readFile(path);
  let image = original;
  if (recipe[n]) {
    const clean = await cleanPhoto(original, recipe[n]);
    image = clean.output;
    did.push(clean.did);
    const { width, height, orientation } = await sharp(original).metadata();
    if (clean.width < Math.min(SHARP_WIDTH, orientation >= 5 ? height : width)) report.warnings.push(`${slug}-${n}: only ${clean.width}px wide after the crop, it may look soft`);
    if (opt.compare) await sideBySide(original, image, join(opt.compare, `${n}.jpg`));
    await warnUnframed(n, name, path, original);
  } else if (!opt['no-frame'] && !/-raw\./i.test(name)) {
    const framed = await frame(path, original);
    if (framed) {
      image = framed.output;
      ext = '.png'; // the frame has a transparent background
      did.push(framed.did);
    } else await warnUnframed(n, name, path, original);
  }

  // rotate() applies the camera's orientation. sharp writes no metadata unless asked.
  let final = sharp(image).rotate().resize({ width: MAX, height: MAX, fit: 'inside', withoutEnlargement: true });
  if (ext === '.png') final = final.png({ compressionLevel: 9 });
  else if (ext === '.webp') final = final.webp({ quality: 85 });
  else final = final.jpeg({ quality: 85, mozjpeg: true });
  await save(n, ext, await final.toBuffer(), did);
}

async function save(n, ext, output, did) {
  // An earlier run may have saved this image as another type.
  for (const old of await readdir(post)) if (old.startsWith(`${slug}-${n}.`)) await rm(join(post, old));
  const file = `${slug}-${n}${ext}`;
  await writeFile(join(post, file), output);
  const { width, height, exif, xmp, iptc } = await sharp(output).metadata();
  const kb = Math.round(output.length / 1024);
  if (ext !== '.gif' && (exif || xmp || iptc)) report.problems.push(`${file}: metadata is still in the file`);
  if (kb > 1500) report.problems.push(`${file}: still ${kb} KB, check it`);
  report.images.push({ file, size: `${width}x${height}`, kb, did });
  console.log(`${file}: ${width}x${height}, ${kb} KB${did.length ? ` (${did.join(', ')})` : ''}`);
}

async function download(urls) {
  const list = Array.isArray(urls) ? urls.map((url, i) => [i + 1, url]) : Object.entries(urls);
  for (const [n, url] of list) {
    try {
      const res = await fetch(url, { redirect: 'follow' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = Buffer.from(await res.arrayBuffer());
      const type = (res.headers.get('content-type') ?? '').split(';')[0].trim();
      const ext = TYPES[type] ?? { jpeg: '.jpg', png: '.png', webp: '.webp', gif: '.gif', heif: '.heic' }[(await sharp(data).metadata().catch(() => ({}))).format];
      if (!ext) throw new Error(`unknown file type "${type}"`);
      // The new file may be another type than the one it replaces.
      for (const old of await readdir(originals)) if (old.match(/^(\d+)(-raw)?\./)?.[1] === String(n)) await rm(join(originals, old));
      await writeFile(join(originals, `${n}${ext}`), data);
    } catch (e) {
      report.problems.push(`Image ${n} did not download: ${e.message}`);
    }
  }
}

// Put an unedited device screenshot in its device's frame; nothing for the rest.
async function frame(path, original) {
  let info;
  try {
    info = [JSON.parse(execFileSync('frames', ['--json', 'info', path], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }))].flat()[0];
  } catch (e) {
    if (e.code !== 'ENOENT') return undefined; // not a size it knows
    if (!report.warnings.includes(NO_FRAMES)) report.warnings.push(NO_FRAMES);
    return undefined;
  }
  if (!info?.device || !shapeFits(info) || (await isCameraPhoto(original))) return undefined;
  const res = JSON.parse(execFileSync('frames', ['--json', 'frame', path, '-o', temp], { encoding: 'utf8' }));
  return { output: await readFile(res.output), did: `framed: ${res.device}, ${res.color}` };
}

// Say so when an image that could be a device screenshot goes out with no frame. A
// resized or cropped copy (from Notion, a chat…) has a width no device has.
async function warnUnframed(n, name, path, original) {
  if (opt['no-frame'] || /-raw\./i.test(name) || (await isCameraPhoto(original))) return;
  const info = deviceOf(path);
  const { width, height } = await sharp(original).metadata();
  if (info?.device && shapeFits(info)) report.warnings.push(`${slug}-${n}: NOT FRAMED, the recipe turned it off. It's a full ${info.device} screenshot: take it out of the recipe`);
  else if (extname(name).toLowerCase() === '.png') report.warnings.push(`${slug}-${n}: NOT FRAMED, ${width}x${height} is no device's size. If it's a device screenshot, it was resized or cropped: get the original`);
}

function deviceOf(path) {
  try {
    return [JSON.parse(execFileSync('frames', ['--json', 'info', path], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }))].flat()[0];
  } catch {
    return undefined; // not a size it knows, or no frames CLI
  }
}

// The frames CLI matches on width alone, so a diagram can pass for a device. A
// real screenshot also has the screen's shape (long side / short side) and
// direction.
function shapeFits({ device, width, height }) {
  const shape = Math.max(width, height) / Math.min(width, height);
  const between = (min, max) => shape >= min && shape <= max;
  if (/portrait/i.test(device) && width > height) return false;
  if (/landscape/i.test(device) && height > width) return false;
  if (/duo/i.test(device)) return true; // folds, so it has several shapes
  if (/iphone/i.test(device)) return between(1.7, 2.3);
  if (/ipad/i.test(device)) return between(1.3, 1.56);
  if (/watch/i.test(device)) return height > width && between(1.1, 1.35);
  return width > height && between(1.52, 1.8); // Macs
}

// A camera photo has an exposure time in its EXIF; a screenshot doesn't.
async function isCameraPhoto(data) {
  const { exif } = await sharp(data).metadata();
  if (!exif || exif.includes(Buffer.from('Screenshot'))) return false;
  return exif.includes(Buffer.from([0x82, 0x9a])) || exif.includes(Buffer.from([0x9a, 0x82]));
}

async function sideBySide(before, after, file) {
  const height = 700;
  const [a, b] = await Promise.all([before, after].map((x) => sharp(x).rotate().flatten({ background: '#fff' }).resize({ height }).toBuffer({ resolveWithObject: true })));
  await sharp({ create: { width: a.info.width + b.info.width + 24, height, channels: 3, background: '#fff' } })
    .composite([{ input: a.data, left: 0, top: 0 }, { input: b.data, left: a.info.width + 24, top: 0 }])
    .jpeg({ quality: 85 })
    .toFile(file);
}
