# Room 0 Bot

A small Discord bot for the Room 0 server. It checks and decorates the server, sets up hangout channels and roles, posts the rules and menus, and stays online for role buttons, game role menus, join-to-create voice rooms and welcome / goodbye messages.

Guild id: `1549936820513538130`. Default prefix: none. It only uses slash-free buttons and select menus, so no commands need to be registered.

## Quick start

```bash
npm install
# put the bot token in .env (DISCORD_BOT_TOKEN=...) or in project secrets
npm run audit     # check the server, never changes anything
npm run setup     # add or reuse categories, channels, roles, rules, role messages
npm run start     # keep the bot online (menus, buttons, voice rooms, welcome)
```

## Page order (`CHANNEL_ORDER` in `src/config.js`)

`npm run order` (or `npm run layout`) moves categories and key channels into this order. Nothing is renamed, created or deleted.

| Pos | Category | Channels (order inside) |
| --- | --- | --- |
| 0 | 🚪 ROOM 0 | read-this-first, you-found-it, ✿・room-0, ✿・whatever, ✿・random, ✿・say-something |
| 1 | 📌 THE NOTICEBOARD | announcements, ✿・suggestions, ✿・showcase, ✿・pick-your-roles, rules |
| 2 | 👥 PEOPLE | owner channels, unchanged |
| 3 | 🕳️ THE HALLWAY | owner channels, unchanged |
| 4 | 📼 THE ARCHIVE | owner channels, unchanged |
| 5 | 🎮 PLAYROOM | owner channels, unchanged |
| 6 | 🔊 THE LATE SHIFT | ✿・create-a-room first, then the voice rooms |
| 7 | 🛠️ THE WORKBENCH | ✿・dev-log, ✿・help |
| 8 | 🔒 THE BACKROOM | moderator-only, unchanged, last |

`#rules` is an empty duplicate Discord made. The real rules live in `#read-this-first` (it is the server rules channel). Ask the owner whether to delete `#rules` or make it the real rules channel.

## Role menus

- `#read-this-first` holds two bot messages: the rules embed first, then the role picker (the 3 ping buttons and the 4 colour buttons).
- Ping roles: click to add, click again to remove.
- Colour roles: one at a time. Click another colour button to switch.
- Game roles: `#✿・pick-your-roles` holds two menu messages (5 group menus on page 1, 4 group menus and a button on page 2).
- Every group menu is a multi-select string select: min values 0, max values = number of options, required false. Selecting adds those roles at once, deselecting removes them.
- A shared menu is the same for everyone, so it cannot show one member's roles as defaults. For per-member defaults, press **Load my current picks** on page 2. It opens a private copy of both pages with the member's current roles already selected.
- 58 game roles in 9 groups: shooter 18, racing 8, sandbox 5, survival 7, strategy 4, gta 3, moba 5, party 6, other 2.

## Embeds and layout

`npm run layout` does the whole look in one pass:

1. Cleans the owner embeds in `#you-found-it` and `#✿・room-0`: one divider line at the top, no `✦`, owner's words unchanged.
2. Puts the clean rules embed at the top of `#read-this-first` and the role picker under it.
3. Updates the game role menus in `#✿・pick-your-roles` in place.
4. Applies `CHANNEL_ORDER` and prints the new order.

Rules embed: title `Read this first`, one divider, the owner's rule lines as he wrote them, footer `Room 0 · rules`, no buttons. The old duplicated heading and stray `✦` are gone.

One bot embed per channel. Starter prompts (`npm run post`) live in introductions, showcase, suggestions, clips, random, dev-log and help, in the channel named in `POSTS` (`src/config.js`).

## Commands

| Command | What it does |
| --- | --- |
| `npm run audit` | Read-only check: rules channel, updates channel, welcome screen, categories, channels and bot permissions. |
| `npm run setup` | Creates or reuses categories, channels and self-assign roles. Updates the game role menus in place. Posts or updates the rules and role picker in `#read-this-first`. Safe to run again. |
| `npm run decorate` | Friendr-style names: `✿・name` for text channels and `✿・create-a-room` for the hub. |
| `npm run post -- <key>` | Posts a starter message. Keys: rules, roles, intro, showcase, suggestions, media, off-topic, dev-log, help, all. Add `--force` to post again. |
| `npm run community` | Sets the rules channel, updates channel and welcome screen. |
| `npm run replace-owner` | Replaces the owner's plain messages with bot embeds in the same channel. |
| `npm run order` | Applies `CHANNEL_ORDER` only. |
| `npm run layout` | Owner embeds, rules and picker, game role menus and channel order in one pass. |
| `npm run plan` | Prints the setup plan without contacting Discord. |
| `npm run check` | Syntax check of every source file plus `npm run plan`. |
| `npm run start` | Starts the bot. Keep it running. |

## Files

| File | Role |
| --- | --- |
| `src/config.js` | Guild id, channel plan, roles, rules, menu text, posts, renames, theme, `CHANNEL_ORDER`, greetings. |
| `src/lib.js` | Discord helpers, lookups, embed and menu builders, posting helpers. |
| `src/order.js` | `applyChannelOrder`, `printOrder` (CLI for `npm run order`). |
| `src/layout.js` | Full layout pass (CLI for `npm run layout`). |
| `src/index.js` | The running bot: role buttons, game role menus, "load my current picks" button, join-to-create, welcome and goodbye. |
| `src/audit.js` | Read-only server audit. |
| `src/setup.js` | Adds or reuses categories, channels, roles and posts the rules and menus. |
| `src/decorate.js` | Renames channels to the Room 0 style. |
| `src/post.js` | Posts starter prompts. |
| `src/community.js` | Community settings (rules channel, updates channel, welcome screen). |
| `src/replace-owner.js` | Replaces the owner's plain messages with bot embeds. |
| `src/plan.js` | Prints the setup plan. |

## Welcome and goodbye

The bot posts a welcome embed in `#room-0` when a member joins and a goodbye embed when a member leaves. It needs the Server Members Intent turned on in the Developer Portal. The join message mentions only the new member.
