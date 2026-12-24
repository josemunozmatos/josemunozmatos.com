// Get a post's images ready for the site, in one run. Used by the publish
// command (.claude/skills/publish/SKILL.md).
//
//   node scripts/publish-images.mjs <post folder> [--download urls.json] [--slug name] [--no-frame] [--prepare]
//
// Steps, in this order (the order matters):
//   1. --download: fetch each URL in urls.json (a JSON array, in post order) into
//      the folder as <slug>-1.jpg, <slug>-2.png… The real file type decides the
//      extension. Craft and Notion links expire, so run this right away.
//   2. HEIC photos become JPEG (macOS sips), because browsers can't show HEIC.
//   3. Device screenshots get an Apple device frame (frames CLI). Only unedited
//      screenshots match a device's size and shape, so this runs before any resizing. A file
//      whose name ends in -raw is left unframed. Camera photos are never framed.
//   4. Every image is turned upright, shrunk to 2400px at most on its long
//      side, and saved with no metadata at all (no camera, date or GPS).
//   --prepare stops after step 2, so the photos can be looked at and cleaned up
//   (scripts/publish-photos.mjs) at full size. Then run this again without it.
//   GIFs are left as they are (resizing would break the animation); videos are
//   listed but not touched.
//
// Prints one line per image, then a JSON report on the last line: renamed
// files (update the Markdown to match), framed files, sizes, and problems.

import { execFileSync } from 'node:child_process';
import { readdir, readFile, rename, rm, writeFile, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, extname, join } from 'node:path';
import sharp from 'sharp';

const MAX = 2400;
const args = process.argv.slice(2);
const dir = args.find((a) => !a.startsWith('--') && args[args.indexOf(a) - 1] !== '--download' && args[args.indexOf(a) - 1] !== '--slug');
const opt = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
if (!dir) {
  console.error('Usage: node scripts/publish-images.mjs <post folder> [--download urls.json] [--slug name] [--no-frame] [--prepare]');
  process.exit(1);
}
const slug = opt('--slug') ?? basename(dir);
const report = { downloaded: [], renamed: [], framed: [], notFramed: [], images: [], skipped: [], problems: [] };

