---
id: "43ff839e-95fa-81e4-b9c4-c72675c6c013"
notionId: "43ff839e-95fa-81e4-b9c4-c72675c6c013"
title: "My UniFi Home Network Setup, 2 Years In"
date: 2026-12-26
excerpt: "How I planned, wired and set up UniFi in our new house in Puerto Rico, plus a full setup tour and parts list after 2 years."
image: "./my-unifi-setup-2-years-in-16.jpg"
imageAlt: "The office access point on the wall, behind a shelf with books and LEGO sets"
featured: true
tags: ["home-project","smart-home","tech"]
category: "tech"
---

_Heads up, some links in this post are affiliate links. If you shop using them, I'll get a small commission at no cost to you. As an Amazon Associate I earn from qualifying purchases._

Two years ago, we moved into our new house in Puerto Rico, and one of the first projects I wanted to tackle was the network. Today it runs on 3 UniFi access points, Ethernet to every room and a little rack under the TV.

My wife and I both work from home full time, so my day is all Zoom calls and meetings, and I need my connection to be rock solid for my job. We're also home a lot and love watching TV and movies, so having the best network is a priority for us.

In [my last home office update](/blog/home-office-update-oct-2024-new-home-new-office-in-progress-b813f), I mentioned that I went full UniFi on the new house. This is that post. I'll walk you through the planning, the process and the full setup.

## Planning

### Goodbye mesh

In our apartment we had Google Wifi, a mesh system. It was a small apartment and we had fiber, but we still had connection drops, and the speeds dropped in the bedroom and the office. Houses in Puerto Rico are made of concrete walls, so even small places are hard for the strongest Wi-Fi setups, and the mesh struggled. I also had very little control over it. It was almost a gated system.

So when we moved, I didn't want another makeshift setup that just makes it work. I wanted something more reliable.

### Why UniFi

I started by researching mesh systems, because that's what I knew. I was considering Google's newer mesh, the Nest Wifi Pro, TP-Link's Deco and even some gaming routers. Then I stumbled upon UniFi, and it unblocked everything. To me, UniFi is the Apple of Wi-Fi systems. You can customize it however you want, and once it's set up, it just works. As a designer, I also love how the products are designed, the website and the whole experience.

My biggest sell for UniFi was being able to properly use Ethernet to connect everything. I was also searching for a security system, so the fact that UniFi supported cameras was a plus.

I spent months researching the gear and watched way too many YouTube videos, as you do when starting a new project lol.

### Planning the access points

I used Figma and FigJam to lay out the house, and UniFi's own planning tool to decide how many access points I needed and where they should go. Because of the concrete walls, I planned to have every access point wired with Ethernet, in the key places where we use our devices.

Originally I planned 1 for each floor, but I added an extra one for the office, just in case, and to make it easier to run a wired connection to my desk. That's how I ended up with 3: one for the first floor, one for the bedroom and one for the office.

## The process

Wiring everything was the big challenge. I was lucky here. The newer houses in Puerto Rico usually come pre-wired for cable TV in every room, so I could reuse those runs, which go through the entire house. I bought a cable fish (I had no idea these things existed lol) and fished Ethernet through the whole house to every room. I even extended a run to the outside, to where the cable provider comes in. It took me about 2 weeks.

<div class="photo-grid">

![The BESTÅ under construction, with the doors open, cables on the floor and tools around](./my-unifi-setup-2-years-in-28.jpg)

![Our dog Max next to the UniFi switch and the Dream Machine SE, with cables everywhere](./my-unifi-setup-2-years-in-27.jpg)
![Me on the living room floor, behind a pile of UniFi boxes](./my-unifi-setup-2-years-in-26.jpg)

Setting everything up, with Max supervising

</div>

