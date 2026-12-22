# Launch comparison: Webflow vs the new site

Run on Dec 22, 2026. Old site: `josemunozmatos.webflow.io`. New site: the `main` preview on workers.dev. Every URL comes from the Webflow sitemap (462 URLs).

## Context

The site already launched on **Dec 17, 2026**: final Webflow re-import, nameservers moved from Squarespace to Cloudflare, www and the root added as Worker custom domains, root redirects to www, iCloud email records kept, Search Console re-verified. Details are in the build log. This comparison is the check that should have come first, run after the fact. Webflow (`josemunozmatos.webflow.io`) is still up, so it can be compared.

## 1. URLs: pass

- 379 URLs open the same page on the new site (200).
- 83 `/blog-post-test/*` URLs forward to `/blog` with a real 301, as planned. They were Webflow test posts.
- No 404s.

## 2. Content per page: pass, with planned changes

| Check | Result |
|---|---|
| Canonical URL | Same on every page (www address). |
| Share image | Every page that had one still has one. |
| Post bodies (41 posts) | Same headings, images and embeds. Text matches word for word. Extra links are the new heading anchors. |
| `holiday-break-nerdy-projects` | Broken on Webflow (an error message, 7 words). Whole post on the new site. |
| Titles | 42 tag pages were "Jose Munoz"; now "Posts tagged Apple" and so on. `/feeds` "Rss Feeds" → "RSS Feeds". |
| Descriptions | 49 that were empty are filled in (posts, tags). Changelog entries now list the changes instead of stopping at "Changes:". About says San Juan (José's answer in #9). |
| Headings | Bookmark, changelog and tag pages had no main heading on Webflow; they have one now. |

**To decide: bookmark dates.** Webflow shows the day a bookmark was *published* on the site; the new site shows the day it was *saved* (Webflow's created date). They differ on 164 of 196 bookmarks, usually by days or weeks (for example "12 Months with the iPad Mini": saved Feb 2, published Apr 5, 2024). The saved date is closer to "Added", but it's a visible change.

## 3. RSS: pass, two notes

| Feed | Items | Result |
|---|---|---|
| `/blog/rss.xml` | 41 / 41 | Same posts and links. Webflow gave every post the date Dec 8, 2026 (the last site publish); the new feed has each post's real date. |
| `/bookmarks/rss.xml` | 100 / 100 | 98 the same. The newest 100 differ by two items because of the date choice above. |
| `/changelog/rss.xml` | 91 / 91 | Same items, links and dates. |

**Item IDs changed.** Webflow's feeds used `https://josemunozmatos.webflow.io/...` as each item's ID; the new feeds use `https://www.josemunozmatos.com/...`. Feed readers may show recent items as new once, the first time they read the new feed. The domain has served the new feeds since Dec 17, so this has already happened for anyone subscribed; nothing to do now.

## 4. Look, desktop and phone

Ten pages checked side by side at 1440px and 390px: home, About, Uses, Now, Blog, a post, Bookmarks, Changelog, Feeds and a tag page. Differences are the planned design changes from #19–#24 (home shows writing first, simpler post ending, etc.).

Found and fixed in this pull request:
- **Every page scrolled sideways by 8px on phones** once Charizard loaded: the footer's bottom row didn't wrap. It wraps now.
- **`/feeds` scrolled sideways by 96px on phones:** the long feed URLs didn't break. Text in long-form pages now breaks long words and URLs.

## 5. Features: for José to click through

- [ ] Kudos button on a post
- [ ] Webring arrows in the footer
- [ ] Gumroad links on the home page products
- [ ] Email and Ko-fi links in the footer
- [ ] Theme switch in the footer
