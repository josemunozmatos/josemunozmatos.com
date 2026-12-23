# Brief: rebuild josemunozmatos.com (Webflow → Astro)

Hand this to Claude Code at the start of the rebuild. It merges the December 2026 planning chat with the research and decisions made afterwards in Claude Code. Where the two disagreed, this version wins. Last reviewed against current tools on Dec 13, 2026.

## Goal

Move my personal site off Webflow to a coded site that Claude and I control together: a GitHub repo, real commits, preview links for every change. It's a fun project, not a business priority, with no fixed deadline.

## Decided stack

- **Framework:** Astro (7.x, current as of Dec 2026), in a GitHub repo, fully static. No server adapter needed. Cloudflare bought Astro in January 2026, so the two work well together.
- **Content:** Markdown/MDX files in Astro content collections (posts, bookmarks, Lego sets, products, features, changelog, now entries)
- **Hosting:** Cloudflare **Workers with static assets** (free, unlimited static requests), connected to GitHub with Workers Builds. Every push deploys; every branch gets a preview URL that replaces josemunozmatos.webflow.io. *Changed Dec 13:* Cloudflare now recommends Workers instead of Pages for new projects. Pages still works, but it's no longer where new features go. `_redirects` and `_headers` files work the same way.
- **CMS:** none at launch. Claude is the editor. Pages CMS can be added after launch (about 30 minutes) if I want a visual editor. Keystatic is the fallback if I want an editor on my own domain.
- **Analytics:** Tinylytics (hit counter and kudos button) plus Cloudflare Web Analytics. Remove Nocodelytics, Umami and Google Analytics.
- **Design:** a straight port of the current design first, copied from the live site (not Figma). A refresh comes after launch.
- **Images:** Astro's built-in image optimization at build time (WebP/AVIF, responsive sizes).
- **Icons:** José never had a Font Awesome Pro license. During parity, list every icon the live site uses: use the **Font Awesome Free** version where one exists (same look, free license), and **Lucide** for any icon that's Pro-only.
- **Domain:** registered at Squarespace (to confirm). At launch, point the domain's nameservers to Cloudflare and copy every existing DNS record first, **especially email (MX) records**. Optional after launch: transfer the domain to Cloudflare Registrar, which charges cost price.

## How publishing works after launch

The publish command is source-agnostic:

1. **Read the source.** Any one of:
   - a Craft doc (main writing app), through the Craft connector
   - a Notion page (supported from launch, reusing the field mapping in my existing notion-to-webflow-publish skill)
   - a folder of Markdown and photos (fallback if a connector fails)
