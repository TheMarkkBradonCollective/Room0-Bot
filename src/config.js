// Room 0 bot configuration, matched to the live Room 0 server style.
// Text channels: lowercase + Friendr decoration "✿・name". Categories: emoji + CAPS name.
// Voice channels: "🔊・NAME" (owner style) except the join-to-create hub "✿・create-a-room".

export const GUILD_ID = '1549936820513538130';

// Permissions used by the invite link.
const PERMISSION_BITS = {
  ViewChannels: 1024n, // 1 << 10
  ManageChannels: 16n, // 1 << 4
  ManageRoles: 268435456n, // 1 << 28
  SendMessages: 2048n, // 1 << 11
  ReadMessageHistory: 65536n, // 1 << 16
  EmbedLinks: 16384n, // 1 << 14
};

export const INVITE_PERMISSIONS = Object.values(PERMISSION_BITS)
  .reduce((sum, bit) => sum + bit, 0n)
  .toString();

export const inviteUrl = (clientId = 'YOUR_CLIENT_ID') =>
  `https://discord.com/oauth2/authorize?client_id=${clientId}&permissions=${INVITE_PERMISSIONS}&scope=bot`;

// Categories used by the plan, top to bottom.
// Existing categories with the same name are reused. No other category is touched.
export const CATEGORIES = [
  { key: 'room0', name: '🚪 ROOM 0' },
  { key: 'noticeboard', name: '📌 THE NOTICEBOARD' },
  { key: 'workbench', name: '🛠️ THE WORKBENCH' },
  { key: 'voice', name: '🔊 THE LATE SHIFT' },
];

// Channels setup adds or reuses, in order inside each category.
// aliases: names setup accepts when it looks for an existing channel to reuse or move
// instead of creating a duplicate. Existing channels are never renamed or deleted.
// readOnly: new channel denies Send Messages for @everyone (like #read-this-first).
// joinToCreate: the voice hub that makes temporary rooms (handled by src/index.js).
//
// Room 0 already covers some hangout needs with its own themed channels, so these are
// NOT created again: introductions (#introductions, #who-are-you, #new-faces, #roll-call),
// general chat (#room-0, #say-something, #whatever), media (#clips, #videos, #memes,
// #pictures), off-topic (#random, #whatever), gaming text (#gaming, #game-night,
// #looking-for-players). They are kept as they are.
export const CHANNELS = [
  {
    name: 'start-here',
    type: 'text',
    category: 'room0',
    // Reuses the existing read-only #read-this-first as the start-here channel.
    // Never renamed: it holds the rules and the ping/color role buttons.
    aliases: ['read-this-first', 'rules', 'welcome', 'read-me'],
    topic: 'Read the rules and pick your roles.',
  },
  {
    // Never renamed (kept exactly as "announcements").
    name: 'announcements',
    type: 'text',
    category: 'noticeboard',
    aliases: ['announcement', 'news', 'updates'],
    topic: 'Server news and events.',
    readOnly: true,
  },
  {
    name: '✿・pick-your-roles',
    type: 'text',
    category: 'noticeboard',
    aliases: ['pick-your-roles', 'roles', 'role-menu', 'pick-roles'],
    topic: 'Pick your game roles with the menus below.',
  },
  {
    name: '✿・suggestions',
    type: 'text',
    category: 'noticeboard',
    aliases: ['suggestions', 'suggestion', 'ideas', 'feedback'],
    topic: 'Ideas for the server. We read them all.',
  },
  {
    name: '✿・showcase',
    type: 'text',
    category: 'noticeboard',
    aliases: ['showcase', 'show-and-tell', 'show-your-work'],
    topic: 'Show your projects, art, setups and wins.',
  },
  {
    name: '✿・dev-log',
    type: 'text',
    category: 'workbench',
    aliases: ['dev-log', 'devlog', 'projects', 'work-in-progress', 'wip'],
    topic: 'Share what you are building, one update at a time.',
  },
  {
    name: '✿・help',
    type: 'text',
    category: 'workbench',
    aliases: ['help', 'questions', 'ask-here', 'support'],
    topic: 'Stuck on code, art, or a game? Ask here.',
  },
  {
    name: '🔊・HANGOUT LOUNGE',
    type: 'voice',
    category: 'voice',
    aliases: ['hangout lounge', 'hangout-lounge', 'hangout', 'lounge'],
    topic: null,
  },
  {
    name: '🔊・GAMING',
    type: 'voice',
    category: 'voice',
    aliases: ['gaming', 'game-night', 'games'],
    topic: null,
  },
  {
    name: '🔊・MUSIC LISTENING',
    type: 'voice',
    category: 'voice',
    aliases: ['music listening', 'music-listening', 'listening', 'music'],
    topic: null,
  },
  {
    name: '✿・create-a-room',
    type: 'voice',
    category: 'voice',
    aliases: ['create-a-room', 'closet', 'create-room', 'temp-room', 'join-to-create'],
    topic: null,
    joinToCreate: true,
  },
];

