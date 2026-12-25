// Photos for the RSS feed. In a post's stored HTML, Astro leaves a placeholder for
// each image (<img __ASTRO_IMAGE_="{…}">) that only pages know how to fill in, so
// the feed has to turn them into real <img> tags with full addresses.
import { getImage } from 'astro:assets';
import type { ImageMetadata } from 'astro';
import { posix } from 'node:path';
import { site } from './site';

const files = import.meta.glob<{ default: ImageMetadata }>('/src/content/blog/**/*.{png,jpg,jpeg,webp,gif,avif,svg}');
const WIDTH = 1260; // the post column (630px) on a sharp screen

const decode = (s: string) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
const encode = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Fill in the image placeholders of a post. `filePath` is the post's Markdown file. */
export async function feedImages(html: string, filePath: string): Promise<string> {
  const tags = [...html.matchAll(/<img __ASTRO_IMAGE_="([^"]*)"[^>]*>/g)];
  const imgs = await Promise.all(
    tags.map(async ([, data]) => {
      const { src, alt = '' } = JSON.parse(decode(data!)) as { src: string; alt?: string };
      const path = posix.join('/', posix.dirname(filePath), decodeURI(src));
      const load = files[path];
      if (!load) throw new Error(`RSS: can't find the image ${path}`);
      const image = (await load()).default;
      const width = Math.min(WIDTH, image.width);
      const height = Math.round((image.height * width) / image.width);
      // GIFs keep moving and SVGs stay sharp only as the original file.
      const original = image.format === 'gif' || image.format === 'svg';
      const format = image.format === 'png' ? 'png' : image.format === 'jpg' || image.format === 'jpeg' ? 'jpeg' : 'webp';
      const url = original ? image.src : (await getImage({ src: image, width, format })).src;
      return `<img src="${new URL(url, site.url).href}" alt="${encode(alt)}" width="${width}" height="${height}">`;
    }),
  );
  let i = 0;
  return html.replace(/<img __ASTRO_IMAGE_="[^"]*"[^>]*>/g, () => imgs[i++]!);
}
