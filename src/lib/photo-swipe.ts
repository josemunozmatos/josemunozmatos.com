// Adds the arrows and the counter to every swipe row (made by rehype-photo-groups.mjs).
// Without this script the row still scrolls.
import { connectRow, controlsHtml } from './photo-row';
import { track } from './track';

for (const row of document.querySelectorAll<HTMLElement>('.photo-swipe-photos')) {
  const controls = document.createElement('div');
  controls.className = 'photo-swipe-controls';
  controls.innerHTML = controlsHtml;
  row.after(controls);
  connectRow(row, controls);
  // Once per row, however many photos are swiped.
  row.addEventListener('scroll', () => track('Post photos swiped'), { once: true, passive: true });
}
