// Turns src/styles/tokens.css into W3C Design Tokens (DTCG) JSON files in tokens/,
// for Figma's variables. tokens.css stays the only source: never edit tokens/ by hand.
//
//   npm run tokens          write the files
//   npm run tokens:check    fail if the files don't match tokens.css (CI runs this)
//
// The files map to three Figma variable collections:
//   base.tokens.json                                  Base (one mode): raw values
//   theme.light.tokens.json, theme.dark.tokens.json   Theme (Light, Dark): purpose and component colors
//   screen.mobile.tokens.json, screen.desktop.tokens.json
//                                                     Screen (Mobile, Desktop): purpose and component sizes,
//                                                     fluid ones at a 480px and a 768px window
//
// Groups come from the "---------- Name ----------" comments in tokens.css, and each
// token keeps its CSS name, so blue-500 in Figma is --blue-500 in code. Purpose and
// component tokens point at base tokens with {Group.name} references. Sizes are in px
// (1rem = 16px), because Figma's variables have no rem.

import { readFile, writeFile, mkdir } from 'node:fs/promises';

const SOURCE = new URL('../src/styles/tokens.css', import.meta.url);
const OUT = new URL('../tokens/', import.meta.url);
const ROOT_PX = 16;
const SCREENS = { mobile: 480, desktop: 768 };
const FONT_FAMILIES = { '--font-inter': ['Inter', 'sans-serif'] }; // set in astro.config.mjs

const fail = (message) => {
  throw new Error(`tokens.css: ${message}`);
};

// ---------- Read tokens.css ----------

function parse(css) {
  const root = css.match(/:root\s*\{([\s\S]*?)\n {2}\}/)?.[1] ?? fail('no :root block');
  const tokens = [];
  let layer = null;
  let group = null;
  let comment = null;
  for (const raw of root.split('\n')) {
    const line = raw.trim();
    const layerMatch = line.match(/^\/\*\s*=+\s*\d\.\s*(\w+)\s*=+\s*\*\/$/);
    const groupMatch = line.match(/^\/\*\s*-+\s*(.+?)\s*-+\s*\*\/$/);
    const tokenMatch = line.match(/^--([\w-]+):\s*(.+?);\s*(?:\/\*\s*(.*?)\s*\*\/)?$/);
    if (layerMatch) [layer, group, comment] = [layerMatch[1].toLowerCase(), null, null];
    else if (groupMatch) [group, comment] = [groupMatch[1], null];
    else if (tokenMatch) {
      const [, name, value, trailing] = tokenMatch;
      if (!layer || !group) fail(`--${name} is outside a "---------- Group ----------" section`);
      tokens.push({ name, value, layer, group, description: trailing ?? comment ?? undefined });
      comment = null;
    } else if (line.startsWith('/*') && line.endsWith('*/')) comment = line.slice(2, -2).trim();
    else if (line.startsWith('/*') || line.startsWith('--')) fail(`can't read this line: ${line}`);
  }
  return tokens;
}

// ---------- Values ----------

const round = (n, places = 4) => Math.round(n * 10 ** places) / 10 ** places;
const hex2 = (n) => Math.round(n).toString(16).padStart(2, '0');

