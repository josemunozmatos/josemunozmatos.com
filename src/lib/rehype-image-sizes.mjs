// Markdown images sit in the 630px content column, so tell the browser that
// (otherwise it assumes the image's full width and phones download the biggest file).
// Matches the sizes used on the page templates.
import { visit } from 'unist-util-visit';

export default function rehypeImageSizes() {
  return (tree) => {
    visit(tree, 'element', (node) => {
      if (node.tagName === 'img' && !node.properties?.sizes) {
        node.properties.sizes = '(max-width: 767px) 100vw, 630px';
      }
    });
  };
}
