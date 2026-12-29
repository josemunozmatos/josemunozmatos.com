---
name: share
description: Turn one of José's blog posts into posts for his social accounts (Threads, his professional Instagram and LinkedIn), each written for what that account is for, and only where the post fits. Writes the text, makes the Instagram pictures and hands everything over for José to post. Use when José says "/share", "share this post", "help me share it", "posts for my social", "make the Instagram for this post", or right after a post goes live.
---

# Share a blog post

Claude writes and makes the pictures. **José posts.** Never post, schedule or log in to an account for him.

**find the post → decide where it fits → write → pictures → sharing page → hand over → save the links**

## 0. Read first

- `~/Developer/josemunozmatos-rebuild/social.md`: what each account is for, its language, his real posts. It wins over this file.
- `~/Developer/josemunozmatos-rebuild/voice.md`: his voice. It only covers English; for Spanish, use the samples in `social.md`.

They aren't in git. If one is missing, say so and stop: don't guess his goals or his voice.

Never quote these files in the repo, a commit or a pull request: the repo is public.

## 1. The post

The one José names, else the newest in `src/content/blog/`. Read all of it. The page has to be live before he posts, or the link preview comes out empty: open `https://www.josemunozmatos.com/blog/<slug>`. If it's only on staging, make the drafts and tell him to wait.

Everything comes from the post: facts, numbers, opinions, photos. Nothing made up, nothing "improved". If a draft needs something the post doesn't say, ask or leave it out.

## 2. Where it fits

Decide before writing, one line of why for each:

| Account | Share it when |
| --- | --- |
| Threads | Always |
| Instagram | It shows design work or process, **or** it shows him as a person and has good photos. The mix in `social.md` is for the whole account, so a personal post is fine; mention it if the last few shared were all personal. |
| LinkedIn | There's a real work angle, and it's a main part of the post. One sentence about work in a gadget post isn't one. |

Skipping is a good answer. Say it in one line and don't write a draft "just in case". If José wants it anyway, write it.

## 3. Write

Start from the most real moment in the post (something funny, annoying or that he loved), not from a summary. Each account gets its own idea: never the same text cut to three sizes.

**Threads.** 2 different options, one to three short sentences each, then the link. Say something real, like how it turned out, good and bad. A plain lead-in to the link is fine ("See the detailed setup:"). If it sounds like a post *about* a post, make it plainer.

**Instagram.** First look for the design angle: something he says in the post as a designer. Use his own words for it. If there isn't one, make it a personal post. One caption, 3 to 6 short sentences, in the language `social.md` says, never translated. The first line has to work alone, because the rest is cut. Links don't work in captions: say the full post is at the link in his bio, once, and that it's in English if the caption isn't. Hashtags at the end. Add alt text for each picture.

**LinkedIn.** One post, 60 to 150 words, about one thing he did or decided at work or in a project, and why. Plain first line. The link goes at the end.

**Read every draft again** next to his real posts in `social.md`. Take out hooks, questions made to get replies, lists of three, em dashes, "it's not X, it's Y", lessons at the end, and any word he wouldn't say out loud.

## 4. Instagram pictures

Keep it simple: it should look like a person posted it, not a brand. Three kinds. Make the ones that fit, and recommend one:

- **`photos`**, a photo carousel: the post is about something you can see. **One photo per slide.** 3 to 6 photos, the best one first (not always the featured image), in an order that tells the story. Leave out photos that repeat.
- **`slides`**, designed slides: the post explains something, like a process, a decision or a how-to. 4 to 8 slides, one idea each, few words. Mix in real photos and screenshots with `fit`.
- **`story`**: one plain photo from the post, as it is, with no title, card or design on it. Copy the file, don't run it through the script. On the sharing page, add a short line for him to type on it and the link for the sticker, and say the easiest way: share the Instagram post to the story and add the link sticker.

Work in `~/Developer/josemunozmatos-rebuild/.cache/share/<slug>/` (not in git). Write `slides.json` there and run, from the repo:

```
node scripts/share-slides.mjs <folder>/slides.json
```

```json
{
  "title": "<post title> on Instagram",
  "photos": "src/content/blog/<slug>",
  "text": { "slides": { "note": "My pick, because…", "caption": "…" } },
  "sets": {
    "photos": [{ "tpl": "photo", "img": "<slug>-3.jpg", "pos": "60% 50%" }],
    "slides": [{ "tpl": "text", "theme": "light", "kicker": "THE SETUP", "title": "The Apple of\n==Wi-Fi systems==.", "body": "…" }]
  }
}
```

