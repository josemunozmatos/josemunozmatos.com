// The photo clean-up part of scripts/publish-images.mjs: straighten, crop and
// gently brighten one photo. Not a command of its own.
//
// Claude looks at the photo and writes the steps; this does the pixels, so the
// same steps always give the same picture. Nothing in a photo is ever added,
// removed or redrawn. Every step is optional, and positions are pixels in the
// upright original, from the top left corner:
//
//   "straighten": [x1,y1, x2,y2]
//        two points on one edge that should be level or upright. The photo is
//        turned. For a camera that was only tilted.
//   "straighten": [x1,y1, x2,y2, x3,y3, x4,y4]
//        the corners of something that is really a rectangle (a cabinet front, a
//        screen, a door): top left, top right, bottom right, bottom left. The
//        perspective is corrected so all four sides are level and upright. For a
//        photo taken from an angle, where turning fixes one edge and not another.
//   "keep": [left, top, right, bottom]   what must stay in the picture
//   "ratio": "3:2"                       the final shape, grown around "keep"
//   "light": true                        gentle brightness and contrast

import sharp from 'sharp';

const MAX_TURN = 10; // degrees; more is a wrong edge, not a crooked photo
const MAX_SHIFT = 0.12; // how far a corner may move, as a share of the photo's width

export async function cleanPhoto(input, { straighten, keep, ratio, light, ...unknown }) {
  if (Object.keys(unknown).length) throw new Error(`unknown field "${Object.keys(unknown)[0]}"`);
  // Apply the camera's orientation first, so positions match what you see.
  const { data, info } = await sharp(input).rotate().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h, channels } = info;
  const box = keep ?? [0, 0, w, h];
  if (box.length !== 4 || !box.every(Number.isFinite) || box[0] < 0 || box[1] < 0 || box[2] > w || box[3] > h || box[0] >= box[2] || box[1] >= box[3]) {
    throw new Error(`"keep" doesn't fit the ${w}x${h} image`);
  }

  const { map, note } = straighten ? straightener(straighten, w, h) : { map: [1, 0, 0, 0, 1, 0, 0, 0, 1] };
  const back = invert(map);
  const area = cropArea(box, ratio, map, back, w, h);
  const raw = { width: area.width, height: area.height, channels };
  const pixels = straighten ? warp(data, w, h, channels, back, area) : await sharp(data, { raw: info }).extract(area).raw().toBuffer();

  let image = sharp(pixels, { raw });
  if (light) {
    const { gain, offset } = await levels(pixels, raw);
    image = channels === 4 ? image.linear([gain, gain, gain, 1], [offset, offset, offset, 0]) : image.linear(gain, offset);
  }
  const output = await image.png({ compressionLevel: 1 }).toBuffer();
  return { output, did: [note, `cropped to ${area.width}x${area.height}`, light && 'brightened'].filter(Boolean).join(', '), width: area.width };
}

// The 3x3 matrix that moves each point of the photo to its straightened place.
function straightener(p, w, h) {
  if (!p.every(Number.isFinite)) throw new Error('"straighten" must be numbers');
  if (p.length === 4) {
    const angle = (Math.atan2(p[3] - p[1], p[2] - p[0]) * 180) / Math.PI;
    const turn = Math.round(angle / 90) * 90 - angle;
    if (Math.abs(turn) > MAX_TURN) throw new Error(`"straighten" would turn it ${turn.toFixed(1)}°, pick another edge`);
    const [c, s] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)];
    const [cx, cy] = [w / 2, h / 2];
    return { map: [c, -s, cx - c * cx + s * cy, s, c, cy - s * cx - c * cy, 0, 0, 1], note: `turned ${turn.toFixed(1)}°` };
  }
  if (p.length !== 8) throw new Error('"straighten" needs 2 points or 4 corners');
  const from = [[p[0], p[1]], [p[2], p[3]], [p[4], p[5]], [p[6], p[7]]];
  const [tl, tr, br, bl] = from;
  if (!(tl[0] < tr[0] && bl[0] < br[0] && tl[1] < bl[1] && tr[1] < br[1])) throw new Error('"straighten" corners go top left, top right, bottom right, bottom left');
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const [rw, rh] = [(dist(tl, tr) + dist(bl, br)) / 2, (dist(tl, bl) + dist(tr, br)) / 2];
  const [cx, cy] = [0, 1].map((i) => from.reduce((sum, q) => sum + q[i], 0) / 4);
  const to = [[cx - rw / 2, cy - rh / 2], [cx + rw / 2, cy - rh / 2], [cx + rw / 2, cy + rh / 2], [cx - rw / 2, cy + rh / 2]];
  const shift = Math.max(...from.map((q, i) => dist(q, to[i])));
  if (shift > w * MAX_SHIFT) throw new Error(`"straighten" would move a corner ${Math.round(shift)}px; the angle is too strong to correct`);
  return { map: fourPoints(from, to), note: 'perspective corrected' };
}

