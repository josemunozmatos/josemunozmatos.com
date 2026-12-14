---
id: "6553ba956f8edc222e933129"
title: "Adding a Feeds page and exposing my RSS feeds in Webflow"
date: 2023-11-14
excerpt: "Making RSS feeds more discoverable on my website. Long live RSS!"
image: "./improved-image-name.png"
showImage: true
showExcerpt: true
featured: true
tags: ["webflow","tech","rss","shortcuts","this-site"]
category: "meta"
series: "this-site"
mastodonUrl: "https://mastodon.social/@josemunozmatos/111381900687887255"
views: 197
---

I’ve been a massive fan of RSS since the Google Reader days. So, naturally, I added feeds to my site. This week, I read an [excellent post](https://rknight.me/please-expose-your-rss/) by Robb explaining how difficult it was for him to find the RSS feeds on most personal websites. Even though mine have been accessible in the nav footer, I wanted to follow his tips to make them even more discoverable.

### Creating a Feeds Page

![](./cleanshot-2023-11-14-at-13-58-43.png)

Before this, when you clicked on my RSS links, they would automatically open the feed URL in another tab, so you had to go to the address bar and copy it. I have created a dedicated Feeds page, so when you click the RSS link in the website’s nav, it opens this page instead. Having a page allows me to explain RSS more to people who don’t know about them. It also allows me to show my multiple feeds for different content, such as my main feed and bookmarks/links feed.

Cory Dransfeldt’s website heavily inspired the content of the page.

### Exposing feeds in Webflow

![](./cleanshot-2023-11-07-at-15-30-41.png)

I used Webflow to build my website, and exposing the feeds was very easy. In the custom code section, I went to the head code and pasted in the snippets that Robb mentioned in his article. I made sure to add both of my RSS feed URLs.

### Using a shortcut to find feeds quicker

![](./image.png)

Because I face a similar problem to Robb, where I struggle to find other people’s RSS feed buttons, I use a shortcut to help me. [Federico Vittici](https://www.macstories.net/tag/rss/) from Mac Stories created a shortcut that scrapes the site for its RSS feed URLs and adds them to your clipboard to easily paste them into your RSS reader of choice.

But the shortcut only works if they have correctly exposed their feeds, as Rob explains. I noticed that the shortcut was not even working on my site, but after I exposed the feeds on my page’s header, I got it working.

{{find-rss-feeds}}

I have modified the shortcut a bit. You can download the shortcut [here](https://www.icloud.com/shortcuts/5933f2d0ebb74b238370480c5785b759) if interested.
