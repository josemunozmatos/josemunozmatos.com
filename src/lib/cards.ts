// Product cards in posts. A line with only {{slug}} in the Markdown becomes the card
// of that product (src/content/products/<slug>) or Lego set (its set number or slug).
// PostBody.astro puts the card on the page; the RSS feed gets a plain link instead.
import { getCollection } from 'astro:content';
import type { ImageMetadata } from 'astro';

export interface Card {
  href: string;
  title: string;
  image?: ImageMetadata;
  imageAlt?: string;
  eyebrow?: string;
  meta?: string;
  summary?: string;
  action: string;
  icon: boolean;
  /** Product slug or Lego set number, to count clicks under */
  code: string;
}

const LINE = /<p>\s*\{\{\s*([^{}]+?)\s*\}\}\s*<\/p>/g;

async function findCard(code: string, post: string): Promise<Card> {
  const products = await getCollection('products', (p) => !p.data.draft);
  const product = products.find((p) => p.id === code)?.data;
  if (product?.url) {
    const { url, title, image, imageAlt, summary, linkText, type } = product;
    const icon = type === 'App' || type === 'Shortcut';
    return { href: url, title, image, imageAlt, summary, action: linkText ?? 'View', icon, code };
  }
  const sets = await getCollection('lego', (l) => !l.data.draft);
  const set = sets.find((l) => l.data.setNumber === code || l.id === code)?.data;
  if (set?.setUrl) {
    const { setUrl, title, image, imageAlt, setNumber, year, theme, subTheme } = set;
    const meta = [year, [theme, subTheme].filter(Boolean).join(' / ')].filter(Boolean).join(' · ');
    return { href: setUrl, title, image, imageAlt, eyebrow: setNumber, meta, action: 'View set', icon: false, code };
  }
  if (product || set) throw new Error(`${post}: {{${code}}} has no link to its store or page, so it can't be a card.`);
  throw new Error(`${post}: no product or Lego set matches {{${code}}}. Products: ${products.map((p) => p.id).join(', ')}`);
}

/** A post's HTML in pieces: text, and the cards that go between it. Stops the build on a code it can't use. */
export async function splitCards(html: string, post: string): Promise<(string | Card)[]> {
  const pieces = html.split(LINE); // text, code, text, code, text
  const result = await Promise.all(pieces.map((piece, i) => (i % 2 ? findCard(piece, post) : piece)));
  for (const text of result) {
    // Code samples may really contain {{…}}.
    const stray = typeof text === 'string' && text.replace(/<(pre|code)\b[\s\S]*?<\/\1>/g, '').match(/\{\{[^{}]+\}\}/);
    if (stray) throw new Error(`${post}: ${stray[0]} needs its own line, with a blank line above and below.`);
  }
  return result;
}

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The same HTML with a link in place of each card, for feed readers. */
export async function cardsAsLinks(html: string, post: string): Promise<string> {
  const pieces = await splitCards(html, post);
  return pieces
    .map((p) => (typeof p === 'string' ? p : `<p><a href="${escape(p.href)}">${escape(p.title)}</a>${p.summary ? `: ${escape(p.summary)}` : ''}</p>`))
    .join('');
}