// Solve for the matrix that sends four points to four others.
function fourPoints(from, to) {
  const rows = from.flatMap(([x, y], i) => {
    const [u, v] = to[i];
    return [[x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]];
  });
  for (let i = 0; i < 8; i++) {
    const best = rows.slice(i).reduce((b, r, j) => (Math.abs(r[i]) > Math.abs(rows[b][i]) ? i + j : b), i);
    [rows[i], rows[best]] = [rows[best], rows[i]];
    if (Math.abs(rows[i][i]) < 1e-9) throw new Error('"straighten" corners are on one line');
    for (let j = 0; j < 8; j++) {
      if (j === i) continue;
      const f = rows[j][i] / rows[i][i];
      for (let k = i; k < 9; k++) rows[j][k] -= f * rows[i][k];
    }
  }
  return [...rows.map((r, i) => r[8] / r[i]), 1];
}

function invert([a, b, c, d, e, f, g, h, i]) {
  const m = [e * i - f * h, c * h - b * i, b * f - c * e, f * g - d * i, a * i - c * g, c * d - a * f, d * h - e * g, b * g - a * h, a * e - b * d];
  return m.map((v) => v / m[8]);
}

function apply(m, x, y) {
  const z = m[6] * x + m[7] * y + m[8];
  return [(m[0] * x + m[1] * y + m[2]) / z, (m[3] * x + m[4] * y + m[5]) / z];
}

// The crop, in the straightened picture: around "keep", in the asked shape, and
// never reaching the empty corners that straightening leaves.
function cropArea(box, ratio, map, back, w, h) {
  const corners = (l, t, r, b) => [[l, t], [r, t], [r, b], [l, b]];
  const kept = corners(...box).map(([x, y]) => apply(map, x, y));
  const [xs, ys] = [kept.map((p) => p[0]), kept.map((p) => p[1])];
  let cw = Math.max(...xs) - Math.min(...xs);
  let ch = Math.max(...ys) - Math.min(...ys);
  if (ratio) {
    const [a, b] = String(ratio).split(':').map(Number);
    if (!(a > 0 && b > 0)) throw new Error('"ratio" should look like "3:2"');
    if (cw / ch < a / b) cw = (ch * a) / b;
    else ch = (cw * b) / a;
  }
  const inside = (l, t, r, b) => corners(l, t, r, b).every(([x, y]) => {
    const [px, py] = apply(back, x, y);
    return px >= -0.01 && py >= -0.01 && px <= w + 0.01 && py <= h + 0.01;
  });
  // Start centered on "keep". If a corner is empty, slide towards the middle of
  // the photo, and only then shrink, a little at a time.
  const [mx, my] = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  const [cx, cy] = apply(map, w / 2, h / 2);
  for (let scale = 1; scale > 0.5; scale -= 0.005) {
    for (let slide = 0; slide <= 1; slide += 0.02) {
      const left = Math.ceil(mx + (cx - mx) * slide - (cw * scale) / 2 - 0.01);
      const top = Math.ceil(my + (cy - my) * slide - (ch * scale) / 2 - 0.01);
      const [width, height] = [Math.floor(cw * scale + 0.01), Math.floor(ch * scale + 0.01)];
      if (inside(left, top, left + width, top + height)) return { left, top, width, height };
    }
  }
  throw new Error('no crop fits, make "keep" smaller or change the ratio');
}

// Read every pixel of the crop from its place in the original (bicubic).
function warp(data, w, h, channels, back, { left, top, width, height }) {
  const out = Buffer.alloc(width * height * channels);
  const weights = (t) => [((-0.5 * t + 1) * t - 0.5) * t, (1.5 * t - 2.5) * t * t + 1, ((-1.5 * t + 2) * t + 0.5) * t, (0.5 * t - 0.5) * t * t];
  const clamp = (v, max) => (v < 0 ? 0 : v > max ? max : v);
  for (let y = 0, o = 0; y < height; y++) {
    for (let x = 0; x < width; x++, o += channels) {
      const [px, py] = apply(back, left + x + 0.5, top + y + 0.5);
      const [fx, fy] = [Math.floor(px - 0.5), Math.floor(py - 0.5)];
      const [wx, wy] = [weights(px - 0.5 - fx), weights(py - 0.5 - fy)];
      for (let c = 0; c < channels; c++) {
        let sum = 0;
        for (let j = 0; j < 4; j++) {
          const row = clamp(fy + j - 1, h - 1) * w;
          for (let i = 0; i < 4; i++) sum += data[(row + clamp(fx + i - 1, w - 1)) * channels + c] * wx[i] * wy[j];
        }
        out[o + c] = clamp(Math.round(sum), 255);
      }
    }
  }
  return out;
}

// Stretch brightness so the darkest and lightest parts use the full range. The
// same change goes to every color, so colors stay true, and it is capped so a
// photo never looks "edited".
async function levels(pixels, raw) {
  const { data, info } = await sharp(pixels, { raw }).removeAlpha().greyscale().raw().toBuffer({ resolveWithObject: true });
  const counts = new Array(256).fill(0);
  for (let i = 0; i < data.length; i += info.channels) counts[data[i]]++;
  const total = data.length / info.channels;
  const at = (share) => {
    let seen = 0;
    return counts.findIndex((n) => (seen += n) >= total * share);
  };
  const low = Math.min(at(0.005), 16);
  const high = Math.max(at(0.99), 1);
  const gain = Math.min(Math.max(250 / Math.max(high - low, 1), 1), 1.18);
  return { gain, offset: -low * gain };
}