// Self-assign roles, named in the server style (emoji + CAPS).
// kind: 'ping' = get pinged for events, 'color' = pick one name color,
//       'group' = picked from the select menus in #pick-your-roles (group = group key).
// color: used by the game picker channel (one embed per game, divider per group).
export const ROLE_GROUPS = [
  { key: 'shooter', label: 'Shooter', color: 0xe74c3c },
  { key: 'racing', label: 'Racing and driving', color: 0xf1c40f },
  { key: 'sandbox', label: 'Sandbox and building', color: 0x2ecc71 },
  { key: 'survival', label: 'Survival and horror', color: 0x16a085 },
  { key: 'strategy', label: 'Strategy and sims', color: 0x3498db },
  { key: 'gta', label: 'GTA and FiveM', color: 0x34495e },
  { key: 'moba', label: 'MOBA and MMO', color: 0x9b59b6 },
  { key: 'party', label: 'Party and fighting', color: 0xe91e63 },
  { key: 'other', label: 'Other', color: 0x95a5a6 },
];

export const ROLES = [
  { name: '🎮 GAME NIGHTS', kind: 'ping', description: 'Get pinged for game nights.' },
  { name: '🎵 MUSIC', kind: 'ping', description: 'Get pinged for music listening and music drops.' },
  { name: '🌙 LATE NIGHT', kind: 'ping', description: 'Get pinged for late-night hangs.' },
  { name: '🌹 ROSE', kind: 'color', color: '#E8739A', description: 'Rose name color.' },
  { name: '☁️ SKY', kind: 'color', color: '#6BB8E8', description: 'Sky name color.' },
  { name: '🌿 MINT', kind: 'color', color: '#6FD6A8', description: 'Mint name color.' },
  { name: '☀️ SUNNY', kind: 'color', color: '#F2C14E', description: 'Sunny name color.' },
  // Shooter (18)
  { name: '🔫 VALORANT', kind: 'group', group: 'shooter' },
  { name: '🪂 FORTNITE', kind: 'group', group: 'shooter' },
  { name: '🎖️ CALL OF DUTY', kind: 'group', group: 'shooter' },
  { name: '📱 CALL OF DUTY: MOBILE', kind: 'group', group: 'shooter' },
  { name: '🏹 APEX LEGENDS', kind: 'group', group: 'shooter' },
  { name: '💣 CS2', kind: 'group', group: 'shooter' },
  { name: '🔥 OVERWATCH 2', kind: 'group', group: 'shooter' },
  { name: '🦸 MARVEL RIVALS', kind: 'group', group: 'shooter' },
  { name: '🚨 READY OR NOT', kind: 'group', group: 'shooter' },
  { name: '🎯 RAINBOW SIX SIEGE', kind: 'group', group: 'shooter' },
  { name: '🪖 BATTLEFIELD', kind: 'group', group: 'shooter' },
  { name: '💍 HALO', kind: 'group', group: 'shooter' },
  { name: '💀 HELLDIVERS 2', kind: 'group', group: 'shooter' },
  { name: '🎒 ESCAPE FROM TARKOV', kind: 'group', group: 'shooter' },
  { name: '🚁 DESTINY 2', kind: 'group', group: 'shooter' },
  { name: '🛩️ WAR THUNDER', kind: 'group', group: 'shooter' },
  { name: '🛞 WORLD OF TANKS', kind: 'group', group: 'shooter' },
  { name: '⚓ WORLD OF WARSHIPS', kind: 'group', group: 'shooter' },
  // Racing and driving (8)
  { name: '⚽ ROCKET LEAGUE', kind: 'group', group: 'racing' },
  { name: '🏎️ ASSETTO CORSA', kind: 'group', group: 'racing' },
  { name: '💥 BEAMNG.DRIVE', kind: 'group', group: 'racing' },
  { name: '🚛 EURO TRUCK SIMULATOR', kind: 'group', group: 'racing' },
  { name: '🏁 FORZA', kind: 'group', group: 'racing' },
  { name: '🏆 GRAN TURISMO', kind: 'group', group: 'racing' },
  { name: '⌚ IRACING', kind: 'group', group: 'racing' },
  { name: '🍄 MARIO KART', kind: 'group', group: 'racing' },
  // Sandbox and building (5)
  { name: '⛏️ MINECRAFT', kind: 'group', group: 'sandbox' },
  { name: '🧱 ROBLOX', kind: 'group', group: 'sandbox' },
  { name: '💎 TERRARIA', kind: 'group', group: 'sandbox' },
  { name: '🌱 STARDEW VALLEY', kind: 'group', group: 'sandbox' },
  { name: '🔧 GARRY\'S MOD', kind: 'group', group: 'sandbox' },
  // Survival and horror (7)
  { name: '🔪 DEAD BY DAYLIGHT', kind: 'group', group: 'survival' },
  { name: '🦖 PALWORLD', kind: 'group', group: 'survival' },
  { name: '🪓 RUST', kind: 'group', group: 'survival' },
  { name: '🏴‍☠️ SEA OF THIEVES', kind: 'group', group: 'survival' },
  { name: '👻 PHASMOPHOBIA', kind: 'group', group: 'survival' },
  { name: '🤖 R.E.P.O.', kind: 'group', group: 'survival' },
  { name: '💼 LETHAL COMPANY', kind: 'group', group: 'survival' },
  // Strategy and sims (4)
  { name: '🏙️ CITIES: SKYLINES', kind: 'group', group: 'strategy' },
  { name: '🌆 CITIES: SKYLINES II', kind: 'group', group: 'strategy' },
  { name: '🏭 SATISFACTORY', kind: 'group', group: 'strategy' },
  { name: '🚜 FARMING SIMULATOR', kind: 'group', group: 'strategy' },
  // GTA and FiveM (3)
  { name: '🚗 GTA V / FIVEM', kind: 'group', group: 'gta' },
  { name: '🚓 FIVEM ROLEPLAY', kind: 'group', group: 'gta' },
  { name: '🛠️ FIVEM SERVER / DEV', kind: 'group', group: 'gta' },
  // MOBA and MMO (5)
  { name: '⚔️ LEAGUE OF LEGENDS', kind: 'group', group: 'moba' },
  { name: '🗡️ DOTA 2', kind: 'group', group: 'moba' },
  { name: '🐉 WORLD OF WARCRAFT', kind: 'group', group: 'moba' },
  { name: '🔮 FINAL FANTASY XIV', kind: 'group', group: 'moba' },
  { name: '🗿 PATH OF EXILE 2', kind: 'group', group: 'moba' },
  // Party and fighting (6)
  { name: '👽 AMONG US', kind: 'group', group: 'party' },
  { name: '🧗 PEAK', kind: 'group', group: 'party' },
  { name: '👊 SUPER SMASH BROS', kind: 'group', group: 'party' },
  { name: '🥋 TEKKEN', kind: 'group', group: 'party' },
  { name: '🥊 STREET FIGHTER', kind: 'group', group: 'party' },
  { name: '🃏 BALATRO', kind: 'group', group: 'party' },
  // Other (2)
  { name: '🎬 CREATOR / STREAMER', kind: 'group', group: 'other' },
  { name: '⚡ POKÉMON', kind: 'group', group: 'other' },
];

