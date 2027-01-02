# josemunozmatos.com

José Muñoz Matos's personal site, moved from Webflow to Astro and live since December 17, 2026. Read `docs/how-the-site-works.md` for where everything lives (hosting, accounts, Figma, Notion, to-do lists).

Open these only when the task needs them, not at the start of every chat:

- `DESIGN.md`: the design rules. Read before changing styles.
- `docs/design-system-audit.md`: the background on the design system and token structure. Only for changes to the tokens or the design system itself.
- `docs/site-migration-brief.md`: the rebuild plan, now mostly history. Only for questions about why something was built the way it was.

## Stack

- Astro 7, fully static (no adapter). Content as Markdown/MDX in content collections.
- Hosted on Cloudflare Workers with static assets (`wrangler.jsonc`), deployed by Workers Builds on every push.
  - `main`: https://josemunozmatos-com.josemunozmatos.workers.dev (the same build as the live site, https://www.josemunozmatos.com)
  - Each branch: `https://<branch-name-with-dashes>-josemunozmatos-com.josemunozmatos.workers.dev`. Cloudflare also comments a per-commit preview link on each pull request.
- Redirects and headers go in `public/_redirects` and `public/_headers` (real 301s). Don't use Astro's `redirects` config: on a static site it makes meta-refresh pages.

## URLs

- `trailingSlash: 'never'` and `build.format: 'file'`: `/about` is served from `about.html`. Never link with a trailing slash.
- Every Webflow URL and RSS URL (`/blog/rss.xml`, `/bookmarks/rss.xml`, `/changelog/rss.xml`) must stay identical.

## Content rules

- Every collection has a strict schema in the content config.
- Flat, simple frontmatter that maps one-to-one to CMS fields or Notion properties.
- Every entry keeps a stable `id` (Webflow item ID on import).
- Images live in one predictable folder per entry: `src/content/<collection>/<slug>/index.md` plus its images. Entries without images are `src/content/<collection>/<slug>.md`. No images left on Webflow's CDN.
- **Never resize or crop José's screenshots**, in any step: drafts, Notion, Craft, Claude docs, downloads. Pass on the original file, full size, because the device frame only fits an exact screen size. To hide something private, blur it in place. If only a smaller copy exists, ask for the original. The one exception is `scripts/publish-images.mjs`, which makes the smaller copy for the site after framing.
- Schemas are in `src/content.config.ts`. False booleans and empty fields are left out of files and default there.
- Bookmarks whose `id` is a Notion page ID, and changelog entries whose `id` starts with `site-log-`, are written by the daily Notion sync (`scripts/sync-notion.mjs`): edit them in Notion, not here.
- Nothing only Claude knows: conventions belong in the schema or in this file.

## Pages