It was the most difficult part. I knew the old cable lines existed, but I had no idea what connected to what or where they came out. So it became a game of telephone with my wife. We spent weekends yelling at each other from one side of the house to the other: "Hey, do you see it?" Getting the line was one thing, but getting the fish cables through was very difficult. They would get stuck, so I had to make my own tape tips to get them through. It was a whole thing.

After that, I was able to connect everything, and the setup was very easy. That's the most Apple-like part, it's very plug and play. You open everything, connect it, and it does everything for you. You don't have to set up anything specific. Of course, you can get more technical if you want to, but you don't need to.

So here's the full tour.

## The setup tour

These diagrams show how everything connects.

![3D view of both floors with the main rack, the upstairs switch, 3 access points and the 10G link](./my-unifi-setup-2-years-in-1.png "3D view of the whole network, from the main rack under the TV to the 3 access points, made with Claude")

![Network map from the internet to every device](./my-unifi-setup-2-years-in-2.png "Network map showing how everything connects, made with Claude")

### First floor: The main rack

The main rack sits in the living room inside an IKEA BESTÅ under the TV, since the house has no network closet.

<div class="photo-grid">

![The living room with the BESTÅ closed. One of the access points is mounted on the side](./my-unifi-setup-2-years-in-24.jpg)
![Same BESTÅ with the door open, and there's the rack](./my-unifi-setup-2-years-in-23.jpg)

The living room with the BESTÅ closed, and with the door open so you can see the rack

</div>

Finding a rack that fit took some searching, and I went with [one from Amazon](https://www.amazon.com/dp/B084P2PQ3G?tag=josemunozma02-20).

<div class="photo-grid">

![The main rack, inside an IKEA BESTÅ under the TV: Pro Max 24 PoE, Cat6 patch panel and Dream Machine SE](./my-unifi-setup-2-years-in-3.jpg)
![A closer look at the Pro Max 24 PoE on top, the patch panel in the middle and the Dream Machine SE at the bottom](./my-unifi-setup-2-years-in-22.jpg)

The main rack up close: Pro Max 24 PoE on top, Cat6 patch panel in the middle and Dream Machine SE at the bottom

</div>

After a lot of decision paralysis, I ended up spending a little bit more and going with the Dream Machine SE, because it had the ports for the cameras, the storage for the recordings and UniFi Protect.

{{unifi-dream-machine-se}}

I also got a UPS battery to make sure there are no hiccups. The power goes out a lot, and even though we have a Tesla Powerwall, I don't want the Dream Machine to ever go down.

Because the cabinet is closed, I added a HomeKit temperature sensor and cut a hole in the bottom to fit a fan.

![The cabinet is closed, so I cut a hole in the bottom to fit this fan and keep the air moving](./my-unifi-setup-2-years-in-4.jpg "The cabinet is closed, so I cut a hole in the bottom to fit this fan and keep the air moving")

### Still a mess

So here's my main rack before I tidied it up a little for the photos. I know it's a mess, but if I waited until I organized it, I would never post it haha. I told myself I'd get it running and organize it later, and it's been 2 years. The Ethernet cables are fine. It's the power, the hubs, the bricks, everything.

![The main rack with both cabinet doors open, power bricks, smart hubs and all. 2 years later and it's still a mess](./my-unifi-setup-2-years-in-5.jpg "The main rack with both cabinet doors open, power bricks, smart hubs and all. 2 years later and it's still a mess")

To the left I have most of the power bricks for all of the smart hubs I have. I had to cut holes between each BESTÅ unit so I can pass the cables through easily.

I also have the Apple TV in there, the hubs for my Eufy cameras, my Homebridge and a few other smart hubs. Funny enough, Homebridge lets me have the cameras that aren't from UniFi in HomeKit, and I can also see the UniFi ones there.

Eventually, when I clean this up, I want to move all the smart hubs to the unit on the far right, because I worry they get overheated in there. I also want to install more fans on each side so the air circulation is better.

### Upstairs: My office and bedroom

The second switch sits upstairs in another BESTÅ unit. It's smaller, which was a comfortable size for the second floor, but I still wanted PoE to connect all the rooms. Maybe it's overkill, but it works. It's connected to the main one with a 10G link. That spot is like the main hub up there, and everything goes from there to the bedroom and the office.

<div class="photo-swipe">

![The upstairs hub: a UniFi Enterprise 8 PoE switch inside another BESTÅ unit](./my-unifi-setup-2-years-in-6.jpg "The upstairs hub: a UniFi Enterprise 8 PoE switch inside another BESTÅ unit")
![A closer look at the Enterprise 8 PoE. It links to the main rack at 10G and feeds the bedroom and the office](./my-unifi-setup-2-years-in-7.jpg "A closer look at the Enterprise 8 PoE. It links to the main rack at 10G and feeds the bedroom and the office")

</div>

The Ethernet runs go into regular 2-gang wall boxes, the same kind you'd use for a light switch or an outlet. I bought a Lutron Decora plate with a single opening in the middle, so I could pass the cable through and keep it looking clean.

<div class="photo-swipe">

![One of the Ethernet runs going into a regular 2-gang wall box, with a cable channel to keep it tidy](./my-unifi-setup-2-years-in-8.jpg "One of the Ethernet runs going into a regular 2-gang wall box, with a cable channel to keep it tidy")
![This is the run that goes from the upstairs hub to the bedroom, with the cable passing through the wall plate](./my-unifi-setup-2-years-in-9.jpg "This is the run that goes from the upstairs hub to the bedroom, with the cable passing through the wall plate")

</div>

I also wanted Ethernet right to my workstation, so I have a simple switch at my desk connected to my CalDigit hub. Each time the laptop is connected, I have Ethernet.

<div class="photo-grid">

![My desk today, with the CalDigit hub mounted under it on the left](./my-unifi-setup-2-years-in-25.jpg)

![My CalDigit hub, mounted under the desk. I plug in the laptop and I have Ethernet](./my-unifi-setup-2-years-in-10.jpg)
![The small UniFi switch under the desk that feeds the CalDigit](./my-unifi-setup-2-years-in-11.jpg)

My desk today, and below it, the CalDigit hub mounted under the desk and the small UniFi switch that feeds it

</div>

An updated desk setup post is coming soon. For now, you can check out [the old one from October 2024](/blog/home-office-update-oct-2024-new-home-new-office-in-progress-b813f).

There's another small switch in a drawer in my bedroom, and that one is a mess too haha but it gives Ethernet to our Apple TV and our Lutron and IKEA smart hubs.

The one in my office and the one in my bedroom are both the UniFi Flex Mini. Those don't have PoE, but it doesn't matter there. I also mounted a UniFi Flex outside, so I can connect the camera from there. That one does have PoE, and it's made for outdoors too.

### The access points

The living room access point is mounted on the side of the BESTÅ, with the cable going through a grommet. For the bedroom and the office, the cable comes out of those same 2-gang wall boxes. I passed it through the Decora plate, then used Command strips to attach the access point to the plate, so it looks as sleek as possible.

<div class="photo-grid">

![The living room access point, mounted on the side of the BESTÅ with the cable going through a grommet](./my-unifi-setup-2-years-in-13.jpg)

![The office access point, behind my LEGO shelf](./my-unifi-setup-2-years-in-16.jpg)
![The bedroom access point, a UniFi U7 Pro Wall, attached to the wall plate with Command strips, with the Ethernet cable coming through the middle](./my-unifi-setup-2-years-in-15.jpg)

The living room access point on top. Below, the office (behind my LEGO shelf) and the bedroom.

</div>

{{unifi-u7-pro-wall}}

### The full parts list

This part was very cool. I sent Claude pictures of my rack and screenshots from the UniFi app, and it found each product, the links and the pricing. This would have taken me a lot of time. These are the list prices as of December 2026, not what I paid.

| Part | Model | Qty | Price |
| --- | --- | ---: | ---: |
| Gateway | [UniFi Dream Machine SE](https://store.ui.com/us/en/products/udm-se) | 1 | $499 |
| Main switch | [UniFi Pro Max 24 PoE](https://store.ui.com/us/en/products/usw-pro-max-24-poe) | 1 | $799 |
| Patch panel | [Rapink 24-port Cat6 pass-through](https://www.newegg.com/p/3C6-005Y-02CC3) ([Amazon](https://www.amazon.com/dp/B0CPVFZXSS?tag=josemunozma02-20)) | 1 | $75 |
| Rack | [StarTech 4U desktop open frame rack](https://www.startech.com/en-us/products/rk4od) ([Amazon](https://www.amazon.com/dp/B084P2PQ3G?tag=josemunozma02-20)) | 1 | $68 |
| Battery backup | [CyberPower S175UC](https://www.cyberpowersystems.com/product/ups/battery-backup/s175uc/) | 1 | $130 |
| Cabinet fan | [AC Infinity AIRPLATE S7](https://acinfinity.com/airplate-s7-quiet-cabinet-cooling-fan-12-with-speed-controller/) ([Amazon](https://www.amazon.com/dp/B009CO543S?tag=josemunozma02-20)) | 1 | $50 |
| Upstairs switch | [UniFi Enterprise 8 PoE](https://store.ui.com/us/en/category/switching-utility/products/usw-enterprise-8-poe) | 1 | $479 |
| Access points | [UniFi U7 Pro Wall](https://store.ui.com/us/en/category/all-wifi/products/u7-pro-wall) | 3 | $597 |
| Room switches | [UniFi Flex Mini](https://store.ui.com/us/en/products/usw-flex-mini) | 2 | $58 |
| Small PoE switch | [UniFi Flex](https://store.ui.com/us/en/products/usw-flex) | 1 | $99 |
| Camera | [UniFi G5 Bullet](https://store.ui.com/us/en/category/all-physical-security/products/uvc-g5-bullet) | 1 | $129 |
| Ethernet cable | Cat6, 1000 ft ([Monoprice](https://www.monoprice.com/Product?p_id=8102)) | 1 | $230 |
| **Total** | | | **about $3,213** |

## Two years in

So far, so good. It's been 2 years, no hiccups. Literally the few times the Wi-Fi has gone bad were because of the provider. UniFi has had no hiccups at all.

It's also been much faster, and the speeds have been unbelievable. Watching movies, streaming in 4K, work meetings, everything is super fast. There's basically no dead spot in the house, including the bedroom and the office.

The only weak area is outside, like the garage. Some of the smart lights barely got any signal, so I had to add an extender. Ultimately, I might need another access point there. Apart from that, everything is perfect.

Here's how it all looks in the UniFi app:

<div class="photo-swipe">

![A normal day on the network, 2 years in and no hiccups from UniFi](./my-unifi-setup-2-years-in-20.png "A normal day on the network, 2 years in and no hiccups from UniFi")
![Every UniFi device in the house, from the UniFi app](./my-unifi-setup-2-years-in-18.png "Every UniFi device in the house, from the UniFi app")
![All the devices connected with Ethernet. Everything that can be wired, is](./my-unifi-setup-2-years-in-19.png "All the devices connected with Ethernet. Everything that can be wired, is")

</div>

I would definitely recommend it to anyone who is a little tech savvy. You don't need to be a network expert, but you need to know the basics of how Ethernet works. It's a great fit if you work from home and want a rock solid system, with the flexibility to have multiple access points and to grow. The cameras and security stuff are an add-on. I know UniFi is meant for offices, but it works for a house too.

I'm adding more cameras little by little, so I can write about that later.

But yeah, that's the main deal! If you need help or have any questions, let me know!

P.S. This is the first post I published after I migrated the site to Astro. More on that soon!