// The rules are the owner's own words, exactly as he wrote them in #read-this-first.
// The old heading line "READ THIS FIRST" is not repeated in the body, because it is the embed title.
export const RULES = {
  title: 'Read this first',
  body: [
    'Room 0 is simple.',
    '',
    'Be yourself.',
    'Respect the people here.',
    "Don't ruin the vibe.",
    '',
    'No harassment.',
    'No spam.',
    'No unwanted advertising.',
    "No doxxing or sharing people's private information.",
    'No illegal content.',
    '',
    'Have fun. Meet people. Stay weird.',
    '',
    "Everything else? You'll figure it out.",
  ].join('\n'),
};

export const ROLE_MENU = {
  title: 'Pick your roles',
  hint: 'Click a button to add or remove a role. You can change it at any time.',
  colorHint: 'Pick one name color. Click another color button to switch.',
  gameTitle: 'Pick your game roles',
  gameHint:
    'Choose the games you play in the menus below. Pick as many as you like in a menu; your picks save as roles at once.\nTo remove a role, open the menu and deselect it.\nWant your roles already selected? Press the button under the menus for a private copy.\nPing roles and name colors are in #read-this-first.',
  pickerTitle: 'Pick your roles',
  myPicksTitle: 'Your picks (private)',
  myPicksButton: 'Load my current picks',
  myPicksHint:
    'Your current roles are already selected. Add or remove roles; changes save at once.\nThis copy is private. Other members see the shared menus in the channel.',
};

