# Design system audit: josemunozmatos.com

**Status:** both parts done (Dec 8, 2026). Part 1 is Webflow, part 2 is Figma.
**Sources:** Webflow site `63d6645d050b76929ab3cc90` and three Figma files, read through the Webflow and Figma connectors. Nothing was changed in either.

> **Short version:** Figma is in much better shape than Webflow. Its purpose colors point at the base palette properly, and its type scale has mobile sizes that get *smaller*. But Figma hasn't been kept up to date, so **the live site is the source of truth for the rebuild** (decided Dec 8, 2026). Figma's good structure (purpose colors linked to base colors) is reused for naming; the values come from the live site. After launch, Figma is refreshed from the new site and becomes the source of truth from then on.

# Part 1: Webflow

## At a glance

| | Count | Notes |
|---|---|---|
| Variable collections | 1 ("Base") | One mode only, so no dark mode |
| Variables | 78 | 72 colors, 6 sizes, 0 fonts |
| Style classes | 608 | 427 global, 137 combo, 44 tag selectors |
| Class naming | Finsweet Client-First | `padding-*`, `margin-*`, `text-size-*`, `heading-style-*`, `fs-styleguide_*` |
| Fonts | Inter (text), Font Awesome 6 Pro (icons) | |

**The main problem:** the purpose (semantic) colors mostly hold their own hex values instead of pointing at the base palette. Only 2 of about 35 do it properly. That's why the same color exists under many names, and why changing one doesn't change the others.

## 1. Colors

### Same value, many names

| Value | Names |
|---|---|
| `#2d72d2` (the blue) | Base/Primary, Blue500, Borders/Primary, Button/Primary/Deafult, Text/Links/Active |
| `#2a69c0` | Blue600, Button/Primary/Fill (Hover), Text/Links/Hover |
| `#dee8f7` | Blue75, Button/Primary/Inverse, Surface/Primary Subtle |
| `#f1f2f4` | Gray200, Borders/Subtle, Surface/Subtle |
| `#f6f9fd` | Blue10, Background/Default |
| `#091e43` | Base/Gray, Gray1100 |
| `white` | Gray00, Gray00A, Button/Secondary/Default, Surface/Default, Surface/SubtleA 90% |
| `rgba(9,30,67,.06)` | Gray200A, Surface/Gray SubtleA 6% (plus Border / Subtle at `rgba(9,30,66,.06)`, one digit off) |
| `rgba(9,30,67,.14)` | Gray300A, Borders/Default (plus blog cards hardcode `rgba(9,30,66,.14)`) |

Text colors that equal a gray step but aren't linked to it: Text/Default Primary = Gray1000, Text/Subtle Secondary = Gray800, Text/Disabled = Gray500, Text/Subtlest Bullets = Gray400. Text/Subtler Tertiary is `#758195`, one digit off Gray600 `#758095`.

### Names that don't match their values
- **Surface/40%** and **Surface/50%** are both 10% opacity.
- **Surface/SubtleA 90%** is solid white.
- **Text/Links/Default Black** is `#284352`: not black, and not in the palette.
- **"Border - Defuault"** is a size (8px) used as a corner radius, not a border.

### Naming inconsistencies and typos
- Two border groups: `Border / Subtle` and `Borders/...`
- Typos: Defuault, Deafult (twice); in class names: tertirary, seires, containerr
- Blue scale has odd steps: 10, 50, 75, then 100–900
- Some names include values (`space/300 (1.5 rem)`), others don't

### Colors hardcoded in styles instead of using variables
- Ko-fi card: `#ffccbc` border, `#fff5f2` background (fine as a one-off, but should become a token)
- Quote border `#e2e2e2`, reply border `#d4dae5`: neither is in the palette
- `Body/Small` and `Body/Default` classes: `rgba(117,129,149,1)`, pasted from Figma
- `Body 2`: an hsla background

## 2. Typography

**No type variables exist.** The scale lives only in classes.

