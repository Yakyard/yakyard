---
title: "Cloudflare Workers free tier: what a team chat can run on it"
seo: "Cloudflare Workers free tier limits for a real app"
description: "Cloudflare Workers free tier limits for a real app: 10 ms of CPU, 100,000 requests a day, D1, R2 and Workers AI, and how many people a team chat fits."
lede: The limits that matter, what happens when you hit one, and how a full team chat fits about 50 people at $0.
date: 2026-12-31
target: cloudflare workers free tier
---

The Cloudflare Workers free tier gives you 100,000 requests a day and 10 ms of CPU time per request, plus daily free allowances for Durable Objects, the D1 database, R2 file storage and Workers AI. On Cloudflare's free plan, that's enough to run a full team chat for about 50 people at $0, as long as every request is written to finish inside those 10 ms.

We know because we built one. Yakyard is the free, open source team chat we make, and it's built to fit these limits with no paid features turned on. Below are the numbers, what each one means for a real app, and what happens on the day you run out.

## Cloudflare Workers limits on the free plan

These are the allowances Yakyard uses. Most come from Cloudflare's pages for [Workers](https://developers.cloudflare.com/workers/platform/pricing/), [R2](https://developers.cloudflare.com/r2/pricing/) and [Workers AI](https://developers.cloudflare.com/workers-ai/platform/pricing/), which we checked in November 2026. Cloudflare can change them, so look again before you build.

| What | Free plan |
|---|---|
| CPU time | 10 ms per request |
| Worker requests | 100,000 a day |
| Durable Object requests | 100,000 a day |
| D1 database | 5 million rows read and 100,000 written a day, 5 GB stored |
| R2 file storage | 10 GB, no charge for downloads |
| Workers AI | 10,000 neurons a day |
| Photo previews (Images) | 5,000 a month |

