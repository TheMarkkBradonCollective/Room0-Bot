# Room 0 Bot

A small, standalone Discord bot for the **Room 0** server (guild id `1549936820513538130`).
It audits the server, decorates channel names, sets the hangout up, posts friendly messages, runs the role menus, and makes temporary voice rooms (join-to-create).

Built with [discord.js](https://discord.js.org/) v14. No database. No privileged intents.

## What the bot does

- **Audit** (`npm run audit`): read-only report of categories, channels, roles, key settings and what is missing.
- **Decorate** (`npm run decorate`): renames channels in the Friendr style (`✿・name` for text, `🔊・NAME` for voice rooms that already have the speaker emoji). Safe to run again. Never touches `#read-this-first` or `announcements`.
- **Setup** (`npm run setup`): reuses what exists and adds only what is missing. Never deletes or renames channels or roles. Moves matching channels into the right category if needed.
- **Post** (`npm run post -- <key>`): starter messages. Skips messages that are already there.
- **Start** (`npm run start`): keeps the bot online for the role buttons, the game role menus and join-to-create rooms.

### Live layout

| Category | Channels |
| --- | --- |
| `🚪 ROOM 0` | `you-found-it`, `read-this-first` (rules + ping/color role buttons, read-only), `✿・room-0`, `✿・whatever`, `✿・random`, `✿・say-something` |
| `🕳️ THE HALLWAY` | `room-1`, `room-2`, `wrong-room`, `the-door` |
| `📼 THE ARCHIVE` | `✿・memes`, `✿・pictures`, `✿・music`, `✿・videos`, `things-i-found`, `internet-trash` |
| `👥 PEOPLE` | `✿・introductions`, `who-are-you`, `roll-call`, `new-faces` |
| `🎮 PLAYROOM` | `✿・gaming`, `✿・clips`, `✿・looking-for-players`, `✿・game-night` |
| `🔊 THE LATE SHIFT` | `✿・create-a-room` (join-to-create hub, top), `🔊・ROOM 0`, `🔊・LATE NIGHT`, `🔊・2 AM`, `🔊・AFTER HOURS`, `🔊・THE QUIET ROOM`, `🔊・BACKGROUND NOISE`, `🔊・THE VOID`, `🔊・HANGOUT LOUNGE`, `🔊・GAMING`, `🔊・MUSIC LISTENING` |
| `🔒 THE BACKROOM` | `nothing-is-here`, `you-werent-supposed-to-see-this`, `404`, `do-not-open`, `someone-was-here` |
| `TMBC-Works` | `about`, `our-apps` |
| `📌 THE NOTICEBOARD` | `announcements` (read-only), `✿・suggestions`, `✿・showcase`, `✿・pick-your-roles` |
| `🛠️ THE WORKBENCH` | `✿・dev-log`, `✿・help` |

### Roles

- **Ping roles** (buttons in `#read-this-first`): 🎮 GAME NIGHTS, 🎵 MUSIC, 🌙 LATE NIGHT
- **Color roles** (buttons in `#read-this-first`, one at a time): 🌹 ROSE, ☁️ SKY, 🌿 MINT, ☀️ SUNNY
- **Game roles** (five select menus in `#✿・pick-your-roles`, pick as many as you like per group):
  - Shooter: 🔫 VALORANT, 🪂 FORTNITE, 🎖️ CALL OF DUTY, 🏹 APEX LEGENDS, 💣 CS2, 🔥 OVERWATCH 2, 🦸 MARVEL RIVALS
  - Sandbox: ⛏️ MINECRAFT, 🧱 ROBLOX, 🚗 GTA V / FIVEM
  - Racing: ⚽ ROCKET LEAGUE
  - Horror: 🔪 DEAD BY DAYLIGHT
  - Other: ⚔️ LEAGUE OF LEGENDS, 🧗 PEAK, 👽 AMONG US, 🎬 CREATOR / STREAMER

### Join-to-create

Join `✿・create-a-room`. The bot makes a room named `✿・<your name>'s room`, moves you in, and deletes the room when it is empty. If you already have a room, joining the hub moves you back into it. Empty temporary rooms are also cleaned up when the bot starts. This needs `npm run start` running.

### Starter posts

`npm run post -- all` posts: rules + role buttons (`#read-this-first`), game role menu (`#✿・pick-your-roles`), intro (`#✿・introductions`), showcase (`#✿・showcase`), suggestions (`#✿・suggestions`), media (`#✿・clips`), off-topic (`#✿・random`), dev-log (`#✿・dev-log`), help (`#✿・help`).

## Files

| File | Purpose |
| --- | --- |
| `src/config.js` | Guild id, categories, channels, roles, role groups, rules, starter posts, rename list |
| `src/audit.js` | Read-only server audit |
| `src/decorate.js` | Friendr-style channel decoration and hub position |
| `src/setup.js` | Creates and moves things, posts the rules and role menus |
| `src/post.js` | Posts starter messages |
| `src/index.js` | Stays online: role buttons, game select menus, join-to-create |
| `src/plan.js` | Prints the plan offline (no token needed) |
| `src/lib.js` | Shared helpers |

## Setup steps

### 1. Install Node.js 22.9 or newer

```bash
node -v
npm install
```

### 2. Make the Room 0 bot in the Discord Developer Portal

1. Open <https://discord.com/developers/applications> and sign in.
2. Click **New Application**. Name it `Room 0 Bot` and click **Create**.
3. Open **Bot**. Click **Reset Token** and copy the token.
4. Leave all three **Privileged Gateway Intents** off. The bot does not need them.
5. Copy the **Application ID** from **General Information**.

### 3. Put the token in the right place

- **On your computer:** copy `.env.example` to `.env` and set `DISCORD_BOT_TOKEN=...`
- **In Freebuff:** **Settings → Project settings → Secrets**, add `DISCORD_BOT_TOKEN`.
- **On a host:** add an environment variable `DISCORD_BOT_TOKEN`.

Never commit `.env`, paste the token in chat, or share it. If it leaks, click **Reset Token**.

### 4. Invite the bot to Room 0

Replace `YOUR_CLIENT_ID` with your Application ID:

```
https://discord.com/oauth2/authorize?client_id=YOUR_CLIENT_ID&permissions=268520464&scope=bot
```

Permissions: View Channels, Manage Channels, Manage Roles, Send Messages, Read Message History, Embed Links. For join-to-create the bot also needs Connect and Move Members (the `Room 0` bot role has Administrator, so this is covered).

Keep the bot role **above** the self-assign roles in **Server Settings → Roles**.

### 5. Run

```bash
npm run audit      # read-only report
npm run decorate   # Friendr-style channel names (safe to re-run)
npm run setup      # add missing channels and roles, post the menus
npm run post -- all
npm run start      # keep online for role buttons, menus and temp rooms
```

## Commands

| Command | What it does |
| --- | --- |
| `npm run audit` | Lists categories, channels, roles, key settings, and what is missing. Changes nothing. |
| `npm run decorate` | Applies the Friendr-style prefix and separator. Skips names already done. Never renames `#read-this-first` or `announcements`. |
| `npm run setup` | Creates missing categories, channels and roles. Posts the rules buttons and the game role menu. |
| `npm run post -- <key> [--force]` | Keys: `rules`, `roles`, `intro`, `showcase`, `suggestions`, `media`, `off-topic`, `dev-log`, `help`, `all`. |
| `npm run start` | Keeps the bot online for role buttons, game menus and join-to-create rooms. |
| `npm run plan` | Prints the offline plan. |
| `npm run check` | Syntax check and offline plan. |

## If a permission is missing

`npm run audit` and `npm run setup` print the exact missing permission: **Manage Channels**, **Manage Roles**, **Send Messages**, or **View Channels**.

- Missing **Manage Channels**: setup cannot create or move channels, and join-to-create cannot make rooms.
- Missing **Manage Roles**: setup cannot create the roles, and menus cannot assign them.
- Missing **Send Messages**: setup cannot post the menus.
- Missing **Read Message History**: setup cannot check for an old post, so it may post again.
- Missing **Embed Links**: menus are posted as plain text instead of an embed.

## Do these by hand

1. **Community feature (optional):** Server Settings → **Enable Community**. Then set the rules channel to `#read-this-first` and the updates channel to `announcements`.
2. **Welcome screen:** after Community is on, set a welcome screen with `#read-this-first`, `✿・introductions` and `✿・room-0`.
3. **Keep the bot online for role buttons, game menus and temp rooms:** run `npm run start` on a host that stays on. The bot shows offline in Discord when it is not running.
