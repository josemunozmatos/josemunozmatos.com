import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getBookmarks, shortDate } from '../../lib/entries';
import { site } from '../../lib/site';

export async function GET(context: APIContext) {
  // Webflow served the newest 100. Keep that cap so RSS readers never get
  // a flood of old bookmarks as new.
  const bookmarks = (await getBookmarks()).slice(0, 100);
  return rss({
    title: "Jose Munoz's Bookmarks",
    description: "A feed of passages I've highlighted from blog posts and articles across the web.",
    site: context.site ?? site.url,
    xmlns: { atom: 'http://www.w3.org/2005/Atom' },
    customData: `<atom:link href="${site.url}/bookmarks/rss.xml" rel="self" type="application/rss+xml"/>`,
    items: bookmarks.map((b) => {
      const { title, author, date, highlight, comment, url } = b.data;
      const html = b.rendered?.html ?? '';
      return {
        title: `Bookmark: ${title}`,
        link: `${site.url}/bookmarks/${b.id}`,
        pubDate: date,
        description: [author && `Author: ${author}`, `Added: ${shortDate(date)}`, highlight].filter(Boolean).join(' • '),
        content:
          (html ? `<blockquote>${html}</blockquote>` : '') +
          (comment ? `<p>${comment}</p>` : '') +
          (url ? `<p><a href="${url}">Read the original</a></p>` : ''),
      };
    }),
  });
}
