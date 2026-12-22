import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  Client,
  EmbedBuilder,
  GatewayIntentBits,
  PermissionFlagsBits,
} from 'discord.js';
import {
  CHANNELS,
  GUILD_ID,
  POSTS,
  ROLES,
  ROLE_MENU,
  RULES,
} from './config.js';

export const TEXT_TYPES = [ChannelType.GuildText, ChannelType.GuildAnnouncement];

const RULES_MARKER = 'Room 0 · rules';
export const postMarker = (key) => `Room 0 · ${key}`;

export function normalize(text) {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
}

export function requireToken() {
  const token = (process.env.DISCORD_BOT_TOKEN ?? '').trim();
  if (!token) {
    throw new Error(
      'DISCORD_BOT_TOKEN is missing. Copy .env.example to .env and add your bot token, or add DISCORD_BOT_TOKEN to your project secrets. See README.md, step 3.',
    );
  }
  return token;
}

export function createClient() {
  // Only the Guilds intent is needed. No privileged intents.
  return new Client({ intents: [GatewayIntentBits.Guilds] });
}

export async function fetchRoom0Guild(client) {
  try {
    const guild = await client.guilds.fetch(GUILD_ID);
    return await guild.fetch();
  } catch (error) {
    if ([403, 404].includes(error?.status) || [50001, 10004].includes(error?.code)) {
      throw new Error(
        `The bot is not in the Room 0 server (${GUILD_ID}). Add it with the invite link in README.md, then try again.`,
      );
    }
    throw error;
  }
}

// Login, fetch Room 0, and return both. The caller must call client.destroy() when done.
export async function connectGuild() {
  const client = createClient();
  await client.login(requireToken());
  try {
    const guild = await fetchRoom0Guild(client);
    return { client, guild };
  } catch (error) {
    client.destroy();
    throw error;
  }
}

export async function runCli(main) {
  try {
    await main();
  } catch (error) {
    const message = error?.message ?? String(error);
    console.error(`\nError: ${message}`);
    if (/token/i.test(message)) {
      console.error('Hint: check DISCORD_BOT_TOKEN in .env. See README.md, step 3.');
    }
    process.exitCode = 1;
  }
}

// ---------- Lookups ----------

export function findCategory(guild, def) {
  return (
    guild.channels.cache.find(
      (c) => c.type === ChannelType.GuildCategory && normalize(c.name) === normalize(def.name),
    ) ?? null
  );
}

function channelKey(def) {
  return new Set([def.name, ...(def.aliases ?? [])].map(normalize));
}

function channelTypes(def) {
  return def.type === 'voice' ? [ChannelType.GuildVoice] : TEXT_TYPES;
}

export function findExistingChannel(guild, def) {
  const wanted = channelKey(def);
  const types = channelTypes(def);
  return (
    guild.channels.cache.find((c) => types.includes(c.type) && wanted.has(normalize(c.name))) ?? null
  );
}

// Other existing channels that also match this plan entry (duplicates that setup leaves alone).
export function findChannelDuplicates(guild, def, chosen) {
  const wanted = channelKey(def);
  const types = channelTypes(def);
  return [
    ...guild.channels.cache
      .filter((c) => c.id !== chosen?.id && types.includes(c.type) && wanted.has(normalize(c.name)))
      .values(),
  ];
}

export function findRole(guild, def) {
  return guild.roles.cache.find((r) => normalize(r.name) === normalize(def.name)) ?? null;
}

export function channelTypeLabel(type) {
  const labels = {
    [ChannelType.GuildText]: 'text',
    [ChannelType.GuildAnnouncement]: 'announcement',
    [ChannelType.GuildVoice]: 'voice',
    [ChannelType.GuildStageVoice]: 'stage',
    [ChannelType.GuildForum]: 'forum',
    [ChannelType.GuildCategory]: 'category',
    [ChannelType.GuildNewsThread]: 'news thread',
    [ChannelType.GuildPublicThread]: 'public thread',
    [ChannelType.GuildPrivateThread]: 'private thread',
  };
  return labels[type] ?? `type ${type}`;
}

// ---------- Bot permissions ----------

export function permissionReport(guild) {
  const me = guild.members.me;
  const entries = [
    ['View Channels', PermissionFlagsBits.ViewChannels, true],
    ['Manage Channels', PermissionFlagsBits.ManageChannels, true],
    ['Manage Roles', PermissionFlagsBits.ManageRoles, true],
    ['Send Messages', PermissionFlagsBits.SendMessages, true],
    ['Read Message History', PermissionFlagsBits.ReadMessageHistory, false],
    ['Embed Links', PermissionFlagsBits.EmbedLinks, false],
  ];
  const missing = entries
    .filter(([, bit]) => !me.permissions.has(bit))
    .map(([name]) => name);
  const missingRecommended = entries
    .filter(([, bit, required]) => !required && !me.permissions.has(bit))
    .map(([name]) => name);
  return {
    missing,
    missingRecommended,
    has: (name) => !missing.includes(name) && entries.some(([n]) => n === name),
  };
}