| Style | Desktop | Mobile (≤767px) | Weight / line height |
|---|---|---|---|
| heading-style-h1 | 2rem (32px) | **2.5rem** | 500 / 120% |
| heading-style-h2 | 1.5rem | **2rem** | 500 / 120% |
| heading-style-h3 | 1.25rem | **1.5rem** | 500 / 120% |
| heading-style-h4 | 1rem | 1rem | 500 / 120% |
| heading-style-h5 | 0.875rem | 0.875rem | 500 / 120% |
| heading-style-h6 | 0.75rem | 0.75rem | 500 / 120% |
| text-size-large | 1.5rem / 2rem | 1.25rem | |
| text-size-medium | 1rem / 1.5rem | | same as default |
| text-size-default | 1rem / 1.5rem | | |
| text-size-small | 0.875rem / 1.25rem | | |
| text-size-default-prose | line height 1.75rem | | |
| body | Inter 1rem / 1.5rem | | |

**Issues:**
1. **Headings get bigger on mobile** (h1 2rem → 2.5rem). That's almost certainly inverted.
2. **h4 is the same size as body text**, and **h6 is smaller than small text** (it was repurposed as the callout hack).
3. `text-size-medium` and `text-size-default` are identical.
4. h1–h6 are styled three separate times (global tags, inside `text-rich-text`, inside `text-rich-text-changelog`).
5. Pasted-from-Figma classes in px: `Body/Default`, `Body/Small`, and one named after a post title ("Repurposing an old iPad Mini…").
6. **Font Awesome 6 Pro** powers icons (`blogs_item-icon`, `link_back-text-icon`, `popular-post_icon`, series icons). It's a paid license tied to your Font Awesome account. **Decision needed:** keep it (requires your Pro kit or self-hosting rights) or switch to a free set like Lucide or Phosphor.

## 3. Spacing

Only 4 spacing variables exist (0.25, 0.75, 1, 1.5rem). Real spacing comes from Client-First utility classes (49 padding/margin classes, including `margin-custom1–3`, `padding-custom1–2`) and raw values like 0.8rem, 1.25rem, 1.75rem, 2rem, 3rem, 5px and 16px.

## 4. Corner radius

One variable (8px, misnamed "Border - Defuault"), but these values are used: 2px, 3px, 4px, 6px, 8px, 14px, 20px, 24px, 70px. The 6px and 8px values are the main two and are split roughly evenly across cards, sometimes on the same kind of card (`blogs_item-card` 8px, `card-media-grid` 6px). `radius-default` (6px) and `radius-large` (8px) classes exist but aren't used consistently.

## 5. Shadows

No tokens. Two uses: the button (`0 1px 2px` at 4%) and an invisible shadow on `card-media-horizontal`.

## 6. Leftovers to drop in the rebuild
- Unnamed classes: Div Block 2–9, Text Block 2–5, Heading 11–14, Link 2–3
- Test classes: `card-media-horizontal-test`, the `/testing` pages
- `fs-styleguide_*` classes from the Client-First template
- An image class named `copyright-paulstamatiou_com-DSC05910-1000 1` (pasted from elsewhere)
- **Content bug:** the Styleguide page's meta description says "Living list of the hardware and apps I use daily" (copied from Uses)

# Part 2: Figma

## The three files

