# Fix later

Small things noticed during the rebuild that were left as they are on the live site, so launch changes only where the site lives. Bigger work is in the phases of `docs/site-migration-brief.md`. Check an item off, or delete it, in the pull request that fixes it.

## Needs José

- [ ] **/feeds and /styleguide descriptions.** On Webflow both used the Uses text ("Living list of the hardware and apps I use daily"). The new site gives each its own description. Keep them, or write your own?

- [ ] **Styleguide page is different on purpose.** Webflow's showed sample components with demo content; the new one shows the real colors, type and spacing from the code. Happy with that, or do you want the component samples back?

## Content

- [ ] 3 blog posts use their RSS teaser as the page description, so it ends with "- - - Expand on your RSS app to read more - - - >". Give them a real description.

- [ ] **Uses photo caption links:** on Webflow, the keyboard photo's caption linked to KBDfans and WASD Keyboards. Captions are plain text in the new site, so those 2 links are gone (the list below the photo still links to the keycaps post).

## Technical

- [ ] Cloudflare's trailing-slash redirects (`/about/` → `/about`) are 307s; Webflow's were 301s. Harmless because the canonical tags point to the clean address, but a 301 rule would be cleaner.
- [ ] Bookmarks RSS keeps the newest 100, like Webflow. The 2 oldest items differ from Webflow's, which sorted by another date. Harmless.
- [ ] A Letterboxd "recently watched" embed in Webflow's site-wide code was broken on the live site (it sat inside a style block, so it never showed). Not carried over. Add a working one if you want it.

## Found in the accessibility pass

- Two imported posts have callout links that open in a new tab while every other post link opens in the same tab: "My subscriptions and how I track them with Notion" and "My impressions on the Aqara HomeKit Doorbell G4". Decide whether to drop `target="_blank"` there.
- Two tag pages have no posts: `travel` (published) and `rss-only`. Decide whether to keep, hide or redirect them to /tags.

## Found in the speed pass

- Italics are slanted by the browser, not real Inter italics, same as the live site (only the upright font file was ever loaded). Real italics would look a bit nicer but cost a second font file (~50 KB) on pages that use them. Want them?
- Only Inter's Latin characters are loaded. The one character outside it on the whole site, the "ć" in Dragan Babić's name on a bookmark, shows in the system font.

## Found in the token structure pass

- **Dark mode colors are a first pass,** picked from the existing palette to pass contrast. New base colors: three alpha whites. Worth a design look when Figma's Night mode is set up from these values.
- **Size and color tokens share the `--text-` prefix** (`--text-sm` is a size, `--text-subtle` a color). Renaming sizes to something like `--font-size-sm` touches about 100 lines; worth doing before the Figma sync (step 5) if the names are going to change at all.
- **Spacing steps were renumbered** so they go in size order: 48px is now `--space-10` and 64px `--space-11`; the unused 72px step is gone. Figma's spacing variables still use the old numbers.
- **Unused palette steps were kept** (like `--gray-200`) so the blue and gray scales stay whole for Figma. Unused one-offs were removed: the green, red and teal status colors, `--button-inverse`, `--text-disabled`, `--space-0`. Add status colors back with the Callout component.

## Found in the modern CSS pass

- **Container queries measure the page's content column,** not each card. Making every `.container` a container stopped some bottom margins from collapsing (extra space on /feeds and /styleguide), so `main` and the footer are the containers instead. Per-card containers would need a wrapper element in each component; worth looking at in step 4 (component pass).
- **The home intro's padding** still changes at the narrow size (more space below it on phones). It's now a container query like the rest; a fluid token could replace it if the extra space isn't wanted.

## Found in the component pass

- Nav, Footer, Page header and Home section aren't on /styleguide: they're on every page, and a second h1 on /styleguide would break the heading order.
- The Sign-off card's Subscribe button is its own style, not `.button`, because it joins the email field. Fine for now; revisit if more forms come.
- The "given" kudos look only shows after clicking, since Tinylytics controls that button.

## Found in the Figma step

- **The Figma file cover photo looks dated** (José, Dec 22). Make a more modern cover.
- **The Screens file needs a proper cover thumbnail** (José, Dec 22), in the same style as the library's new cover, so both files look like a set.
- **Put desktop and mobile side by side in the Screens file** (José, Dec 22). Today each phone screen sits under its desktop screen; place it to the right instead, so each page reads as one row.
- **LinkList titles don't wrap on phones** in the library: items hug their text, so long titles run past 390px. The Screens file fixes it per instance; the library LinkList and LinkList item should fill the column and wrap.
- **MediaCard's image is a fixed 200px tall** in the library; the live product images are about 155px. Instances can't change it, so the image should keep its aspect ratio in the component.
- **PostCards 4–8 in the library's PostList are fixed at 630px** instead of filling the column. The screens override them.
- **On phones the Nav's logo and links sit tight** at 390px in Figma. Check against the live site at the same width.
- **Underlines use the text color in Figma,** not `--link-underline`. Figma can color an underline on its own; add it to the text styles or link layers.
- **The library still has archived collections and styles** (`_Archive`, the old Spacing and Border Radius variables). They're hidden from publishing; delete them once nothing needs them (a version is saved first).