// ---------- Message builders ----------

function rulesLines() {
  return [
    RULES.intro,
    '',
    ...RULES.rules.map((rule, index) => `**${index + 1}.** ${rule}`),
    '',
    `*${RULES.closing}*`,
  ].join('\n');
}

function rolePickerRows() {
  const rows = [];
  const groups = [
    ROLES.filter((r) => r.kind === 'ping'),
    ROLES.filter((r) => r.kind === 'color'),
  ];
  for (const group of groups) {
    if (group.length === 0) continue;
    const row = new ActionRowBuilder();
    for (const role of group) {
      row.addComponents(
        new ButtonBuilder()
          .setCustomId(`role:${normalize(role.name)}`)
          .setLabel(role.name)
          .setStyle(role.kind === 'color' ? ButtonStyle.Secondary : ButtonStyle.Primary),
      );
    }
    rows.push(row);
  }
  return rows;
}

function roleMenuText() {
  const ping = ROLES.filter((r) => r.kind === 'ping');
  const colors = ROLES.filter((r) => r.kind === 'color');
  return [
    ROLE_MENU.title,
    ROLE_MENU.hint,
    '',
    'Ping roles:',
    ...ping.map((role) => `- ${role.name}: ${role.description}`),
    '',
    `Color roles: ${ROLE_MENU.colorHint}`,
    `- ${colors.map((role) => role.name).join(', ')}`,
  ].join('\n');
}

export function buildRulesPayload() {
  const rules = new EmbedBuilder()
    .setTitle(RULES.title)
    .setDescription(rulesLines())
    .setColor(0x5865f2)
    .setFooter({ text: RULES_MARKER });

  const roles = new EmbedBuilder()
    .setTitle(ROLE_MENU.title)
    .setDescription(roleMenuText().split('\n').slice(1).join('\n'))
    .setColor(0x2b2d31);

  return { embeds: [rules, roles], components: rolePickerRows() };
}

export function buildRulesPlainText() {
  return `**${RULES.title}**\n${rulesLines()}\n\n**${ROLE_MENU.title}**\n${ROLE_MENU.hint}\n\n${roleMenuText()
    .split('\n')
    .slice(2)
    .join('\n')}`;
}

export function buildPostPayload(key) {
  const post = POSTS[key];
  return {
    embeds: [
      new EmbedBuilder()
        .setTitle(post.title)
        .setDescription(post.body)
        .setColor(0x5865f2)
        .setFooter({ text: postMarker(key) }),
    ],
  };
}

// ---------- Posting helpers ----------

export async function channelHasMarker(channel, marker) {
  try {
    const messages = await channel.messages.fetch({ limit: 50 });
    return messages.some(
      (m) =>
        m.author?.id === channel.client.user?.id &&
        m.embeds.some((embed) => embed.footer?.text === marker),
    );
  } catch {
    // Most likely missing Read Message History. Do not block the post.
    return false;
  }
}

export function resolveChannel(guild, channelName) {
  const def = CHANNELS.find((c) => c.name === channelName) ?? { name: channelName, type: 'text' };
  return findExistingChannel(guild, def);
}

// Post (or find) the rules + role picker message in #start-here.
export async function postRules(guild, { force = false } = {}) {
  const channel = resolveChannel(guild, 'start-here');
  if (!channel) {
    return { status: 'blocked', reason: 'Channel #start-here was not found. Create it first (or fix Manage Channels).' };
  }

  const me = guild.members.me;
  const perms = me.permissionsIn(channel);
  if (!perms.has(PermissionFlagsBits.ViewChannels) || !perms.has(PermissionFlagsBits.SendMessages)) {
    return {
      status: 'blocked',
      channel,
      reason: `Missing ${!perms.has(PermissionFlagsBits.ViewChannels) ? 'View Channels' : 'Send Messages'} in #${channel.name}.`,
    };
  }

  if (!force && (await channelHasMarker(channel, RULES_MARKER))) {
    return { status: 'exists', channel };
  }

  const canEmbed = perms.has(PermissionFlagsBits.EmbedLinks);
  const payload = canEmbed
    ? buildRulesPayload()
    : { content: buildRulesPlainText(), components: rolePickerRows() };
  await channel.send(payload);
  return { status: 'posted', channel, plain: !canEmbed };
}
