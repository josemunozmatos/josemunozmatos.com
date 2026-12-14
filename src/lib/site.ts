// Site-wide settings and links, in one place.

export const site = {
  name: 'Jose Munoz',
  url: 'https://www.josemunozmatos.com',
  email: 'hello@josemunozmatos.com',
  mastodon: 'https://mastodon.social/@josemunozmatos',
  threads: 'https://www.threads.net/@josemunozmatos',
  kofi: 'https://ko-fi.com/josemunozmatos',
  kofiTip: 'https://ko-fi.com/josemunozmatos/tip',
  buttondown: 'https://buttondown.email/api/emails/embed-subscribe/josemunozmatos',
  tinylytics: 'https://tinylytics.app/embed/7wyFz4rVyZy-WUPQgFx3.js?hits&countries&kudos=👍',
};

export const navLinks = [
  { href: '/about', label: 'About' },
  { href: '/blog', label: 'Blog' },
  { href: '/uses', label: 'Uses' },
  { href: '/now', label: 'Now' },
  { href: '/feeds', label: 'RSS' },
];

// The bookmarks and changelog feeds are added here when their pages are built.
export const feeds = [{ href: '/blog/rss.xml', title: "Jose Munoz's Blog" }];