// 1. Download
const TYPES = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif', 'image/heic': '.heic', 'image/heif': '.heic', 'video/mp4': '.mp4', 'video/quicktime': '.mov' };
if (opt('--download')) {
  const urls = JSON.parse(await readFile(opt('--download'), 'utf8'));
  for (const [i, url] of urls.entries()) {
    try {
      const res = await fetch(url, { redirect: 'follow' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      const type = (res.headers.get('content-type') ?? '').split(';')[0].trim();
      const ext = TYPES[type] ?? (await sniff(buf));
      if (!ext) throw new Error(`unknown file type "${type}"`);
      const name = `${slug}-${i + 1}${ext}`;
      await writeFile(join(dir, name), buf);
      report.downloaded.push({ n: i + 1, url, file: name });
      console.log(`downloaded ${name}`);
    } catch (e) {
      report.problems.push(`Image ${i + 1} (${url}) did not download: ${e.message}`);
    }
  }
}

async function sniff(buf) {
  try {
    const { format } = await sharp(buf).metadata();
    return { jpeg: '.jpg', png: '.png', webp: '.webp', gif: '.gif', heif: '.heic' }[format];
  } catch {
    return undefined;
  }
}

// 2. HEIC to JPEG
for (const name of await readdir(dir)) {
  if (!['.heic', '.heif'].includes(extname(name).toLowerCase())) continue;
  const jpg = name.replace(/\.(heic|heif)$/i, '.jpg');
  try {
    execFileSync('sips', ['-s', 'format', 'jpeg', join(dir, name), '--out', join(dir, jpg)], { stdio: 'ignore' });
    await rm(join(dir, name));
    report.renamed.push({ from: name, to: jpg, why: 'HEIC to JPEG' });
  } catch {
    report.problems.push(`${name}: could not convert HEIC to JPEG`);
  }
}

if (args.includes('--prepare')) {
  console.log(JSON.stringify(report));
  process.exit(0);
}

// 3. Frame device screenshots
const stills = async () => (await readdir(dir)).filter((n) => ['.jpg', '.jpeg', '.png', '.webp'].includes(extname(n).toLowerCase())).sort(byNumber);
if (!args.includes('--no-frame')) {
  let info = [];
  try {
    const files = (await stills()).map((n) => join(dir, n));
    if (files.length) info = [JSON.parse(execFileSync('frames', ['--json', 'info', ...files], { encoding: 'utf8' }))].flat();
  } catch (e) {
    report.problems.push(`Framing skipped: the frames CLI is missing or failed (${e.message.split('\n')[0]})`);
  }
  const out = await mkdtemp(join(tmpdir(), 'frames-'));
  for (const item of info) {
    const name = basename(item.file);
    if (!item.device) continue;
    const stem = name.slice(0, -extname(name).length);
    if (/-raw$/i.test(stem)) {
      report.notFramed.push({ file: name, why: 'name ends in -raw' });
      continue;
    }
    if (!shapeFits(item)) {
      report.notFramed.push({ file: name, why: `as wide as ${item.device}, but not its shape` });
      continue;
    }
    if (await isCameraPhoto(join(dir, name))) {
      report.notFramed.push({ file: name, why: `camera photo that happens to match ${item.device}` });
      continue;
    }
    try {
      const res = JSON.parse(execFileSync('frames', ['--json', 'frame', join(dir, name), '-o', out], { encoding: 'utf8' }));
      const png = `${stem}.png`;
      await rm(join(dir, name));
      await rename(res.output, join(dir, png));
      report.framed.push({ file: png, device: res.device, color: res.color });
      if (png !== name) report.renamed.push({ from: name, to: png, why: 'framed (transparent PNG)' });
      console.log(`framed ${png} (${res.device}, ${res.color})`);
    } catch (e) {
      report.problems.push(`${name}: framing failed (${e.message.split('\n')[0]})`);
    }
  }
  await rm(out, { recursive: true, force: true });
}

// The frames CLI matches on width alone, so a diagram or a cropped photo can pass
// for a device. A real screenshot also has the screen's shape (long side / short
// side) and direction.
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

// A camera photo has exposure data in its EXIF; a screenshot doesn't.
async function isCameraPhoto(path) {
  const { exif } = await sharp(path).metadata();
  if (!exif) return false;
  if (exif.includes(Buffer.from('Screenshot'))) return false;
  return exif.includes(Buffer.from([0x82, 0x9a])) || exif.includes(Buffer.from([0x9a, 0x82])); // ExposureTime tag
}

// 4. Upright, shrink, strip metadata
for (const name of await stills()) {
  const path = join(dir, name);
  const ext = extname(name).toLowerCase();
  try {
    const input = await readFile(path);
    const before = await sharp(input).metadata();
    // rotate() applies the EXIF orientation. sharp writes no metadata unless asked.
    let image = sharp(input).rotate().resize({ width: MAX, height: MAX, fit: 'inside', withoutEnlargement: true });
    if (ext === '.png') image = image.png({ compressionLevel: 9 });
    else if (ext === '.webp') image = image.webp({ quality: 85 });
    else image = image.jpeg({ quality: 85, mozjpeg: true });
    const output = await image.toBuffer();
    await writeFile(path, output);
    const after = await sharp(output).metadata();
    const row = {
      file: name,
      from: `${before.width}x${before.height}`,
      to: `${after.width}x${after.height}`,
      kb: Math.round(output.length / 1024),
      gpsRemoved: Boolean(before.exif && (before.exif.includes(Buffer.from([0x88, 0x25])) || before.exif.includes(Buffer.from([0x25, 0x88])))),
      metadataLeft: Boolean(after.exif || after.xmp || after.iptc),
    };
    if (row.metadataLeft) report.problems.push(`${name}: metadata is still in the file`);
    if (row.kb > 1500) report.problems.push(`${name}: still ${row.kb} KB, check it`);
    report.images.push(row);
    console.log(`${name}: ${row.from} → ${row.to}, ${row.kb} KB${row.gpsRemoved ? ', GPS removed' : ''}`);
  } catch (e) {
    report.problems.push(`${name}: could not process (${e.message})`);
  }
}

for (const name of await readdir(dir)) {
  const ext = extname(name).toLowerCase();
  if (ext === '.gif') report.skipped.push({ file: name, why: 'GIF left as is' });
  if (['.mp4', '.mov', '.m4v'].includes(ext)) report.skipped.push({ file: name, why: 'video: not handled, ask José' });
}

function byNumber(a, b) {
  const n = (s) => Number(s.match(/-(\d+)(?:-raw)?\.\w+$/)?.[1] ?? 0);
  return n(a) - n(b) || a.localeCompare(b);
}

console.log(JSON.stringify(report));
