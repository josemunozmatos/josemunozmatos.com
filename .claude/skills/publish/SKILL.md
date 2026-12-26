---
name: publish
description: Publish a blog post on josemunozmatos.com from a Notion page, a Craft doc, a Claude doc or a folder of Markdown and photos. Staging page first, then live when José says so. Fixes grammar and spelling only, fills in the details, cleans up photos and checks links. Also updates a post on staging or already live. Use when José says "publish", "/publish", "post this", "put it on staging", "make it live", or shares a Notion, Craft or Claude doc link to put on his blog.
---

# Publish a blog post

José writes; Claude publishes. Always in this order. José is asked twice: about the photos, and looking at the real page.

**find the post → read → photos (ask) → write → links → check → staging → José looks → live → update the source**

Rules for the whole thing:

- **His words don't change.** Only typos get fixed. The summary and the alt text are the only things Claude writes (step 3).
- **One source.** Every post has one place where José writes it (Notion, Craft, a Claude doc or a folder). Never mix two. If he moves it, the new place wins; if the post is already on staging, handle the differences as edits in the source (step 6).
- **One place to edit at a time.** While the post is on staging, change only the site's file. The source is updated once, after the post goes live (step 7). From then on the repo is the real copy.
- **Staging first, always.** Apart from the photo question, don't hold the page back to ask: pick the best option and list what you picked. Only his plain yes on the page makes it live.
- **One chat per round.** Long chats cost the most, so everything the next chat needs goes in the pull request (step 6).
- Git follows `CLAUDE.md`. Say it in plain words: José is learning.
- Blog posts only (not bookmarks, Now updates or the changelog).

## 0. Find the post

Always first: `gh pr list --state all --limit 20 --search "head:content/ sort:updated-desc" --json number,title,headRefName,state`.

- **An open one for this post:** read its description and the post's file, get on its branch (`git worktree list` shows if a worktree already has it; if another chat is working there, stop and say so), and go to "Changes" in step 6, or step 7 if he says it can go live. Don't reread the source or redo finished steps. If José didn't say which post and several are open, ask.
- **Merged, but its description says `Source updated: no`:** finish step 7.
- **None:** start at step 1. If the post is already live, see the end of this file.

## 1. Read the source

José gives a link, a title or "the post about X". If several match, list them and ask. Note the time just before you read it. If a connector fails, say so and offer the folder route; never guess the content.

| Source | Read the text | Get the images |
| --- | --- | --- |
| **Notion** (Blog CMS, data source `0bcee222-3ee2-44cf-9fb9-62e9f075d32c`) | `notion-fetch` the page. Its properties fill the frontmatter (step 3). | `notion-get-file-content` with each `notion-file-block://` reference. The result names the saved file. This also puts each photo in the chat at full size, and Notion has no other way to save one. With more than about 5 new photos, ask José for a folder with the originals instead, and match them to their spots by looking at the sheet (step 2). |
| **Craft** (Blog folder `7B794E26-F5C8-4FA6-B01E-07101F3BB9F6`) | Link: `documents resolve-link <url>`. Title: `search "<words>"` or `documents list --folder <id>`. Then `blocks get <id> --depth -1 --format json`, following `nextCursor` to the end. | The image URLs, in post order, as a JSON array for `--download`. They expire, so right away. |
| **Claude doc** (`claude.ai/artifact/…`) | `read` the doc for its tabs. Use the tab José names, or "Final draft", and say which. `read` that tab's `content` (`engine: "prose"`), with `next` until `complete`. Not the Markdown export: it drops images. | For each `<media>`: `read` its blob for the `asset` id, then `read_asset` (`max_bytes: 4194304`, in parts if bigger). The result names the saved file. |
| **A folder** | The Markdown file. Its first `# Heading` is the title. | The photos in it. |

