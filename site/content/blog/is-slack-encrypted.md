---
title: "Is Slack encrypted? Yes, but your DMs can still be exported"
seo: "Is Slack encrypted? Who can read your DMs, and how"
description: "Slack encrypts messages in transit and at rest, but your company can apply to export DMs. What end-to-end encryption in team chat covers, and what it doesn't."
lede: What Slack's encryption protects you from, who can still read a DM, and what changes when a chat is encrypted end to end.
date: 2026-12-17
target: is slack encrypted
---

Slack is encrypted in transit and at rest, but it isn't end-to-end encrypted in the usual sense, where only the people in a conversation can read it. Your company can apply to export private channels and direct messages, and an export like that needs messages someone else can open.

Below is who can read what, how other team chat apps compare, and what end-to-end encryption still leaves visible. We checked each vendor's own pages in December 2026.

## What Slack encrypts

Slack says that [by default it "encrypts data at rest and data in transit"](https://slack.com/resources/why-use-slack/slack-enterprise-key-management). In plain words:

- In transit: someone on the same wifi can't read your messages on their way to Slack.
- At rest: someone who steals a disk from the data center gets scrambled data.

Both protect you from outsiders. Neither stops Slack's own systems from opening the messages, which is how exports can work.

Large companies can add Enterprise Key Management, an add-on for Enterprise Grid. Messages and files are then encrypted with the company's own keys, kept in Amazon's key service, and the company can cut off access. That gives control to the company. It doesn't hide a DM from the company.

### Why some Slack pages say "end-to-end encryption"

Two posts on Slack's blog list it: [a comparison with WhatsApp](https://slack.com/blog/compare/slack-vs-whatsapp) and [a post about AI](https://slack.com/blog/transformation/trusted-ai-in-the-workplace). Neither explains what it covers or who holds the keys. Slack's help pages describe exports of direct messages, so we go by those. If this matters for a contract, ask Slack in writing.

## Can Slack admins read your DMs?

Not just by being an admin. A workspace or organization owner can apply to Slack to export private channels and DMs, and can read them in the export if Slack approves it. Slack's [guide to export tools](https://slack.com/help/articles/204897248-Guide-to-Slack-import-and-export-tools) sets it out by plan:

| Plan | Exporting private channels and DMs |
|---|---|
| Free and Pro | Not in the normal export. The owner applies to Slack and must show legal process, members' consent, or a right under the law |
| Business+ | The owner applies for a self-serve export tool, for use as the law permits |
| Enterprise | The organization's owner applies, for use as the law permits. Exports can cover every channel and DM, or everything one person is part of. Slack's Discovery API is another route |

Public channels need no application. Owners and admins can export those on any plan.

A company may have good reasons, such as a legal case or an investigation. Still, treat a work DM like work email: private from most colleagues, but not from the company.

## What end-to-end encryption changes

With end-to-end encryption, your device scrambles the message before it leaves, and only the devices of the people in the conversation can unscramble it. The server passes along something it can't read. So can an admin export it? They can export the scrambled version, which is no use without the keys.

Here's what that covers, and what it doesn't:

| Covered | Still visible or at risk |
|---|---|
| What you wrote | Who talks to whom, and when |
| Files and voice notes, if the app includes them | Roughly how big each message and file is |
| A stolen copy of the database | A stolen, unlocked phone |
| A curious admin | Someone in the chat taking a screenshot |

You also give things up. The server can't search what it can't read, so search gets weaker. Lose your keys and the messages can be lost for good.

## Which team chat apps have it

Here's what each vendor says is covered:

| App | End-to-end encryption |
|---|---|
| Microsoft Teams | One-to-one calls, if an admin allows it and both people turn it on. Meetings with Teams Premium, if the organizer requires it. [Not chat messages or shared files](https://learn.microsoft.com/en-us/microsoftteams/teams-encryption) |
| Mattermost | Its [encryption page](https://docs.mattermost.com/deployment-guide/encryption-options) covers transit and disk encryption, and doesn't mention end-to-end |
| Zulip | [Mobile push notifications](https://zulip.com/help/mobile-notifications), so Apple and Google can't read them, with an up-to-date server and app. The page doesn't cover messages themselves |
| Rocket.Chat | [DMs and private channels](https://docs.rocket.chat/guides/user-guides/end-to-end-encryption), once an admin turns it on. Not public channels |
| Element | [Any room with encryption on](https://element.io/en/help). In a private room, it [can't be turned off later](https://docs.element.io/latest/element-support/matrix-rooms/getting-started-creating-a-room/) |
| Yakyard | DMs and private channels you choose to lock. A preview |

If every conversation has to be encrypted, pick Element. Encryption is its main job, and [it covers calls too](https://element.io/blog/end-to-end-encryption/). Ours doesn't.

## How it works in Yakyard

Yakyard is the free, open source team chat we make. Normal channels and DMs are not end-to-end encrypted. You run Yakyard on your own Cloudflare account or your own server, so we never hold your messages, but whoever controls that account or server can read them.

For the talks that need more, such as pay, hiring or a client's numbers, you can lock a DM or a private channel. Messages, edits, reactions, files and voice notes are then scrambled on each person's device. Your admin can't read them, and neither can we.

![A locked DM in Yakyard: a Locked tag next to the name, a banner that says only the people here can read it, and a voice note marked No transcript in locked conversations](screens/locked-dm.png)

To lock a conversation:

1. The workspace owner turns it on once, in **Admin**, under **Locked conversations**.
2. Start a new DM or private channel and tick **Lock it**. You can't lock one that already exists, because its old messages are already on the server.
3. Read what changes, tick the box, then type `lock` for a DM or the channel's name.
4. Save your recovery key. It opens your locked conversations on a new device.
5. A second person agrees. For a DM, that's everyone in it. For a channel, an admin or the owner. If you're the only admin, you can approve your own.

The app lists what you give up before you agree. Afterwards, it's one click away in the conversation:

![The What's different here list in Yakyard, with what works and what doesn't work in a locked conversation](guide/locked-whats-different.png)

### The limits, plainly

- Locked conversations are a preview. The encryption library, vodozemac, had an earlier version audited in 2022. Our own code around it hasn't been audited yet. We've applied for an independent audit. Until then, use it for private team talk, not for secrets that could put someone in danger.
- The server still sees who is in a locked conversation, who writes and when, who was mentioned, that someone reacted, and roughly how big messages and files are.
- Search covers only the messages already on your device. There are no voice transcripts, link previews or scheduled messages, and phone notifications don't show what a message says.
- You can't unlock a conversation later. To stop, start a new normal one.
- Calls work, but they aren't part of the lock.
- Lose every device and your recovery key, and those messages are gone. Nobody can get them back.
- Yakyard runs in the browser, so the server also delivers the code that does the encrypting. A dishonest operator could change that code. We publish hashes so you can check it, but a check isn't a guarantee.

Full details are on the [locked conversations page](/docs/locked).

## Do you need it?

Most team chat doesn't. Lunch plans and release notes are more useful when everyone can search them.

Ask who you want to keep out. To keep out strangers on the network, encryption in transit is enough, and Slack has it. To keep out the chat company, run your own chat on a server you control. To keep out your own admin or whoever runs the server, you need end-to-end encryption, at least for those few conversations.

Running your own is less work than it sounds. The [Docker guide](/blog/self-hosted-team-chat-docker/) covers your own server, and the [setup guide](/docs/setup) covers Cloudflare. If you're leaving Slack, [save your history first](/blog/slack-90-day-history-limit/).

## Try Yakyard before you decide

Open the [live demo](https://yakyard-demo.qvinta.workers.dev) and use it as a teammate would. One click, no signup, and it resets every night. Locked conversations are off in the demo, so to try those you need your own install.
