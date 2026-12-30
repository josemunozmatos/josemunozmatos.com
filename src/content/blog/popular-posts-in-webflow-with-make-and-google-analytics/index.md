---
id: "65b39c5417d20894fff56064"
title: "Popular Posts in Webflow with Make and Google Analytics"
date: 2024-01-26
excerpt: "During my holiday break, I redesigned my blog post footer to include additional information such as a small about me bio and a subscribe block."
rssDescription: "During my "
image: "./img-0215.png"
showImage: true
featured: true
tags: ["howto","webflow","make","this-site"]
category: "meta"
mastodonUrl: "https://mastodon.social/@josemunozmatos/111829441842271664"
threadsUrl: "https://www.threads.net/@josemunozmatos/post/C2nVJQCRdjm"
views: 423
---

_Heads up, some links in this post are affiliate links. If you shop using them, I'll get a small commission at no cost to you._

During my [holiday break](/blog/holiday-break-nerdy-projects), I redesigned my blog post footer to include additional information such as a small about me bio and a subscribe block. Inspired by [Rob Knight's post](https://rknight.me/blog/popular-pages-with-eleventy-and-fathom-analytics/), I also added a popular posts block based on pageviews. However, since my website is built on [Webflow](https://webflow.grsm.io/josemunozmatos), I discovered creating custom elements like this is notoriously challenging. I looked at a [lot](https://discourse.webflow.com/t/sort-cms-by-popular-posts-the-no-code-solution/155564) [of](https://discourse.webflow.com/t/is-there-any-way-to-create-a-most-popular-posts-collection-list/133843) [forums](https://discourse.webflow.com/t/show-most-popular-posts/155378) that try to achieve this in Webflow, but very few helped. I thought it would be beneficial to document my process and put it out there so others can quickly implement it if needed.

The best part of this setup is that it keeps up to date automatically every week. You will need a Webflow account and website, of course. A Google Analytics account linked with your Webflow site and a [Make](https://www.make.com/en/register?pc=josemunozmatos) account (formerly Integromat). There are more popular automation services out there like [Zapier](https://zapier.com/) and [IFTT](https://ifttt.com/) but I prefer Make for their generous free tier and their visual whiteboard-style editor. Also, you could use any other analytics service, as long as it has an API or an integration with a service like Make. Sadly my favorite analytics tool, tynilytcis has none of those yet,

In short, I'm using [Make](https://www.make.com/en/register?pc=josemunozmatos) to fetch Google Analytics views and then update the views field for every blog post in Webflow. This integration can run daily or weekly to keep your views up to date, and there is no need for a middleman like Airtable. I then designed and created the component and added it to the bottom of blog posts.

## Adding a views field to the posts CMS in Webflow

For this post, I will assume that you already have your site and a Blog posts CMS collection with its pages set up.

![](./cleanshot-2024-01-15-at-18-01-40.png)

You need a place to store the views that we’ll eventually get from Make. To do that, create a new number field in your CMS collection settings. You can name it "page views". We will use this to eventually store the data. Then, you must set up a regular CMS collection inside your popular post block. Filter the collection so the active/current post does not show up. Then, sort the collection by the "Views" field and remember to limit how many you want to return.

### Fetching views from Google Analytics in Make

![center](./cleanshot-2024-01-15-at-17-55-50.png)

First, we need to figure out how to get the page views of our blog posts. Sadly, another downfall of Webflow is that it does not offer this feature. So, we have to rely on third-party analytics. For the Scenario you will need to create two connections: one for Webflow and one for Google Analytics.

### 1\. Add a Webflow List Items module

![](./cleanshot-2024-01-15-at-17-57-18.png)

The Make scenario's first step is adding a Webflow List Items module. This will retrieve all the items in the specified CMS collection every time the scenario runs. I set it to a limit 40 to prevent the module from failing. We will use this to get the names of the most recent 40 blog posts.

### 2\. Setup Google Analytics Module

![](./cleanshot-2024-01-15-at-17-56-27.png)

Then we need to add a Google Analytics `Generate a Report` and connect it to your account. (Setting up Google Analytics for your site is a very tedious process. I recommend [this guide](https://university.webflow.com/lesson/set-up-google-analytics?topics=seo) if you have trouble). Once the connection works successfully, you must set the date range and the metric you want to get. For the metric, we will select `views`. We want to get all-time data for the date, but there is no option for that currently, so we have to create a workaround. I selected to start from the date my website started, and for the end date, I used a Make variable, `now`, which should get the current date.

![](./cleanshot-2024-01-15-at-17-56-01.png)

### 3\. Filter for blog posts

![](./cleanshot-2024-01-15-at-17-57-37.png)

Keep in mind that this will gather data for ALL your pages, so we need to filter the module results. Right-click on the dotted line to add a filter. We want to extract the blog post's name and match it with the page's name from Google Analytics. This way, we will only receive data from the blog posts and not all the pages.

### 4\. Setup an Update an Item Webflow module

![](./cleanshot-2024-01-15-at-17-56-47.png)

For the last part of the scenario, you need to add a Webflow `Update an Item` module so we can add the page views data to each of our blog posts. After selecting the site and collection, map the `item id` and `name` so it knows which post to update. Then, map the Google Analytics `views` data to your Webflow views field.

![](./cleanshot-2024-01-15-at-17-57-07.png)

### 5\. Schedule scenario to run weekly

![](./cleanshot-2024-01-15-at-18-06-55.png)

Finally, if everything works properly, set up the scenario to run on a schedule. I chose to run it weekly so it doesn't add too much to my monthly operations. You can create a free account and get up to 1,000 monthly operations.

## Setting up the component in Webflow

![](./cleanshot-2024-01-15-at-18-00-45.png)

Once you have checked that it is running correctly, you can create the component in Webflow. Create and design the block to your liking. Then, make it a collection list and link it to your blog post collection. Now, this is where the magic happens. Because each of our blog posts now has a number field with the updated page views data, we can sort the collection list by that field so we have the most viewed posts at the top.

This is how our collection settings should look like:

![](./cleanshot-2024-01-15-at-18-00-52.png)

We want to exclude the post the user is currently on, so we need to add a filter set and select Current Blog Post. You can also limit the number of items shown; in my case, I selected to limit to 5.

![](./cleanshot-2024-01-15-at-18-00-31.png)

## Final Result

![](./cleanshot-2024-01-15-at-17-59-33.png)

I'm pretty happy with the result. My favorite part is that it updates automatically. Sometimes, the Make scenario breaks because it makes too many requests, but they notify you instantly. If it's working, you can see the final result below at the end of the post. For now, it's mostly showing my most recent posts because, coincidentally, they are the most popular, but that might change in the future.

Let me know if you enjoyed these types of more technical blog posts. And if you end up using this guide to make your own or have any questions, please [email](mailto:hello@josemunozmatos.com?subject=Hello!) or [Mastodon](https://mastodon.social/@josemunozmatos).

ㅤ
