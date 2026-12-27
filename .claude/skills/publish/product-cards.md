# Product cards

For step 3 of `SKILL.md`, when the source has a `{{product name}}`.

José types `{{product name}}` where he wants a card (it's not a note to self). Match it by meaning to `src/content/products/` (titles and folder names) or, for Lego, `src/content/lego/` (set number or title), and write the exact `{{slug}}`:

- **One clear match**, typos included (`{{aquara dorbell}}` is `aqara-video-doorbell-g4`): use it, and tell him on staging what it matched.
- **Two could fit, or it's only a bit similar** (another model, another size): never guess. Leave the card out and ask.
- **Nothing is close:** leave the card out and ask for the store link.
- **Create a product only** when nothing matches and José gave a link or said it's new, never just because a name didn't match. Make `src/content/products/<slug>/index.md` following the `products` schema: a new UUID as `id`, `title`, `type`, `summary` (one short line, only from the post or the store page), `url` (Amazon: `https://www.amazon.com/dp/<ASIN>`, with the tag if `affiliates.json` has one) and `linkText` ("Buy on Amazon"). Open the link to check it's the right product. For the picture, use José's photo or the maker's, saved as `1-raw.jpg` and run through `publish-images.mjs` into that folder. Show him the new card on staging.

Codes in the source stay as he typed them. The build stops on a code that matches nothing.