2. **Normalize it.** Fix grammar and spelling only, following `voice.md`. Never change structure, voice or tone. Download every image immediately (Craft and Notion image links expire), resize originals to a max of about 2400px, strip EXIF/GPS data, and save them in the post's image folder. Write the post as Markdown with frontmatter.
   - **Frame device screenshots automatically** (decided Dec 23). Before resizing, run `frames --json info` ([frames CLI](https://github.com/viticci/frames-cli), installed on José's Mac) on each image. Images whose exact pixel size matches a device screen (unedited iPhone, iPad, Mac or Watch screenshots) get framed in the device's bezel as a transparent PNG, which suits both light and dark mode. Photos and cropped images don't match and stay as they are. To keep a screenshot unframed, end its filename (or Craft/Notion caption) with `-raw`. Framing comes before the 2400px resize, because a resized screenshot no longer matches a device. The pull request lists which images were framed.
3. **Check and ship.** Run the full Astro build; stop and report if it fails. Commit on a branch, send me the preview link, merge when I approve.

Notion is only ever a place to write. The site never reads from Notion at build time. Posts are copied into the repo once, at publish time, and the repo is the single source of truth.

Bigger changes (new components, layout, features) go through Claude in the code.

## Rules that keep a CMS (or a Notion sync) easy to add later

- Every collection has a strict schema in Astro's content config, and the build enforces it.
- Images always live in one predictable place per entry.
- Simple, flat frontmatter fields that map one-to-one to CMS fields or Notion properties.
- Every entry keeps a stable `id` field (the Webflow item ID on import; later it can hold a Notion page ID).
- Nothing only Claude can see or edit: no hidden conventions outside the schema.

## Deferred decisions (don't block on these)

- **Bookmarks ↔ Notion sync.** Possible later. If I want it, Notion becomes the single home for bookmarks, and a scheduled GitHub Action (or a manual "sync bookmarks" request) writes the files and commits changes. Never two-way sync. Prep now: the `id` field and simple fields above.
- **Adding Pages CMS or Keystatic.** After launch, once schemas are stable. Collections owned by Notion would be read-only there.

## Current Webflow site

Site ID: `63d6645d050b76929ab3cc90`. 34 pages, 15 CMS collections.

### Pages to keep (identical URLs)

`/` (Home), `/about`, `/blog`, `/blog/[slug]`, `/uses`, `/now`, `/then` (archive of Now pages), `/bookmarks` (+ item pages), `/tags` (+ tag pages), `/feeds`, `/changelog` (+ entries), `/styleguide`, `/collections/lego`, `/collections/pokemon-card-collection`, `/404`

**Year archives stay** at their current URLs, generated from each post's date (no separate Years collection to maintain).

### Template pages to review with traffic data

`/series`, `/category`, `/products`, `/features`, `/lego` item pages. Pull Search Console traffic first. Pages with little traffic get a 301 to the closest related page instead of being rebuilt. Same check for the Pokemon cards page.

### Drop

- `/testing/*`: home-copy, media-cards, dropdown-test, playground
- Collections: Pages, Themes, Sub Themes, Blog Post Tests, Syncflows

### CMS collections to export

| Collection | ID | Notes |
|---|---|---|
| Blog Posts | `63dfff501693d1324908f722` | published-date, main-image, `featured` (homepage "Writing" list), tags, seo-rss-description |
| Tags | `640ccfacdb7cbcf9a2f002ac` | don't fully match Notion tags; reconcile once |
| Years | `6421c9ae5e00f7a1643c9e93` | used only to keep year URLs; derive from date |
| Series | `63f17467d78aac5562066b39` | |
| Categories | `658ace0a54e83033761a4150` | |
| Bookmarks | `63e999c163db556d9f2d51a5` | highlights with author, date |
| Changelogs | `6560f5fe45033320602ddee3` | |
| Products | `64a9be7f096cb13826affa85` | "Made by Me"; Gumroad checkout |
| Features | `64a9bb9a8d8065f123c834dd` | press mentions |
| Legos | `6421c9a8fad3f75df5ac4d19` | |

### Homepage sections

Intro (points to Work with me) → Writing (6 featured posts) → Pages & Collections (Uses, Desk setup, Now, Bookmarks, Lego, Wishlist linking to Craft) → Made by Me (3 Gumroad products) → Connect (Threads, Mastodon, Twitter, LinkedIn, email, RSS) → Features → Footer (General / Fun / Webring / Connect, Changelog, Styleguide)

### Features to rebuild as plain code (no plug-ins)

- **RSS feeds at the exact same URLs:** `/blog/rss.xml`, `/bookmarks/rss.xml`, `/changelog/rss.xml`, with a way to hide content from feeds (replaces `.hide-rss`)
- Read-time estimate (replaces Refokus)
- Previous/next post links (replaces Finsweet CMS PrevNext)
- Ko-fi support card in posts (replaces Finsweet `fs-inject`)
- Code blocks with syntax highlighting (dark theme), heading anchor links
- **Real components instead of Notion-export styling hacks:** Callout (replaces restyled H6), Toggle, Checklist, side-by-side images, full-width figure
- Tinylytics hit counter and kudos button
- Letterboxd and Trakt embeds (Now page)
- Webring widget in the footer (cs.sjoy.lol)
- Gumroad buttons and Ko-fi tip link
- **Generated for new posts:** Open Graph share images, JSON-LD schema (including review ratings), sitemap

### New features

- **Photo grid** component for posts, with tap-to-enlarge
- **Work with me page** (`/work-with-me`) selling one offer: the Strategic Website for established local businesses in Puerto Rico. Homepage intro links to it.
- **Newsletter signup** (Buttondown)
- After launch: **Lego photo-to-CMS** (identify sets from a photo, pull data and official images from Rebrickable, confirm uncertain matches, commit) and the same idea for the Uses page

### Content fixes

- Rewrite the homepage meta description (drop "creating tools for job seekers at BOLD").
- Update the About page meta (still says Guaynabo).

## SEO and URL safety

1. Before switching, pull the current sitemap and crawl every URL.
2. Keep every page URL and RSS URL identical.
3. Set Astro's `trailingSlash` to `never` from day one. Webflow URLs have no trailing slash; Astro's default can turn `/about` into a redirect to `/about/`.
4. Put all redirects in the `_redirects` file as real 301s (supported on Workers static assets). Astro's own redirects become meta-refresh pages on a static site.
5. Carry over every page title, meta description and OG image.
6. **Download every image off Webflow's CDN**, including images inside post bodies and on static pages. Those URLs stop working when the Webflow plan is cancelled.
7. **The export script must be re-runnable.** Run it once more right before the DNS switch so posts published on Webflow during the rebuild come over too.
8. Decide what AI crawlers may do (a `robots.txt` rule and Cloudflare's AI crawler settings). Default: allow search engines, decide on AI training bots.
9. After launch, submit the new sitemap in Search Console and watch it for 2–3 weeks.

## Design system

**For the rebuild, the live site is the source of truth.** Figma stopped being updated, so building from it would change how the site looks. Tokens and components are copied from the live site's values, but use the cleaner naming from the Figma design system (purpose colors linked to base colors). See `design-system-audit.md`.

### Design system cleanup (Phase 5, before Figma)

Clean the system in code first, so Figma copies something finished. One pull request per step, one fresh chat per step. Done so far: values from tokens (#10), every component on /styleguide (#11), accessibility pass (#12), speed (#14), token structure and dark mode (#15), modern CSS (#16), component pass (#17), tokens as data (#18), design review fixes (#19–#24), Figma (step 7, Dec 22).

1. **Speed:** subset and preload the Inter font, long cache headers for `/_astro/*` in `public/_headers`, check image formats and sizes. Measure before and after with Lighthouse.
2. **Token structure:** three layers (base colors and sizes → purpose tokens like `--text-subtle` → component tokens only where a component needs its own). Fluid type and spacing with `clamp()` where it removes breakpoints. Remove tokens nothing uses.
3. **Modern CSS:** cascade layers (`@layer reset, tokens, base, components, utilities`), native nesting, logical properties (`margin-inline`, `padding-block`), container queries for cards and lists instead of the 479px and 767px page breakpoints, `text-wrap: balance` on headings and `pretty` on body text.
4. **Component pass:** each component gets typed props, its variants and states (hover, focus, disabled), and a styleguide sample showing all of them. Merge near-duplicates. Write each component's purpose in one line at the top of its file.
5. **Tokens as data:** export `tokens.css` to W3C Design Tokens JSON files (`tokens/`, one per Figma collection and mode), generated from the CSS so there's only one source. Those files are what Figma's variables sync from.
6. **Done (#19–#24). Design review:** an outside-eyes audit of the whole site (layout, rhythm, contrast, motion) against the styleguide; fixes as their own PRs.
7. **Done (Dec 22). Then Figma:** push the variables and components into the Figma file, capture the pages, and from then on design changes start in Figma.
   - Library **JM Design System**: variables in Base, Theme (Light/Dark) and Screen (Mobile/Desktop), text styles, the 25 components from `src/components` with code names, properties and descriptions, and guidelines from DESIGN.md. Old material is archived, not deleted.
   - **josemunozmatos.com Screens**: a 📐 Baseline page with Home, Blog list, Blog post, About, Uses and Now at 1440 and 390, built from library instances, plus a few local components for the home page.
   - Both files are in José's Drafts for now. Move them to a team project later and publish the library again. Code Connect needs a paid Organization plan, so it's skipped.

**Dark mode: yes (José, Dec 19).** Build it in step 2: once colors are purpose tokens, dark mode is a second set of values with `light-dark()`, following the visitor's system setting. Check contrast (WCAG AA) in both modes and add a dark pass to the pa11y check.

**After launch, Figma becomes the source of truth.** Capture the new site's pages into Figma, update Figma's variables and text styles to match the code, clean up the Figma file, and from then on design changes start in Figma and sync to code.

## 1:1 comparison before Webflow is turned off

Webflow stays live until the comparison passes and you approve. The check runs every URL from the Webflow sitemap against the new site's preview, and the results go in one report you can click through:

1. **Side-by-side screenshots** of every page, desktop and mobile, live Webflow next to the new preview, with the differences highlighted. Anything over a small threshold gets flagged.
2. **Content check** per page: title, meta description, OG image, canonical URL, headings, word count, image count, internal links.
3. **URLs:** every old URL returns the same page or a 301 to the right place. No 404s.
4. **RSS:** the three feeds have the same items, links and dates.
5. **Features:** a checklist you click through yourself (Kudos, Ko-fi, embeds, webring, Gumroad, forms).

After the DNS switch:
- Keep the Webflow plan for **about 30 days**. If something's wrong, switching DNS back takes minutes.
- `josemunozmatos.webflow.io` stays reachable during that time, so the comparison can be re-run.
- Before cancelling, save a final backup: CMS CSV exports from Webflow plus the export script's output (already in the repo).

## How we work (team setup)

- **Branches and pull requests:** no direct changes to `main`. Every change is a branch, a pull request with a preview link, then a merge. Claude runs the git commands and explains each concept the first time.
- **Change types** for branch names, commit messages and labels: `design`, `feat`, `fix`, `content`, plus `chore` for tooling.
- **Protected `main`** plus automatic checks on every pull request: the build, broken links and accessibility. Lighthouse is added after launch.
- **Project files:** `CLAUDE.md` (how Claude works in this repo) and `DESIGN.md` (design rules), set up in Phase 1.
- **Design system docs** in a Claude artifact, generated from the repo, set up after launch together with the Figma refresh.

## Phases

1. **Setup:** repo, Astro scaffold, Cloudflare Workers, preview deploys, `trailingSlash: never`, `CLAUDE.md`, protected `main` and checks. **Test the Craft connector with one real post with photos** (do original images come through cleanly?).
2. **Export:** a re-runnable script that pulls every Webflow collection and image into content collections.
3. **Parity:** pages, design tokens and existing features, with identical URLs and RSS. Includes the meta description fixes.
4. **Done (launched Dec 17; comparison Dec 22, #26). Launch:** the 1:1 comparison (above), redirects, final re-export, your OK, DNS switch, Search Console. Webflow kept for about 30 days.
5. **After launch:** cancel Webflow once stable, the publish command (Craft, Notion and folder sources, voice rule), Figma refresh from the new site and design system artifact, photo grid, Work with me page, newsletter signup. **Code review and cleanup pass** (asked for Dec 15): parity copies the live site as it is, so after launch review every component and page against current standards: accessibility beyond the automated check, speed, modern CSS, every value from the tokens, and each Webflow component matched to a code component with the same properties. Done as small pull requests with previews.
6. **Later:** Lego and Uses photo-to-CMS, Pages CMS if wanted, Notion bookmarks sync if wanted, design refresh.

## Who does what

**José (Claude can't do these):**

Before starting
1. ~~Pick a folder on the Mac for the project.~~ Done.
2. Log in to GitHub with your **personal** account (`gh auth login`). Right now only the Bold work account is logged in. Claude can create the repo after that.
3. Create a Cloudflare account. Claude walks you through connecting the repo.
4. Create a Webflow API token (site settings → Apps & integrations) for the export script.
5. Connect Craft in Claude Code and share one real post with photos for the Phase 1 test.

During the build
- Make design calls and review each preview link.
- Confirm what to cut once Search Console traffic is in. The Search Console connector (metapilot) is currently failing to connect and needs fixing first.
- Share the Buttondown username.

At launch and after
- Change DNS at the domain registrar (Claude provides the exact records).
- Submit the sitemap in Search Console and watch it for 2–3 weeks.
- Give the OK after the 1:1 comparison. Cancel the Webflow plan about 30 days after the switch.
- For the Lego feature: create a Rebrickable account and provide an API key.

**Claude:** Astro setup, export script, every page and feature, design tokens, redirects, RSS feeds, the photo grid, the publish command, and walking José through each of his steps.

## Effort

About 2–3 weekends to reach parity and launch. Published guides estimate 3–6 weeks for a site this size. There's no deadline, but anything not needed to switch over still waits until after launch, so the site gets off Webflow sooner.
