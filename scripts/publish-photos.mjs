// Straighten, crop and gently brighten a post's photos. Used by the publish
// command (.claude/skills/publish/SKILL.md), before the images are shrunk.
//
//   node scripts/publish-photos.mjs <post folder> <recipe.json> [--compare folder]
//
// Claude looks at every image and writes the recipe; this script does the
// pixels, so the same recipe always gives the same picture. It only turns,
// crops and changes brightness: nothing in a photo is ever added, removed or
// redrawn. Images that aren't in the recipe are left alone.
//
// recipe.json, one entry per file, every field optional:
//   {
//     "my-post-3.jpg": {
//       "level": [x1, y1, x2, y2],  an edge that should be perfectly level or
//                                   upright; the photo is turned to match it
//       "keep": [x1, y1, x2, y2],   the part that must stay in the picture
//       "ratio": "3:2",             the shape of the result (grows around "keep")
//       "light": true               gentle brightness and contrast (photos only)
//     }
//   }
// Positions are pixels in the upright original, from the top left corner.
//
// --compare writes a before/after picture of each image into that folder.
// Prints one line per image, then a JSON report on the last line.

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { basename, extname, join } from 'node:path';
import sharp from 'sharp';

const MAX_TURN = 10; // degrees; more than this is a wrong edge, not a crooked photo
const MIN_WIDTH = 1260; // the post column (630px) on a sharp screen
const args = process.argv.slice(2);
const at = args.indexOf('--compare');
const compare = at >= 0 ? args.splice(at, 2)[1] : undefined;
const [dir, recipeFile] = args;
if (!dir || !recipeFile || (at >= 0 && !compare)) {
  console.error('Usage: node scripts/publish-photos.mjs <post folder> <recipe.json> [--compare folder]');
  process.exit(1);
}

const recipe = JSON.parse(await readFile(recipeFile, 'utf8'));
const report = { images: [], warnings: [], problems: [] };
if (compare) await mkdir(compare, { recursive: true });

for (const [name, steps] of Object.entries(recipe)) {
  try {
    if (name !== basename(name)) throw new Error('use a file name, not a path');
    const row = await edit(name, steps);
    report.images.push(row);
    console.log(`${name}: ${row.from} → ${row.to}, turned ${row.turned}°${row.light ? `, light ${row.light}` : ''}`);
  } catch (e) {
    report.problems.push(`${name}: not changed (${e.message})`);
  }
}
console.log(JSON.stringify(report));
process.exitCode = report.problems.length ? 1 : 0;

async function edit(name, { level, keep, ratio, light, ...unknown }) {
  if (Object.keys(unknown).length) throw new Error(`unknown field "${Object.keys(unknown)[0]}"`);
  const path = join(dir, name);
  const ext = extname(name).toLowerCase();
  if (!['.jpg', '.jpeg', '.png', '.webp'].includes(ext)) throw new Error('only JPEG, PNG and WebP');
  // Apply the camera's orientation first, so positions match what you see.
  const { data: upright, info: size } = await sharp(await readFile(path)).rotate().keepMetadata().png().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = size;

  const box = keep ?? [0, 0, w, h];
  if (box[0] < 0 || box[1] < 0 || box[2] > w || box[3] > h || box[0] >= box[2] || box[1] >= box[3]) throw new Error(`"keep" is outside the ${w}x${h} image`);

  const turn = level ? -tilt(level) : 0;
  if (Math.abs(turn) > MAX_TURN) throw new Error(`"level" would turn it ${turn.toFixed(1)}°, pick another edge`);
  const turned = turn ? await sharp(upright).rotate(turn, { background: '#000' }).keepMetadata().png().toBuffer({ resolveWithObject: true }) : { data: upright, info: size };

  const area = cropArea(box, ratio, turn, w, h, turned.info);
  let image = sharp(turned.data).extract(area).keepMetadata();
  let lightNote;
  if (light) {
    const { gain, offset } = await levels(await sharp(turned.data).extract(area).removeAlpha().toBuffer());
    image = image.linear(gain, offset);
    lightNote = `x${gain.toFixed(2)}`;
  }
  // High quality here: publish-images.mjs does the final compression.
  if (ext === '.png') image = image.png();
  else if (ext === '.webp') image = image.webp({ quality: 95 });
  else image = image.jpeg({ quality: 95 });
  const output = await image.toBuffer();
  await writeFile(path, output);

  if (area.width < Math.min(MIN_WIDTH, w)) report.warnings.push(`${name}: only ${area.width}px wide after the crop, it may look soft`);
  if (compare) await sideBySide(upright, output, join(compare, name.replace(/\.\w+$/, '.jpg')));
  return { file: name, from: `${w}x${h}`, to: `${area.width}x${area.height}`, turned: Number(turn.toFixed(2)), light: lightNote };
}