**Unfinished parts.** Look for notes to self ("TODO", "[ ]", "add pic here", colored or bracketed notes, "Notes for Jose"), empty headings, sections that are only bullet notes, comments, and changes suggested but not accepted. None of it ever shows on the page, not even on staging. Leave each one out, never make something up, and list them for José. If that breaks a sentence, use his own words from the note or cut the sentence, and say so. A post with open notes can go on staging, but not live, until he answers.

## 2. Photos

1. Save the originals in `~/Developer/josemunozmatos-rebuild/.cache/publish/<slug>/originals/` (the main folder; not in git, so any chat can find them), named by their place in the post: `1.jpg`, `2.png`, `3.heic`. A photo added later takes the next free number. A screenshot José wants without a device frame is `3-raw.png` (he ends its name or caption in `-raw`). Craft: skip this, add `--download <urls.json>` to the command below. Keep the folder until the source is updated (step 7).
2. Look at every image on one sheet, never one by one at full size. It shows each one's number and full size in pixels:
   ```
   node scripts/publish-look.mjs sheet <originals> <scratchpad>/sheet.jpg
   ```
   Then zoom in on every photo that needs straightening or could show something private (labels, serial numbers, addresses, screens): `node scripts/publish-look.mjs zoom <photo> <left,top,width,height> <out.jpg>`. Not sure? Zoom. Then ask the photo question (below) and wait for the answer.
3. Write `recipe.json` next to `originals/` for the ones that need it (below), and run this. It does everything: recipe, device frames, HEIC to JPEG, shrinking, removing GPS and all other metadata.
   ```
   node scripts/publish-images.mjs <originals> src/content/blog/<slug> --recipe <recipe.json> --compare <scratchpad folder>
   ```
4. Look at every before/after picture, two per row: `node scripts/publish-look.mjs sheet <compare folder> <out.jpg> --size 760`, and zoom in on the edges of the straightened ones in `src/content/blog/<slug>/`. Look at the framed screenshots the same way, with `--only 3,5`. Check that **each** long edge is level, top and bottom, not just the one you picked. To fix something, change the recipe and run it again: originals are never touched.
5. The last line of the output has the final file names and `problems`. Fix every problem. Never publish with a missing image.

### The photo question

One short message, so the layout is settled once. Skip it only if the post has no photos and no spot for one.

- **Missing photos:** ask for all of them now, at full size: empty spots ("add pic here"), things he describes but doesn't show, screenshots that aren't the original size.
- **Layout:** for each group, the photo numbers, what they show, and 2 or 3 options with your pick first: grid or swipe row, which one is big, one shared caption or one each.
- **Featured image:** your pick and why (step 3).
- Ask for everything in one answer. "You pick" is fine too.

### The recipe

`{ "5": { "straighten": […], "keep": […], "ratio": "3:2", "light": true } }`, by image number. Positions are pixels in the full-size original; read them with `zoom`, which prints how to turn a spot in the zoom into them.

- **`straighten`** for photos that look crooked. Compare two edges that should be parallel, like the top and bottom of a cabinet:
  - both lean the same amount: the camera was tilted. Give 2 points on one edge.
  - they lean differently: the photo was taken from an angle. Give the 4 corners of something that is really a rectangle.
  - Leave it out when the angle is the point of the photo.
- **`keep`** is what the photo is about, with some room. Cut empty floor, blank wall and half-visible things at the edges.
- **`ratio`**: landscape photos `3:2`, portrait photos `4:5`, the same for all of a post's photos.
- **`light`**: a gentle brightness fix. Not for photos that are dark on purpose (night, a lit TV, a sunset).
- **Device screenshots** (iPhone, iPhone Duo, iPad, Mac, Watch) always get a frame, unless José marked them `-raw`. Never resize, crop or put one in the recipe: that turns the frame off.
- **`NOT FRAMED` warnings:** look at each one. If it's a diagram, fine. If it's a device screenshot, the copy was resized or cropped: ask José for the original, in the photo question or at the top of the staging message. Never stretch it, force a frame on it or stay quiet about it. The post doesn't go live until he sends it or says to leave it without a frame. If something private was blurred, blur the original the same way, without cropping it.
- **Other screenshots** (part of a window): only `keep`, to trim uneven empty margins.
- **Diagrams, drawings, GIFs:** not in the recipe.

