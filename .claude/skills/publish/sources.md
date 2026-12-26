# Reading Craft and Claude docs

For step 1 of `SKILL.md`. Everything else in that step still applies.

| Source | Read the text | Get the images |
| --- | --- | --- |
| **Craft** (Blog folder `7B794E26-F5C8-4FA6-B01E-07101F3BB9F6`) | Link: `documents resolve-link <url>`. Title: `search "<words>"` or `documents list --folder <id>`. Then `blocks get <id> --depth -1 --format json`, following `nextCursor` to the end. | The image URLs, in post order, as a JSON array for `--download`. They expire, so right away. |
| **Claude doc** (`claude.ai/artifact/…`) | `read` the doc for its tabs. Use the tab José names, or "Final draft", and say which. `read` that tab's `content` (`engine: "prose"`), with `next` until `complete`. Not the Markdown export: it drops images. | For each `<media>`: `read` its blob for the `asset` id, then `read_asset` (`max_bytes: 4194304`, in parts if bigger). The result names the saved file. |
