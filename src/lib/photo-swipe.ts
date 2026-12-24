// Adds the arrows and the "1/3" counter to every swipe row (made by rehype-photo-groups.mjs).
// Without this script the row still scrolls.
const arrow = (path: string) =>
  `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;

for (const row of document.querySelectorAll<HTMLElement>('.photo-swipe-photos')) {
  const photos = [...row.children] as HTMLElement[];
  const controls = document.createElement('div');
  controls.className = 'photo-swipe-controls';
  controls.innerHTML = `
    <button type="button" aria-label="Previous photo">${arrow('m15 18-6-6 6-6')}</button>
    <button type="button" aria-label="Next photo">${arrow('m9 18 6-6-6-6')}</button>
    <span aria-hidden="true"></span>
    <span class="visually-hidden" aria-live="polite"></span>`;
  const [previous, next] = controls.querySelectorAll('button');
  const [counter, spoken] = controls.querySelectorAll('span');
  row.after(controls);

  const start = (photo: HTMLElement) => photo.offsetLeft - photos[0].offsetLeft;
  const end = () => row.scrollWidth - row.clientWidth;
  let current = -1;

  const update = () => {
    controls.hidden = end() <= 1;
    // At the end of the row the last photo is the current one, even if it can't reach the left edge.
    const nearest = photos.reduce(
      (best, photo, i) => (Math.abs(start(photo) - row.scrollLeft) < Math.abs(start(photos[best]) - row.scrollLeft) ? i : best),
      0,
    );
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

  const go = (step: number) => {
    const photo = photos[current + step];
    if (photo) row.scrollTo({ left: start(photo) });
  };
  previous.addEventListener('click', () => go(-1));
  next.addEventListener('click', () => go(1));
  row.addEventListener('scroll', update, { passive: true });
  new ResizeObserver(update).observe(row);
  update();
}
