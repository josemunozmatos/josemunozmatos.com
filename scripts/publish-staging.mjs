// Put a post on staging and check the page, in one go. Used by the publish
// command (.claude/skills/publish/SKILL.md). Run it on the post's own branch,
// content/<slug> or content/<slug>-update.
//
//   node scripts/publish-staging.mjs <slug> --body <pr.md> [--message "content: …"]
//     [--also <path>]…
//   node scripts/publish-staging.mjs <slug> --local
//   node scripts/publish-staging.mjs <slug> --look
//
// The full run:
//   1. Stops if anything outside the post changed, or if the wrong GitHub account
//      is active. --also allows one more file or folder: a new product, an older
//      post that now links here, .pa11yci.json.
//   2. Runs the type check and the build at the same time.
//   3. Commits, pushes, and opens the pull request (or updates its description)
//      from --body, which is required the first time.
//   4. Waits until staging has this exact commit.
//   5. Opens the page 1280 and 390 wide: broken images, sideways scrolling, how
//      many photo groups, and the details Google reads. Saves small pictures of the
//      whole page in .cache/publish/<slug>/look/ in the main folder.
//   6. Waits for the pull request's checks.
// It never merges: going live is a separate step, after José's yes.
//
// --local does 2 and 5 on this computer and pushes nothing. --look does only 4, 5
// and 6, for a branch that is already pushed.
//
// Prints a few lines. When a step fails it prints only that step's errors. Lines
// that start with PROBLEM must be fixed; the exit code is then 1.

