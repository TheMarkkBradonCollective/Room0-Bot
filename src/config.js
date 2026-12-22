// Room 0 bot configuration.
// Small changes (channel names, roles, messages) only need edits in this file.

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

// Categories, top to bottom. If a category with the same name already exists, it is reused.
export const CATEGORIES = [
  { key: 'start', name: 'START HERE' },
  { key: 'intro', name: 'INTRODUCTIONS' },
  { key: 'hangout', name: 'HANGOUT' },
  { key: 'voice', name: 'VOICE' },
];

// Channels, in order inside each category.
// aliases: other names the setup script accepts when it looks for an existing channel to move
// instead of creating a duplicate. Existing channels are never renamed or deleted.
export const CHANNELS = [
  {
    name: 'start-here',
    type: 'text',
    category: 'start',
    aliases: ['rules', 'welcome', 'read-me', 'readme', 'start'],
    topic: 'Read the rules and pick your roles.',
  },
  {
    name: 'announcements',
    type: 'text',
    category: 'start',
    aliases: ['announcement', 'news', 'updates'],
    topic: 'Server news and events.',
  },
  {
    name: 'introductions',
    type: 'text',
    category: 'intro',
    aliases: ['introduce-yourself', 'intro', 'intros', 'hello'],
    topic: 'Say hi and tell us a little about yourself.',
  },
  {
    name: 'general',
    type: 'text',
    category: 'hangout',
    aliases: ['general-chat', 'chat'],
    topic: 'The main hangout chat.',
  },
  {
    name: 'media',
    type: 'text',
    category: 'hangout',
    aliases: ['clips', 'media-clips', 'pictures', 'memes', 'art'],
    topic: 'Share clips, pictures and other media.',
  },
  {
    name: 'off-topic',
    type: 'text',
    category: 'hangout',
    aliases: ['offtopic', 'late-night', 'latenight', 'random'],
    topic: 'Random talk and late-night chats.',
  },
  {
    name: 'suggestions',
    type: 'text',
    category: 'hangout',
    aliases: ['suggestion', 'ideas', 'feedback'],
    topic: 'Ideas for the server. We read them all.',
  },
  {
    name: 'showcase',
    type: 'text',
    category: 'hangout',
    aliases: ['projects', 'creations', 'show-your-work', 'work'],
    topic: 'Show your projects, art, setups and wins.',
  },
  {
    name: 'Hangout Lounge',
    type: 'voice',
    category: 'voice',
    aliases: ['hangout-lounge', 'lounge', 'hangout', 'chill', 'general-voice'],
    topic: null,
  },
  {
    name: 'Gaming',
    type: 'voice',
    category: 'voice',
    aliases: ['game-night', 'games', 'game'],
    topic: null,
  },
  {
    name: 'Music Listening',
    type: 'voice',
    category: 'voice',
    aliases: ['music-listening', 'music', 'listening', 'listening-party'],
    topic: null,
  },
  {
    name: 'Create-a-Room',
    type: 'voice',
    category: 'voice',
    aliases: ['create-a-room', 'closet', 'create-room', 'temp-room', 'make-a-room'],
    topic: null,
  },
];

// Self-assign roles. kind: 'ping' = get pinged for events, 'color' = pick one name color.
export const ROLES = [
  { name: 'Game Nights', kind: 'ping', description: 'Get pinged for game nights.' },
  { name: 'Music', kind: 'ping', description: 'Get pinged for music listening and music drops.' },
  { name: 'Late Night', kind: 'ping', description: 'Get pinged for late-night hangs.' },
  { name: 'Rose', kind: 'color', color: '#E8739A', description: 'Rose name color.' },
  { name: 'Sky', kind: 'color', color: '#6BB8E8', description: 'Sky name color.' },
  { name: 'Mint', kind: 'color', color: '#6FD6A8', description: 'Mint name color.' },
  { name: 'Sunny', kind: 'color', color: '#F2C14E', description: 'Sunny name color.' },
];

export const RULES = {
  title: 'Welcome to Room 0',
  intro: 'Room 0 is a small, chill hangout for friends. Here is how we keep it friendly:',
  rules: [
    'Be kind. No harassment, hate, or personal attacks.',
    'Keep it safe for work. No NSFW content.',
    'No spam, self-promo, or unsolicited DMs. Share your work in #showcase.',
    'Use the right channel. Keep spoilers and loud topics out of #general.',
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

// Starter messages for `npm run post`. channel = planned channel name from CHANNELS above.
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
    channel: 'media',
    title: 'Media and clips',
    body: 'Share clips, pictures, memes, and music finds here.\n\nKeep it safe for work. Add a note if a clip is loud.',
  },
  'off-topic': {
    channel: 'off-topic',
    title: 'Off-topic and late night',
    body: 'Random thoughts, late-night chats, and anything that does not fit elsewhere.\n\nBe kind. Keep it chill.',
  },
};
