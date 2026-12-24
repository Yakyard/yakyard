---
title: "Slack migration: how to move your channels and DMs"
seo: "Slack migration: moving your channels and DMs"
description: "What a Slack export holds on each plan, what Teams, Mattermost, Zulip and Yakyard can import, why DMs are the hard part, and a plan for moving day."
lede: What Slack lets you take, what each new chat app can bring in, and a plan for moving day.
date: 2026-12-24
target: slack migration
---

A Slack migration has two halves: your public channels, which any Slack plan can export, and your DMs and private channels, which most plans can't. Plan for the second half first, because it decides which tools you can use and how much history you keep.

Below is what Slack hands over on each plan, what Microsoft Teams, Mattermost, Zulip, Rocket.Chat and Yakyard can bring in, and a step-by-step plan for the move. We read each vendor's own pages in December 2026.

## What Slack lets you export

Slack's [export page](https://slack.com/help/articles/201658943-Export-your-workspace-data) splits it by plan:

| Plan | What the export holds |
|---|---|
| Free | Public channels, with links to files from the last 90 days only |
| Pro | Public channels |
| Business+ | Public channels. Private channels and DMs if the owner applies and the primary owner approves |
| Enterprise | Public channels. Private channels and DMs, by conversation type, by member or for the whole workspace, if the owner applies |

On every plan the export is a ZIP of JSON files with links to files, not the files themselves. Owners and admins run it from **Admin**, **Workspace settings**, **Security**, **Import & export data**, then the **Export** tab.

Free and Pro owners can still ask Slack for private channels and DMs "under limited circumstances," says Slack's [guide to export tools](https://slack.com/help/articles/204897248-Guide-to-Slack-import-and-export-tools). Don't build a move around that.

On the free plan there's a second clock. Messages older than a year are deleted for good, and the export doesn't include them. Our post on [Slack's 90-day limit](/blog/slack-90-day-history-limit/) has the details.

## What each new app can bring in

Most import tools read that Slack export. So whatever the export leaves out, the import leaves out too. The full export, with private channels and DMs, needs Business+ or Enterprise, and an owner has to apply for it.

| App | What comes over, and how |
|---|---|
| Microsoft Teams | Public channels, and private ones if your export has them. [No DMs or group chats](https://learn.microsoft.com/en-us/MicrosoftTeams/slack-to-teams-migration-tool). Needs the Slack export, Azure storage and Microsoft 365 admin roles |
| Mattermost | Public channels. Private channels and DMs from the full export. Needs the Slack export and [two command-line tools](https://docs.mattermost.com/administration-guide/onboard/migrate-from-slack), on Linux or macOS |
| Zulip | Public channels. Private channels and DMs from the full export. Needs the Slack export and [a small Slack app](https://zulip.com/help/import-from-slack), into a new organization only |
| Rocket.Chat | Channels and messages from the Slack export, split into files under 15 MB. Its [Slack import page](https://docs.rocket.chat/docs/import-from-slack) doesn't say whether DMs come too |
| Yakyard | Each person's DMs and private channels, on any Slack plan. No public channels. Each person connects their own Slack account |

Some things don't come over anywhere. Integrations and workflows get rebuilt. Passwords never leave Slack, so everyone sets a new one. Teams skips Slack Connect channels shared with other companies, and Mattermost doesn't bring them over as shared channels.

The others do some of this better than we do. Mattermost and Zulip bring user profiles and public channels in one go, and Zulip brings your custom emoji too. If you're on Business+ and your primary owner approves the full export, either one can move everything at once.

## How the Yakyard import works

Yakyard is the free, open source team chat we make. You run it on your own Cloudflare account or your own server with Docker.

We took a different route for the import because the full export needs a paid plan and an approval. Each person connects their own Slack account, read-only, and Yakyard copies what that person can see: their DMs, group messages and private channels, with threads, files and reactions. So it works on Slack's free and Pro plans too.

People are matched by Slack account and email. If two people import the same DM, it becomes one conversation. If someone hasn't joined Yakyard yet, their messages wait under a hidden placeholder and move to their account when they connect. Running the copy again never makes duplicates. When it's done, Yakyard gives back its access to Slack.

![Yakyard's Import from Slack page after a finished import: 355 messages copied from 2 conversations, with a See my messages button and a Copy again to catch new messages button](screens/slack-import.png)

The limits, plainly:

- Public channel history doesn't come over. Keep the Slack export as your archive for those.
- It copies only what Slack still shows. On the free plan that means the last 90 days. Anything Slack already deleted is gone.
- Guests can't import.
- Yakyard is a new project, and there's no paid support. Help comes from the docs and GitHub issues.

## A plan for moving day

These steps fit any app. Where Yakyard differs, it says so.

### 1. Export what you can, today

Run the Slack export now, even if you move next month. On the free plan, each day you wait deletes another day of history. Keep the ZIP somewhere safe. It's your only copy of the public channels that you control.

### 2. Make a short list

Write down the channels people actually use, the integrations you rely on, and anyone outside your company in shared channels. Channels nobody has posted in for months can stay in the archive.

### 3. Set up the new app

For Yakyard, the [setup guide](/docs/setup) takes about 30 minutes on Cloudflare and needs no coding. The [Docker guide](/blog/self-hosted-team-chat-docker/) covers your own server. Then create the small Slack app the import needs, once, as the owner. The scopes are in the [technical notes](/docs/technical#optional-features), row "Slack import".

### 4. Create the channels you listed

Make the public channels by hand, with the same names, so people find their way. Yakyard's import creates the private channels itself.

### 5. Invite everyone, then import

In Yakyard, click your workspace name, then **Invite people**, and send each person their link. Once they're in, each person opens **Import from Slack** and connects their account. The copy runs in the background, about a thousand messages a minute, slower when Slack asks it to wait.

### 6. Run both for a week

Keep Slack open while people settle in. Post new things only in the new app. At the end of the week, everyone clicks **Copy again to catch new messages** to pick up anything said in Slack since.

![A thread in Yakyard: a homepage design posted in the launch channel, with reactions and three replies in the thread panel](screens/thread-panel.png)

### 7. Switch Slack off

Run one last export and tell people where to go. Remove the Slack app you made for the import. On Yakyard, set up [backups](/docs/setup#backups) the same day. You run it now, so nobody else has a copy.

## Which way should you go?

If you're on Business+ or Enterprise and you can get the full export, Mattermost and Zulip can bring everything in one move. If your company already lives in Microsoft 365, Teams makes sense, but plan for DMs staying behind.

If you're on Slack's free or Pro plan, the full export isn't open to you, so every export-based tool loses your DMs and private channels. Yakyard's per-person import is built for that case. Keep the Slack export for the public channels. Our [comparison page](/compare) sets Yakyard next to Slack and the others, including where they beat it.

## Try it before you move

Open the [live demo](https://yakyard-demo.qvinta.workers.dev) and use it for ten minutes the way your team would. One click, no signup, and it resets every night. The Slack import is off in the demo, so to try it you need [your own install](/docs/setup).
