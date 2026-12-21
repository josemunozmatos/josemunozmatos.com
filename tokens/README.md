# Design tokens for Figma

`npm run tokens` makes these files from `src/styles/tokens.css`. Don't edit them by hand. Change `tokens.css`, run the script, then commit both. CI fails if the files don't match `tokens.css`.

They use the [W3C Design Tokens format](https://www.designtokens.org/tr/drafts/format/) and make three Figma variable collections:

| Collection | Modes | Files | What's in it |
|---|---|---|---|
| Base | one | `base.tokens.json` | Raw values: colors, type, space, radius, motion |
| Theme | Light, Dark | `theme.light.tokens.json`, `theme.dark.tokens.json` | Every purpose and component color |
| Screen | Mobile, Desktop | `screen.mobile.tokens.json`, `screen.desktop.tokens.json` | Every purpose and component size. A fluid size gets its value at a 480px-wide window for Mobile and at 768px for Desktop |

Each token keeps its CSS name, so `blue-500` here is `--blue-500` in code. Groups come from the section comments in `tokens.css`. Theme and Screen tokens point at Base tokens, so import Base first. Sizes are in px (1rem = 16px), because Figma variables don't support rem.
