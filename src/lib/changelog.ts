import type { CollectionEntry } from 'astro:content';

type Entry = CollectionEntry<'changelog'>;
export interface Change {
  text: string;
  /** Shown on the right in a month's list; left out when the date is already in the heading. */
  date?: Date;
}
export interface ChangeGroup {
  label: string;
  changes: Change[];
}

/** How many months get their own card on /changelog. Older ones fold into their year. */
const MONTH_CARDS = 12;

const LABELS = { new: 'New', improved: 'Improved', fixed: 'Fixed' } as const;
const KINDS = Object.keys(LABELS) as (keyof typeof LABELS)[];

/** The changes in these entries by kind: New, Improved, Fixed. Empty for the entries from Webflow, whose changes are in the body. */
export function groupChanges(entries: Entry[], { dates = false } = {}): ChangeGroup[] {
  return KINDS.map((kind) => ({
    label: LABELS[kind],
    changes: entries.flatMap(({ data }) => data[kind].map((text) => ({ text, date: dates ? data.date : undefined }))),
  })).filter((group) => group.changes.length > 0);
}

export const countChanges = (groups: ChangeGroup[]) => groups.reduce((sum, g) => sum + g.changes.length, 0);

/** Splits the entries (newest first) into the cards on /changelog: recent months, then older entries by year. */
export function changelogCards(entries: Entry[]) {
  const byMonth = Map.groupBy(
    entries.filter((e) => groupChanges([e]).length > 0),
    (e) => e.data.date.toISOString().slice(0, 7),
  );
  const recent = [...byMonth.values()].slice(0, MONTH_CARDS);
  const shown = new Set(recent.flat());
  const byYear = Map.groupBy(
    entries.filter((e) => !shown.has(e)),
    (e) => String(e.data.date.getUTCFullYear()),
  );
  return {
    months: recent.map((month) => ({
      title: month[0].data.date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', timeZone: 'UTC' }),
      groups: groupChanges(month, { dates: true }),
    })),
    years: [...byYear].map(([title, items]) => ({ title, entries: items })),
  };
}

const escapeHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** An entry's changes as HTML, for the RSS feed. */
export function changesHtml(entry: Entry): string {
  const groups = groupChanges([entry]).map(
    ({ label, changes }) => `<h3>${label}</h3><ul>${changes.map((c) => `<li>${escapeHtml(c.text)}</li>`).join('')}</ul>`,
  );
  return (entry.rendered?.html ?? '') + groups.join('');
}

/** An entry's changes as one line, for the page description. */
export function changesText(entry: Entry): string {
  const groups = groupChanges([entry]).map(({ label, changes }) => `${label}: ${changes.map((c) => c.text).join(' ')}`);
  return [(entry.body ?? '').replace(/^[-*]\s+/gm, '- '), ...groups].join(' ').replace(/\s+/g, ' ').trim();
}
