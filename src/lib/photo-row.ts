// A sideways row of photos with arrows and a "1/3" counter. Used by the swipe rows and the lightbox.
export const icon = (path: string) =>
  `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;

export const controlsHtml = `
  <button type="button" aria-label="Previous photo" data-previous>${icon('m15 18-6-6 6-6')}</button>
  <button type="button" aria-label="Next photo" data-next>${icon('m9 18 6-6-6-6')}</button>
  <span aria-hidden="true" data-counter></span>
  <span class="visually-hidden" aria-live="polite" data-spoken></span>`;

export function connectRow(row: HTMLElement, controls: HTMLElement) {
  const photos = [...row.children] as HTMLElement[];
  const find = (name: string) => controls.querySelector<HTMLElement>(`[data-${name}]`)!;
  const [previous, next, counter, spoken] = ['previous', 'next', 'counter', 'spoken'].map(find);
  const start = (photo: HTMLElement) => photo.offsetLeft - photos[0].offsetLeft;
  const end = () => row.scrollWidth - row.clientWidth;
  let current = -1;
  let width = row.clientWidth;

  const update = () => {
    // Mid-resize the scroll position still belongs to the old width. The ResizeObserver sorts it out.
    if (row.clientWidth !== width) return;
    // At the end of the row the last photo is the current one, even if it can't reach the left edge.
    const distance = (photo: HTMLElement) => Math.abs(start(photo) - row.scrollLeft);
    const nearest = photos.reduce((best, photo, i) => (distance(photo) < distance(photos[best]) ? i : best), 0);
    const index = row.scrollLeft >= end() - 1 ? photos.length - 1 : nearest;
    if (index === current) return;
    const first = current < 0;
    current = index;
    counter.textContent = `${index + 1}/${photos.length}`;
    if (!first) spoken.textContent = `Photo ${index + 1} of ${photos.length}`;
    // aria-disabled, not disabled, so the button keeps keyboard focus at the ends.
    previous.setAttribute('aria-disabled', String(index === 0));
    next.setAttribute('aria-disabled', String(index === photos.length - 1));
  };

  const show = (index: number, behavior: ScrollBehavior = 'auto') => {
    if (photos[index]) row.scrollTo({ left: start(photos[index]), behavior });
  };
  const go = (step: number) => show(current + step);
  previous.addEventListener('click', () => go(-1));
  next.addEventListener('click', () => go(1));
  row.addEventListener('scroll', update, { passive: true });
  new ResizeObserver(() => {
    // Nothing to scroll: no arrows needed.
    controls.toggleAttribute('data-fits', end() <= 1);
    // The row changed width (a phone unfolds or rotates): stay on the same photo.
    if (row.clientWidth !== width) {
      width = row.clientWidth;
      show(current, 'instant');
    }
    update();
  }).observe(row);
  return { show, go };
}
