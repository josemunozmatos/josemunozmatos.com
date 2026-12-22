// Recently watched films from José's public Letterboxd RSS feed, read at build time.
// The list updates whenever the site is rebuilt. If Letterboxd can't be reached,
// it returns no films and the page leaves the section out instead of failing the build.

import { site } from './site';

export interface Film {
  title: string;
  year?: string;
  /** Stars out of 5, in halves. Missing when José logged it without a rating. */
  rating?: number;
  /** The day José watched it, YYYY-MM-DD. */
  watched?: string;
  url: string;
  poster?: string;
}

const decode = (s: string) =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();

const tag = (item: string, name: string) => {
  const m = item.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`));
  return m ? decode(m[1]) : undefined;
};

let cache: Promise<Film[]> | undefined;

/** The newest films José logged, newest first. */
export async function recentFilms(limit = 6): Promise<Film[]> {
  cache ??= load();
  return (await cache).slice(0, limit);
}

async function load(): Promise<Film[]> {
  try {
    const res = await fetch(`${site.letterboxd}/rss/`, { signal: AbortSignal.timeout(10_000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const xml = await res.text();
    return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)]
      .map(([, item]): Film | undefined => {
        const title = tag(item, 'letterboxd:filmTitle');
        const url = tag(item, 'link');
        if (!title || !url) return undefined; // lists and other non-film items
        const rating = Number(tag(item, 'letterboxd:memberRating'));
        return {
          title,
          year: tag(item, 'letterboxd:filmYear'),
          rating: rating > 0 ? rating : undefined,
          watched: tag(item, 'letterboxd:watchedDate'),
          url,
          poster: item.match(/<img src="([^"]+)"/)?.[1],
        };
      })
      .filter((f): f is Film => !!f);
  } catch (error) {
    console.warn(`[letterboxd] Couldn't read the feed, leaving the section out: ${error}`);
    return [];
  }
}

/** "★★★½" for 3.5. */
export const stars = (rating: number) => '★'.repeat(Math.floor(rating)) + (rating % 1 ? '½' : '');