Never redraw a photo: no AI image tools, nothing added, removed or made up. If something private is visible (an address, a face, a serial number, a Wi-Fi password), blur it in place in the original, never cropping or resizing a screenshot for it, and tell José what was blurred. Leave the image out only if blurring isn't enough.

## 3. Write the post

First read `~/Developer/josemunozmatos-rebuild/voice.md` (not in git; it's for telling a typo from his style and writing the summary, never for rewriting) and the `blog` schema in `src/content.config.ts`. Work on a branch `content/<slug>` from an up-to-date `main`, in a separate worktree if another chat is using the main folder. The file is `src/content/blog/<slug>/index.md` (`<slug>.md` if there are no images).

**Fix only** typos, spelling, names (iPhone, HomeKit, PlayStation), a missing word that makes a sentence unreadable, and obvious punctuation slips. Keep structure, headings, word choice, tone, slang, emoji and his "lol". No added or removed sentences, no em dashes. Not sure if it's a typo? Leave it and list it.

**Markdown**

| Source | Markdown |
| --- | --- |
| Title | `title` in the frontmatter, not in the body |
| H1 in the body / H2, H3, H4 | `##` / `##`, `###`, `####` |
| Table | a Markdown table; numbers aligned right (`---:`); total row in bold |
| Image, with a caption | `![Alt text](./<slug>-1.jpg "Caption")`. The caption isn't also a paragraph. |
| 2 or more photos in a row | A photo grid (below) |
| Callout | `<div class="callout"><div class="callout-icon">👉🏻</div><div class="callout-content">…</div></div>` (with its own emoji) |
| `{{product name}}` | `{{slug}}` alone on its line, with blank lines around it (see Product cards) |
| Bookmark card, embedded video | a plain link on its own line |

**Photo grids.** José's answer to the photo question decides. Where he left it to you, two or more photos in the source with no text between them become a grid. It goes by where he put them, not by photos that look alike.

```
<div class="photo-grid">

![Alt text](./<slug>-1.jpg)
![Alt text](./<slug>-2.jpg)

One caption for the whole group, if there is one.

</div>
```

- **Sizes:** the photos' shapes decide, with up to 3 in a row. Nothing is cropped, and the order never changes.
- **Rows:** a blank line between photos starts a new row. A photo alone in its row is full width ("make the second one big").
- **Not a grid:** when José wrote `separate` on its own line above the photos (the word doesn't go in the post), when each photo has its own caption, and device screenshots, unless there are exactly two.
- **Swipe row:** when José wrote `swipe` above the photos the same way, or put photos side by side (Notion columns) with a caption each, use `<div class="photo-swipe">` with the same content. Here each photo can keep its own caption. If photos show steps in order, like an unboxing, suggest it, but don't pick it for him.
- `<div class="image-pair">` is only for old posts.

**Alt text.** Every image needs a short, plain description. Use the source's alt text or caption if it describes the image, otherwise write it.

### Product cards

José types `{{product name}}` where he wants a card (it's not a note to self). Match it by meaning to `src/content/products/` (titles and folder names) or, for Lego, `src/content/lego/` (set number or title), and write the exact `{{slug}}`:

- **One clear match**, typos included (`{{aquara dorbell}}` is `aqara-video-doorbell-g4`): use it, and tell him on staging what it matched.
- **Two could fit, or it's only a bit similar** (another model, another size): never guess. Leave the card out and ask.
- **Nothing is close:** leave the card out and ask for the store link.
- **Create a product only** when nothing matches and José gave a link or said it's new, never just because a name didn't match. Make `src/content/products/<slug>/index.md` following the `products` schema: a new UUID as `id`, `title`, `type`, `summary` (one short line, only from the post or the store page), `url` (Amazon: `https://www.amazon.com/dp/<ASIN>`, with the tag if `affiliates.json` has one) and `linkText` ("Buy on Amazon"). Open the link to check it's the right product. For the picture, use José's photo or the maker's, saved as `1-raw.jpg` and run through `publish-images.mjs` into that folder. Show him the new card on staging.

Codes in the source stay as he typed them. The build stops on a code that matches nothing.

### Metadata

What the source has always wins; Claude fills in the rest.

**The summary** (`excerpt`) is used everywhere: Google, link previews, RSS and the post cards. Write it after reading the whole post:

- 1 or 2 sentences, 100 to 155 characters, so Google doesn't cut it.
- In his voice, first person, saying what's really in the post, with the words someone would search for (the product, the place, the project).
- Nothing the post doesn't say, no repeating the title, no "In this post", no teaser question.

**The featured image** (`image`) goes at the top of the post and in link previews. José always chooses it, in the photo question. Suggest the Notion cover, or else the best photo from the post: sharp, landscape, about the topic and good on its own. Not the image that opens the post, or it shows twice in a row.

**Tags, category and series:** run `node scripts/publish-links.mjs --index` and copy what his closest posts use. Only pick a tag if the post is really about it.

| Field | Value |
| --- | --- |
| `id` | Notion page id, Craft root block id, Claude doc id, or a new UUID for a folder. Never changes once live. |
| `notionId` | Notion only: the page id |
| `title` | The page title |
| slug (folder name and URL) | The title in lowercase with `-`, no punctuation or emoji, not already used |
| `date` | Notion "Date Published", else the day it goes live (today for now, see step 7) |
| `excerpt` | Notion "Summary", else write it |
| `rssDescription` | Only if Notion "RSS Text" is different from the excerpt. |
| `image`, `imageAlt` | The featured image (above). `showImage: true` for "Show Main Image in Blog Post?" |
| `showExcerpt` | Notion "Show subtitle in blog post?" |
| `featured` | Always `true` (homepage list, and the featured image at the top) unless José says no. An unchecked "Featured in Homepage?" in Notion is not a no. |
| `tags` | Notion Tags, else 1–4 from `src/content/tags/` that aren't `draft: true`. A new tag needs José's OK. |
| `category`, `series` | From `src/content/categories/` and `src/content/series/`, if one fits |
| `designPost` | Only if José says so |

Leave out empty and false fields.

## 4. Links

A link goes on words already in the text. Links to his own site are full addresses in the source (`https://www.josemunozmatos.com/blog/…`) and short ones in the post (`/blog/…`).

1. **Link the posts he mentions.** With the list from step 3 (`--index`), look for places where he points to his own writing: "my last home office update", "I wrote about this", a Craft `[Title]` with no address. Find that post and **add the link, without asking**. "My last …" means the newest one on that topic; open it to make sure it says what he says it does. If nothing matches, or the post isn't published yet, tell him.
2. **Suggest the rest.** Not added until he says yes: up to 5 other links to his posts or pages where the topic clearly matches, official pages for apps, products and people he names (open each one first, never guess an address), and affiliate links.
3. **Affiliate links** are set in `scripts/affiliates.json`. Suggest Amazon links for physical products he bought, only if there's an Amazon tag there. Suggest his Notion link for links to Notion's home or pricing page. If the post has any, remind him about a disclosure line.
4. **Check them all:** `node scripts/publish-links.mjs src/content/blog/<slug>/index.md --fix` (`--fix` cleans Amazon links and adds his tag). `BROKEN` and `MISSING`: fix them, or ask. `MOVED`: use the new address. `UNSURE`: the site blocks checks, open it yourself. `TEXT`: an address typed as text, ask.

## 5. Check

The staging script (step 6) runs the type check and the build, and stops before pushing if one fails: fix it or say what broke. To see the page first without pushing, add `--local` to it. Add `/blog/<slug>` to `.pa11yci.json` if the post uses something new on the site (a table, a new kind of block).

### SEO pass

The script reports the title and summary with their lengths, the date and the preview image, and flags skipped headings, a wrong canonical address and missing article details. You judge the rest. Never change his words for it: fix what Claude writes (summary, alt text) and suggest the rest in the staging message.

- **Title:** says what the post is about in words people search for, under about 60 characters. If not, suggest 2 or 3 in his style.
- **Headings:** a few name the topic.
- **Images:** the link preview is the featured image.
- **Links to this post:** search `src/content/blog/` for older posts about the same thing, above all ones that promised it ("stay tuned"). Suggest up to 3, on words already there. After his yes, add them in the same pull request.

## 6. Staging

1. Write the pull request's description in a scratchpad file. It is the hand-over to the next chat, so keep it current every round:
   - the staging link, where the source is (its id, never a share link), `Source read: <time with time zone>` and `Source updated: no`
   - open notes and questions for José, and what he already decided
   - the frontmatter, every text fix (before → after), alt text, what was done to each photo, links added and suggested
   - **To copy to the source:** every change on the site that the source doesn't have (text, links, photos, captions, order)

   The repo is public: never write what a blurred or left-out part said, or anything else private.
2. Run this on the post's branch, with a 10-minute time limit. It checks, builds, commits, pushes, opens or updates the pull request, waits for staging and its checks, and looks at the page. It never merges.
   ```
   node scripts/publish-staging.mjs <slug> --body <description.md>
   ```
   - It stops if a file outside the post changed. If the file belongs to the post (a new product, an older post that links here, `.pa11yci.json`), add `--also <path>`. Never use it to get past a file you don't recognize.
   - Fix every `PROBLEM` and run it again. If it ran out of time, use `--look`.
   - Look at all the pictures it lists, desktop and phone: photos, captions, tables, cards.
   - The `Staging:` line is the link for José. If it's not in the description yet, add it with `gh pr edit <number> --body-file`.
3. Send José a short message: the link, what you need from him (open notes first), the summary word for word with the date, tags and category, each product card and what it matched, what else you picked, and the suggested links. End with: send all the changes in one message, and a new chat is fine, just name the post.

### Changes

Make everything José asked for in the site's file, check new links (step 4), update the description file, run the staging script once with `--message "content: <what changed>"`, look at the page again, and send him the link with only what changed and the same ending.

**Edits José made in the source meanwhile.** Look for them when he mentions one, and always before going live. Notion: `notion-get-version-changes` with `Source read` as the start time. Others: read the source again and compare it with the post as it was at that time. Apply them to the site's file and move `Source read` forward. If the same part also changed on the site, show him both and ask. Never pick one quietly.

## 7. Live

Only after José says a plain yes to the page and no notes are open:

1. Look for edits in the source (step 6). If there are any, put them on staging and ask again: he hasn't seen them on the page.
2. If you picked the date and it's no longer today, change it to today and push. Check that the pull request's checks passed, merge it, and open `https://www.josemunozmatos.com/blog/<slug>`.
3. **Update the source, once.** Check for new edits again right before, and never write over one: ask. Copy only what's in "To copy to the source", as the smallest edits possible. His notes to self and `{{codes}}` stay as they are, and photos go in as the full-size originals (the blurred copy if something was blurred). In Notion, also set Status to "Published", Date Published, and Post URL.
4. Change the description to `Source updated: yes`, and tell José it's live and the source matches. If it failed, say so and leave it at `no`. Posts don't go in the Notion Site Log.

**Photos in Notion:** never move one with `update_content`, or use it on text that includes one: captions get lost and photos jump to the top, with no error. Add the photo with its caption in its new spot with `insert_content`. Once it's there, remove the old copy and any empty columns. At the end, read the whole page once and check the order and every caption.

## Changing a post that's already live

Same steps, only for what José asks to change, on a `content/<slug>-update` branch. Edit the file in the repo, not the old draft, and write `Source updated: not needed` in the pull request. Never change its slug or `id`.
