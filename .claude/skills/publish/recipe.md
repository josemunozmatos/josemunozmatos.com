# Fixing photos: recipe.json

For step 2 of `SKILL.md`, when a photo needs straightening, cropping or more light, or a screenshot comes out `NOT FRAMED`.

`{ "5": { "straighten": […], "keep": […], "ratio": "3:2", "light": true } }`, by image number. Positions are pixels in the full-size original; read them with `zoom`, which prints how to turn a spot in the zoom into them.

- **`straighten`** for photos that look crooked. Compare two edges that should be parallel, like the top and bottom of a cabinet:
  - both lean the same amount: the camera was tilted. Give 2 points on one edge.
  - they lean differently: the photo was taken from an angle. Give the 4 corners of something that is really a rectangle.
  - Leave it out when the angle is the point of the photo.
- **`keep`** is what the photo is about, with some room. Cut empty floor, blank wall and half-visible things at the edges.
- **`ratio`**: landscape photos `3:2`, portrait photos `4:5`, the same for all of a post's photos.
- **`light`**: a gentle brightness fix. Not for photos that are dark on purpose (night, a lit TV, a sunset).
- **Device screenshots** (iPhone, iPhone Duo, iPad, Mac, Watch) always get a frame, unless José marked them `-raw`. Never resize, crop or put one in the recipe: that turns the frame off.
- **`NOT FRAMED` warnings:** look at each one. If it's a diagram, fine. If it's a device screenshot, the copy was resized or cropped: ask José for the original, in the photo question or at the top of the staging message. Never stretch it, force a frame on it or stay quiet about it. The post doesn't go live until he sends it or says to leave it without a frame. If something private was blurred, blur the original the same way, without cropping it.
- **Other screenshots** (part of a window): only `keep`, to trim uneven empty margins.
- **Diagrams, drawings, GIFs:** not in the recipe.