The daily limits reset at midnight UTC. If you hit them often, the next step is [Workers Paid](https://developers.cloudflare.com/workers/platform/pricing/), a $5 a month minimum for the whole account.

## The one that shapes everything: 10 ms of CPU

Most free tiers run out of requests. On Workers, the limit you design around is CPU time. Every request, and every background job, gets 10 ms of computer time. Go over and Cloudflare stops it with error 1102.

10 ms sounds tiny, but it counts only the time your code spends computing. Waiting on the database doesn't count. So a request that opens a conversation and reads 50 messages costs about 0.05 ms of CPU, because nearly all of it is waiting.

What eats CPU is real computing: hashing passwords, encrypting things, parsing big files. Here is what each kind of work costs in Yakyard, from its local CPU check, with database time left out:

| Work | CPU |
|---|---|
| Password sign-in | 0.05 ms |
| Opening a conversation | 0.05 ms |
| One phone notification | about 1 ms |
| Slack import, 50 messages | 2 ms |
| Sending in a locked conversation | about 2.7 ms |

On a real Cloudflare account, where a request also loads the code it runs, normal requests took 1 to 7 ms. The trick is the same every time: move heavy work to the browser, or split it into many small jobs that each get their own 10 ms. The slow password hash runs in your browser, and so does all the encryption for locked conversations. Each phone notification is its own background job, and a Slack import is a chain of small jobs. The full table is in our [technical notes](/docs/technical#free-plan-math).

## From daily allowances to people

The daily allowances decide how big a team fits. We counted what one active person does in a day: about 40 messages sent, 150 conversations opened and 5 app opens. Then we divided each allowance by that.

Per person, that's about 400 Worker requests, 300 Durable Object requests, 20,000 database rows read and 350 written.

| Allowance | People it covers |
|---|---|
| Worker requests | about 250 |
| Durable Object requests | about 330 |
| Database rows read | about 250 |
| Database rows written | about 285 |

The tightest line is about 250 people. Real teams are bursty, and a few people always post far more than the rest, so we plan on a fifth of that: about 50 people, comfortably. Your team will be different. Treat 50 as a starting point, then watch the dashboard.

## What runs out first

For most teams it isn't requests. It's the two allowances tied to media:

- Voice transcripts: Workers AI's 10,000 daily neurons cover about 214 minutes of transcribed audio for the whole team. After that, voice notes still send and play, and their transcripts arrive after midnight UTC.
- Photo previews: 5,000 a month. After that, photos show at full size for an hour, then Yakyard tries again.

![A Yakyard channel called launch: a 15-second voice note from a teammate with its written transcript under it, replies in a thread and reactions](screens/demo-launch.png)

Two more catches worth knowing before you start. R2 asks for a payment card before you can turn it on, even though the first 10 GB are free. And Cloudflare Queues, which look like the obvious tool for background jobs, have only 10,000 operations a day on the free plan, shared by your whole account. One Slack import plus a day of notifications can use that up, so Yakyard runs its jobs on Durable Objects instead.

## When a limit runs out, nothing should break

A free tier app has to expect the ceiling. When Yakyard hits one, it says so and keeps going:

- Database allowance used up: pages show "Your team used up today's free database allowance" instead of an error, until midnight UTC.
- Transcripts: the note says its transcript comes tomorrow, and a background job fills it in.
- File storage: uploads stop with a clear message at 2 GB per person or 9 GB for the team, below R2's free 10 GB. You can change both in `wrangler.jsonc`.

Admins see storage and today's transcript minutes on the Usage card. Requests and database use are in the Cloudflare dashboard, under **Workers & Pages**.

![The Yakyard Admin page with a Usage card showing 2 MB of 9.0 GB of file storage used and 1 of about 214 free voice transcript minutes used today](screens/admin-usage.png)

## When to pay the $5

Switch on Workers Paid when you pass about 50 busy people, record more than about 3 hours of voice notes a day, or see the database message or error 1102 more than once. You flip it in the Cloudflare dashboard and Yakyard doesn't change. It's $5 a month for the whole account, not per person. Heavy use costs a little more: $0.011 per 1,000 Workers AI neurons past the free 10,000 a day, and about $0.015 per GB a month for files past 10 GB.

For scale, Slack Pro was [$7.25 per person a month](https://slack.com/intl/en-us/pricing) paid yearly when we checked in November. For 50 people that's $4,350 a year. On Cloudflare's free plan the same team pays $0. If it outgrows that, Workers Paid is $60 a year for the whole account.

## Put a team chat on your free plan

1. Make a free [Cloudflare account](https://dash.cloudflare.com/sign-up) and a GitHub account. Turn on R2 in the Cloudflare dashboard (it asks for a payment card).
2. Click **Deploy to Cloudflare** in the [Yakyard README](https://github.com/yakyard/yakyard#readme). It copies the code to your GitHub, creates the database, file storage and background jobs, and deploys. When it asks for `SETUP_TOKEN`, type a long random code of at least 24 letters and numbers and keep it. That's your setup code.
3. Open the address it gives you, paste your setup code and create the owner account.
4. Click **Invite people** and send the links to your team.

No GitHub account? The [setup guide](/docs/setup) has a way without one, and walks through everything in about 30 minutes, with no coding.

## Other ways to run it

Yakyard isn't the only chat built for Cloudflare. [Ember](https://github.com/NYLLON-SOFTWARE/ember-cloudflare), which grew out of 37signals' Campfire, also deploys to your own account. When we read its README in December, its own estimate for the free plan was about 100 people a day sending 30 messages each, and it has an AI assistant, which Yakyard doesn't. Each project measures differently, so test with your own team. [Yakyard vs Ember](/vs/ember) sets them side by side.

If you'd rather skip the daily limits altogether, Yakyard also runs on your own Linux server with Docker ([guide](/docs/docker), [walkthrough](/blog/self-hosted-team-chat-docker/)). There's no free plan math there. Your limits are the server's memory, CPU and disk, and you look after the server.

Worth knowing either way: Yakyard is a new project, there's no paid support, and locked conversations are a preview. Help comes from the docs and GitHub issues.

## See it before you deploy

Open the [live demo](https://yakyard-demo.qvinta.workers.dev) and use it as a teammate would. It runs on Cloudflare Workers, with one click and no signup, and it resets every night. When you're ready, [deploy your own](/docs/setup).
