import { getCollection, type CollectionEntry } from 'astro:content';

export type Post = CollectionEntry<'blog'> & { data: { date: Date } };

/** Published posts, newest first. Drafts never show up on the site. */
export async function getPosts(): Promise<Post[]> {
  const posts = await getCollection('blog', (p) => !p.data.draft && p.data.date);
  return (posts as Post[]).sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

/** Tags in use, alphabetical. */
export async function getTags() {
  const tags = await getCollection('tags', (t) => !t.data.draft);
  return tags.sort((a, b) => a.data.title.localeCompare(b.data.title));
}

// Dates are stored as calendar days, so format them in UTC to avoid shifting a day.
export const formatDate = (d: Date, month: 'long' | 'short' = 'long') =>
  d.toLocaleDateString('en-US', { year: 'numeric', month, day: 'numeric', timeZone: 'UTC' });

export const isoDate = (d: Date) => d.toISOString().slice(0, 10);

/** Minutes to read the Markdown body, at 200 words a minute (matches the live site). */
export function readingTime(body = '') {
  const text = body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1');
  const words = text.split(/\s+/).filter((w) => /\w/.test(w)).length;
  return Math.max(1, Math.round(words / 200));
}