// Game picker channel: one embed list of the 58 games, each game on its own line with its emoji,
// one reaction per game in the same order. Reacting with a game's emoji gives that game's role;
// removing the reaction removes the role. The channel is read-only for members.
// Discord allows at most 20 different reactions on one message, so the list is split into
// pages of at most 20 games, one embed message per page (18 + 20 + 20 = 58).
export const GAME_PICKER = {
  channel: '🎮・games-you-play',
  category: '🎮 PLAYROOM',
  topic: 'React to a game to get its role.',
  title: 'Games you play',
  hint: "React with a game's emoji to get that role and get pinged when people play it.",
  footerPrefix: 'Room 0 · games · ',
  maxReactions: 20,
};

// Starter messages for `npm run post`. channel = channel name (or plan alias) to post in.
export const POSTS = {
  intro: {
    channel: 'introductions',
    title: 'Say hi',
    body: 'New here? Tell us a little about yourself.\n\n- Name or nickname:\n- What you are into:\n- What brought you to Room 0:\n\nNo pressure. One line is fine.',
  },
  showcase: {
    channel: 'showcase',
    title: 'Showcase',
    body: 'Made something? Share it here.\n\nArt, clips, code, music, setups, or a win from your week. Add one line about what it is.',
  },
  suggestions: {
    channel: 'suggestions',
    title: 'Suggestions',
    body: 'What would make Room 0 better?\n\nPost one idea per message. Say what it is and why it helps. We read them all.',
  },
  media: {
    channel: 'clips',
    title: 'Clips and media',
    body: 'Share clips and videos here.\n\nKeep it safe for work. Add a note if a clip is loud.',
  },
  'off-topic': {
    channel: 'random',
    title: 'Random and late night',
    body: 'Post random thoughts and late-night talk here.\n\nBe kind. Keep it chill.',
  },
  'dev-log': {
    channel: 'dev-log',
    title: 'Dev log',
    body: 'What are you building this week?\n\nShare a small update: what you made, what broke, and what is next. One post per project is fine, or start a new one each week.',
  },
  help: {
    channel: 'help',
    title: 'Help and questions',
    body: 'Stuck on code, art, or a game?\n\nPost your question here. Say what you want to do, what you tried, and what happened. Paste the error text. Someone will help when they can.',
  },
};

// Friendr-style decoration: [current name, new name, type]. Used by `npm run decorate`.
// Owner channels that already have an emoji keep it and only get the "・" separator.
// #read-this-first and #announcements are never renamed.
export const RENAMES = [
  // Main hangout text channels (owner channels, no emoji today -> add "✿・")
  ['room-0', '✿・room-0', 'text'],
  ['say-something', '✿・say-something', 'text'],
  ['whatever', '✿・whatever', 'text'],
  ['random', '✿・random', 'text'],
  ['introductions', '✿・introductions', 'text'],
  ['gaming', '✿・gaming', 'text'],
  ['clips', '✿・clips', 'text'],
  ['looking-for-players', '✿・looking-for-players', 'text'],
  ['game-night', '✿・game-night', 'text'],
  ['memes', '✿・memes', 'text'],
  ['pictures', '✿・pictures', 'text'],
  ['videos', '✿・videos', 'text'],
  ['music', '✿・music', 'text'],
  // Channels made by the bot
  ['suggestions', '✿・suggestions', 'text'],
  ['showcase', '✿・showcase', 'text'],
  // Voice rooms: keep the owner's 🔊 emoji, tidy the separator; the hub gets "✿・".
  ['🔊 ROOM 0', '🔊・ROOM 0', 'voice'],
  ['🔊 LATE NIGHT', '🔊・LATE NIGHT', 'voice'],
  ['🔊 2 AM', '🔊・2 AM', 'voice'],
  ['🔊 AFTER HOURS', '🔊・AFTER HOURS', 'voice'],
  ['🔊 THE QUIET ROOM', '🔊・THE QUIET ROOM', 'voice'],
  ['🔊 BACKGROUND NOISE', '🔊・BACKGROUND NOISE', 'voice'],
  ['🔊 THE VOID', '🔊・THE VOID', 'voice'],
  ['🔊 HANGOUT LOUNGE', '🔊・HANGOUT LOUNGE', 'voice'],
  ['🔊 GAMING', '🔊・GAMING', 'voice'],
  ['🔊 MUSIC LISTENING', '🔊・MUSIC LISTENING', 'voice'],
  ['🔊 CREATE-A-ROOM', '✿・create-a-room', 'voice'],
];

