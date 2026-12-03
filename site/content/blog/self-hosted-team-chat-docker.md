---
title: Self-hosted team chat with Docker in 15 minutes
seo: "Self-hosted team chat with Docker: a 15-minute setup"
description: "How to run your own Slack-style team chat on a Linux server with Docker: what you need, the five steps, backups, updates, and what you take on."
lede: What you need, the five steps, and the work that comes with running chat on your own box.
date: 2026-12-03
target: self hosted chat docker
---

To run team chat on your own server with Docker, you need a Linux server with Docker Compose, a domain that points at it, and ports 80 and 443 open. With Yakyard, setup is two lines in a settings file and one `docker compose up -d`, and your team can sign in about 15 minutes later if you have started a Compose app before.

This guide walks through those steps, then covers backups, updates, and the work that comes with running chat on your own box.

## What you need

- A Linux server with Docker and Docker Compose v2. Run `docker compose version` to check. 1 GB of memory is enough for a small team. Yakyard itself uses about 300 MB.
- A domain or subdomain, like `chat.example.com`, with its DNS pointing at the server.
- Ports 80 and 443 open. Caddy, the web server in front, needs both to get your HTTPS certificate by itself.

HTTPS isn't optional. Installing the app on phones and push notifications only work over HTTPS.

Just want to look around first on your own computer? Set the domain to `localhost`. Caddy makes its own certificate, and your browser warns you once.

## The setup, step by step

The full version is in the [Docker guide](/docs/docker). Here's the short path.

### 1. Get the files

```bash
git clone https://github.com/yakyard/yakyard.git
cd yakyard
cp .env.example .env
```

### 2. Fill in two lines

Open `.env` and set your address and a setup code:

```bash
DOMAIN=chat.example.com
SETUP_TOKEN=paste-a-long-random-code-here
```

Make the code with `openssl rand -hex 24`. It needs at least 24 characters. You type it once, to create the owner account. `WORKSPACE_NAME` is worth setting too, since it shows on the sign-in page. Every other line is optional.

### 3. Start it

```bash
docker compose up -d
```

This starts two containers: Yakyard and Caddy. The first start downloads the images and gets the certificate. Run `docker compose ps`, and when `yakyard` says `healthy`, it's ready. That takes about a minute.

There's no separate database container to look after. Yakyard runs in workerd, the open source runtime Cloudflare Workers is built on, and keeps its SQLite database, files and background jobs in one Docker volume.

### 4. Create the owner account

Open `https://chat.example.com/setup`, paste the setup code, and create your account.

### 5. Invite your team

Click **Invite people** and send the links. Each person picks a name and a password, and they're in.

![The Join Yakyard page a new teammate sees, with their email shown, a name field, a password field and a Continue button](guide/join.png)

From here it's the same app as everywhere else: channels, threads, DMs, calls, voice notes and search. The [user guide](/docs/guide) covers all of it.

## Backups and updates

When chat lives on your server, keeping it safe is your job. Yakyard keeps that to one command each.

To back up messages, files, voice notes and settings:

```bash
sh docker/backup.sh
```

It stops Yakyard for a few seconds so the database is copied whole, then saves a `.tar.gz` file in the `backups` folder. Copy that file somewhere off the server. Keep a copy of `.env` too, since it holds your keys.

To back up every night at 3:00, add one line with `crontab -e`:

```bash
0 3 * * * cd /home/you/yakyard && sh docker/backup.sh >> backups/backup.log 2>&1
```

Old backups aren't deleted for you, so clear out the folder now and then. Restoring is `sh docker/restore.sh` followed by the backup file, and it refuses a damaged file before it touches anything.

To update, take a backup first, then:

```bash
git pull
docker compose pull
docker compose up -d
```

The database is brought up to date each time the container starts. If you'd rather update only when you choose, pin a version in `.env`, for example `YAKYARD_VERSION=2.2.1`.

## Voice note transcripts need one extra step

Most of Yakyard runs entirely on your server, photo previews included. Transcripts are the exception. They come from Whisper on Cloudflare Workers AI, which only runs at Cloudflare, so your server needs a free Cloudflare account ID and API token to call it. The audio is then sent to Cloudflare to be transcribed.

Without a token, voice notes still record, send and play. Each one just says transcripts are off.

![A Yakyard channel on a Docker server. A teammate's voice note plays, with the line "Transcripts are off on this server. The audio plays as usual." under it](screens/server-voice-off.png)

The Docker guide shows where to find both values in the [voice note transcripts](/docs/docker#voice-note-transcripts) section.

## What you take on when you self-host

Running chat yourself means nobody can change the price or the rules on your messages. It also means a few things land on you:

- It's one server, with no automatic scaling. No copies around the world and no failover. If the server is down, so is your chat. Size it for your team and keep backups off the box.
- You look after the server. Operating system updates, the firewall, disk space and Docker are yours.
- People in your workspace can read your messages, and so can anyone who can get into the server or its backups. Locked conversations stay end-to-end encrypted, but they're a preview: our code around the audited library hasn't been audited yet.
- Docker is the newer way to run Yakyard. The image runs workerd through Wrangler's local mode, which Cloudflare built for development. Every change runs the full security suite against this image before release, but fewer teams run it this way than on Cloudflare.
- Yakyard is a new project, and there's no paid support. Help comes from the docs and GitHub issues.

## How other Docker chat setups compare

Yakyard isn't the only team chat you can run with Compose. Each of these is a fair pick:

- Mattermost's [Docker guide](https://docs.mattermost.com/deployment-guide/server/deploy-containers.html) runs a database container and an app container, with NGINX as an optional third. It says Docker deployment is officially supported on Linux only, and the default Compose file sets a 4 GB memory limit.
- Zulip's [Docker Compose guide](https://zulip.readthedocs.io/projects/docker/en/latest/how-to/compose-getting-started.html) boots Zulip with its dependencies, then creates your organization from a link it prints. Zulip sorts every conversation into topics, which suits teams that write a lot.
- Rocket.Chat's [Docker guide](https://docs.rocket.chat/deploy/deploy-rocket.chat/deploy-with-docker-and-docker-compose) runs MongoDB, NATS and Traefik, plus Prometheus, Loki and Grafana for monitoring, from six Compose files.

Those three have been around for years, with far more teams running them. If you'd rather not run a separate database, Yakyard is two containers with everything in one volume. Our [comparison page](/compare) puts them side by side, including the places they beat us.

## Docker or no server at all?

Yakyard also runs on your own Cloudflare account, with no server to patch. Cloudflare's free plan fits a team of up to about 50 people, transcripts are included, and updates and backups can run by themselves. Setup takes about 30 minutes and no coding. The [self-hosted overview](/self-hosted-slack-alternative) compares both ways.

Pick Docker if you already run a homelab or a VPS and want everything on your own box. Pick Cloudflare if you'd rather not look after a server.

## Try it before you set it up

Open the [live demo](https://yakyard-demo.qvinta.workers.dev) and look around as a teammate would. It's one click, no signup, and it resets every night.
