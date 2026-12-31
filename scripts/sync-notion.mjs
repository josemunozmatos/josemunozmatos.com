// Copy published entries from Notion into Astro content collections. One way:
// this script only ever reads from Notion.
//
//   npm run sync:notion -- bookmarks           show what would change (default)
//   npm run sync:notion -- bookmarks --write   write the files
//   npm run sync:notion -- changelog           the same, for the changelog
//
// Needs NOTION_TOKEN (a read-only Notion connection) in .env or the environment.
// Runs every day in .github/workflows/sync-notion.yml. The report it prints is
// public (Actions log and pull request), so it only names ticked entries.
//
// Which entries it may touch:
// - Entries it created follow Notion: edits are copied over, and unticking
//   turns the entry into a draft. A bookmark's `id` is its Notion page ID; a
//   changelog day's is `site-log-<date>`.
// - A draft from Webflow that's ticked in Notion is published once, with Notion's
//   text and its own `id` and file name.
// - Every other entry (the ones from Webflow) is never changed.
// - File names, so URLs, never change once a file exists. Nothing is deleted.

import { existsSync } from 'node:fs';
import { appendFile, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseEnv } from 'node:util';

const ROOT = path.resolve(import.meta.dirname, '..');
const API = 'https://api.notion.com/v1';
const NOTION_VERSION = '2026-03-11';

const COLLECTIONS = {
  bookmarks: {
    dataSource: '8df1d406-4643-4a8c-acca-7c8cd28c7f82',
    ownId: /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/,
    toEntries: (pages, siteEntries, report) => pages.map((page) => toBookmark(page, report)),
  },
  // The Site Log.
  changelog: {
    dataSource: '43ff839e-95fa-81e1-9c7e-000be92aef67',
    ownId: /^site-log-/,
    toEntries: toChangelog,
  },
};

// ---------- Notion ----------

async function readToken() {
  if (process.env.NOTION_TOKEN) return process.env.NOTION_TOKEN;
  const file = path.join(ROOT, '.env');
  return existsSync(file) ? parseEnv(await readFile(file, 'utf8')).NOTION_TOKEN : undefined;
}

async function queryAll(dataSource, token) {
  const pages = [];
  let cursor;
  do {
    const data = await query(dataSource, token, { page_size: 100, start_cursor: cursor });
    // A partial answer would look like missing entries, so stop instead.
    if (data.request_status?.type === 'incomplete') throw new Error('Notion returned only part of the database.');
    pages.push(...data.results);
    cursor = data.has_more ? data.next_cursor : undefined;
  } while (cursor);
  return pages;
}

async function query(dataSource, token, body) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(`${API}/data_sources/${dataSource}/query`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Notion-Version': NOTION_VERSION,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
    if (res.ok) return res.json();
    if ((res.status === 429 || res.status >= 500) && attempt < 5) {
      const wait = Number(res.headers.get('retry-after')) || 2 * attempt;
      await new Promise((r) => setTimeout(r, wait * 1000));
      continue;
    }
    const hint = { 401: ' Check NOTION_TOKEN.', 404: ' Is the database shared with the Notion connection?' };
    throw new Error(`Notion API ${res.status}.${hint[res.status] ?? ''}`);
  }
}

// The plain value of a property, whatever its type. A renamed or deleted
// property stops the sync, so it can't quietly blank out entries.
function prop(page, name) {
  const p = page.properties[name];
  if (!p) throw new Error(`The Notion property "${name}" is missing. Was it renamed?`);
  const value = p[p.type];
  if (p.type === 'title' || p.type === 'rich_text') return value.map((t) => t.plain_text).join('').trim();
  if (p.type === 'select' || p.type === 'status') return value?.name ?? '';
  if (p.type === 'date') return value?.start.slice(0, 10) ?? '';
  return value ?? '';
}

// ---------- Bookmarks ----------

