# Design rules

Full background: `docs/design-system-audit.md`.

## Source of truth

- **Until launch: the live Webflow site.** Copy its values so the new site looks the same. Use the naming from the Figma design system (JM Design System), where purpose colors point at base colors.
- **After launch: Figma**, once it has been refreshed from the new site. From then on, design changes start in Figma and sync to code.

## Tokens

- Defined once as CSS custom properties in `src/styles/tokens.css`. Base element styles are in `src/styles/global.css`, Markdown text in `src/styles/prose.css`; everything else is styled inside its component.
- Three layers, in this order in the file:
  1. **Base:** raw values: the palette (`--blue-500`, `--gray-1100`…), type sizes, space, radius.
  2. **Purpose:** what a value is for (`--text-subtle`, `--bg-page`, `--heading-1-size`, `--gutter`). Purpose tokens only point at base tokens.
  3. **Component:** only when a component needs a value of its own (`--kofi-bg`, `--nav-avatar`). Named after the component.
- Components use purpose or component tokens, never the base colors. No hex values outside the base layer.
- Don't carry over Webflow's duplicates, typos or misnamed values (see the audit). Figma's Utility colors are for annotating Figma, not site tokens.
- Two values are one step darker than the live site so text passes WCAG AA contrast: `--text-subtle` (gray-700, was gray-600) and `--link-brand` (blue-600, was blue-500).
- **Dark mode** follows the visitor's system setting. Every purpose color is `light-dark(light value, dark value)`; `color-scheme: light dark` on `:root` turns it on. New colors need both values, and both must pass WCAG AA (CI checks each page in light and dark). The footer's theme button lets a visitor override it (System, Light, Dark): it sets `data-theme` on `<html>`, saved in localStorage.
- **Groups:** every group in `tokens.css` starts with a `/* ---------- Name ---------- */` comment. That name becomes the group in Figma.
- **Figma files:** `npm run tokens` writes `tokens.css` out as W3C Design Tokens JSON in `tokens/`, for Figma's variables. Never edit `tokens/` by hand: after changing `tokens.css`, run the script and commit both (CI fails if they don't match). See `tokens/README.md` for the three Figma collections the files make.
- **Fluid sizes** instead of breakpoints for sizes and spacing: `clamp()` grows a value from its phone size at a 480px-wide window to its desktop size at 768px. Breakpoints stay only for layout changes (a row becoming a column).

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
