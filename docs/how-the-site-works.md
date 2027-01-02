# How josemunozmatos.com works

One page for any AI agent (or person) that needs the whole picture of José's site. Rules for working in the code are in `CLAUDE.md`; this page says where everything lives. Last checked Dec 23, 2026.

## The short version

- The site is an **Astro 7** static site in the GitHub repo **josemunozmatos/josemunozmatos.com** (local copy: `~/Developer/josemunozmatos-rebuild`).
- **Cloudflare** hosts it (Workers with static assets) and builds it on every push. Webflow is no longer used for the site (plan is cancelled around Jan 16, 2027, issue #33).
- Content is Markdown files in `src/content/`. Bookmarks and new changelog entries come from Notion (see Synced from Notion below); Claude is the editor for everything else. The site is always built from the repo.
- Live since **Dec 17, 2026**.

## Addresses

| What | Where |
| --- | --- |
| Live site | https://www.josemunozmatos.com (the bare domain forwards to www with a 301) |
| Main branch build | https://josemunozmatos-com.josemunozmatos.workers.dev |
| A branch's preview | `https://<branch-name-with-dashes>-josemunozmatos-com.josemunozmatos.workers.dev` |
| RSS | `/blog/rss.xml`, `/bookmarks/rss.xml`, `/changelog/rss.xml` (must never change) |
| Sitemap | `/sitemap-index.xml` (submitted in Search Console Dec 17) and `/sitemap.xml` |
| Style guide | `/styleguide` (every design token, read straight from the code) |

## Accounts and services

- **GitHub:** personal account `josemunozmatos`. The Bold work account `jose-munoz_bold` is also signed in on the Mac; check `gh auth status` before pushing.
- **Cloudflare:** domain DNS (nameservers `pete`/`rose.ns.cloudflare.com`), the Worker `josemunozmatos-com` (`wrangler.jsonc`), Workers Builds, Cloudflare Web Analytics and two Redirect Rules: "Root to www" and "Drop trailing slash" (`/about/` → `/about`, 301). Signing in is José's step.
- **Email:** iCloud custom domain (MX records `mx01`/`mx02.mail.icloud.com`). Never delete these DNS records.
- **Analytics:** Tinylytics (hit counter, countries, 👍 kudos button), Cloudflare Web Analytics, and Umami (free plan, cloud.umami.is) for clicks.
- **Umami events:** the event is where on the site it happened, `clicked` is what they clicked, and `detail` is which one, when there are several (the tag, the post, the address). Places: `Post`, `Post footer` (the section below a post), `Menu` and `Site footer`. Things that aren't clicks have their own event: `Post half read`, `Post footer seen` and `Post photos swiped`. To track another link, add `data-umami-event="Post footer"` and `data-umami-event-clicked="Tag"`, plus `data-umami-event-detail` if useful. For anything else, use `src/lib/track.ts`. Never put personal data in any of them.
- **Google Search Console:** domain property `josemunozmatos.com`, signed in with José's Google account in Chrome.
- **Newsletter:** Buttondown (`josemunozmatos`) for now; the move is in Decisions below. **Tips:** Ko-fi. **Films:** Letterboxd feed on /now.
- Links and handles for all of these are in `src/lib/site.ts`.

## Code map

- `src/content/<collection>/`: blog, bookmarks, changelog, lego, products, features, series, tags, categories, pages (body of /about and /uses). Schemas in `src/content.config.ts`.
- `src/pages/`: one file per page or route. `src/layouts/BaseLayout.astro`: head, nav, footer, analytics.
- `src/components/`: the 25 components, matching the Figma library.
- `src/styles/tokens.css`: every color, size and space. This is the one to edit. `npm run tokens` makes the files in `tokens/` from it, for Figma, and CI checks the two match.
- `public/_redirects` and `public/_headers`: real redirects and headers.
- `docs/`: the brief (plan and phases), the design system audit, the launch comparison, the fix-later list.
- `build-log.md`: running notes for José's future blog post about the rebuild. `voice.md`: how José writes.

## How a change ships

1. A branch named `type/short-name` (types: design, feat, fix, content, chore).
2. `npm run check` and `npm run build`.
3. A pull request, described with `.github/pull_request_template.md` (add `Closes #N` if there's an issue for it). CI runs type checks, the token check, the build, an internal broken-link check and pa11y accessibility checks (light and dark). Cloudflare comments a preview link.
4. José reviews the preview and approves. Then merge; Cloudflare deploys main by itself.

Never commit to `main`.

## Design

- Figma, in a team project: **JM Design System** (the library: variables, text styles, components, Read me page) and **Screens** (desktop 1440 and phone 390 for each page, plus a 🌙 Dark mode review page).
- New and changed tokens also have to get into the JM Design System file. Who does it and when is in `DESIGN.md`, Getting tokens into Figma.
- `DESIGN.md` has the design rules: read it before touching styles. `docs/design-system-audit.md` has the token structure: read it only when changing the tokens or the design system itself.

## Where the to-do list lives

- **GitHub issues** in the repo are the working list: labeled `wrap-up`, `new`, `priority` and `later`. A pull request for an issue closes it with `Closes #N`; small changes don't need an issue.
- **Notion → Website Roadmap → Site Log** is the overview and the changelog. Views: 🗺️ Roadmap (Now, Next, Later), 💡 Backlog (no timing yet), 🧾 Changelog (shipped, newest first). Fields: Change, Status (Idea, Building, Shipped, Dropped), Type (Feature, Improvement, Fix, Tweak), Size (S, M, L), When, Area, Built with, Ship date, GitHub link, Notes. Built with is the agent that did most of the work (Claude Code, Claude chat, Codex, Cursor, Muse) or By hand; if yours is missing, add it. Blog posts don't go here, only changes to the site.
- **Keep the two in step:** a new issue gets a Site Log row (Status Idea, GitHub link to the issue). When work starts, set Building. When it goes live, update the row or create it (the rule is in `CLAUDE.md`, How we work). Work done outside GitHub (Cloudflare, Figma) still gets a Shipped row.
- **Notion → Website Roadmap → Website Speed Log:** a Claude scheduled task (`website-speed-check`, the 1st of each month at 10 AM) runs PageSpeed on the home page and the newest post, logs the scores there, and adds a Site Log row if something got slower.
- The older **Website Backlog** on the same Notion page is José's 2023 list from the Webflow days. Don't add to it.

## Publishing a blog post

Say "publish" (or `/publish`) with a Notion, Craft or Claude doc link, a post title or a folder. The steps: find the post → read → photos (ask) → write → links → check → staging → José looks → live → update the source. Changes on staging happen only on the site; Notion (or wherever he wrote it) is updated once, after it's live. Each round of changes can be a new chat: the pull request has what it needs. The steps are in `.claude/skills/publish/SKILL.md`; the parts only some posts need (going live, fixing photos, product cards, Craft and Claude docs) are in files next to it.

Drafts live in the Notion **Blog CMS**. Its one Status goes Idea → Drafting → Ready → Published → Archived. Every live post has a row there; older ones are only a title, a date and a link. Nothing publishes on its own, and once a post is live the repo is the real copy.

It uses four scripts: `scripts/publish-look.mjs` (all the photos on one sheet, or a zoom on one), `scripts/publish-images.mjs` (straighten, crop, brighten, device frames, shrink, remove GPS, and only for photos that are new or changed; the photo math is in `publish-photos.mjs`), `scripts/publish-links.mjs` (find older posts to link, check every link, clean Amazon links; settings in `affiliates.json`) and `scripts/publish-staging.mjs` (check, build, push, wait for staging and look at the page; it never merges). Blog posts only for now. A visual editor (Pages CMS, #43) comes after.

## Sharing a blog post

Say `/share` to turn a post into texts and pictures for Threads, Instagram and LinkedIn. They go on **[Posts to share](https://claude.ai/artifact/TJHKqcobTT6uFBXMmwj6kv)**, a private Claude page with every shared post: copy the texts, save the pictures from a phone and mark what's posted. José posts everything himself. The page isn't in this repo: its content is a `posts.json` file and picture folders inside the page. The steps are in `.claude/skills/share/SKILL.md`.

## Synced from Notion

Notion is the home for bookmarks (the **Bookmarks & Web Links** database) and for new changelog entries (the **Site Log**). A script with no AI in it, `scripts/sync-notion.mjs`, copies them to `src/content/bookmarks` and `src/content/changelog`. It only reads from Notion.

1. Tick **Publish** on a bookmark. For the changelog, write a **Public note** on a shipped Site Log row and tick **Show on site**.
2. Once a day (or right away with **Run workflow** on the repo's Actions tab, "Sync from Notion"), the sync opens a pull request, "content: sync bookmarks from Notion" or "content: sync changelog from Notion".
3. It goes live by itself when all the checks pass. José chose this on December 31, 2026: ticking in Notion is his approval. The code is in `scripts/sync-notion-publish.sh`.

It waits for José instead, and the run shows as failed, when a check fails or when more than 5 entries would disappear at once. A bookmark that links to a private Notion page is skipped.

- **Bookmarks the sync added** follow Notion: edits are copied over, and unticking Publish hides the bookmark. Their `id` is the Notion page ID. Edit them in Notion, not in the repo.
- **Bookmarks from Webflow** are never changed by the sync, except that a hidden draft that's ticked in Notion gets published. They're matched by Webflow Item ID, then by link, so none is added twice.
- The address comes from the title the first time and never changes after that. Nothing is ever deleted; a bookmark that disappears from Notion is only mentioned in the report.
- The Shortcut's automatic "[author] wrote about" is dropped from comments. Only what José typed shows.
- **The changelog** has one entry per Ship date, and each ticked row that day is one change, under New (Feature), Improved (Improvement, Tweak) or Fixed (Fix) by its Type. On /changelog the newest 12 months get a card each, and older entries fold into a card per year. Edits to Public note are copied over, and unticking every row of a day hides that day. The private Notes field is never read. The 91 entries up to October 2024 are from Webflow and never change.
- **Access:** a read-only Notion connection, shared only with those two databases. Its token is the GitHub Actions secret `NOTION_TOKEN`. A second secret, `SYNC_PR_TOKEN`, is a GitHub token for this repo only (Contents and Pull requests, read and write) that lets the sync open and merge its pull requests. When it expires, make a new one and replace the secret; without it, pull requests wait for José to press **Approve workflows to run** and merge. The repo and its Actions logs are public, so the script only prints the titles of ticked entries.
- **To try it on the Mac:** put `NOTION_TOKEN` in `.env` and run `npm run sync:notion -- bookmarks` (or `changelog`). It shows what would change and writes nothing without `--write`.

## Decisions to know about

- **Newsletter:** the plan is one email a month, sent with Audienceful instead of Buttondown. The site part is pull request #82. Don't merge it until `newsletterForm` in `src/lib/site.ts` has Audienceful's address and a test signup worked. José approves every send.
- **Affiliate links:** the Notion database "Affiliate Links" is the only list. Each program gets one Dub.co link (`link.josemunozmatos.com/…`). Amazon links go straight to Amazon, never through Dub.co, and those posts need the Amazon disclosure line. The build adds `rel="sponsored"` to them on its own; a new program goes in the list in `src/lib/affiliate-links.mjs`. What's left is in issue #50 and `docs/fix-later.md`.
- **Analytics:** Umami counts clicks. Tinylytics stays only for the 👍 button and the counters on /about.
- **Testing analytics:** block `tinylytics.app/collector`, `tinylytics.app/kudos` and `gateway.umami.is` in the test browser, so no fake visits are counted. The Tinylytics script doesn't load on localhost.
- **Checking affiliate links:** the Notion and Webflow ones can answer 404 to a plain `curl`. Use a normal browser user agent before calling one broken.
- **Sharing:** José posts everything himself. Only Claude can update the "Posts to share" page.

## Things that are easy to get wrong

- Links never end in `/` (`trailingSlash: 'never'`).
- Don't use Astro's `redirects` config; use `public/_redirects`.
- Don't run `npm run export:webflow` again: it would undo hidden tags and other edits made since launch.
- Every style value comes from a token.
- New pages go in `.pa11yci.json`.
