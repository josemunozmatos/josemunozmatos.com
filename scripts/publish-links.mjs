// Check every link in a post before it's published. Used by the publish
// command (.claude/skills/publish/SKILL.md).
//
//   node scripts/publish-links.mjs src/content/blog/<slug>/index.md [--fix]
//   node scripts/publish-links.mjs --index [words…]
//
// For a post it reports:
//   - external links that are broken (4xx, 5xx, no answer) or redirect elsewhere
//   - internal links (/blog/…, /tags/…, …) that point to a page that doesn't exist
//   - Amazon links without José's affiliate tag, and Notion links that could use
//     his affiliate link (settings in scripts/affiliates.json)
//   - web addresses typed as plain text instead of a link
// --fix rewrites Amazon links in place to the clean form
// https://www.amazon.com/dp/<ASIN>?tag=<tag> (short amzn.to links are opened to
// find the product first). With no tag in affiliates.json, the link is cleaned
// and any old tag is dropped. Nothing else is changed automatically.
//
// --index prints every published post (slug, title, date, tags, category, series,
// excerpt) as JSON, so the publish command can link José's older posts and pick
// the same tags as similar ones. With words, only the posts that have at least one
// of them, best match first, 15 at most: --index unifi "home office" network
//
// Prints a readable list, then a JSON report on the last line.

import { existsSync } from 'node:fs';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const aff = JSON.parse(await readFile(join(root, 'scripts/affiliates.json'), 'utf8'));
const args = process.argv.slice(2);

if (args.includes('--index')) {
  const words = args.filter((a) => !a.startsWith('--')).map(plain);
  const all = await postIndex();
  if (!words.length) console.log(JSON.stringify(all));
  else {
    // A word in the title, address or tags says more than one in the summary.
    const score = (p) => words.reduce((sum, w) => sum + (plain([p.slug, p.title, p.series, p.category, ...p.tags].join(' ')).includes(w) ? 3 : plain(p.excerpt ?? '').includes(w) ? 1 : 0), 0);
    const found = all.map((p) => [score(p), p]).filter(([n]) => n).sort((a, b) => b[0] - a[0]);
    console.log(found.slice(0, 15).map(([, p]) => JSON.stringify(p)).join('\n'));
    console.log(`${found.length} of ${all.length} posts match${found.length > 15 ? ', showing the best 15' : ''}`);
  }
  process.exit(0);
}

const file = args.find((a) => !a.startsWith('--'));
if (!file) {
  console.error('Usage: node scripts/publish-links.mjs <post .md> [--fix] | --index');
  process.exit(1);
}
let text = await readFile(file, 'utf8');
const body = text.replace(/^---[\s\S]*?\n---\n/, '');
const report = { broken: [], redirected: [], notChecked: [], internalMissing: [], affiliateFixed: [], affiliateMissing: [], affiliateSuggested: [], plainUrls: [], ok: 0 };

