# Design rules

Full background: `docs/design-system-audit.md`.

## Source of truth

- **The code is what's live.** Every value comes from `src/styles/tokens.css`. If Figma and the code disagree, the code is right until José says otherwise.
- **Figma is for designing.** Bigger design changes start there, in the JM Design System and Screens files. Small ones can start in code. Either way, both have to match in the end (see Getting tokens into Figma).

## Tokens

- Defined once as CSS custom properties in `src/styles/tokens.css`. Base element styles are in `src/styles/global.css`, Markdown text in `src/styles/prose.css`; everything else is styled inside its component.
- Three layers, in this order in the file:
  1. **Base:** raw values: the palette (`--blue-500`, `--gray-1100`…), type sizes, space, radius.
  2. **Purpose:** what a value is for (`--text-subtle`, `--bg-page`, `--heading-1-size`, `--gutter`). Purpose tokens only point at base tokens.
  3. **Component:** only when a component needs a value of its own (`--code-bg`, `--nav-avatar`). Named after the component.
- Components use purpose or component tokens, never the base colors. No hex values outside the base layer.
- Don't carry over Webflow's duplicates, typos or misnamed values (see the audit). Figma's Utility colors are for annotating Figma, not site tokens.
- Two values are one step darker than the live site so text passes WCAG AA contrast: `--text-subtle` (gray-700, was gray-600) and `--link-brand` (blue-600, was blue-500).
- **Dark mode** follows the visitor's system setting. Every purpose color is `light-dark(light value, dark value)`; `color-scheme: light dark` on `:root` turns it on. New colors need both values, and both must pass WCAG AA (CI checks each page in light and dark). The footer's theme button lets a visitor override it (System, Light, Dark): it sets `data-theme` on `<html>`, saved in localStorage.
- **Groups:** every group in `tokens.css` starts with a `/* ---------- Name ---------- */` comment. That name becomes the group in Figma.
- **Figma files:** `npm run tokens` writes `tokens.css` out as W3C Design Tokens JSON in `tokens/`, for Figma's variables. Never edit `tokens/` by hand: after changing `tokens.css`, run the script and commit both (CI fails if they don't match). See `tokens/README.md` for the three Figma collections the files make.
- **Fluid sizes** instead of breakpoints for sizes and spacing: `clamp()` grows a value from its phone size at a 480px-wide window to its desktop size at 768px. Breakpoints stay only for layout changes (a row becoming a column).

## Getting tokens into Figma

`npm run tokens` only writes the files. Nothing goes into Figma by itself.

1. **In the pull request:** if you add, change, rename or remove a token, add a line to "Waiting for Figma" in `docs/fix-later.md`, and say so under Not checked.
2. **After it's merged:** a scheduled Claude task does this every Wednesday at 1 PM (Puerto Rico time): it updates the variables in the JM Design System file from `tokens/` on `main`, and only writes to José when there's something to publish. Any agent with Figma connected can do it sooner if José asks or a design task needs it. Check the whole list, not just your own line. Never before the merge, so Figma doesn't get values that didn't ship.
3. **José publishes the library** in Figma. Then the line comes off the list, in the next pull request.

## Type

- Inter for text. Keep the live sizes, except fix the inverted mobile headings (Webflow makes them bigger on mobile; they should be smaller, as in Figma). Headings use `--heading-1-size` to `--heading-3-size`, which are fluid.

## CSS

- **Cascade layers**, lowest to highest: `reset, tokens, base, components, utilities`. A later layer always wins, whatever the selectors. The order is set by an inline `<style>` at the top of `<head>` in `BaseLayout.astro`, so it holds whichever stylesheet loads first. Wrap every component's `<style>` in `@layer components { … }`.
- **Nesting:** nest only states and variants that attach to the parent (`&:hover`, `&.secondary`, `&[aria-current]`). Astro doesn't scope nested descendant selectors (`& span` would match spans in child components too), so write those as normal selectors.
- **Logical properties:** `margin-block-start`, `padding-inline`, `border-block-start`, `inset-inline-start` instead of top, left, right and bottom.
- **Container queries, not `@media`, for layout changes.** `main` and the footer are size containers. Rows become columns at `@container (width < 440px)`: the content column is 440px wide when the window is 480px, so this matches the old 479px breakpoint. (A container query can't use a token.) Keep `@media` for user settings like `prefers-reduced-motion`.
- **Text wrapping:** headings use `text-wrap: balance`, paragraphs and list items `text-wrap: pretty`.

## Icons

- Font Awesome Free where the icon exists, Lucide otherwise. No Font Awesome Pro.
- Icons are inline SVGs in `src/components/Icon.astro`; add new paths there.

## Components

- One file per component in `src/components`. The first line says what it's for (`// Name: purpose`), and its props are typed.
- Every component and every variant is on /styleguide. Buttons, pills and cards also show their hover, focus and disabled states there. `data-state="hover|focus|disabled"` forces a state for that page only.
- Shared classes in `global.css`, for things used as both links and buttons: `.button` (primary, `.secondary`, `.tertiary`), `.pill` (kudos, the theme switch) and `.card` (post and media cards). Components add only what's different.
- Disabled: `.button` and `.pill` look the same in every variant when they have `disabled` or `aria-disabled="true"`. Focus comes from the one `:focus-visible` rule.
- Real components instead of Webflow/Notion styling hacks: Callout, Toggle, Checklist, side-by-side images, full-width figure.
- Every page passes WCAG 2 AA (checked in CI).

## Before asking for review

CI only tests each page as it loads. It doesn't see selected text, hover, focus, open menus, text on top of photos, or whether something looks wrong. So for any change to how the site looks:

- Look at the preview at phone (390px) and desktop (1440px) widths, in light and dark.
- Try the states it touches: hover, keyboard focus, selected text, disabled, open and closed.
- Work out the contrast of every text and background pair you changed, in light and dark. Text needs at least 4.5:1, large text (24px, or 18.66px bold) and icons 3:1. Write the numbers in the pull request, before and after.
- Write down what you looked at, under Checked. If you can't open the preview, say so under Not checked.
