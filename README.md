# Room 0 Bot

A small, standalone Discord bot for the **Room 0** server (guild id `1549936820513538130`).
It audits the server, decorates channel names, sets the hangout up, posts friendly messages, runs the role menus, and makes temporary voice rooms (join-to-create).

Built with [discord.js](https://discord.js.org/) v14. No database.

Privileged intents (both in the Developer Portal, **Bot → Privileged Gateway Intents**):

- **Server Members Intent**: needed for welcome (join) and goodbye (leave) messages. The bot asks for it only when it is ON in the portal, so it still starts when it is off, and prints a warning.
- **Message Content Intent**: needed only for `npm run replace-owner` (reading the owner's plain messages). Other commands work without it.

## What the bot does

- **Audit** (`npm run audit`): read-only report of categories, channels, roles, key settings and what is missing.
- **Decorate** (`npm run decorate`): renames channels in the Friendr style (`✿・name` for text, `🔊・NAME` for voice rooms that already have the speaker emoji). Safe to run again. Never touches `#read-this-first` or `announcements`.
- **Setup** (`npm run setup`): reuses what exists and adds only what is missing. Never deletes or renames channels or roles. Moves matching channels into the right category if needed. Updates the game role menus in place.
- **Post** (`npm run post -- <key>`): starter messages. Skips messages that are already there.
- **Community** (`npm run community`): sets the Community rules channel to `#read-this-first`, the updates channel to `#announcements`, moves `#rules` and `#moderator-only` into `📌 THE NOTICEBOARD` and `🔒 THE BACKROOM`, and turns the welcome screen on. Never deletes.
- **Replace owner messages** (`npm run replace-owner`): posts a bot embed with the owner's own words in the same channel, checks the embed, then deletes his old plain message. Needs the Message Content Intent. Never touches other members.
- **Layout** (`npm run layout`): cleans the bot embeds (one divider line, rules at the top of `#read-this-first`, role picker under it), updates the game role menus, and puts categories and key channels in the order from `CHANNEL_ORDER`.
- **Order** (`npm run order`): applies only the channel order from `CHANNEL_ORDER`. Never renames, creates or deletes.
- **Game picker** (`npm run gamepicker`): creates or reuses the read-only `#🎮・games-you-play` channel in `🎮 PLAYROOM` and posts the game list as embeds with one reaction per game (see below).
- **Profile pickers** (`npm run profilepicker`): creates or reuses the read-only `#✿・pick-your-profile` channel in `👥 PEOPLE`, creates the missing profile roles (reuses existing ones) and posts the reaction pickers for country, colour, gender, pronouns, platform, region and age band (see below).
- **Start** (`npm run start`): keeps the bot online for the role buttons, the game role menus, join-to-create rooms, and welcome/goodbye messages.

### Live layout

Top to bottom (from `npm run order`):

| # | Category | Channels |
| --- | --- | --- |
| 1 | `🚪 ROOM 0` | `read-this-first` (rules embed + role picker with ping/color buttons, read-only), `you-found-it`, `✿・room-0` (welcome channel), `✿・whatever`, `✿・random`, `✿・say-something` |
| 2 | `📌 THE NOTICEBOARD` | `announcements` (read-only, updates channel), `✿・suggestions`, `✿・showcase`, `✿・pick-your-roles`, `rules` (empty duplicate made by Discord; kept at the bottom until the owner decides) |
| 3 | `👥 PEOPLE` | `✿・introductions`, `who-are-you`, `roll-call`, `new-faces`, `✿・pick-your-profile` (profile reaction pickers, read-only) |
| 4 | `🕳️ THE HALLWAY` | `room-1`, `room-2`, `wrong-room`, `the-door` |
| 5 | `📼 THE ARCHIVE` | `✿・memes`, `✿・pictures`, `✿・music`, `✿・videos`, `things-i-found`, `internet-trash` |
| 6 | `🎮 PLAYROOM` | `✿・gaming`, `✿・clips`, `✿・looking-for-players`, `✿・game-night`, `🎮・games-you-play` (game list with reactions, read-only) |
| 7 | `🔊 THE LATE SHIFT` | `✿・create-a-room` (join-to-create hub, top), `🔊・ROOM 0`, `🔊・LATE NIGHT`, `🔊・2 AM`, `🔊・AFTER HOURS`, `🔊・THE QUIET ROOM`, `🔊・BACKGROUND NOISE`, `🔊・THE VOID`, `🔊・HANGOUT LOUNGE`, `🔊・GAMING`, `🔊・MUSIC LISTENING` |
| 8 | `🛠️ THE WORKBENCH` | `✿・dev-log`, `✿・help` |
| 9 | `🔒 THE BACKROOM` | `moderator-only` (private), `nothing-is-here`, `you-werent-supposed-to-see-this`, `404`, `do-not-open`, `someone-was-here` |

### Roles

- **Ping roles** (buttons in `#read-this-first`): 🎮 GAME NIGHTS, 🎵 MUSIC, 🌙 LATE NIGHT
- **Color roles** (buttons in `#read-this-first`, one at a time): 🌹 ROSE, ☁️ SKY, 🌿 MINT, ☀️ SUNNY
- **Game roles** (select menus in `#✿・pick-your-roles`; 58 roles in 9 groups, shown as 2 messages because Discord allows 5 menus per message). Every menu is multi-select: min 0, max = its option count, so you can pick several roles at once. Selecting adds the roles, deselecting removes them. The button **Load my current picks** under the menus opens a private copy with your current roles already selected (Discord shared menus cannot show a different default to each member).
  - Shooter (18): 🔫 VALORANT, 🪂 FORTNITE, 🎖️ CALL OF DUTY, 📱 CALL OF DUTY: MOBILE, 🏹 APEX LEGENDS, 💣 CS2, 🔥 OVERWATCH 2, 🦸 MARVEL RIVALS, 🚨 READY OR NOT, 🎯 RAINBOW SIX SIEGE, 🪖 BATTLEFIELD, 💍 HALO, 💀 HELLDIVERS 2, 🎒 ESCAPE FROM TARKOV, 🚁 DESTINY 2, 🛩️ WAR THUNDER, 🛞 WORLD OF TANKS, ⚓ WORLD OF WARSHIPS
  - Racing and driving (8): ⚽ ROCKET LEAGUE, 🏎️ ASSETTO CORSA, 💥 BEAMNG.DRIVE, 🚛 EURO TRUCK SIMULATOR, 🏁 FORZA, 🏆 GRAN TURISMO, ⌚ IRACING, 🍄 MARIO KART
  - Sandbox and building (5): ⛏️ MINECRAFT, 🧱 ROBLOX, 💎 TERRARIA, 🌱 STARDEW VALLEY, 🔧 GARRY'S MOD
  - Survival and horror (7): 🔪 DEAD BY DAYLIGHT, 🦖 PALWORLD, 🪓 RUST, 🏴‍☠️ SEA OF THIEVES, 👻 PHASMOPHOBIA, 🤖 R.E.P.O., 💼 LETHAL COMPANY
  - Strategy and sims (4): 🏙️ CITIES: SKYLINES, 🌆 CITIES: SKYLINES II, 🏭 SATISFACTORY, 🚜 FARMING SIMULATOR
  - GTA and FiveM (3): 🚗 GTA V / FIVEM, 🚓 FIVEM ROLEPLAY, 🛠️ FIVEM SERVER / DEV
  - MOBA and MMO (5): ⚔️ LEAGUE OF LEGENDS, 🗡️ DOTA 2, 🐉 WORLD OF WARCRAFT, 🔮 FINAL FANTASY XIV, 🗿 PATH OF EXILE 2
  - Party and fighting (6): 👽 AMONG US, 🧗 PEAK, 👊 SUPER SMASH BROS, 🥋 TEKKEN, 🥊 STREET FIGHTER, 🃏 BALATRO
  - Other (2): 🎬 CREATOR / STREAMER, ⚡ POKÉMON

  `npm run setup` creates missing roles and updates the menu in place. A group with more than 25 roles is split into more select menus (Discord's limit is 25 options per menu and 5 menus per message).

### Embed layout

The rules embed in `#read-this-first` is first, with one title ("Read this first"), one plain divider line and the owner's rule lines as he wrote them. The role picker with the ping/color buttons is a second message under it. The owner embeds in `#you-found-it` and `#✿・room-0` use the same single divider, with his words unchanged. Each prompt lives in its own channel (introductions, showcase, suggestions, clips, random, dev-log, help). `npm run layout` cleans and updates all of this; safe to run again.

### Game picker (`#🎮・games-you-play`)

The channel is in `🎮 PLAYROOM` and is read-only for members: they can view and react, not post. It holds the 58 game roles, grouped by game category (Shooter, Racing and driving, Sandbox and building, Survival and horror, Strategy and sims, GTA and FiveM, MOBA and MMO, Party and fighting, Other). Each game is on its own line with its emoji.

Discord allows at most 20 different reactions on one message, so the list is split into 3 embed messages of at most 20 games each: 18 (Shooter) + 20 (Racing, Sandbox, Survival) + 20 (Strategy, GTA, MOBA, Party, Other). Each message has the title `Games you play` (pages 2 and 3 add `(2/3)` and `(3/3)`), one short line, and one reaction per game in the same order as the lines. The bot adds the reactions itself.

Reacting with a game's emoji gives that game's role. Removing the reaction removes the role. The handler ignores bots, other channels, other messages and emoji that are not on the list. The roles are the same 58 roles used by `#✿・pick-your-roles`, so both pickers agree. This needs `npm run start` running.

### Profile pickers (`#✿・pick-your-profile`)

The channel is in `👥 PEOPLE` and is read-only for members (view and react, not post). It holds 9 embeds, one group per embed, one reaction per option, and each embed ends with one short instruction line. The roles use the name `<emoji> <OPTION IN CAPS>`. Existing roles with the same name are reused (the 4 old colour roles); missing roles are created with `npm run profilepicker`. No duplicate roles are made.

| Embed | Options | Reactions | Rule |
| --- | --- | --- | --- |
| Country (1/3) | 20 | 20 | Single choice (any country page counts as one group) |
| Country (2/3) | 20 | 20 | Single choice |
| Country (3/3) | 9 | 9 | Single choice |
| Colour | 17 (rose, sky, mint, sunny + red, orange, gold, yellow, green, teal, blue, navy, purple, pink, black, white, grey) | 17 | Single choice (switches the colour buttons in `#read-this-first` too) |
| Gender | 4 (male, female, non-binary, prefer not to say) | 4 | Single choice |
| Pronouns | 4 (he/him, she/her, they/them, any) | 4 | Single choice |
| Platform | 7 (PC, PlayStation, Xbox, Switch, Mobile, VR, Mac) | 7 | Single choice |
| Region | 8 (EU, UK, NA East, NA West, South America, Asia, Oceania, Africa) | 8 | Single choice |
| Age band | 5 (13-17, 18-20, 21-24, 25-29, 30+) | 5 | Single choice |

Country covers 48 countries plus "Other / not listed" (49 options, split over 3 pages because Discord allows at most 20 different reactions per message).

Single choice: adding a new option removes the member's old role in the same group. Removing the reaction removes the role. Games stay multi-select.

One handler and one map serve every reaction picker (`src/reactionroles.js`). A message is known by its embed footer plus the emoji, so a reaction only counts on a bot picker message in the right channel. Anything else is ignored. This needs `npm run start` running. The role buttons and menus in `#read-this-first` and `#✿・pick-your-roles` still work and use the same roles.

### Welcome and goodbye messages

When a member joins, the bot posts a welcome embed with their mention, their avatar and a pointer to `#read-this-first` and `✿・introductions`. When a member leaves, it posts a short goodbye embed with their username. Both go to `✿・room-0` and use the Room 0 rose colour and divider. The text lives in `GREETINGS` in `src/config.js`. The join message only mentions the new member (no server-wide pings).

This needs the **Server Members Intent** ON in the Developer Portal and `npm run start` running.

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
| `src/community.js` | Community rules/updates channels, category moves, welcome screen |
| `src/order.js` | Puts categories and key channels in the `CHANNEL_ORDER` order |
| `src/gamepicker.js` | Game picker channel and list embeds |
| `src/profileconfig.js` | Profile picker groups, options, emoji and role colours |
| `src/profilepicker.js` | Profile picker channel, roles, embeds and reactions |
| `src/reactionroles.js` | One reaction-role map and handler for the game and profile pickers |
| `src/emoji.js` | Emoji helpers shared by the pickers |
| `src/layout.js` | Cleans embeds, updates rules/picker/menus, applies the channel order |
| `src/replace-owner.js` | Replaces the owner's plain messages with bot embeds (needs Message Content Intent) |
| `src/index.js` | Stays online: role buttons, game select menus, join-to-create, welcome/goodbye |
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
4. Under **Privileged Gateway Intents**, turn on **Server Members Intent** (for welcome and goodbye messages) and **Message Content Intent** (only for `npm run replace-owner`). Click **Save Changes**. If Server Members Intent is off, the bot still starts and prints a warning; welcome and goodbye messages stay paused.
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
npm run community  # Community rules/updates channels, category moves, welcome screen
npm run replace-owner  # owner plain messages -> bot embeds (needs Message Content Intent)
npm run start      # keep online for role buttons, menus, temp rooms, welcome/goodbye
```

## Commands

| Command | What it does |
| --- | --- |
| `npm run audit` | Lists categories, channels, roles, key settings, and what is missing. Changes nothing. |
| `npm run decorate` | Applies the Friendr-style prefix and separator. Skips names already done. Never renames `#read-this-first` or `announcements`. |
| `npm run setup` | Creates missing categories, channels and roles. Posts the rules buttons and creates or updates the game role menus in place. |
| `npm run post -- <key> [--force]` | Keys: `rules`, `roles`, `intro`, `showcase`, `suggestions`, `media`, `off-topic`, `dev-log`, `help`, `all`. |
| `npm run community` | Sets rules channel `#read-this-first`, updates channel `#announcements`, moves `#rules` and `#moderator-only` to their categories, turns the welcome screen on. |
| `npm run layout` | Cleans the rules/owner embeds, updates the role picker and game menus, and applies the channel order. |
| `npm run order` | Applies only the channel order from `CHANNEL_ORDER`. |
| `npm run gamepicker` | Creates or reuses `#🎮・games-you-play` and posts the game list embeds with one reaction per game. |
| `npm run profilepicker` | Creates missing profile roles, creates or reuses `#✿・pick-your-profile` and posts the profile picker embeds with reactions. |
| `npm run replace-owner` | Replaces the owner's plain info messages with bot embeds, then deletes the old ones. Only the owner's messages. Needs Message Content Intent. |
| `npm run start` | Keeps the bot online for role buttons, game menus, join-to-create rooms, welcome and goodbye messages. |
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

1. **Developer Portal intents:** <https://discord.com/developers/applications> → Room 0 → **Bot** → **Privileged Gateway Intents** → turn on **Server Members Intent** and **Message Content Intent** → **Save Changes**. Restart the bot after.
2. **Community feature:** Server Settings → **Enable Community** is already on. `npm run community` sets the rules channel, updates channel and welcome screen. If Discord refuses a setting, the script prints the exact step.
3. **Keep the bot online:** run `npm run start` on a host that stays on. The bot shows offline in Discord when it is not running, and role menus, join-to-create and welcome/goodbye messages need it online.
4. **Test a join and a leave:** use a second account to join the server, then leave it. The welcome embed should appear in `✿・room-0` on join, and the goodbye embed on leave. Do not use a bot account for the test: bots do not fire these events the same way.