function color(value) {
  let rgb;
  let alpha = 1;
  const hex = value.match(/^#([0-9a-f]{6})$/i);
  const fn = value.match(/^rgb\(\s*(\d+)\s+(\d+)\s+(\d+)\s*(?:\/\s*([\d.]+)(%?))?\s*\)$/);
  if (hex) rgb = [0, 2, 4].map((i) => parseInt(hex[1].slice(i, i + 2), 16));
  else if (fn) {
    rgb = fn.slice(1, 4).map(Number);
    if (fn[4]) alpha = round(Number(fn[4]) / (fn[5] ? 100 : 1));
  } else return null;
  return {
    colorSpace: 'srgb',
    components: rgb.map((c) => round(c / 255)),
    ...(alpha < 1 && { alpha }),
    hex: `#${rgb.map(hex2).join('')}`,
  };
}

function px(value) {
  const m = value.match(/^(-?[\d.]+)(rem|px)$/);
  if (!m) return null;
  return round(Number(m[1]) * (m[2] === 'rem' ? ROOT_PX : 1));
}

function shadow(value) {
  const m = value.match(/^(-?[\d.]+)(?:px)? (-?[\d.]+)(?:px)? ([\d.]+)(?:px)?(?: ([\d.]+)(?:px)?)? (rgb\(.+\))$/);
  if (!m) return null;
  const dim = (n) => ({ value: Number(n ?? 0), unit: 'px' });
  return {
    color: color(m[5]),
    offsetX: dim(m[1]),
    offsetY: dim(m[2]),
    blur: dim(m[3]),
    spread: dim(m[4]),
  };
}

function fontFamily(value) {
  const ref = value.match(/^var\((--[\w-]+)\)$/)?.[1];
  if (ref) return FONT_FAMILIES[ref] ?? fail(`unknown font variable ${ref}`);
  return value.split(',').map((f) => f.trim().replace(/^'(.*)'$/, '$1'));
}

// ---------- Build ----------

function build(tokens) {
  const byName = new Map(tokens.map((t) => [t.name, t]));
  const ref = (name) => {
    const t = byName.get(name) ?? fail(`unknown token --${name}`);
    return `{${t.group}.${t.name}}`;
  };
  const varName = (v) => v.match(/^var\(--([\w-]+)\)$/)?.[1];

  // A value in px, for a literal size or a reference to a size token.
  const sizeOf = (v) => {
    const name = varName(v);
    if (name) return sizeOf(byName.get(name)?.value ?? fail(`unknown token --${name}`));
    return px(v) ?? fail(`not a size: ${v}`);
  };

  // clamp(min, a rem + b vw, max) at a window width, as a reference when it lands on min or max.
  const clampAt = (value, width) => {
    const m = value.match(/^clamp\((.+?),\s*(-?[\d.]+)rem\s*([+-])\s*([\d.]+)vw,\s*(.+)\)$/);
    if (!m) fail(`can't read ${value}`);
    const [, min, rem, sign, vw, max] = m;
    const ideal = Number(rem) * ROOT_PX + (sign === '-' ? -1 : 1) * Number(vw) * (width / 100);
    const [lo, hi] = [sizeOf(min), sizeOf(max)];
    // Some fluid tokens shrink as the window grows, so min can be the larger end.
    const clamped = Math.min(Math.max(ideal, Math.min(lo, hi)), Math.max(lo, hi));
    for (const end of [min, max]) {
      if (varName(end) && Math.abs(sizeOf(end) - clamped) < 0.05) return ref(varName(end));
    }
    return { value: round(clamped, 2), unit: 'px' };
  };

  // One token's type and value for one mode (mode is only used by light-dark() and clamp()).
  // Font families (--font-sans, --font-mono), not font sizes (--font-size-*).
  const isFamily = (name) => name.startsWith('font-') && !name.startsWith('font-size-');
  const resolve = (t, mode) => {
    const v = t.value;
    const lightDark = v.match(/^light-dark\((var\(--[\w-]+\)),\s*(var\(--[\w-]+\))\)$/);
    if (lightDark) return { $type: 'color', $value: ref(varName(lightDark[mode === 'dark' ? 2 : 1])) };
    if (v.startsWith('clamp(')) return { $type: 'dimension', $value: clampAt(v, SCREENS[mode]) };
    const alias = varName(v);
    if (alias && !isFamily(t.name)) {
      return { ...resolve(byName.get(alias), mode), $value: ref(alias) };
    }
    if (isFamily(t.name)) return { $type: 'fontFamily', $value: fontFamily(v) };
    if (t.name.startsWith('weight-')) return { $type: 'fontWeight', $value: Number(v) };
    if (t.name.startsWith('shadow-')) return { $type: 'shadow', $value: shadow(v) ?? fail(`can't read ${v}`) };
    const c = color(v);
    if (c) return { $type: 'color', $value: c };
    const size = px(v);
    if (size !== null) return { $type: 'dimension', $value: { value: size, unit: 'px' } };
    const time = v.match(/^([\d.]+)(m?s)$/);
    if (time) return { $type: 'duration', $value: { value: round(Number(time[1]) * (time[2] === 's' ? 1000 : 1)), unit: 'ms' } };
    if (/^[\d.]+$/.test(v)) return { $type: 'number', $value: Number(v) };
    fail(`can't tell what type --${t.name} is: ${v}`);
  };

  const file = (list, mode) => {
    const out = {};
    for (const t of list) {
      const token = resolve(t, mode);
      if (t.description) token.$description = t.description;
      (out[t.group] ??= {})[t.name] = token;
    }
    return out;
  };

  const base = tokens.filter((t) => t.layer === 'base');
  const rest = tokens.filter((t) => t.layer !== 'base');
  const isColor = (t) => resolve(t, 'light').$type === 'color';
  const theme = rest.filter(isColor);
  const screen = rest.filter((t) => !isColor(t));

  return {
    'base.tokens.json': file(base),
    'theme.light.tokens.json': file(theme, 'light'),
    'theme.dark.tokens.json': file(theme, 'dark'),
    'screen.mobile.tokens.json': file(screen, 'mobile'),
    'screen.desktop.tokens.json': file(screen, 'desktop'),
  };
}

// ---------- Write or check ----------

const files = build(parse(await readFile(SOURCE, 'utf8')));
const check = process.argv.includes('--check');
const stale = [];
if (!check) await mkdir(OUT, { recursive: true });
for (const [name, json] of Object.entries(files)) {
  const text = `${JSON.stringify(json, null, 2)}\n`;
  const url = new URL(name, OUT);
  if (check) {
    const current = await readFile(url, 'utf8').catch(() => '');
    if (current !== text) stale.push(name);
  } else await writeFile(url, text);
}
if (stale.length) {
  console.error(`tokens/ is out of date with tokens.css (${stale.join(', ')}). Run: npm run tokens`);
  process.exit(1);
}
console.log(check ? 'tokens/ matches tokens.css.' : `Wrote ${Object.keys(files).length} files to tokens/.`);
