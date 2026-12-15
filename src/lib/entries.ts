import { getCollection } from 'astro:content';

/** Published bookmarks, newest first. */
export async function getBookmarks() {
  const items = await getCollection('bookmarks', (b) => !b.data.draft);
  return items.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

/** Published changelog entries, newest first. */
export async function getChangelog() {
  const items = await getCollection('changelog', (c) => !c.data.draft);
  return items.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

/** "Jul 28, 2025", the date style the live feeds use. */
export const shortDate = (d: Date) =>
  d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: '2-digit', timeZone: 'UTC' });