// How far a line is from level (or upright, whichever is closer), in degrees.
function tilt([x1, y1, x2, y2]) {
  const angle = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  return angle - Math.round(angle / 90) * 90;
}

// The crop in the turned image: around "keep", in the asked shape, and never
// reaching the empty corners that turning a photo leaves.
function cropArea(box, ratio, turn, w, h, canvas) {
  const rad = (turn * Math.PI) / 180;
  const [cos, sin] = [Math.cos(rad), Math.sin(rad)];
  const [cx, cy] = [canvas.width / 2, canvas.height / 2];
  const points = [[box[0], box[1]], [box[2], box[1]], [box[0], box[3]], [box[2], box[3]]].map(([x, y]) => [
    cx + (x - w / 2) * cos - (y - h / 2) * sin,
    cy + (x - w / 2) * sin + (y - h / 2) * cos,
  ]);
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);

  // Whether a rectangle in the turned image is inside the original photo.
  const inside = (l, t, cw, ch) =>
    [[l, t], [l + cw, t], [l, t + ch], [l + cw, t + ch]].every(([x, y]) => {
      const px = (x - cx) * cos + (y - cy) * sin;
      const py = -(x - cx) * sin + (y - cy) * cos;
      return Math.abs(px) <= w / 2 + 0.01 && Math.abs(py) <= h / 2 + 0.01;
    });

  let cw = Math.max(...xs) - Math.min(...xs);
  let ch = Math.max(...ys) - Math.min(...ys);
  if (ratio) {
    const [a, b] = ratio.split(':').map(Number);
    if (!(a > 0 && b > 0)) throw new Error(`"ratio" should look like "3:2"`);
    if (cw / ch < a / b) cw = (ch * a) / b;
    else ch = (cw * b) / a;
  }
  // Start centered on "keep". If a corner is empty, slide towards the middle of
  // the photo, and only then shrink, a little at a time.
  const [mx, my] = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  for (let scale = 1; scale > 0.5; scale -= 0.005) {
    for (let slide = 0; slide <= 1; slide += 0.02) {
      const [sw, sh] = [cw * scale, ch * scale];
      const left = mx + (cx - mx) * slide - sw / 2;
      const top = my + (cy - my) * slide - sh / 2;
      if (!inside(left, top, sw, sh)) continue;
      const l = Math.ceil(left - 0.01);
      const t = Math.ceil(top - 0.01);
      return { left: l, top: t, width: Math.min(Math.floor(sw), canvas.width - l), height: Math.min(Math.floor(sh), canvas.height - t) };
    }
  }
  throw new Error('no crop fits, make "keep" smaller or change the ratio');
}

// Stretch brightness so the darkest and lightest parts use the full range. The
// same change goes to every color, so colors stay true, and it is capped so a
// photo never looks "edited".
async function levels(buffer) {
  const { data } = await sharp(buffer).greyscale().raw().toBuffer({ resolveWithObject: true });
  const counts = new Array(256).fill(0);
  for (const v of data) counts[v]++;
  const at = (share) => {
    let seen = 0;
    return counts.findIndex((n) => (seen += n) >= data.length * share);
  };
  const low = Math.min(at(0.005), 16);
  const high = Math.max(at(0.99), 1);
  const gain = Math.min(Math.max(250 / Math.max(high - low, 1), 1), 1.18);
  return { gain, offset: -low * gain };
}

async function sideBySide(before, after, file) {
  const height = 700;
  const [a, b] = await Promise.all([before, after].map((x) => sharp(x).flatten({ background: '#fff' }).resize({ height }).toBuffer({ resolveWithObject: true })));
  await sharp({ create: { width: a.info.width + b.info.width + 24, height, channels: 3, background: '#fff' } })
    .composite([{ input: a.data, left: 0, top: 0 }, { input: b.data, left: a.info.width + 24, top: 0 }])
    .jpeg({ quality: 85 })
    .toFile(file);
}
