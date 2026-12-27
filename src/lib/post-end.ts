// Tells Tinylytics once per page view when the section below a post scrolls into view,
// so the clicks there (data-tinylytics-event) can be compared with how many people saw it.
const end = document.querySelector('[data-post-end]');

// The Tinylytics script we load (/embed/<id>.js) only counts clicks on tagged elements and has no
// function to call, so this clicks an empty tagged element and removes it.
function sendSeen(section: Element) {
  const marker = document.createElement('span');
  marker.hidden = true;
  marker.dataset.tinylyticsEvent = 'post-end.seen';
  section.append(marker);
  marker.dispatchEvent(new MouseEvent('click'));
  marker.remove();
}

function watch(section: Element) {
  // The bottom margin means a fifth of the screen has to show it, not just the first pixel.
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      observer.disconnect();
      sendSeen(section);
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
