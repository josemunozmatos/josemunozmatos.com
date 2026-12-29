// What people do on a post, for Umami: which links they click, and how far they read.
import { track } from './track';

const body = document.querySelector<HTMLElement>('[data-post-body]');
const end = document.querySelector<HTMLElement>('[data-post-end]');

// Links written in the post. Product and Lego cards already carry their own event.
for (const link of body?.querySelectorAll<HTMLAnchorElement>('a[href]:not([data-umami-event])') ?? []) {
  if (link.getAttribute('href')!.startsWith('#')) continue;
  const web = link.protocol.startsWith('http');
  // Without the ?query, so the same page always counts as one link.
  const name = !web ? link.protocol.replace(':', '') : (link.origin === location.origin ? '' : link.hostname) + link.pathname;
  link.dataset.umamiEvent = 'Post';
  link.dataset.umamiEventClicked = 'Link';
  link.dataset.umamiEventDetail = name;
}

/** Sends the event once, when `reached` first says so while the page is scrolled. */
function onceReached(event: string, reached: () => boolean) {
  const check = () => {
    if (!reached()) return;
    removeEventListener('scroll', check);
    track(event);
  };
  addEventListener('scroll', check, { passive: true });
  check();
}

function start() {
  // Counts as reached at four fifths of the way down the screen, not at the first pixel.
  const line = () => innerHeight * 0.8;
  if (body) {
    onceReached('Post half read', () => {
      const { top, height } = body.getBoundingClientRect();
      return top + height / 2 < line();
    });
  }
  if (end) onceReached('Post footer seen', () => end.getBoundingClientRect().top < line());
}

// Wait for the page to load, so the Umami script has run.
if (document.readyState === 'complete') start();
else addEventListener('load', start, { once: true });
