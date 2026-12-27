// Tells Tinylytics once per page view when the section below a post scrolls into view,
// so the clicks there (data-tinylytics-event) can be compared with how many people saw it.
interface Tinylytics {
  event?: (name: string, value?: string) => void;
}

const end = document.querySelector('[data-post-end]');

function sendSeen() {
  const page = window as Window & { tinylytics?: Tinylytics };
  const send = () => page.tinylytics?.event?.('post-end.seen');
  if (page.tinylytics?.event) send();
  else document.addEventListener('tinylytics:did-load', send, { once: true });
}

function watch(section: Element) {
  // The bottom margin means a fifth of the screen has to show it, not just the first pixel.
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      observer.disconnect();
      sendSeen();
    },
    { rootMargin: '0px 0px -20% 0px' },
  );
  observer.observe(section);
}

if (end) {
  // Wait for the page to load, so the Tinylytics script has run.
  if (document.readyState === 'complete') watch(end);
  else window.addEventListener('load', () => watch(end), { once: true });
}
