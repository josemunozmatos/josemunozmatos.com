// Get a post's images ready for the site: turn each photo upright, shrink it
// to at most 2400px on its long side, and drop all metadata (camera, date, GPS).
// Used by the publish command (.claude/skills/publish/SKILL.md).
//
//   node scripts/prepare-images.mjs src/content/blog/<slug>
//
// Works in place on every .jpg, .jpeg, .png and .webp in the folder (not in
// subfolders). Run it after any device-frame step: a framed screenshot is a PNG
// and only gets shrunk. Prints one line per image and a JSON summary at the end.

import { readdir, readFile, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import sharp from 'sharp';

const MAX = 2400;
const dir = process.argv[2];
if (!dir) {
  console.error('Usage: node scripts/prepare-images.mjs <post folder>');
  process.exit(1);
}

const results = [];
for (const name of (await readdir(dir)).sort()) {
  const ext = extname(name).toLowerCase();
  if (!['.jpg', '.jpeg', '.png', '.webp'].includes(ext)) continue;
  const path = join(dir, name);
  const input = await readFile(path);
  const before = await sharp(input).metadata();
  // rotate() with no angle applies the EXIF orientation, then output carries no
  // metadata at all, because sharp only keeps it when asked (withMetadata).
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
    // The GPS block is EXIF tag 0x8825, in either byte order.
    hadGps: Boolean(before.exif && (before.exif.includes(Buffer.from([0x88, 0x25])) || before.exif.includes(Buffer.from([0x25, 0x88])))),
    metadataLeft: Boolean(after.exif),
  };
  results.push(row);
  console.log(`${name}: ${row.from} → ${row.to}, ${row.kb} KB${row.hadGps ? ', GPS removed' : ''}`);
}
console.log(JSON.stringify({ images: results.length, results }));
