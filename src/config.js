// Room 0 bot configuration, matched to the live Room 0 server style.
// Text channels: lowercase and hyphenated. Categories: emoji + CAPS name. Voice: speaker emoji + CAPS name.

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
  { key: 'voice', name: '🔊 THE LATE SHIFT' },
];

// Channels setup adds or reuses, in order inside each category.
// aliases: names setup accepts when it looks for an existing channel to reuse or move
// instead of creating a duplicate. Existing channels are never renamed or deleted.
// readOnly: new channel denies Send Messages for @everyone (like #read-this-first).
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
    aliases: ['read-this-first', 'rules', 'welcome', 'read-me'],
    topic: 'Read the rules and pick your roles.',
  },
  {
    name: 'announcements',
    type: 'text',
    category: 'noticeboard',
    aliases: ['announcement', 'news', 'updates'],
    topic: 'Server news and events.',
    readOnly: true,
  },
  {
    name: 'suggestions',
    type: 'text',
    category: 'noticeboard',
    aliases: ['suggestion', 'ideas', 'feedback'],
    topic: 'Ideas for the server. We read them all.',
  },
  {
    name: 'showcase',
    type: 'text',
    category: 'noticeboard',
    aliases: ['show-and-tell', 'show-your-work'],
    topic: 'Show your projects, art, setups and wins.',
  },
  {
    name: '🔊 HANGOUT LOUNGE',
    type: 'voice',
    category: 'voice',
    aliases: ['hangout lounge', 'hangout-lounge', 'hangout', 'lounge'],
    topic: null,
  },
  {
    name: '🔊 GAMING',
    type: 'voice',
    category: 'voice',
    aliases: ['gaming', 'game-night', 'games'],
    topic: null,
  },
  {
    name: '🔊 MUSIC LISTENING',
    type: 'voice',
    category: 'voice',
    aliases: ['music listening', 'music-listening', 'listening', 'music'],
    topic: null,
  },
  {
    name: '🔊 CREATE-A-ROOM',
    type: 'voice',
    category: 'voice',
    aliases: ['create-a-room', 'closet', 'create-room', 'temp-room'],
    topic: null,
  },
];

// Self-assign roles, named in the server style (emoji + CAPS).
// kind: 'ping' = get pinged for events, 'color' = pick one name color.
export const ROLES = [
  { name: '🎮 GAME NIGHTS', kind: 'ping', description: 'Get pinged for game nights.' },
  { name: '🎵 MUSIC', kind: 'ping', description: 'Get pinged for music listening and music drops.' },
  { name: '🌙 LATE NIGHT', kind: 'ping', description: 'Get pinged for late-night hangs.' },
  { name: '🌹 ROSE', kind: 'color', color: '#E8739A', description: 'Rose name color.' },
  { name: '☁️ SKY', kind: 'color', color: '#6BB8E8', description: 'Sky name color.' },
  { name: '🌿 MINT', kind: 'color', color: '#6FD6A8', description: 'Mint name color.' },
  { name: '☀️ SUNNY', kind: 'color', color: '#F2C14E', description: 'Sunny name color.' },
];

export const RULES = {
  title: 'Welcome to Room 0',
  intro: 'Room 0 is a small, chill hangout for friends. Here is how we keep it friendly:',
  rules: [
    'Be kind. No harassment, hate, or personal attacks.',
    'Keep it safe for work. No NSFW content.',
    'No spam, self-promo, or unsolicited DMs. Share your work in #showcase.',
    'Use the right channel. Keep spoilers and loud topics out of #room-0 and #say-something.',
    'No doxxing. Do not share other people’s private info or photos.',
    'Listen to the mods. If something feels off, ping an admin.',
  ],
  closing: 'By staying in Room 0, you agree to these rules. Have fun!',
};

export const ROLE_MENU = {
  title: 'Pick your roles',
  hint: 'Click a button to add or remove a role. You can change it at any time.',
  colorHint: 'Pick one name color. Click another color button to switch.',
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
};
