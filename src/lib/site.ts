// Site-wide settings and links, in one place.

export const site = {
  name: 'Jose Munoz',
  url: 'https://www.josemunozmatos.com',
  email: 'hello@josemunozmatos.com',
  mastodon: 'https://mastodon.social/@josemunozmatos',
  threads: 'https://www.threads.net/@josemunozmatos',
  twitter: 'https://twitter.com/josemunozmatos',
  linkedin: 'https://www.linkedin.com/in/josemunozmatos/',
  newsletter: 'https://buttondown.email/josemunozmatos',
  kofi: 'https://ko-fi.com/josemunozmatos',
  letterboxd: 'https://letterboxd.com/josemunozmatos',
  buttondown: 'https://buttondown.email/api/emails/embed-subscribe/josemunozmatos',
  // events: counts clicks on anything with data-tinylytics-event. beacon: still counts them when the click leaves the page.
  tinylytics: 'https://tinylytics.app/embed/7wyFz4rVyZy-WUPQgFx3.js?hits&countries&kudos=👍&events&beacon',
};

export const navLinks = [
  { href: '/about', label: 'About' },
  { href: '/blog', label: 'Blog' },
  { href: '/uses', label: 'Uses' },
  { href: '/now', label: 'Now' },
  { href: '/feeds', label: 'RSS' },
];

export const feeds = [
  { href: '/blog/rss.xml', title: "Jose Munoz's Blog" },
  { href: '/bookmarks/rss.xml', title: "Jose Munoz's Bookmarks" },
  { href: '/changelog/rss.xml', title: "Jose Munoz's Changelog" },
];

/**
 * The public path of a page. Astro builds `/about` as `about.html`, so at build
 * time `Astro.url.pathname` ends in `.html` (`/index.html` for the home page).
 */
export function pagePath(pathname: string): string {
  const path = pathname.replace(/\.html$/, '').replace(/\/index$/, '') || '/';
  return path === '/' ? path : path.replace(/\/$/, '');
}