function toBookmark(page, report) {
  const author = prop(page, 'Author');
  const highlight = prop(page, 'Highlight');
  const title = firstLine(prop(page, 'Title'));
  const url = webAddress(firstLine(prop(page, 'URL')));
  // Nobody looks at these before they go live, and visitors can't open a private page.
  const isPrivate = /^https?:\/\/((www|app)\.)?notion\.(so|com)\/.*[0-9a-f]{32}/.test(url);
  const ticked = prop(page, 'Publish');
  if (ticked && isPrivate) report.Skipped.push(`${title} (links to a private Notion page)`);
  return {
    publish: ticked && !isPrivate,
    oldId: prop(page, 'Webflow Item ID'),
    data: {
      id: page.id,
      title,
      date: page.created_time,
      url,
      author: firstLine(author),
      highlight: oneLine(prop(page, 'Highlight Plain Text')) || oneLine(highlight).replace(/^“(.*)”$/, '$1'),
      comment: ownComment(prop(page, 'Comment'), author),
    },
    body: safeMarkdown(highlight),
  };
}

// The Shortcut that saves bookmarks starts every comment with "<author> wrote
// about". Keep only what José typed after it.
function ownComment(comment, author) {
  const text = oneLine(comment);
  const prefix = `${oneLine(author)} wrote about`;
  return author && text.startsWith(prefix) ? text.slice(prefix.length).trim() : text;
}

// ---------- Changelog ----------

// The heading each Site Log Type goes under. A new Type needs a line here.
const KINDS = { Feature: 'new', Improvement: 'improved', Tweak: 'improved', Fix: 'fixed' };

// The changelog has one entry per day: every ticked, shipped row of that day
// becomes one change. Only Public note is used, never the private Notes.
function toChangelog(pages, siteEntries, report) {
  const days = new Map();
  // Days already on the site stay in the list, so a day with nothing left gets hidden.
  for (const { id } of siteEntries) if (this.ownId.test(id)) days.set(id.replace(this.ownId, ''), []);
  for (const page of pages) {
    const note = oneLine(prop(page, 'Public note'));
    const date = prop(page, 'Ship date');
    const kind = KINDS[prop(page, 'Type')];
    const shipped = prop(page, 'Status') === 'Shipped';
    if (!prop(page, 'Show on site')) continue;
    if (!note || !date || !kind || !shipped) {
      const missing = [!shipped && 'not Shipped yet', !date && 'no Ship date', !kind && 'no Type the site knows', !note && 'no Public note'];
      report.Skipped.push(`${firstLine(prop(page, 'Change'))} (${missing.filter(Boolean).join(', ')})`);
      continue;
    }
    days.set(date, [...(days.get(date) ?? []), { kind, note }]);
  }
  return [...days].sort().map(([date, changes]) => {
    const notes = (kind) => changes.filter((c) => c.kind === kind).map((c) => c.note);
    return {
      publish: changes.length > 0,
      data: { id: `site-log-${date}`, title: date, date, new: notes('new'), improved: notes('improved'), fixed: notes('fixed') },
    };
  });
}

// ---------- Text ----------

const oneLine = (text) => text.replace(/\s+/g, ' ').trim();
// Some titles, authors and links were saved twice, on two lines.
const firstLine = (text) => oneLine(text.trim().split('\n')[0]);

function webAddress(text) {
  return URL.canParse(text) && /^https?:$/.test(new URL(text).protocol) ? text : '';
}

