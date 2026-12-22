# Room 0 Bot

A small, standalone Discord bot for the **Room 0** server (guild id `1549936820513538130`).
It audits the server, sets it up as a community hangout, posts friendly starter messages, and lets members pick their own roles with buttons.

Built with [discord.js](https://discord.js.org/) v14. No database. No privileged intents.

## What setup does

Setup is safe to run again. It never deletes or renames channels or roles.

- **Reuses** existing categories, channels and roles when the name (or an alias, like `rules` for `start-here`) already exists.
- **Moves** existing channels into the right category instead of making a copy.
- **Skips** duplicate names it finds and lists them so you can check by hand.
- **Posts** the rules and role picker in `#start-here` once (it does not post it twice).

### Plan

| Category | Channels |
| --- | --- |
| START HERE | `#start-here` (rules + role picker), `#announcements` |
| INTRODUCTIONS | `#introductions` |
| HANGOUT | `#general`, `#media`, `#off-topic`, `#suggestions`, `#showcase` |
| VOICE | Hangout Lounge, Gaming, Music Listening, Create-a-Room |

That is 4 categories and 12 channels (8 text, 4 voice).

### Self-assign roles

- Ping roles: **Game Nights**, **Music**, **Late Night**
- Color roles: **Rose**, **Sky**, **Mint**, **Sunny** (pick one name color at a time)

Members click the buttons in `#start-here` to add or remove a role. The bot must be online (`npm run start`) to answer the clicks.

## Files

| File | Purpose |
| --- | --- |
| `src/config.js` | Guild id, categories, channels, roles, rules, starter posts |
| `src/audit.js` | Read-only server audit |
| `src/setup.js` | Creates and moves things, posts the rules message |
| `src/post.js` | Posts starter messages |
| `src/index.js` | Stays online and handles the role buttons |
| `src/plan.js` | Prints the plan offline (no token needed) |
| `src/lib.js` | Shared helpers |

## Setup steps

### 1. Install Node.js 22.9 or newer

Check with `node -v`. Then install the one package:

```bash
npm install
```

### 2. Make the Room 0 bot in the Discord Developer Portal

1. Open <https://discord.com/developers/applications> and sign in.
2. Click **New Application**. Name it `Room 0 Bot` and click **Create**.
3. Open the **Bot** page. Click **Reset Token** and copy the token. It is shown once.
4. Leave all three **Privileged Gateway Intents** off. The bot does not need them.
5. Open **General Information** and copy the **Application ID**. You need it for the invite link.

### 3. Put the token in the right place

Pick the place you run the bot from:

- **On your computer:** copy `.env.example` to `.env`, then set

  ```
  DISCORD_BOT_TOKEN=your-token-here
  ```

- **In Freebuff:** open **Settings → Project settings → Secrets**, add a secret named `DISCORD_BOT_TOKEN`, and paste the token as the value.
- **On a host (Railway, Render, a VPS):** add an environment variable named `DISCORD_BOT_TOKEN`.

Never commit `.env`, paste the token in chat, or share it. If it leaks, click **Reset Token** in the portal.

### 4. Invite the bot to Room 0

Replace `YOUR_CLIENT_ID` with your Application ID, then open the link:

```
https://discord.com/oauth2/authorize?client_id=YOUR_CLIENT_ID&permissions=268520464&scope=bot
```

This asks for: View Channels, Manage Channels, Manage Roles, Send Messages, Read Message History, Embed Links.

After you add the bot, open **Server Settings → Roles**. The bot role (`Room 0 Bot`) must sit **above** the roles it hands out. New roles are created at the bottom, so this is normally fine.

### 5. Run the bot

```bash
npm run audit    # 1. read-only: what the server has and what is missing
npm run setup    # 2. create/move things, create roles, post rules in #start-here
npm run start    # 3. keep online so the role buttons work (Ctrl+C to stop)
```

Optional starter messages (safe to re-run, skips messages that are already there):

```bash
npm run post -- intro showcase suggestions media off-topic
npm run post -- all
npm run post -- rules --force   # post the rules message again
```

To check the plan or that everything loads without a token:

```bash
npm run plan
npm run check
```

## Commands

| Command | What it does |
| --- | --- |
| `npm run audit` | Lists categories, channels, roles, key settings, and what is missing. Changes nothing. |
| `npm run setup` | Creates missing categories, channels and roles. Moves matching existing channels. Posts the rules and role picker. |
| `npm run start` | Keeps the bot online for the role buttons. |
| `npm run post -- <key> [--force]` | Posts starter messages. Keys: `rules`, `intro`, `showcase`, `suggestions`, `media`, `off-topic`, `all`. |
| `npm run plan` | Prints the offline plan and invite URL. |
| `npm run check` | Syntax check and offline plan. |

## If a permission is missing

`npm run audit` and `npm run setup` print the exact missing permission: **Manage Channels**, **Manage Roles**, **Send Messages**, or **View Channels**.

- Missing **Manage Channels**: setup cannot create or move channels. It still creates roles and posts the rules if it can.
- Missing **Manage Roles**: setup cannot create the self-assign roles. It still creates channels and posts the rules.
- Missing **Send Messages**: setup cannot post the rules message. It still creates channels and roles.
- Missing **Read Message History**: setup cannot check for an old rules message, so it may post it again.
- Missing **Embed Links**: the rules are posted as plain text instead of an embed.

To fix a permission, open the invite link again, or edit the bot role in **Server Settings → Roles**.

## Do these by hand

1. **Community feature (optional):** Server Settings → **Enable Community**. Then set the rules channel to `#start-here` and the updates channel to `#announcements`.
2. **Welcome screen:** after Community is on, set a welcome screen with `#start-here`, `#introductions` and `#general`.
3. **Rename or make rooms (optional):** rename voice channels or add a private "closet" room whenever you like. Setup does not touch channels outside its plan.
4. **Keep the bot online for role buttons:** run `npm run start` on a host, or only when members need to pick roles.
