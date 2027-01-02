# Fix later

Small things noticed during the rebuild that were left as they are on the live site, so launch changes only where the site lives. Bigger work is in GitHub issues. Check an item off, or delete it, in the pull request that fixes it.

## Technical

- [x] Trailing-slash redirects are now 301s: Cloudflare Redirect Rule "Drop trailing slash" (Dec 23, #32).

## Found in the token structure pass

- **Dark mode colors are a first pass,** picked from the existing palette to pass contrast. New base colors: three alpha whites. Worth a design look when Figma's Night mode is set up from these values.
- **Spacing steps were renumbered** so they go in size order: 48px is now `--space-10` and 64px `--space-11`; the unused 72px step is gone. Figma's spacing variables still use the old numbers.
- **Unused palette steps were kept** (like `--gray-200`) so the blue and gray scales stay whole for Figma. Unused one-offs were removed: the green, red and teal status colors, `--button-inverse`, `--text-disabled`, `--space-0`. Add status colors back with the Callout component.

## Found in the modern CSS pass

- **Container queries measure the page's content column,** not each card. Making every `.container` a container stopped some bottom margins from collapsing (extra space on /feeds and /styleguide), so `main` and the footer are the containers instead. Per-card containers would need a wrapper element in each component; worth looking at in step 4 (component pass).

## Found in the component pass

- Nav, Footer, Page header and Home section aren't on /styleguide: they're on every page, and a second h1 on /styleguide would break the heading order.
- The Sign-off card's Subscribe button is its own style, not `.button`, because it joins the email field. Fine for now; revisit if more forms come.
- The "given" kudos look only shows after clicking, since Tinylytics controls that button.

## Waiting for Figma

Tokens that are in the code but not in the JM Design System file yet. The steps are in `DESIGN.md`, Getting tokens into Figma.

- [ ] `--text-selection`, new: gray-1000 in light, gray-100 in dark (#85, once it's merged).
- [ ] `--not-found-*` and `--shadow-not-found`, new: the 404 galaxy panel colors and numeral size (design/404-galaxy-panel, once it's merged).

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

- [x] New Amazon Associates tag added to every Amazon link (Dec 30, 2026). Amazon links go straight to Amazon, never through Dub.co: sales that come through a redirect may not count. Posts with Amazon links need the line "As an Amazon Associate I earn from qualifying purchases."
- [ ] Make Dub.co links for Figma, Make and Webflow like the ones for Notion and Setapp, then swap them in the posts, /uses and /about.
