# Changes, going live, and posts already live

For steps 6 and 7 of `SKILL.md`, once a post is on staging or live. The rules at the top of `SKILL.md` still apply.

## Changes

Make everything José asked for in the site's file, check new links (step 4), update the description file, run the staging script once with `--message "content: <what changed>"`, look at the page again, and send him the link with only what changed and the same ending.

**Edits José made in the source meanwhile.** Look for them when he mentions one, and always before going live. Notion: `notion-get-version-changes` with `Source read` as the start time. Others: read the source again and compare it with the post as it was at that time. Apply them to the site's file and move `Source read` forward. If the same part also changed on the site, show him both and ask. Never pick one quietly.

## Live

Only after José says a plain yes to the page and no notes are open:

1. Look for edits in the source (above). If there are any, put them on staging and ask again: he hasn't seen them on the page.
2. If you picked the date and it's no longer today, change it to today and push. Check that the pull request's checks passed, merge it, and open `https://www.josemunozmatos.com/blog/<slug>`.
3. **Update the source, once.** Check for new edits again right before, and never write over one: ask. Copy only what's in "To copy to the source", as the smallest edits possible. His notes to self and `{{codes}}` stay as they are, and photos go in as the full-size originals (the blurred copy if something was blurred). In Notion, also set Status to "Published", Date Published, and Post URL.
4. Change the description to `Source updated: yes`, and tell José it's live and the source matches. If it failed, say so and leave it at `no`. Posts don't go in the Notion Site Log.

**Photos in Notion:** never move one with `update_content`, or use it on text that includes one: captions get lost and photos jump to the top, with no error. Add the photo with its caption in its new spot with `insert_content`. Once it's there, remove the old copy and any empty columns. At the end, read the whole page once and check the order and every caption.

## Changing a post that's already live

Same steps, only for what José asks to change, on a `content/<slug>-update` branch. Edit the file in the repo, not the old draft, and write `Source updated: not needed` in the pull request. Never change its slug or `id`.
