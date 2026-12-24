// Turn a paragraph that holds only an image with a title into
// <figure><img><figcaption>title</figcaption></figure>.
// Markdown: ![alt text](./photo.jpg "Caption")
// A caption can hold links written as [text](https://…).
import { visit } from 'unist-util-visit';

export default function rehypeFigures() {
  return (tree) => {
    visit(tree, 'element', (node, index, parent) => {
      if (node.tagName !== 'p' || !parent || index === undefined) return;
      const kids = node.children.filter((c) => !(c.type === 'text' && !c.value.trim()));
      if (kids.length !== 1 || kids[0].tagName !== 'img') return;
      const img = kids[0];
      const caption = img.properties?.title;
      if (!caption) return;
      delete img.properties.title;
      parent.children[index] = {
        type: 'element',
        tagName: 'figure',
        properties: {},
        children: [img, { type: 'element', tagName: 'figcaption', properties: {}, children: captionChildren(String(caption)) }],
      };
    });
  };
}

// Plain text, with [text](url) turned into links.
export function captionChildren(caption) {
  const children = [];
  let last = 0;
  for (const m of caption.matchAll(/\[([^\]]+)\]\(([^)\s]+)\)/g)) {
    if (m.index > last) children.push({ type: 'text', value: caption.slice(last, m.index) });
    children.push({ type: 'element', tagName: 'a', properties: { href: m[2] }, children: [{ type: 'text', value: m[1] }] });
    last = m.index + m[0].length;
  }
  if (last < caption.length) children.push({ type: 'text', value: caption.slice(last) });
  return children;
}