| File | What it is | Role going forward |
|---|---|---|
| [JM Design System](https://www.figma.com/design/n7NyIdoDHuT6vlum7vUspu/) | Variables, text styles, effect styles, 36 component sets + 20 single components | **Source of truth.** The only file tokens sync from. |
| [Website Explorations → V2](https://www.figma.com/design/v3XzwAjE86BaK9a53ukZTV/?node-id=264-2660) | The 2023 predecessor: master pages (Home v5, /about v2, /blog v2, /blog-post v4, /blogroll), reference screenshots, sticky notes. No variables, 29 older text styles. | History. Useful for checking intent, not for values. |
| [All Blogs Page Improvements](https://www.figma.com/design/vTlXNFmBOfdd9gyFxqLHN7/?node-id=0-1) | 2023 project: "Blogs V3" design, references, before/after shots | History. Its result already lives in the design system as **Blog Cards V3**. |

## 7. JM Design System findings

### Variables: the good news
- Two collections: **Colors** (72 variables, modes "Day" and "Night") and **Spacing** (18 variables: spacing, radius, border width).
- **Every purpose color points at a base color** (Text, Border, Link, Button, Background). In Webflow only 2 of about 35 did. This is the structure we wanted, already built.
- `Blue500` and `Information` both point at `Foundation/brand`, so the brand blue lives in one place.

### Figma and Webflow drifted apart by one digit
Webflow's values are slightly off from Figma's, probably from rounding when they were copied over. Nobody can see the difference, but it's why the code would never match Figma exactly. **Use Figma's values.**

| Token | Figma | Webflow |
|---|---|---|
| Brand / Blue500 | `#2e72d2` | `#2d72d2` |
| Blue600 | `#2a68bf` | `#2a69c0` |
| Blue75 | `#dce7f7` | `#dee8f7` |
| Blue10 | `#f5f8fd` | `#f6f9fd` |
| Black / Gray1100 | `#091e42` | `#091e43` |
| Gray600 | `#758195` | `#758095` |

### Dark mode ("Night") is a placeholder
The Night mode exists but its values are copies of Day, typed in by hand instead of linked. A few even disagree with Day: `bg-brand-default` and `utility-sections` are white in Night, `link-brand-active` is Blue500 in Night but Blue600 in Day, `bg-brand-secondary` is Blue75 in Night but Blue50 in Day. **There's no real dark design yet.** Good news for later: because purpose colors already alias base colors, designing dark mode means picking new targets for about 25 variables.

### Small variable bugs
- `link-brand-active` points at Blue600, the same as hover. Night mode suggests it was meant to be Blue500.
- `bg-brand-secondary` uses Blue50, but in Webflow the same role (Surface/Primary Subtle, Button inverse) is Blue75. Pick one.
- Typos: `text-sublte`, `border-wdith-large`.
- The **Utility** group (Webflow class colors, component purple `#9747ff`, neon green `#14ff00`) is for annotating Figma files. It shouldn't become site tokens.

### 78 old color styles duplicate the variables
The file still has color *styles* from before variables existed, and they carry the same problems as Webflow: `Surface/40%` and `50%` both at 10% opacity, `Text/Links/Default Black` `#284352`, `Button/Primary/Deafult`. Components barely use them (1 fill uses a style, 316 use variables, 7 are hardcoded). **Delete them** once checked, so there's one way to pick a color.

### Type: Figma confirms the mobile bug
Figma has separate desktop and mobile headings, and mobile is **smaller**. So the Webflow mobile headings getting bigger is a bug, not a choice.

| Style | Figma desktop | Figma mobile | Webflow desktop | Webflow mobile |
|---|---|---|---|---|
| H1 | 32 / 38, **Semi Bold**, −1px | 24 / 120%, Medium | 32 / 120%, Medium | 40 |
| H2 | 24 / 32, Semi Bold | 20 / 120%, Medium | 24 / 120%, Medium | 32 |
| H3 | **18** / 26, Semi Bold | 16 / 120%, Medium | **20** / 120%, Medium | 24 |
| H4 | 16 / 24, Medium | 14 / 120%, Medium | 16, Medium | 16 |
| Body Large | 20 / 28 | | 24 / 32 (`text-size-large`) | 20 |
| Body | 16 / 24 | | 16 / 24 | |
| Body Small | 14 / 20 | | 14 / 20 | |
| Prose | 16 / 28 | | line height 28 | |

Other type notes:
- Desktop headings are **Semi Bold (600)** in Figma, **Medium (500)** in Webflow. Which one is live is what visitors know, so this is a design call (section 10).
- 37 text styles, some inconsistent: Prose Bold and Prose Link use 26px line height while Prose uses 28; Quote uses 160%; `Label/Small (Link)` has a 12px line height; Label Default has 2% letter spacing but its link version 1%.
- `Utilities/Helper` styles use SF Compact. They're for Figma annotations, not the site.
- 50 of 191 text layers in components don't use a text style (sizes like 8px, 10px and Extra Light weight).

### Spacing: a real scale exists
`0, 2, 4, 6, 8, 12, 16, 24, 32, 40, 64, 72` px (spacing-0 to spacing-11). Webflow only had 4 spacing variables. The scale has a jump from 40 to 64; consider adding 48 when the port needs it.

### Radius: tokens exist, but components ignore them
Tokens: `2, 4, 6, 8`. But only 11 of 179 rounded layers use them. The most used value is **5px (68 layers), which isn't a token**, then 6 (42), 4 (18), 2 (14), 8 (6), plus scaled leftovers like 11.34 and 7.72. Webflow mostly uses 6 and 8. Proposal: treat 5 as 6, and bind every radius to a token.

### Shadows: six styles, one in use
Figma has Button, Base, Card, Popover & Assets, Modal and Inset. Webflow only uses the button shadow. `Shadow/Card` (0 4 4, black at 25%) looks like Figma's default placeholder, not a designed shadow.

### Components
36 component sets and 20 single components. The ones that map to site parts:
- **Layout:** Navbar, Footer, Footer Links, Copyright, Page Header, Rss Footer, Home Section Blocks, Home Section Title, Collection Divider
- **Content:** Article, Blog Cards V3, Blog Card Image, Preview Cards, Collection Cards v2, Card - Media, Card - Lego - Horizontal, Lego Collection, Work History Cards, Inline Card / Inline Card Slot, Card Slot - Newsletter
- **Rich text:** Rich Text Heading, Paragraph, Blockquote, Bullet List, hr divider, Blog Post Images (with caption)
- **Controls:** Button (13 variants), Text Link, nav_link, footer_link, home_social-link, Input Field, Input Button Set, Kudos
- **Other:** Logo, Profile Pic, Emoji Icon, Status Icon, Currently Reading, Charizard (Pokémon page)

**Not in Figma yet but in the plan:** Callout, Toggle, Checklist, side-by-side images, full-width figure, code block, photo grid, Ko-fi card.

**Icons:** only 6 local icons (arrow-left, arrow-right, arrow-up-right, mail, rss, link). The set is small, which makes switching from Font Awesome Pro to a free set cheap.

## 8. Cleanup to do in Figma before the first token sync
Small, about an hour. I can do most of it through the connector if you want, on a Figma branch so you review it first.
1. Fix the typos (`text-sublte`, `border-wdith-large`).
2. Point `link-brand-active` at the intended color; decide Blue50 vs Blue75 for `bg-brand-secondary`.
3. Delete the 78 old color styles.
4. Either remove the Night mode or leave it and mark it "not designed" (the sync will skip it).
5. Bind component radii to tokens (5 → 6).
6. Mark `Utility/*` and `Utilities/Helper/*` as Figma-only so they don't sync.

## 9. Token structure (updated with Figma)

The token names follow Figma's names, cleaned up, because Figma is the source of truth.

**Base values (primitives)**
- `blue/10, 50, 75, 100…900`: keep Figma's steps as they are (10 and 75 are used)
- `gray/0…1200` plus alpha grays `gray-a/100…500`
- `brand` (→ blue/500), `black` (→ gray/1100), `white`
- `status/success #058060`, `status/error #d82c0c`, `status/highlight #5eccdb`

**Purpose values (semantic, each pointing at a base value)**
- `text/default, secondary, subtle, disabled, bullets, on-brand`
- `link/default, brand, brand-hover, brand-active, brand-visited`
- `button/default, hover, inverse, secondary, secondary-hover`
- `bg/default, subtle, brand, brand-secondary, brand-subtle`
- `border/default, subtle, tertiary, brand`
- Add: `brand/kofi-surface`, `brand/kofi-border` (today hardcoded in Webflow)

**Type:** from Figma's text styles. Inter; sizes 12, 14, 16, 18, 20, 24, 32; weights 400, 500, 600; line heights 16, 20, 24, 26, 28, 32, 38 (or 120% for mobile headings). Mobile headings use Figma's smaller sizes.

**Space:** Figma's scale, `space-0` to `space-11` (0–72px), in rem.

**Radius:** `xs 2 · sm 4 · md 6 · lg 8`, plus `full 999px`.

**Border width:** `default 1 · large 2`.

**Shadow:** `button`, `base`, `popover`, `modal`, `inset` (drop `card` unless it gets designed).

**Modes:** light only at launch.

### Old → new names (main ones)

| Webflow | Figma variable | Code token |
|---|---|---|
| Base/Primary, Blue500, Button/Primary/Deafult | Foundation/brand | `--color-brand` |
| Text/Default Primary | text-default | `--text-default` |
| Text/Subtle Secondary | text-secondary | `--text-secondary` |
| Text/Subtler Tertiary | text-sublte | `--text-subtle` |
| Text/Links/Hover | link-brand-hover | `--link-brand-hover` |
| Borders/Default | border-default | `--border-default` |
| Borders/Subtle, Border / Subtle | border-subtle / border-tertiary | `--border-subtle` / `--border-tertiary` |
| Background/Default (`#f6f9fd`) | bg-brand-subtle | `--bg-brand-subtle` |
| Surface/Default | bg-default | `--bg-default` |
| Surface/Primary Subtle, Button/Primary/Inverse | button-inverse / bg-brand-secondary | `--button-inverse` |
| Border - Defuault (8px) | border-radius-med | `--radius-lg` |

The full mapping (all 78 Webflow variables) gets generated with the first sync and saved in `design-system/mapping.json`.

## 10. Decisions (answered Dec 8, 2026)
Rule: **the rebuild copies the live site**, not Figma, because Figma stopped being updated. Values, sizes and components come from the live site. Token *names and structure* borrow Figma's cleaner setup. Figma is brought up to date after launch.
1. **Heading weight:** Medium (500), like the live site. Figma's Semi Bold headings change to Medium.
2. **H3 and Body Large:** live sizes, 20px and 24px. Figma's text styles change to match.
3. **Mobile headings:** keep the live behavior at launch. Fixing it (smaller on mobile, as Figma's mobile styles show) is a post-launch change.
4. **Colors:** the live site's hex values. Figma gets corrected to match when it's refreshed.
5. **Icons:** no Pro license. Font Awesome Free where the same icon exists, Lucide for anything Pro-only.
6. **Dark mode:** after launch.

## 11. What the design system is missing (checklist)

Built in code during the rebuild by copying the live site, then added to Figma after launch. Items marked *new* don't exist on the live site and start in Figma after launch. Some may already exist in Figma under another name; check before building.

**Components**
- [ ] Callout (replaces the restyled H6)
- [ ] Toggle
- [ ] Checklist
- [ ] Code block (dark syntax theme)
- [ ] Side-by-side images
- [ ] Full-width figure
- [ ] Ko-fi support card
- [ ] Previous / next post links
- [ ] Read time + hit counter (Kudos exists)
- [ ] Tag chip
- [ ] Bookmark item
- [ ] Changelog entry
- [ ] Year archive list
- [ ] Gumroad product card (check whether Preview Cards covers it)
- [ ] 404 page
- [ ] Letterboxd / Trakt embeds, webring widget
- [ ] Keyboard focus states
- [ ] *New:* photo grid with tap-to-enlarge
- [ ] *New:* Work with me page
- [ ] *New:* newsletter signup (Card Slot - Newsletter may cover it)

**Tokens**
- [ ] Layout: content and page max widths, breakpoints
- [ ] Code block colors
- [ ] Light status backgrounds (success, error, highlight) for callouts
- [ ] Focus ring color
- [ ] Ko-fi colors
- [ ] Icon sizes
- [ ] 48px spacing step
- [ ] Dark mode values (after launch)

## Next steps
2. **Phase 3 (parity):** build tokens and components from the live site's CSS and screenshots, using the naming in section 9. No Figma work needed before launch.
3. **After launch:** capture the new site's pages into Figma, update Figma's variables and text styles to match the code, and do the cleanup in section 8. From then on, design changes start in Figma.