// Markdown links, HTML hrefs and caption links
const links = new Set();
for (const m of body.matchAll(/\]\((\S+?)(?:\s+"[^"]*")?\)/g)) links.add(m[1]);
for (const m of body.matchAll(/href="([^"]+)"/g)) links.add(m[1]);
for (const m of body.matchAll(/!\[[^\]]*\]\((\S+?)(?:\s+"[^"]*")?\)/g)) links.delete(m[1]); // images aren't links

// Plain-text URLs (not inside a link or tag)
const stripped = body.replace(/\]\([^)]*\)/g, ']').replace(/<[^>]+>/g, '').replace(/`[^`]*`/g, '');
for (const m of stripped.matchAll(/(?<![\w/])(https?:\/\/[^\s)<>"]+|www\.[^\s)<>"]+)/g)) report.plainUrls.push(m[1]);

const hostOf = (u) => {
  try {
    return new URL(u).hostname.toLowerCase();
  } catch {
    return '';
  }
};

for (const link of links) {
  if (link.startsWith('#') || link.startsWith('mailto:') || link.startsWith('./')) continue;
  if (link.startsWith('/')) {
    if (!(await internalExists(link))) report.internalMissing.push(link);
    continue;
  }
  if (!/^https?:\/\//.test(link)) continue;
  const host = hostOf(link);

  if (aff.amazon.hosts.includes(host)) {
    const clean = await amazonClean(link);
    if (!clean) report.affiliateMissing.push({ link, why: 'Amazon link but no product found in it' });
    else if (clean !== link) {
      if (args.includes('--fix')) {
        text = text.split(link).join(clean);
        report.affiliateFixed.push({ from: link, to: clean });
      } else report.affiliateMissing.push({ link, suggested: clean });
    }
    continue; // Amazon blocks bots, so status checks there mean nothing
  }
  if (aff.notion.hosts.includes(host) && /^\/(pricing|product)?\/?$/.test(new URL(link).pathname)) {
    report.affiliateSuggested.push({ link, suggested: aff.notion.url, note: aff.notion.note });
  }

  const status = await check(link);
  if (status.ok && status.final && sameish(status.final, link) === false) report.redirected.push({ link, to: status.final });
  else if (status.ok) report.ok++;
  else if (status.blocked) report.notChecked.push({ link, why: `site refused the check (${status.code})` });
  else report.broken.push({ link, why: status.code ? `HTTP ${status.code}` : status.error });
}

if (args.includes('--fix') && report.affiliateFixed.length) await writeFile(file, text);

async function check(url) {
  const headers = { 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 15_0) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15', accept: 'text/html,*/*' };
  for (const method of ['HEAD', 'GET']) {
    try {
      const res = await fetch(url, { method, headers, redirect: 'follow', signal: AbortSignal.timeout(15000) });
      if (res.ok) return { ok: true, final: res.url };
      if (method === 'HEAD' && [403, 405, 400, 404, 429, 501].includes(res.status)) continue; // some sites refuse HEAD only
      return { ok: false, code: res.status, blocked: [401, 403, 429, 999].includes(res.status) };
    } catch (e) {
      if (method === 'GET') return { ok: false, error: e.name === 'TimeoutError' ? 'no answer in 15s' : e.message };
    }
  }
}

// A redirect that only adds or drops www, a trailing slash, https or a language path is fine.
function sameish(a, b) {
  const norm = (u) => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/(en-us|en)(?=\/|$)/i, '').replace(/[/?#]+$/, '').toLowerCase();
  return norm(a) === norm(b) || norm(a).startsWith(norm(b));
}

async function amazonClean(url) {
  let target = url;
  if (['amzn.to', 'a.co'].includes(hostOf(url))) {
    try {
      const res = await fetch(url, { method: 'HEAD', redirect: 'manual', signal: AbortSignal.timeout(15000) });
      target = res.headers.get('location') ?? url;
    } catch {
      return undefined;
    }
  }
  const asin = target.match(/\/(?:dp|gp\/product|gp\/aw\/d)\/([A-Z0-9]{10})/i)?.[1];
  if (!asin) return undefined;
  const clean = `https://www.amazon.com/dp/${asin.toUpperCase()}`;
  return aff.amazon.tag ? `${clean}?tag=${aff.amazon.tag}` : clean;
}

async function internalExists(path) {
  const p = path.split(/[?#]/)[0].replace(/\/$/, '');
  const [, section, slug] = p.split('/');
  const collections = { blog: 'blog', tags: 'tags', series: 'series', categories: 'categories', bookmarks: 'bookmarks', changelog: 'changelog' };
  if (collections[section] && slug) {
    const base = join(root, 'src/content', collections[section]);
    return existsSync(join(base, `${slug}.md`)) || existsSync(join(base, slug, 'index.md'));
  }
  return existsSync(join(root, 'src/pages', `${p || '/index'}.astro`)) || existsSync(join(root, 'src/pages', p, 'index.astro')) || existsSync(join(root, 'public', p));
}

// Lowercase, no accents, and dashes as spaces, so "home office" finds home-office.
function plain(text) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/-/g, ' ');
}

async function postIndex() {
  const base = join(root, 'src/content/blog');
  const posts = [];
  for (const entry of await readdir(base, { withFileTypes: true })) {
    const path = entry.isDirectory() ? join(base, entry.name, 'index.md') : join(base, entry.name);
    if (!path.endsWith('.md') || !existsSync(path)) continue;
    const fm = (await readFile(path, 'utf8')).match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '';
    const get = (k) => fm.match(new RegExp(`^${k}: (.*)$`, 'm'))?.[1]?.replace(/^"|"$/g, '');
    if (get('draft') === 'true' || !get('date')) continue;
    posts.push({ slug: entry.name.replace(/\.md$/, ''), title: get('title'), date: get('date'), tags: JSON.parse(get('tags') ?? '[]'), category: get('category'), series: get('series'), excerpt: get('excerpt') });
  }
  return posts.sort((a, b) => b.date.localeCompare(a.date));
}

const lines = [
  ...report.broken.map((b) => `BROKEN  ${b.link} (${b.why})`),
  ...report.internalMissing.map((l) => `MISSING ${l} (no such page on the site)`),
  ...report.redirected.map((r) => `MOVED   ${r.link} → ${r.to}`),
  ...report.notChecked.map((n) => `UNSURE  ${n.link} (${n.why})`),
  ...report.affiliateFixed.map((a) => `${aff.amazon.tag ? "TAGGED " : "CLEANED"} ${a.from} → ${a.to}`),
  ...report.affiliateMissing.map((a) => `NO TAG  ${a.link}${a.suggested ? ` → ${a.suggested}` : ` (${a.why})`}`),
  ...report.affiliateSuggested.map((a) => `AFFIL?  ${a.link} → ${a.suggested}`),
  ...report.plainUrls.map((u) => `TEXT    ${u} (typed as text, not a link)`),
  ...(aff.amazon.tag ? [] : ['Amazon affiliate tag is off (none in scripts/affiliates.json): Amazon links are cleaned, not tagged']),
  `${report.ok} links OK`,
];
console.log(lines.join('\n'));
console.log(JSON.stringify(report));
