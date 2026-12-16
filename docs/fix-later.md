# Fix later

Small things noticed during the rebuild that were left as they are on the live site, so launch changes only where the site lives. Bigger work is in the phases of `docs/site-migration-brief.md`. Check an item off, or delete it, in the pull request that fixes it.

## Needs José

- [ ] **/about share description says Guaynabo, the page text says San Juan.** Both are copied from Webflow. Which one is right?
- [ ] **/feeds and /styleguide descriptions.** On Webflow both used the Uses text ("Living list of the hardware and apps I use daily"). The new site gives each its own description. Keep them, or write your own?
- [ ] **Home description** ("…creating tools for job seekers at BOLD") is copied from Webflow. Still current?
- [ ] **Holiday Break post, blinds section:** a few sentences end mid-thought in the original text (`holiday-break-nerdy-projects`).
- [ ] **Holiday Break alt text:** Claude wrote the alt text for 3 uncaptioned photos (PlayStation Portal, motorized blind, Hue Dimmer labels). Review it.

- [ ] **Styleguide page is different on purpose.** Webflow's showed sample components with demo content; the new one shows the real colors, type and spacing from the code. Happy with that, or do you want the component samples back?
- [ ] **Changelog entries** no longer end with "…sync them to Webflow daily using Make" (with your Webflow affiliate link), since the site isn't on Webflow anymore. Want a new line about how the site is built?

## Content

- [ ] 3 blog posts use their RSS teaser as the page description, so it ends with "- - - Expand on your RSS app to read more - - - >". Give them a real description.

- [ ] **Uses photo caption links:** on Webflow, the keyboard photo's caption linked to KBDfans and WASD Keyboards. Captions are plain text in the new site, so those 2 links are gone (the list below the photo still links to the keycaps post).

## Technical

- [ ] Cloudflare's trailing-slash redirects (`/about/` → `/about`) are 307s; Webflow's were 301s. Harmless because the canonical tags point to the clean address, but a 301 rule would be cleaner.
- [ ] Bookmarks RSS keeps the newest 100, like Webflow. The 2 oldest items differ from Webflow's, which sorted by another date. Harmless.
- [ ] A Letterboxd "recently watched" embed in Webflow's site-wide code was broken on the live site (it sat inside a style block, so it never showed). Not carried over. Add a working one if you want it.
