# Design rules

Full background: `docs/design-system-audit.md`.

## Source of truth

- **Until launch: the live Webflow site.** Copy its values so the new site looks the same. Use the naming from the Figma design system (JM Design System), where purpose colors point at base colors.
- **After launch: Figma**, once it has been refreshed from the new site. From then on, design changes start in Figma and sync to code.

## Tokens

- Defined once as CSS custom properties in `src/styles/tokens.css`. Base element styles are in `src/styles/global.css`, Markdown text in `src/styles/prose.css`; everything else is styled inside its component.
- Base palette first (`--blue-500`, `--gray-1100`…), then purpose tokens that only reference base tokens (`--text-default: var(--gray-1000)`). No hex values in purpose tokens or components.
- Don't carry over Webflow's duplicates, typos or misnamed values (see the audit). Figma's Utility colors are for annotating Figma, not site tokens.
- Two values are one step darker than the live site so text passes WCAG AA contrast: `--text-subtle` (gray-700, was gray-600) and `--link-brand` (blue-600, was blue-500).
- One mode for now. Dark mode comes after launch; the purpose-token layer is what makes it possible.

## Type

- Inter for text. Keep the live sizes, except fix the inverted mobile headings (Webflow makes them bigger on mobile; they should be smaller, as in Figma).

## Icons

- Font Awesome Free where the icon exists, Lucide otherwise. No Font Awesome Pro.
- Icons are inline SVGs in `src/components/Icon.astro`; add new paths there.

## Components

- Real components instead of Webflow/Notion styling hacks: Callout, Toggle, Checklist, side-by-side images, full-width figure.
- Every page passes WCAG 2 AA (checked in CI).
