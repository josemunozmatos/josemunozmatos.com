---
name: publish
description: Publish a blog post on josemunozmatos.com from a Craft doc, a Claude doc, a Notion page or a folder of Markdown and photos. Fixes grammar and spelling only, saves and shrinks the images, straightens, crops and brightens the photos, frames device screenshots, suggests internal, external and affiliate links and checks every link, writes the post into src/content/blog, builds, and opens a pull request with a preview link. Use when José says "publish", "/publish", "post this", or shares a Craft, Claude doc or Notion link to put on his blog.
---

# Publish a blog post

José writes; Claude publishes. The repo is the only real copy of a post: Craft, Claude docs and Notion are only places to write, and nothing on the site reads from them later. Blog posts only for now (not bookmarks, Now updates or the changelog).

Follow `CLAUDE.md` for git (branch, pull request, merge only after José's OK, `gh auth status` shows `josemunozmatos`). Explain anything git-related in plain words; José is learning.

## 1. Find the source

José may give a link, a title or just "the post about X". Work out which source it is:

- **Craft** (his main writing app). Posts live in the **Blog** folder (`7B794E26-F5C8-4FA6-B01E-07101F3BB9F6`). A craft.do link: `documents resolve-link <url>`. A title: `search "<words>"` or `documents list --folder 7B794E26-F5C8-4FA6-B01E-07101F3BB9F6`. Read with `blocks get <id> --depth -1 --format json` and follow `nextCursor` until there is none, so long posts aren't cut off.
- **Claude doc** (a `claude.ai/artifact/…` link, or "the doc we're writing"). Uses the Claude Docs tools and the Claude artifacts tools. No link: find it by title with `list_artifacts`.
  1. `read` the doc (`{"object":"project","id":"<link or id>"}`) to list its tabs. A doc often holds notes and several drafts next to the real post: use the tab José names, or the one called "Final draft", and say which one you used. If it isn't clear, ask. Never mix tabs.
  2. `read` that tab's `content` node (`engine: "prose"`), repeating with `next` until `complete` is true. Write the post from this read. Don't use the Markdown export for it: it drops every image and leaves "Image: …" text in its place.
  3. `<ins>` or `<del>` in the read are suggestions José hasn't accepted yet, and a pending block is an unfinished section. Stop and ask about both.
  4. Images are `<media blob alt>`. Step 6 says how to get the files.
- **Notion**: the Blog CMS data source is `0bcee222-3ee2-44cf-9fb9-62e9f075d32c`. Fetch the page; its properties map to frontmatter (table below).
- **A folder** of a Markdown file and photos (the fallback when a connector fails). The first `# Heading` is the title.

If more than one doc matches, list them and ask. If the connector fails, say so and offer the folder route; don't guess the content.

## 2. Read the rules first

- `voice.md` in the repo root: how José writes. Use it to tell a typo from his style, never to rewrite.
- The blog schema in `src/content.config.ts` (`blog`).

## 3. Turn it into Markdown

Map the source to the Markdown that existing posts use (look at one or two in `src/content/blog/` if unsure):

| Source | Markdown |
| --- | --- |
| Title (page title / Name) | `title` in frontmatter, not in the body |
| H1 inside the body | `##` (the page already has the title as its only h1) |
| H2, H3, H4 | `##`, `###`, `####` |
| Paragraph, bold, italic, link, list, quote, code | the same in Markdown |
| Divider | `---` |
| Table | a Markdown table |
| Image | `![Alt text](./slug-1.jpg)`, or with a caption `![Alt text](./slug-1.jpg "Caption")` (renders as a figure) |
| Two images in a row that José wants side by side (Craft: in one row; or he says so) | `<div class="image-pair">` … two images … `</div>`, with blank lines inside, as in existing posts |
| A picture's caption (Claude doc: the `figure` caption, or an italic line right under the picture that repeats its alt text) | the image's title, `"Caption"`, and not a paragraph as well |
| Callout | `<div class="callout"><div class="callout-icon">👉🏻</div><div class="callout-content">…</div></div>` (use the callout's own emoji if it has one) |
| Rich link / bookmark card | a plain Markdown link on its own line |
| Embedded video (YouTube etc.) | a plain link on its own line, and mention it in the pull request |

Stop and ask before publishing if the draft still looks unfinished: unchecked to-dos, notes to self ("add pic here", "TODO", "[ ]"), empty headings, or a section that is only bullet notes. Show José what you found. Don't delete or fill them in yourself.

Never publish notes meant for José or Claude, like a "Notes for Jose" section, "Lines I wrote, to check", or source notes at the end. Leave them out of the post and mention them in the pull request. If they list open questions ("Still needed: …", "Check before publishing: …"), ask about them first. If they suggest publishing details (SEO title, meta description, URL slug), use them as the proposed frontmatter in step 5.

## 4. Fix grammar and spelling only

Fix typos, spelling, capitalization of names (iPhone, HomeKit, PlayStation), missing words that make a sentence unreadable, and obvious punctuation slips. Keep everything else exactly as written: structure, order, headings, word choice, tone, sentence length, slang, emoji, his "lol". Don't add or remove sentences, don't add em dashes, don't "improve" anything. When unsure whether something is a typo or his style, leave it and list it under "Not changed, check" in the pull request.

Keep a list of every change (before → after) for the pull request.

## 5. Frontmatter

Propose every field in one message, together with the link suggestions from step 7, and ask José to confirm or change them before writing files. Fill in what the source has, suggest the rest:

| Field | Where it comes from |
| --- | --- |
| `id` | Craft: the document's root block id. Claude doc: the doc's id (`frame.slug`). Notion: the page id. Folder: a new `crypto.randomUUID()`. Never changes later. |
| `notionId` | Notion only: the page id. |
| `title` | Page title / Name. |
| slug (the folder name, and the URL `/blog/<slug>`) | Title in lowercase, words joined by `-`, no punctuation or emoji. Must not match an existing folder in `src/content/blog/`. |
| `date` | Notion "Date Published", else today. `YYYY-MM-DD`. |
| `excerpt` | Notion "Summary", else suggest one plain sentence from his own words. Shown on the blog list and in link previews. |
| `rssDescription` | Notion "RSS Text", else leave it out (the excerpt is used). |
| `image`, `imageAlt` | The cover: Notion's cover image, else suggest the first image. `showImage: true` only if José wants it shown at the top of the post. |
| `showExcerpt` | Notion "Show subtitle in blog post?". Leave out when false. |
| `featured` | Notion "Featured in Homepage?". Leave out when false. |
| `tags` | Notion Tags, matched to files in `src/content/tags/` by title. Suggest 1–4 from the existing tags. A new tag needs José's OK, then a file `src/content/tags/<slug>.md` with `id` (new UUID) and `title`. |
| `category` | One of `src/content/categories/` (gaming, hobbies, links, lists, meta, personal, shortcuts, software, tech). Optional. |
| `series` | One of `src/content/series/` if it belongs to one. Optional. |
| `designPost` | Leave out unless José says it's a design post. |

False booleans and empty fields are left out of the file (they default in the schema). Quote strings with double quotes like the existing posts.

## 6. Images

Do this as soon as the source is read: Craft and Notion image links expire.

1. Make the post folder `src/content/blog/<slug>/`. Write every image URL from the source, in post order, to a temporary JSON file (an array of strings) in the scratchpad.
2. Run `node scripts/publish-images.mjs src/content/blog/<slug> --download <that file> --prepare`. It downloads everything and turns HEIC into JPEG, then stops so the photos can be cleaned up at full size.
3. **Clean up the photos** (next section).
4. Run the script again with only the folder: `node scripts/publish-images.mjs src/content/blog/<slug>`. Together, the two runs:
   - download each image as `<slug>-1.jpg`, `<slug>-2.png`… (the real file type sets the extension)
   - turn HEIC photos into JPEG
   - put unedited iPhone, iPad, Mac and Watch screenshots in an Apple device frame (frames CLI), before anything is resized, because only the original size matches a device. Camera photos are never framed. To keep a screenshot unframed, José ends its name or caption in `-raw`: rename that file to end in `-raw` before this step (or pass `--no-frame` to frame nothing)
   - turn photos upright, shrink everything to 2400px at most, and remove all metadata, including GPS location
   - leave GIFs alone and list videos (ask José what to do with a video)
5. Read the JSON report on its last line. Use `renamed` and `framed` to write the right file names in the Markdown. Anything in `problems` (an image that didn't download, framing that failed, a file still too big) is fixed or told to José before going on. Never publish with a missing image.
6. **Claude doc images** have no web address, so skip steps 1 and 2. For each `<media>`, in post order: `read` its blob (`{"object":"blob","id":"blob/…"}`) to get the `asset` id, then `read_asset` with the doc's slug, that id and `max_bytes: 4194304` (bigger files come in parts with `byte_offset`). The result names the file it was saved to. Check its sha256 against the one in the result, copy it into the post folder as `<slug>-N.ext`, then do steps 3 to 5. Only take the images the chosen tab uses: `list_assets` also shows old versions and copies. If a file isn't saved to disk, ask José for the originals instead of using a screenshot.
7. For images that are already in a local folder (the folder route), copy them in as `<slug>-N.ext`, run the script with `--prepare` if any are HEIC, then do steps 3 to 5.
8. **Alt text.** Every image needs alt text (the accessibility check fails without it, and screen readers need it). Use the source's alt text or caption when it has one. Otherwise look at each image and write a short, plain description of what's in it. List them all in the pull request so José can correct them.

### Clean up the photos

Look at every image and write a recipe for `scripts/publish-photos.mjs` (its first lines explain the fields) in the scratchpad. Then run `node scripts/publish-photos.mjs src/content/blog/<slug> <recipe.json> --compare <scratchpad folder>`.

- **Photos: straighten.** `level` is two points on an edge that should be perfectly level or upright (a shelf, a table, a door frame, the horizon). Read the points off the full-size image. Pick the edge of the main subject. Leave it out when the photo is shot at an angle on purpose, or when the left and right edges lean opposite ways (that's perspective, not a crooked photo).
- **Photos: crop and ratio.** `keep` is what the photo is about, with some room around it. Cut empty floor, blank wall and half-visible things at the edges. Landscape photos are `3:2`, portrait photos `4:5`, and all the landscape photos of a post have the same ratio. Leave a photo alone if it's already well framed.
- **Photos: light.** `"light": true` for a gentle brightness fix. Not for photos that are dark on purpose (night, a lit TV, a sunset).
- **Screenshots** are never turned or brightened. Only trim uneven empty margins with `keep`, and never cut a full, unedited iPhone, iPad, Mac or Watch screenshot, or it can't be framed.
- **Diagrams, GIFs and drawings:** leave them alone.
- **Never redraw a photo.** Nothing is added, removed, swapped or made up, and no AI image tool is used: the post shows José's real things. If something private is visible (an address, a face, a serial number, a Wi-Fi password), tell him instead of publishing it.
- Look at every before/after picture in the compare folder and fix the recipe if anything important is cut or still crooked. The script writes over the files, so copy the originals back in before running it again (keep a copy in the scratchpad until the post is live).
- A warning about a narrow photo means it may look soft: use a wider `keep` when you can.
- List what changed on each photo in the pull request. If José doesn't like one, use the original.

## 7. Links

Links are where a post breaks quietly, so this step is never skipped. José's words never change: a link goes on words already in the text.

1. **Links between Craft docs.** Craft writes a link to another doc as `[Title]` with no address. Find the published post with that title in `src/content/blog/` and link to `/blog/<slug>`. If it isn't published yet, ask José whether to publish it first, drop the link, or keep it as plain text.
2. **Suggest internal links.** Run `node scripts/publish-links.mjs --index` for every published post (slug, title, date, tags, excerpt). Where the new post mentions something José has written about before (a product he reviewed, his /uses page, a past trip, an earlier part of a series), suggest a link to that post or page. At most 3 to 5, only clear matches, each the first mention. Pages like `/uses`, `/now` and `/about` count too.
3. **Suggest external links.** For apps, products, people, sites, articles and podcasts he names without a link, find the official page (the app's App Store or own site, the maker's product page, the person's site, the article itself) with a web search and open it to make sure it's the right one. Never guess an address. Skip things everybody knows (Apple, Disneyland) unless he's talking about a specific product or page.
4. **Affiliate links.** José earns from Amazon and Notion links; the settings are in `scripts/affiliates.json`. If it has an Amazon tag, every Amazon link he wrote gets it (point 5 below does it), and for a physical product he bought and talks about, suggest an Amazon link with his tag if Amazon sells it; never for apps or services. If the Amazon tag is empty (his account is being renewed), Amazon links are only cleaned and no Amazon affiliate links are suggested. For a link to Notion's home or pricing page, suggest his Notion affiliate link. Don't add an affiliate link he didn't approve, and if a post has any affiliate links, tell José so he can decide on a disclosure line (don't write one yourself).
5. **Check every link.** After the post file is written, run `node scripts/publish-links.mjs src/content/blog/<slug>/index.md --fix`. `--fix` turns every Amazon link into a clean `https://www.amazon.com/dp/<id>` link with his tag when there is one (short amzn.to links included, old expired tags dropped). Then fix or ask about what it reports: `BROKEN` and `MISSING` must be fixed or removed with José's OK before the pull request; `MOVED` can be updated to the new address; `UNSURE` means the site refused the check, so open it yourself; `TEXT` is an address typed as plain text, ask whether to make it a link.

Show the suggestions from 2, 3 and 4 as one short list (the words, the link, why) with the frontmatter in step 5, and use only the ones José approves.

## 8. Write, check, ship

1. Branch from an up-to-date `main`: `content/<slug>` (if another chat is using the main folder, make a separate worktree instead of switching its branch).
2. Write `src/content/blog/<slug>/index.md` (or `<slug>.md` if there are no images).
3. Run the links check from step 7.5. Then `npm run check` and `npm run build`. If either fails, fix what the post caused, or stop and tell José what broke. Never publish a post that doesn't build.
4. Look at the built page (`dist/blog/<slug>.html`) or the dev server: headings, images, captions, links. Fix anything that looks broken.
5. Commit `content: publish "<title>"`, push, and open a pull request with:
   - the preview link: `https://content-<slug>-josemunozmatos-com.josemunozmatos.workers.dev/blog/<slug>` (Cloudflare also comments one on the pull request; long branch names get cut, so use Cloudflare's link if they differ)
   - the frontmatter as a short table
   - every grammar and spelling change (before → after), and "Not changed, check" items
   - the images: which were straightened, cropped or brightened, which were framed, their sizes, and the alt text of each
   - the links: which were added (internal, external, affiliate) and anything the links check reported
6. Send José the preview link and ask him to look. Merge only after he says OK. Then tell him it's live at `https://www.josemunozmatos.com/blog/<slug>`.

Blog posts don't go in the Notion Site Log (that's for changes to the site itself).

## Updating a post that's already published

Find it by title in `src/content/blog/`. Make only the changes José asks for, on a `content/<slug>-update` branch, with the same checks and pull request. Never change a published post's slug or `id`: the URL would break.
