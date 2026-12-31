// Site-wide settings and links, in one place.

export const site = {
  name: 'Jose Munoz',
  url: 'https://www.josemunozmatos.com',
  email: 'hello@josemunozmatos.com',
  mastodon: 'https://mastodon.social/@josemunozmatos',
  threads: 'https://www.threads.net/@josemunozmatos',
  twitter: 'https://twitter.com/josemunozmatos',
  linkedin: 'https://www.linkedin.com/in/josemunozmatos/',
  newsletter: '/newsletter',
  kofi: 'https://ko-fi.com/josemunozmatos',
  letterboxd: 'https://letterboxd.com/josemunozmatos',
  // Where the signup form sends new subscribers. Still Buttondown; becomes Audienceful's POST URL (Settings > Signup forms).
  newsletterForm: 'https://buttondown.email/api/emails/embed-subscribe/josemunozmatos',
  tinylytics: 'https://tinylytics.app/embed/7wyFz4rVyZy-WUPQgFx3.js?hits&countries&kudos=👍',
  // Umami's website ID (Settings > Websites on cloud.umami.is). Not a secret. Without it the script is left out.
  umamiId: '6f3f1aed-232f-4cbe-97d5-3c1db2404b2c',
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
