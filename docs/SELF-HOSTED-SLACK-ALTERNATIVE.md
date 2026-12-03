<!-- nav -->
<p><a href="../README.md"><img src="brand/yakyard-app-icon.svg" width="20" height="20" alt="" align="top">&nbsp; <b>Yakyard</b></a> &nbsp;/&nbsp; <a href="OPEN-SOURCE-SLACK-ALTERNATIVE.md">Open source</a> · <a href="SETUP.md">Cloudflare setup</a> · <a href="DOCKER.md">Docker</a> · <a href="COMPARE.md">Compare</a> · <a href="FAQ.md">FAQ</a></p>
<!-- /nav -->

# Self-hosted Slack alternative

**Yakyard is a self-hosted Slack alternative you can run two ways:** on your own Cloudflare account with no server to look after, or on your own Linux server with Docker. Either way the chat, the files and the history live on your account, not ours. It's free and open source under Apache 2.0, with channels, threads, DMs, calls, and voice notes with transcripts.

## Pick where it runs

| | Your Cloudflare account | Your own server with Docker |
|---|---|---|
| Setup time | about 30 minutes, no coding ([guide](SETUP.md)) | about 15 minutes if you know Docker ([guide](DOCKER.md)) |
| What you need | a free Cloudflare account and a payment card for file storage (nothing is charged under 10 GB) | a Linux server with Docker, a domain, ports 80 and 443 |
| Cost | $0 for about 50 people, then $5 a month for the whole account | your server; Yakyard itself uses about 300 MB of memory |
| Servers to maintain | none | one: system updates, firewall, disk and Docker are yours |
| Scaling | Cloudflare runs and scales it for you | one server, no automatic scaling or failover |
| Voice note transcripts | included, on Cloudflare Workers AI | need a Cloudflare API token |
| Updates and backups | can run by themselves from a GitHub workflow | one command each, or a nightly cron line |
| Who can read messages | people in your workspace, and anyone with access to your Cloudflare account | people in your workspace, and anyone who can get into the server or its backups |

Locked conversations stay end-to-end encrypted on both: only the people in them can read them.

If you want no server and no bill, pick Cloudflare. If you already run a homelab or a VPS and want everything on your own box, pick Docker.

## Self-hosting without a server

"Self-hosted" usually means renting a box, installing a database and keeping both patched. Yakyard's main version skips that. It's built for Cloudflare Workers, Durable Objects, D1 and R2, so it runs on your own Cloudflare account like a website does, with nothing to patch.

Click **Deploy to Cloudflare** in the [README](https://github.com/yakyard/yakyard#readme), follow the [setup guide](SETUP.md), and invite your team. It fits Cloudflare's free plan for a team of about 50 people ([the math](TECHNICAL.md)).

## Self-hosting on your own server

For teams that want it all on their own hardware, Yakyard ships as a Docker image with Caddy for HTTPS:

```bash
git clone https://github.com/yakyard/yakyard.git
cd yakyard
cp .env.example .env    # set DOMAIN and SETUP_TOKEN
docker compose up -d
```

Then open `/setup` on your domain and create the owner account. A 1 GB server is enough for a small team. Backups are `sh docker/backup.sh`, and updates are four commands. Everything else, from restore to Google sign-in, is in the [Docker guide](DOCKER.md). For a walk-through with the trade-offs, read [Self-hosted team chat with Docker in 15 minutes](https://yakyard.pages.dev/blog/self-hosted-team-chat-docker/).

## What self-hosting gets you

History stays until you delete it, with no 90-day window. Adding people doesn't raise the price, because there's no per-seat bill. One command saves messages, files and voice notes to a backup file you keep. There's no analytics, and the code is open to check. If the project ever stopped, your copy would keep running.

## What it doesn't do

- No paid support, and no SOC 2, ISO 27001 or HIPAA certification.
- No integrations directory like Slack's.
- No App Store or Play Store app. It installs from the browser on phones and desktops, with push notifications.
- Public Slack channel history doesn't come over. Each person can bring their own DMs, group messages and private channels.
- The Docker version is newer than the Cloudflare one, and fewer teams run it.

## Other self-hosted options

Mattermost, Rocket.Chat, Zulip, Campfire, Element and Chatto run on a server you provide, and several have years of self-hosting behind them. Ember and EdgeChat run on Cloudflare only. Yakyard runs both ways. How they all compare, with prices: [compare](COMPARE.md).

## Start

1. Try the [live demo](https://yakyard-demo.qvinta.workers.dev). One click, no signup.
2. Pick [Cloudflare](SETUP.md) or [Docker](DOCKER.md).
3. Invite your team.
