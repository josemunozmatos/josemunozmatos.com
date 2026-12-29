import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { changesHtml } from '../../lib/changelog';
import { getChangelog } from '../../lib/entries';
import { site } from '../../lib/site';

export async function GET(context: APIContext) {
  const entries = await getChangelog();
  return rss({
    title: 'Jose Munoz Changelog',
    description: "A list of changes, updates and improvements I've made to my website.",
    site: context.site ?? site.url,
    xmlns: { atom: 'http://www.w3.org/2005/Atom' },
    customData: `<atom:link href="${site.url}/changelog/rss.xml" rel="self" type="application/rss+xml"/>`,
    items: entries.map((entry) => ({
      title: `Changelog: ${entry.data.title}`,
      link: `${site.url}/changelog/${entry.id}`,
      pubDate: entry.data.date,
      description: `Date: ${entry.data.title}`,
      content: changesHtml(entry),
    })),
  });
}
