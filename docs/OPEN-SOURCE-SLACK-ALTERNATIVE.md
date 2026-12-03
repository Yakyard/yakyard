<!-- nav -->
<p><a href="../README.md"><img src="brand/yakyard-app-icon.svg" width="20" height="20" alt="" align="top">&nbsp; <b>Yakyard</b></a> &nbsp;/&nbsp; <a href="WHY-YAKYARD.md">Why</a> · <a href="COMPARE.md">Compare</a> · <a href="FAQ.md">FAQ</a> · <a href="SETUP.md">Setup</a> · <a href="SELF-HOSTED-SLACK-ALTERNATIVE.md">Self-hosted</a></p>
<!-- /nav -->

# Open source Slack alternative

**Yakyard is a free, open source Slack alternative.** It has channels, threads, DMs, calls with screen share, and voice notes that turn into written transcripts. You run it on your own Cloudflare account, where a team of about 50 people fits the free plan, or on your own Linux server with Docker. The code is on [GitHub](https://github.com/yakyard/yakyard) under the Apache 2.0 license.

Want to see it first? The [live demo](https://yakyard-demo.qvinta.workers.dev) opens in one click. No signup, and it resets every night.

## What you get

If your team knows Slack, they already know how to use it. The layout is the same on purpose.

- **Public and private channels, threads, DMs and group messages.** Mentions, reactions, edits, pins, file uploads.
- **Voice notes with transcripts.** Tap the mic and talk for up to 15 minutes. A written transcript shows up under the note, and search finds the words.
- **Calls with screen share,** started from any channel or DM.
- **Search** across messages, files and transcripts.
- **Later, reminders and scheduled send.** Save a message for later, get nudged, or write tonight and send at 9 a.m.
- **Guests** for clients and freelancers, limited to the channels you pick.
- **Locked conversations.** Lock a DM or private channel and only the people in it can read it. End-to-end encrypted, optional, and still a preview ([how it works](E2EE.md)).
- **An app on every device.** Install it from the browser on iPhone, Android, Mac and Windows, with push notifications. There's no App Store app.
- **Light, dark and Yaky themes.**

The full list, with screenshots, is in the [guide](GUIDE.md).

## What it costs

The software costs nothing. Running it costs what your host charges:

| Where it runs | Team size | What you pay |
|---|---|---|
| Your Cloudflare account, free plan | up to about 50 people | $0 |
| Your Cloudflare account, Workers Paid | more than about 50 | $5 a month for the whole account, not per person |
| Your own server with Docker | whatever your server handles | your server, plus a Cloudflare token if you want transcripts |

For comparison, Slack Pro is $7.25 per person a month paid yearly. For 25 people that's $2,175 a year ([sources](sources.md#slack)). The free plan math is in the [technical notes](TECHNICAL.md).

## Why open source matters here

Your team chat holds years of decisions. With Yakyard:

- **You can read every line of code.** There's no analytics and nothing reports back to us.
- **You keep it if we stop.** It runs on your account. If the project ended tomorrow, your copy keeps working, and anyone can carry the code on.
- **The license lets you do what you need.** Apache 2.0 means you can use it at work, change it, host it for clients or sell it, free. Keep the copyright, license and NOTICE files, and that's it. Versions 1.0.0 and 2.0.0 were under a different license, PolyForm Shield.
- **Your history stays.** No 90-day window, no deleting after a year. Messages stay until you delete them, and one command backs everything up to a file you keep.

## Bringing your Slack history

Each person copies their own Slack DMs, group messages and private channels, with files and reactions, using a button in Yakyard. Public channel history stays in Slack. Details are in the [FAQ](FAQ.md#can-we-bring-our-slack-history).

## Where it falls short

Read this before you move the team.

- **It's a new project.** It went open source in November 2026, and fewer teams run it than Mattermost, Rocket.Chat, Zulip or Element.
- **No paid support.** Help comes from the docs and GitHub issues.
- **No integrations directory.** Slack has thousands of apps. Yakyard doesn't.
- **No certifications.** No SOC 2, ISO 27001 or HIPAA.
- **Locked conversations are a preview.** An earlier version of the encryption library underneath (vodozemac) was audited in 2022. Yakyard's own code around it hasn't had an outside audit yet.

The full list is on [pros and cons](PROS-AND-CONS.md).

## Other open source Slack alternatives

Each suits a different kind of team:

- **Mattermost** and **Rocket.Chat** suit larger or security-heavy companies that run their own servers ([Yakyard vs Mattermost](https://yakyard.pages.dev/vs/mattermost/), [vs Rocket.Chat](https://yakyard.pages.dev/vs/rocket-chat/)).
- **Zulip** organizes chat by topic and has native apps ([vs Zulip](https://yakyard.pages.dev/vs/zulip/)).
- **Element** encrypts everything and connects organizations through Matrix ([vs Element](https://yakyard.pages.dev/vs/element/)).
- **Campfire** from 37signals is simple, room-based chat on a server you provide ([vs Campfire](https://yakyard.pages.dev/vs/campfire/)).
- **Ember** and **EdgeChat** also run on your own Cloudflare account. Ember adds AI agents and bigger group calls. EdgeChat bridges to Telegram ([vs Ember](https://yakyard.pages.dev/vs/ember/), [vs EdgeChat](https://yakyard.pages.dev/vs/edgechat/)).
- **Chatto** is a newer self-hosted chat that runs as a single binary ([vs Chatto](https://yakyard.pages.dev/vs/chatto/)).

Yakyard runs on Cloudflare or on your own server, with voice note transcripts, Slack history import and locked conversations built in. Side by side, with prices: [compare](COMPARE.md).

## Try it

1. Open the [live demo](https://yakyard-demo.qvinta.workers.dev) and click around for two minutes.
2. [Set it up on your Cloudflare account](SETUP.md). About 30 minutes, no coding.
3. Or [run it on your own server](DOCKER.md) with Docker.