// ---------- Room 0 look: used by the owner embeds, rules, welcome and goodbye ----------

export const ROOM0_THEME = {
  color: 0xe85d75,
  // One clean divider line. No decorative stars at the ends.
  divider: '────────────────────────',
  footer: 'Room 0',
};

// Channel order for `npm run order`. Names only: nothing is renamed, deleted or created.
// Categories are placed top to bottom in this order. Channels listed inside a category
// are placed in this order inside that category; other channels keep their order.
export const CHANNEL_ORDER = {
  categories: [
    '🚪 ROOM 0',
    '📌 THE NOTICEBOARD',
    '👥 PEOPLE',
    '🕳️ THE HALLWAY',
    '📼 THE ARCHIVE',
    '🎮 PLAYROOM',
    '🔊 THE LATE SHIFT',
    '🛠️ THE WORKBENCH',
    '🔒 THE BACKROOM',
  ],
  channels: {
    '🚪 ROOM 0': ['read-this-first', 'you-found-it', '✿・room-0', '✿・whatever', '✿・random', '✿・say-something'],
    '📌 THE NOTICEBOARD': ['announcements', '✿・suggestions', '✿・showcase', '✿・pick-your-roles', 'rules'],
  },
};

// Owner plain messages to replace with a bot embed (same channel, same words).
// `npm run replace-owner` reads the owner's text, posts the embed, checks it,
// then deletes the old plain message. Edit the titles here.
export const OWNER_EMBEDS = [
  { channel: 'you-found-it', title: 'You found it' },
  { channel: 'read-this-first', title: 'Read this first' },
  { channel: 'room-0', title: 'Room 0' },
];

// Join and goodbye messages. Edit the words here. The bot posts them in `channel`.
// Placeholders: {mention} {username} {displayName} {server} {rulesChannel} {introChannel}
// No server-wide pings: the join message only mentions the new member.
export const GREETINGS = {
  channel: 'room-0',
  join: {
    title: 'A new face in Room 0',
    body: '{mention} just walked in. Welcome to Room 0!\n\nRead {rulesChannel} first (rules, role buttons and game menus), then say hi in {introChannel}.',
    color: ROOM0_THEME.color,
    footer: 'Room 0 · welcome',
  },
  leave: {
    title: 'See you around',
    body: '**{username}** left Room 0. Take care and come back any time.',
    color: 0x6b7280,
    footer: 'Room 0 · goodbye',
  },
};

// Community settings (`npm run community`).
export const COMMUNITY = {
  rulesChannel: 'read-this-first',
  updatesChannel: 'announcements',
  // Uncategorized channels made by Discord's "create for me" flow: move them, do not delete.
  channelMoves: [
    { channel: 'rules', categoryName: '📌 THE NOTICEBOARD' },
    { channel: 'moderator-only', categoryName: '🔒 THE BACKROOM' },
  ],
  welcomeScreen: {
    description: 'Room 0 is a small, chill hangout. Come in, pick your roles and say hi.',
    channels: [
      { channel: 'read-this-first', description: 'Rules, role buttons and game menus', emoji: '🚪' },
      { channel: 'introductions', description: 'Say hi to the room', emoji: '👋' },
      { channel: 'room-0', description: 'General hangout chat', emoji: '💬' },
    ],
  },
};