| Template | What it is |
| --- | --- |
| `photo` | One photo, full bleed, cut to 4:5. `pos` moves the cut. For portrait and square photos, or a landscape one where only the middle matters. |
| `stack` | Two landscape photos, one above the other (`imgs`, and `pos` as a list). Only if José asks: he finds two per slide too much. |
| `fit` | The whole picture on the dotted background, with a `kicker` and maybe a `title`. **Always for screenshots and diagrams**, which are never cropped. |
| `card` | Story only: photo, `title`, `body`. `"whole": true` shows a screenshot without cropping it. Only if José asks: he finds it try-hard. |
| `text`, `list`, `quote`, `step`, `check`, `cards`, `cta` | Text slides. `list` takes `items`; `quote` takes `quote` and `who`; `step` takes `num` and `total`; `cards` takes 4 `cards` with `h` and `b`; `cta` takes `button`. |
| `fig`, `duo` | One or two drawings in a dashed frame, like his patent slides. |

`theme` is `light`, `paper`, `navy` or `blue`. In text, `==words==` is the selection box (once per set, on the cover), `*words*` is blue, and `\n` breaks the line. Break titles yourself.

- Photos have no text on them. The words go in the caption.
- Use only the pictures in the post's folder: private things are already blurred there. Never the originals.
- A photo carousel can end with one blue `cta` slide that sends people to the post, with no sales line. Leave out `kicker` there: it adds a small dashed square that José didn't recognize.

Look at everything before showing it: `node scripts/publish-look.mjs sheet <folder>/photos <scratchpad>/photos.jpg`, and the same for the other sets. Check that nothing important was cut, no photo looks blurry, nobody is cut in half, no address, serial number, stranger's face or plan of the house shows (fine in a blog post isn't always fine on Instagram), small text can be read on a phone, and there's no red "TOO MUCH TEXT" bar.

## 5. Add it to the sharing page

**[Posts to share](https://claude.ai/artifact/TJHKqcobTT6uFBXMmwj6kv)** is José's private page with every post: a copy button for each text, the pictures to save from his phone, and a "posted" mark per account. The link never changes. Every post goes there, so don't publish a separate preview.

Its content is `posts.json` (newest post first) and the pictures in `posts/<slug>/`. Copy the shape of the post already at the top:

- `slug`, `title`, `date`, `url`, and `skipped` if an account was skipped (`"LinkedIn: why"`).
- `items`, one per account: `id` (`threads`, `instagram`, `story`, `linkedin`), `name`, `note` (one short line, optional), `texts` (each with a `label`: "Option 1", "Caption", "Link for the sticker") and `images` (each with `src` and `alt`).

1. Call `list_files` for the live version, then `read_file` for `posts.json`. Always start from the live one: another chat may have changed it.
2. Rename the pictures `posts/<slug>/<item id>-<number>.jpg`. If you made both `photos` and `slides`, add the one you recommend; swap it if he picks the other.
3. Send `posts.json` and the new pictures together with `publish_files` (`base_version` from step 1, patch mode). If it says there's a newer version, start again from step 1.

Never send `index.html` unless José asks to change the page itself. Never change the `slug` or an item's `id` once it's there: his "posted" marks are saved under them. Leave the marks to him.

If the artifact tools aren't available, open `preview.html` (the script makes it) in the browser pane, say the post isn't on the page yet, and give him the texts in the chat.

## 6. Hand over

Save all the text in `<folder>/share.md`, then send José one message:

1. One line per account: yes or skipped, and why.
2. Each text in its own code block, ready to copy, link included.
3. The link to the sharing page, with `#<slug>` at the end so it opens on this post, and which pictures you'd go with and why.

He picks, edits and posts, maybe days later. If he changes a text or the pictures, in this chat or a later one, fix only typos in his version, put it first with the label "Your version" and update the sharing page too, and save his final version in `social.md` under "What he changed" with one line on what was different. That's how the next one sounds more like him.

## 7. Save the links

Threads posts show as a reply link at the bottom of the blog post. When José sends the link to his, put it in the post's `threadsUrl`, without anything after `?`, on a `content/<slug>-links` branch and pull request. Don't chase him for it.
