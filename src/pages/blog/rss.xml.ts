import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getImage } from 'astro:assets';
import { cardsAsLinks } from '../../lib/cards';
import { feedImages } from '../../lib/feed-images';
import { getPosts } from '../../lib/posts';
import { site } from '../../lib/site';

// Make root-relative links and image paths absolute, so they work in feed readers.
const absolute = (html: string) => html.replace(/(src|href|srcset)="\/(?!\/)/g, `$1="${site.url}/`);

export async function GET(context: APIContext) {
  const posts = await getPosts();
  const items = await Promise.all(
    posts.map(async (post) => {
      const { title, date, excerpt, rssDescription, image } = post.data;
      const link = `${site.url}/blog/${post.id}`;
      const reply = `<p><a href="mailto:${site.email}?subject=${encodeURIComponent(`Re: ${title}`)}">Reply via email</a></p>`;
      const media = image
        ? `<media:content url="${new URL((await getImage({ src: image, width: 1200 })).src, site.url)}" medium="image"/>`
        : '';
      return {
        title,
        link,
        pubDate: date,
        description: rssDescription ?? excerpt ?? '',
        content: absolute(await feedImages(await cardsAsLinks(post.rendered?.html ?? '', post.id), post.filePath ?? '')) + reply,
        customData: media,
      };
    }),
  );

  return rss({
    title: "Jose Munoz's Blog",
    description: 'I write about tech, design, home automation, productivity, Lego, and more.',
    site: context.site ?? site.url,
    xmlns: { atom: 'http://www.w3.org/2005/Atom', media: 'http://search.yahoo.com/mrss/' },
    customData: `<atom:link href="${site.url}/blog/rss.xml" rel="self" type="application/rss+xml"/>`,
    items,
  });
}