// Highlights are copied from other sites: keep simple Markdown, but no HTML,
// headings or images.
const safeMarkdown = (text) =>
  text
    .replace(/</g, '\\<')
    .replace(/^#+\s+/gm, '')
    .replace(/!\[/g, '[');

function slugify(title) {
  const slug = title
    .normalize('NFKD')
    .replace(/[\u0300-\u036f'’]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug.length > 80 ? slug.slice(0, 81).replace(/-[^-]*$/, '') : slug;
}

// Links that only differ in http/https, www, a final slash or tracking are the same.
function sameLink(url) {
  if (!url) return undefined;
  const { hostname, pathname, searchParams } = new URL(url);
  const kept = [...searchParams].filter(([key]) => !/^(utm_|ref$)/.test(key));
  return `${hostname.replace(/^www\./, '')}${pathname.replace(/\/+$/, '')}?${new URLSearchParams(kept)}`;
}

// ---------- Files ----------

function toFile({ data, body }) {
  const fields = Object.entries(data)
    .filter(([, value]) => value && value.length !== 0)
    .map(([key, value]) => `${key}: ${JSON.stringify(value)}`);
  return `---\n${fields.join('\n')}\n---\n${body ? `\n${body}\n` : ''}`;
}

async function readEntries(dir) {
  const entries = [];
  for (const file of await readdir(dir)) {
    if (!file.endsWith('.md')) continue;
    const text = await readFile(path.join(dir, file), 'utf8');
    const field = (name) => text.match(new RegExp(`^${name}: "(.*)"$`, 'm'))?.[1];
    entries.push({
      file,
      text,
      id: field('id'),
      title: field('title'),
      link: sameLink(field('url')),
      draft: /^draft: true$/m.test(text),
    });
  }
  return entries;
}

// ---------- Sync ----------

const [name, ...flags] = process.argv.slice(2);
const collection = COLLECTIONS[name];
if (!collection) throw new Error(`Say which collection to sync: ${Object.keys(COLLECTIONS).join(', ')}`);
const token = await readToken();
if (!token) throw new Error('NOTION_TOKEN is missing. Save it in .env first.');

const dir = path.join(ROOT, 'src/content', name);
const entries = await readEntries(dir);
const byId = new Map(entries.map((e) => [e.id, e]));
const byLink = new Map(entries.filter((e) => e.link).map((e) => [e.link, e]));
const files = new Set(entries.map((e) => e.file));

const pages = await queryAll(collection.dataSource, token);
const report = { New: [], Changed: [], 'Hidden (no longer ticked)': [], 'Old drafts, now published': [], Skipped: [] };
const writes = [];

// Oldest first, so when a link was saved twice the first one is used.
pages.sort((a, b) => a.created_time.localeCompare(b.created_time));
const fromNotion = collection.toEntries(pages, entries, report);
for (const entry of fromNotion) {
  const { id, title, url } = entry.data;
  const own = byId.get(id);

  if (own) {
    if (!entry.publish) entry.data.draft = true;
    const text = toFile(entry);
    if (text === own.text) continue;
    // Something unticked and then edited in Notion stays out of the public report.
    if (entry.publish) report.Changed.push(title);
    else if (!own.draft) report['Hidden (no longer ticked)'].push(own.title);
    else continue;
    // A hidden entry keeps its last public text: only `draft` is added.
    writes.push([own.file, entry.publish ? text : own.text.replace(/\n---\n/, '\ndraft: true\n---\n')]);
    continue;
  }

  if (!entry.publish) continue;
  const existing = byId.get(entry.oldId) ?? byLink.get(sameLink(url));
  if (existing) {
    if (existing.draft) {
      report['Old drafts, now published'].push(title);
      entry.data.id = existing.id;
      writes.push([existing.file, toFile(entry)]);
    }
    continue;
  }
  const slug = slugify(title);
  if (!slug) {
    report.Skipped.push(`${url || id} (no title)`);
    continue;
  }
  let file = `${slug}.md`;
  for (let n = 2; files.has(file); n++) file = `${slug}-${n}.md`;
  files.add(file);
  if (url) byLink.set(sameLink(url), { file });
  report.New.push(title);
  writes.push([file, toFile(entry)]);
}

const inNotion = new Set(fromNotion.map((e) => e.data.id));
const gone = entries.filter((e) => collection.ownId.test(e.id) && !e.draft && !inNotion.has(e.id));
report['On the site, but gone from Notion (left as is)'] = gone.map((e) => e.title);

const write = flags.includes('--write');
if (write) for (const [file, text] of writes) await writeFile(path.join(dir, file), text);

const lines = Object.entries(report)
  .filter(([, titles]) => titles.length)
  // The zero-width space keeps an @name in a title from notifying someone on GitHub.
  .map(([label, titles]) => `**${label}: ${titles.length}**\n\n${titles.map((t) => `- ${t.replace(/@/g, '@\u200b')}`).join('\n')}\n`);
console.log(lines.join('\n') || `No changes in ${name}.`);
if (!write && writes.length) console.log('Nothing was written. Add --write to save these changes.');
if (process.env.GITHUB_OUTPUT) {
  const hidden = report['Hidden (no longer ticked)'].length;
  await appendFile(process.env.GITHUB_OUTPUT, `changes=${writes.length}\nhidden=${hidden}\n`);
}