import { execFile, execFileSync, spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { homedir, tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { parseArgs, promisify } from 'node:util';
import sharp from 'sharp';

const ACCOUNT = 'josemunozmatos';
const WORKER = 'josemunozmatos-com.josemunozmatos.workers.dev';
const SITE = 'https://www.josemunozmatos.com';
const WAIT = 9 * 60_000; // for staging and the checks together

const run = promisify(execFile);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const { values: opt, positionals: [slug] } = parseArgs({
  allowPositionals: true,
  options: { body: { type: 'string' }, message: { type: 'string' }, also: { type: 'string', multiple: true, default: [] }, local: { type: 'boolean' }, look: { type: 'boolean' } },
});
if (!slug) stop('Usage: node scripts/publish-staging.mjs <slug> --body <pr.md> [--message "content: …"] [--also <path>]… | --local | --look');

const body = opt.body && resolve(opt.body);
process.chdir(new URL('..', import.meta.url).pathname);
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trimEnd();
const post = [`src/content/blog/${slug}/index.md`, `src/content/blog/${slug}.md`].find((p) => existsSync(p));
if (!post) stop(`There is no post "${slug}" in src/content/blog`);
if (body && !existsSync(body)) stop(`There is no file ${opt.body}`);

const branch = git('branch', '--show-current');
const shots = join(dirname(resolve(git('rev-parse', '--git-common-dir'))), '.cache/publish', slug, 'look');
const deadline = () => Date.now() + WAIT;
let problems = 0;

if (opt.local) {
  await build();
  const server = await serve('dist');
  await look(`http://localhost:${server.address().port}/blog/${slug}`);
  server.close();
} else {
  const { stdout: login } = await run('gh', ['api', 'user', '--jq', '.login']).catch(() => stop('GitHub is not signed in: run gh auth status'));
  if (login.trim() !== ACCOUNT) stop(`The active GitHub account is ${login.trim()}, not ${ACCOUNT}. Run: gh auth switch --user ${ACCOUNT}`);
  if (!opt.look) await push();
  const pr = await openPull();
  if (!pr) stop(`${branch} has no open pull request`);
  const until = deadline();
  const commit = git('rev-parse', 'HEAD');
  const staged = await staging(pr.number, commit, until);
  await look(`${staged}/blog/${slug}`);
  console.log(`Pull request: ${pr.url}`);
  console.log(`Staging: ${staged}/blog/${slug}`);
  await checks(pr.number, until);
}
process.exitCode = problems ? 1 : 0;

async function push() {
  if (![`content/${slug}`, `content/${slug}-update`].includes(branch)) stop(`This is the branch "${branch}", not content/${slug} or content/${slug}-update`);
  git('fetch', '-q', 'origin', 'main');
  const own = [post.endsWith('/index.md') ? `${dirname(post)}/` : post, ...opt.also];
  const allowed = (file) => own.some((p) => file === p || file.startsWith(p.endsWith('/') ? p : `${p}/`));
  const list = (text) => text.split('\0').filter(Boolean);
  const changed = new Set([
    ...list(git('diff', '--name-only', '--no-renames', '-z', 'origin/main...HEAD')),
    ...list(git('diff', '--name-only', '--no-renames', '-z', 'HEAD')),
    ...list(git('ls-files', '--others', '--exclude-standard', '-z')),
  ]);
  const other = [...changed].filter((f) => !allowed(f));
  if (other.length) stop(`These changed too. If they belong to the post, add each with --also:\n${other.join('\n')}`);
  const pr = await openPull();
  if (!pr && !body) stop('A new pull request needs --body <file>');

  await build();

  const title = (await readFile(post, 'utf8')).match(/^title:\s*(.+)$/m)?.[1].trim().replace(/^(["'])(.*)\1$/, '$2').replace(/\\"|''/g, (q) => q[1]);
  const name = `content: ${branch.endsWith('-update') ? 'update' : 'publish'} "${title}"`;
  git('add', '-A');
  if (git('status', '--porcelain')) {
    git('commit', '-q', '-m', opt.message ?? name, '-m', 'Co-Authored-By: Claude <noreply@anthropic.com>');
    console.log(`Committed: ${git('log', '-1', '--format=%h %s')}`);
  } else console.log('Nothing new to commit');
  await step('Push', 'git', ['push', '-q', '-u', 'origin', branch]);
  if (!pr) await step('Pull request', 'gh', ['pr', 'create', '--base', 'main', '--head', branch, '--title', name, '--body-file', body, '--label', 'content']);
  else if (body) await step('Pull request', 'gh', ['pr', 'edit', String(pr.number), '--body-file', body]);
}

async function build() {
  await Promise.all([step('Type check', 'npm', ['run', '-s', 'check']), step('Build', 'npm', ['run', '-s', 'build'])]);
  console.log('Type check and build: OK');
}

// Run a command quietly; if it fails, show the part that says why and stop.
async function step(name, command, args) {
  try {
    return (await run(command, args, { maxBuffer: 1e8, env: { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0' } })).stdout;
  } catch (e) {
    const lines = `${e.stdout ?? ''}\n${e.stderr ?? ''}`.split('\n').filter((l) => l.trim() && !/^\s+at |Stack trace:/.test(l));
    const first = lines.findIndex((l) => /error/i.test(l) && !/\b0 errors/.test(l));
    stop(`${name} failed:\n${(first < 0 ? lines.slice(-25) : lines.slice(first, first + 25)).join('\n') || e.message}`);
  }
}

async function openPull() {
  const { stdout } = await run('gh', ['pr', 'list', '--head', branch, '--state', 'open', '--json', 'number,url']);
  return JSON.parse(stdout)[0];
}

// Cloudflare keeps one comment on the pull request, with the state of each commit
// in its first line. Once this commit is deployed, the branch's address shows it;
// that one stays the same on every push. Long branch names get cut, so then it's
// the commit's own address.
async function staging(number, commit, until) {
  const named = `https://${branch.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-${WORKER}`;
  let answer = '';
  while (Date.now() < until) {
    const { stdout } = await run('gh', ['pr', 'view', String(number), '--json', 'comments', '--jq', '.comments[].body']).catch(() => ({ stdout: '' }));
    for (const [, data] of stdout.matchAll(/^\[cloudflare-bot-data\]: #(\S+)/gm)) {
      const row = JSON.parse(Buffer.from(data, 'base64').toString()).rows?.find((r) => r.commit_hash === commit);
      if (row?.status === 'Deployed') {
        for (const url of [named, ...(row.deployment_urls ?? [])]) {
          const status = await fetch(`${url}/blog/${slug}`).then((r) => r.status, (e) => e.message);
          if (status === 200) return url;
          answer = `. Cloudflare says it's deployed, but ${url}/blog/${slug} answers ${status}`;
        }
      }
      if (/fail|error|cancel/i.test(row?.status ?? '')) stop(`Cloudflare could not build ${commit.slice(0, 7)}: ${row.logs_link}`);
    }
    await sleep(10_000);
  }
  stop(`Staging still doesn't show ${commit.slice(0, 7)}${answer}. Try again later with --look`);
}

async function checks(number, until) {
  let rows = [];
  while (true) {
    // gh exits with an error while checks are running or failing, but still prints them.
    const { stdout } = await run('gh', ['pr', 'checks', String(number), '--json', 'name,bucket,link']).catch((e) => e);
    try {
      rows = JSON.parse(stdout);
    } catch {
      rows = [];
    }
    if ((rows.length && !rows.some((r) => r.bucket === 'pending')) || Date.now() > until) break;
    await sleep(10_000);
  }
  if (!rows.length) return problem('the pull request shows no checks yet');
  for (const { name, bucket, link } of rows) {
    if (bucket === 'pass' || bucket === 'skipping') console.log(`Check: ${name} passed`);
    else if (bucket === 'pending') console.log(`Check: ${name} is still running`);
    else problem(`check "${name}" failed: ${link}`);
  }
}

// ---- Looking at the page ----

async function look(url) {
  await rm(shots, { recursive: true, force: true });
  await mkdir(shots, { recursive: true });
  const browser = await openBrowser();
  try {
    const [desktop] = await Promise.all([view(browser, url, 1280, 'desktop'), view(browser, url, 390, 'phone')]);
    details(desktop);
  } finally {
    await browser.close();
  }
}

async function view(browser, url, width, name) {
  const page = await browser.page();
  await page('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 768 });
  await page('Page.navigate', { url });
  const read = async (code) => {
    const { result, exceptionDetails } = await page('Runtime.evaluate', { expression: code, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  };
  for (let i = 0; (await read('location.href + document.readyState').catch(() => '')) !== `${url}complete`; i++) {
    if (i > 120) stop(`${url} did not finish loading`);
    await sleep(250);
  }
  const found = await read(`(${inPage})()`);
  for (const src of found.broken) problem(`${name}: broken image ${src}`);
  if (found.pageWidth > width) problem(`${name}: the page scrolls sideways (${found.pageWidth}px wide). Sticking out: ${found.wide.join(', ') || 'unknown'}`);
  const files = await picture(page, found, width, name);
  console.log(`${name}: ${found.images} images, ${found.grids} photo grids, ${found.swipes} swipe rows, ${found.cards} product cards\n  ${files.join('\n  ')}`);
  return found;
}

// Runs inside the page.
async function inPage() {
  const images = [...document.images];
  for (const img of images) img.loading = 'eager';
  await document.fonts.ready;
  const wait = (img) => Promise.race([img.decode().catch(() => {}), new Promise((r) => setTimeout(r, 20000))]);
  await Promise.all(images.map(wait));
  await new Promise((r) => setTimeout(r, 300));
  const main = document.querySelector('main') ?? document.body;
  const inSwipe = (el) => el.closest('.photo-swipe');
  const pageWidth = document.documentElement.scrollWidth;
  const screen = document.documentElement.clientWidth; // innerWidth grows with the page on phones
  const meta = (q, a = 'content') => document.querySelector(q)?.getAttribute(a) ?? '';
  const ld = [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap((s) => {
    const data = JSON.parse(s.textContent);
    return data['@graph'] ?? data;
  });
  return {
    images: main.querySelectorAll('img').length,
    broken: images.filter((i) => !i.naturalWidth).map((i) => i.currentSrc || i.src),
    grids: main.querySelectorAll('.photo-grid').length,
    swipes: main.querySelectorAll('.photo-swipe').length,
    cards: main.querySelectorAll('.inline-card').length,
    pageWidth,
    wide: pageWidth <= screen ? [] : [...main.querySelectorAll('*')].filter((e) => !inSwipe(e) && e.getBoundingClientRect().right > screen + 1).slice(0, 5).map((e) => `<${e.tagName.toLowerCase()}${e.className ? ` class="${e.className}"` : ''}> ${e.textContent.trim().slice(0, 40)}`),
    height: document.documentElement.scrollHeight,
    title: document.title,
    description: meta('meta[name="description"]'),
    canonical: meta('link[rel="canonical"]', 'href'),
    ogImage: meta('meta[property="og:image"]'),
    article: ld.find((d) => d['@type'] === 'BlogPosting'),
    headings: [...main.querySelectorAll('h1, h2, h3, h4, h5')].map((h) => [Number(h.tagName[1]), h.textContent.trim().replace(/^#/, '')]),
  };
}

// The details Google and link previews read (the SEO pass in SKILL.md).
function details(page) {
  if (page.canonical !== `${SITE}/blog/${slug}`) problem(`the canonical address is "${page.canonical}"`);
  if (!page.article?.headline || !page.article.datePublished) problem('the BlogPosting block is missing or has no title or date');
  if (!page.ogImage) problem('there is no image for link previews (og:image)');
  page.headings.forEach(([level, text], i) => {
    const before = page.headings[i - 1]?.[0];
    if (before && level > before + 1) problem(`heading "${text}" skips a level (h${before} to h${level})`);
  });
  console.log(`Title (${page.title.length} characters): ${page.title}`);
  console.log(`Summary (${page.description.length} characters): ${page.description}`);
  console.log(`Date: ${page.article?.datePublished}. Link preview: ${page.ogImage}`);
}

// The whole page, cut into columns that sit side by side, small enough to look at
// in one go.
async function picture(page, found, width, name) {
  const side = 1560;
  const gap = 12;
  const columns = width < 768 ? 5 : 3;
  const shown = Math.min(width, 800); // a post never uses the outer margins on desktop
  const columnWidth = Math.floor((side - gap * (columns - 1)) / columns);
  const step = Math.floor((side * shown) / columnWidth);
  const parts = [];
  for (let y = 0; y < found.height; y += step) {
    const height = Math.min(step, found.height - y);
    const { data } = await page('Page.captureScreenshot', { format: 'jpeg', quality: 90, captureBeyondViewport: true, clip: { x: (width - shown) / 2, y, width: shown, height, scale: 1 } });
    parts.push(await sharp(Buffer.from(data, 'base64')).resize({ width: columnWidth }).toBuffer({ resolveWithObject: true }));
  }
  const files = [];
  for (let i = 0; i < parts.length; i += columns) {
    const group = parts.slice(i, i + columns);
    const file = join(shots, `${name}-${files.length + 1}.jpg`);
    await sharp({ create: { width: group.length * (columnWidth + gap) - gap, height: Math.max(...group.map((p) => p.info.height)), channels: 3, background: '#f0f' } })
      .composite(group.map((p, c) => ({ input: p.data, left: c * (columnWidth + gap), top: 0 })))
      .jpeg({ quality: 85 })
      .toFile(file);
    files.push(file);
  }
  return files;
}

// Puppeteer's small Chrome, driven directly so the site needs no new package.
async function openBrowser() {
  const cache = join(homedir(), '.cache/puppeteer/chrome-headless-shell');
  const versions = await readdir(cache).catch(() => []);
  versions.sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  const folder = versions.length && join(cache, versions.at(-1));
  const inner = folder && (await readdir(folder)).find((n) => n.startsWith('chrome-headless-shell'));
  if (!inner) stop('The browser is missing. Run: npx puppeteer browsers install chrome-headless-shell');
  const profile = await mkdtemp(join(tmpdir(), 'publish-staging-'));
  const chrome = spawn(join(folder, inner, 'chrome-headless-shell'), ['--remote-debugging-port=0', `--user-data-dir=${profile}`, '--hide-scrollbars', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  process.on('exit', () => chrome.kill());
  const address = await new Promise((ok, fail) => {
    let text = '';
    chrome.stderr.on('data', (d) => {
      text += d;
      const found = text.match(/listening on (ws:\S+)/);
      if (found) ok(found[1]);
    });
    chrome.on('error', fail);
    chrome.on('exit', () => fail(new Error(`The browser did not start: ${text.slice(-300)}`)));
  });
  const socket = new WebSocket(address);
  await new Promise((ok, fail) => {
    socket.onopen = ok;
    socket.onerror = () => fail(new Error('Could not talk to the browser'));
  });
  const waiting = new Map();
  let last = 0;
  socket.onmessage = ({ data }) => {
    const { id, result, error } = JSON.parse(data);
    if (!waiting.has(id)) return;
    const [ok, fail] = waiting.get(id);
    waiting.delete(id);
    if (error) fail(new Error(error.message));
    else ok(result);
  };
  const send = (method, params = {}, sessionId) => new Promise((ok, fail) => {
    waiting.set(++last, [ok, fail]);
    socket.send(JSON.stringify({ id: last, method, params, sessionId }));
  });
  return {
    async page() {
      const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
      const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
      return (method, params) => send(method, params, sessionId);
    },
    async close() {
      const gone = new Promise((r) => chrome.once('exit', r));
      socket.close();
      chrome.kill();
      await gone;
      await rm(profile, { recursive: true, force: true, maxRetries: 5 });
    },
  };
}

// dist/ the way Cloudflare serves it: /about is about.html.
function serve(folder) {
  const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif' };
  const root = resolve(folder);
  const server = createServer(async (req, res) => {
    const path = join(root, decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
    const file = extname(path) ? path : `${path}.html`;
    try {
      if (!file.startsWith(root)) throw new Error();
      const data = await readFile(file);
      res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' }).end(data);
    } catch {
      res.writeHead(404).end();
    }
  });
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok(server)));
}

function problem(message) {
  problems++;
  console.log(`PROBLEM ${message}`);
}

function stop(message) {
  console.error(message);
  process.exit(1);
}