- Layout: `src/layouts/BaseLayout.astro` (head tags, nav, footer, Tinylytics). Shared settings and links: `src/lib/site.ts`. Post helpers: `src/lib/posts.ts`.
- `/styleguide` reads `src/styles/tokens.css` directly, so new tokens show up there on their own.
- Styles take every color, size, space, radius, line height and duration from a token in `tokens.css`. Only fixed component dimensions (like an avatar's width) and em-based text details (underline offset) are written as raw values.
- The body text of /about and /uses is in the `pages` collection (`src/content/pages/<slug>/index.md`). /now shows the newest post in the `now` series; /then lists them all.
- Markdown images with a title (`![alt](./img.jpg "Caption")`) render as a figure with a caption.
- Photos inside `<div class="photo-grid">` in Markdown become a grid, and inside `<div class="photo-swipe">` a row to swipe through. Photos in both open full screen (`src/lib/photo-lightbox.ts`). The rules are at the top of `src/lib/rehype-photo-groups.mjs`; examples are on /styleguide.
- A line with only `{{slug}}` in a post becomes the card of that product (`src/content/products/<slug>`) or Lego set (set number or slug), and a link in RSS. A code that matches nothing stops the build. Code: `src/lib/cards.ts`, `src/components/PostBody.astro`.

## Writing

Anything José writes as himself follows `voice.md` in this folder. To publish a post, follow `.claude/skills/publish/SKILL.md`: fix grammar and spelling only; never change structure, voice or tone.

## How we work

- Never commit to `main`. Every change is a branch, a pull request with a preview link, then a merge after José approves. The one exception is the daily Notion sync, which merges its own pull requests when the checks pass: ticking an entry in Notion is his approval.
- Change types for branch names, commit messages (Conventional Commits) and labels: `design`, `feat`, `fix`, `content`, `chore`. Branches look like `feat/rss-feeds`; commits like `feat: add blog RSS feed`. Label every pull request with its change type and assign it to José, so his review queue is the list of what's waiting on him.
- **Log everything that ships.** A change isn't done until it's in the Notion Site Log (Website Roadmap → Site Log, data source `43ff839e-95fa-81e1-9c7e-000be92aef67`). Right after a merge goes live, without asking: look for the change's row and update it, or create one if there is none. Fill in Status, Type, Size, Area, Built with, Ship date, the pull request in GitHub link, and one plain line in Notes. Status is Shipped, or stays Building while José is still adding to that feature (each finished piece can have its own Shipped row). Then tell José it's logged. If Notion isn't available, say so. Blog posts and other content don't go in.
- José is learning team git workflows: explain a git or GitHub concept in one or two plain sentences the first time it comes up.
- Before pushing, check that you're José's personal GitHub account, `josemunozmatos`, not the Bold work account. With the `gh` command line, that's `gh auth status`. With a GitHub connector, ask it who is signed in. Either way is fine. If you can't tell, ask José before pushing.
- **Pull request descriptions** use the sections in `.github/pull_request_template.md`. GitHub only fills them in on its website, so copy them yourself when you use `gh` or a connector. Blog posts and the Notion sync have their own descriptions.
- An issue isn't required. Write `Closes #N` only when there already is one; never make one just for the pull request.
- Small issues found along the way go in `docs/fix-later.md`; bigger work goes in GitHub issues.
- Run `npm run check` and `npm run build` before opening a pull request. CI runs type checks, the token check, the build, an internal broken-link check and an accessibility check (pa11y, WCAG 2 AA). Add new pages to `.pa11yci.json`.

## Handing over

Claude Code, Codex, Cursor and Muse (Rocky) take turns on this repo. The next agent can't see your chat, so the branch and its pull request have to be enough.

- **Starting:** run `git fetch`, then look at `git status`, the last commits and the open pull requests. If one is about this task, read its description and continue on its branch instead of starting over. Never throw away uncommitted changes you didn't make: ask José.
- **While working:** one task per branch. Commit and push each finished piece, so little is lost if a session hits its limit.
- **Stopping before it's done:** push, open a draft pull request if there isn't one, and keep a **Handoff** section in its description: what's done, what's left, what José decided, and what to watch out for. The repo is public, so nothing private goes in it.
- **Two agents at once:** each gets its own branch and its own folder (`git worktree`). A new worktree needs `npm ci`, and doesn't have the files git ignores, like `.env` and `voice.md`: read those from the main folder.
- Blog posts have their own handoff notes, in step 6 of the publish skill.
- A decision that later work depends on goes in `docs/how-the-site-works.md` or a GitHub issue, not only in a tool's own memory.

## Reviewing

Before asking José to look, or when he asks you to check another agent's pull request:

- Read the whole diff. Everything in it should belong to the task.
- Open the preview and look at the pages that changed. Green checks don't mean it looks right. For design changes, follow "Before asking for review" in `DESIGN.md`.
- Compare the description with what you see, and say plainly what you couldn't check.
- On another agent's pull request, tell José what you found, most important first. Don't push fixes to its branch unless he asks.
- **When `main` moves:** GitHub only merges a branch that has the latest `main`. Merge `main` into the branch (or press **Update branch**), and wait for the checks to run again. Never rebase or force-push a branch someone else may be using. If there was a conflict, or the page looks different afterwards, José looks again before it's merged.
- Only José's yes merges it, and only for what he saw. If you change something visible after his yes, ask again.

## Commands

- `npm run dev` — local dev server
- `npm run build` — build to `dist/`
- `npm run check` — type check
- `npm run preview` — build, then serve with Wrangler the way Cloudflare does
- `npm run sync:notion -- bookmarks` (or `changelog`) — show what the daily Notion sync would change (add `--write` to write it; needs `NOTION_TOKEN` in `.env`)
- `npm run export:webflow` — re-import every Webflow collection and image into `src/content` (needs `WEBFLOW_TOKEN` in `.env`). **Don't run it again**: the site is live, and it would undo edits made since launch.
