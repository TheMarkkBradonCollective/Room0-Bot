import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  Client,
  EmbedBuilder,
  GatewayIntentBits,
  PermissionFlagsBits,
  StringSelectMenuBuilder,
} from 'discord.js';
import {
  CHANNELS,
  GUILD_ID,
  POSTS,
  ROOM0_THEME,
  ROLES,
  ROLE_GROUPS,
  ROLE_MENU,
  RULES,
} from './config.js';

export const TEXT_TYPES = [ChannelType.GuildText, ChannelType.GuildAnnouncement];

const RULES_MARKER = 'Room 0 · rules';
export const ROLE_MENU_MARKER = 'Room 0 · roles';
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

// Privileged intent flag pairs (normal + limited) from Discord application flags.
export const PORTAL_FLAGS = {
  GUILD_MEMBERS: [1n << 14n, 1n << 15n],
  MESSAGE_CONTENT: [1n << 18n, 1n << 19n],
};

// Read the app's public flags from Discord (no gateway login needed).
export async function fetchAppInfo(token) {
  const res = await fetch('https://discord.com/api/v10/applications/@me', {
    headers: { Authorization: `Bot ${token}` },
  });
  if (!res.ok) {
    throw new Error(`Could not read the bot application from Discord (HTTP ${res.status}). Check DISCORD_BOT_TOKEN.`);
  }
  return res.json();
}

// True when at least one of the flag bits is set on the application.
export function appHasFlag(app, bits) {
  const flags = BigInt(app?.flags ?? 0);
  return bits.some((bit) => (flags & bit) !== 0n);
}

export function createClient({ guildMembers = false } = {}) {
  // Guilds = server info. GuildVoiceStates = needed for join-to-create rooms.
  // GuildMembers = welcome and goodbye messages. It is privileged: only ask for
  // it when the Server Members Intent is ON in the Developer Portal, or login fails.
  const intents = [GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates];
  if (guildMembers) intents.push(GatewayIntentBits.GuildMembers);
  return new Client({ intents });
}

// Text block with a decorative divider above and below (Room 0 look).
export function withDivider(text) {
  return `${ROOM0_THEME.divider}\n\n${text}\n\n${ROOM0_THEME.divider}`;
}

// Fill {name} placeholders in a config template. Unknown placeholders stay as they are.
export function fillTemplate(template, values) {
  return String(template).replace(/\{(\w+)\}/g, (match, key) =>
    Object.prototype.hasOwnProperty.call(values, key) ? values[key] : match,
  );
}

// Embed for a join or goodbye message. settings = GREETINGS.join or GREETINGS.leave.
export function buildGreetingEmbed(settings, values, thumbnailUrl) {
  const embed = new EmbedBuilder()
    .setTitle(settings.title)
    .setDescription(withDivider(fillTemplate(settings.body, values)))
    .setColor(settings.color ?? ROOM0_THEME.color)
    .setFooter({ text: settings.footer ?? ROOM0_THEME.footer });
  if (thumbnailUrl) embed.setThumbnail(thumbnailUrl);
  return embed;
}

export function firstWords(text, max = 60) {
  const clean = String(text).replace(/\s+/g, ' ').trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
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

function hasMarker(embed, marker) {
  const text = embed.footer?.text ?? '';
  return text === marker || text.startsWith(`${marker} (`);
}

export async function channelHasMarker(channel, marker) {
  try {
    const messages = await channel.messages.fetch({ limit: 50 });
    return messages.some(
      (m) => m.author?.id === channel.client.user?.id && m.embeds.some((embed) => hasMarker(embed, marker)),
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

// ---------- Game role menu (#pick-your-roles) ----------

// Discord limits: at most 25 options per select menu, and at most 5 rows per message.
export const MAX_SELECT_OPTIONS = 25;
export const MAX_SELECT_ROWS = 5;

function groupRoles(groupKey) {
  return ROLES.filter((role) => role.kind === 'group' && role.group === groupKey);
}

// Roles of a group, split into chunks of at most 25 options (one select menu per chunk).
export function groupRoleChunks(groupKey) {
  const roles = groupRoles(groupKey);
  const chunks = [];
  for (let i = 0; i < roles.length; i += MAX_SELECT_OPTIONS) {
    chunks.push(roles.slice(i, i + MAX_SELECT_OPTIONS));
  }
  return chunks;
}

// One entry per select menu row: { group, chunkIndex, chunkCount, roles }.
function gameRoleMenuEntries() {
  const entries = [];
  for (const group of ROLE_GROUPS) {
    const chunks = groupRoleChunks(group.key);
    chunks.forEach((roles, chunkIndex) => {
      entries.push({ group, chunkIndex, chunkCount: chunks.length, roles });
    });
  }
  return entries;
}

function entryRow(entry) {
  const { group, chunkIndex, chunkCount, roles } = entry;
  const suffix = chunkCount > 1 ? ` (${chunkIndex + 1}/${chunkCount})` : '';
  const menu = new StringSelectMenuBuilder()
    .setCustomId(chunkIndex === 0 ? `games:${group.key}` : `games:${group.key}:${chunkIndex}`)
    .setPlaceholder(`Pick your roles: ${group.label}${suffix}`)
    .setMinValues(0)
    .setMaxValues(Math.max(roles.length, 1))
    .addOptions(roles.map((role) => ({ label: role.name, value: normalize(role.name) })));
  return new ActionRowBuilder().addComponents(menu);
}

// Rows and text grouped into pages of at most 5 rows (one Discord message per page).
function gameRoleMenuPages() {
  const entries = gameRoleMenuEntries();
  const pages = [];
  for (let i = 0; i < entries.length; i += MAX_SELECT_ROWS) {
    pages.push(entries.slice(i, i + MAX_SELECT_ROWS));
  }
  return pages;
}

function pageText(entries, pageIndex, pageCount) {
  const lines = [ROLE_MENU.gameHint];
  if (pageCount > 1) lines.push('', `Menus ${pageIndex + 1} of ${pageCount}. Scroll down for the rest.`);
  for (const entry of entries) {
    const suffix = entry.chunkCount > 1 ? ` (${entry.chunkIndex + 1}/${entry.chunkCount})` : '';
    lines.push('', `**${entry.group.label}${suffix}** (${entry.roles.length})`, entry.roles.map((role) => role.name).join(' · '));
  }
  return lines.join('\n');
}

function pageFooter(pageIndex, pageCount) {
  return pageCount > 1 ? `${ROLE_MENU_MARKER} (${pageIndex + 1}/${pageCount})` : ROLE_MENU_MARKER;
}

// Payload for every menu page. Today: 9 groups -> 2 messages (5 rows + 4 rows).
// Every group stays in one select menu unless it has more than 25 roles.
export function buildGameRoleMenuPayloads() {
  const pages = gameRoleMenuPages();
  return pages.map((entries, pageIndex) => ({
    embeds: [
      new EmbedBuilder()
        .setTitle(pageIndex === 0 ? ROLE_MENU.gameTitle : `${ROLE_MENU.gameTitle} (${pageIndex + 1}/${pages.length})`)
        .setDescription(pageText(entries, pageIndex, pages.length))
        .setColor(0x5865f2)
        .setFooter({ text: pageFooter(pageIndex, pages.length) }),
    ],
    components: entries.map(entryRow),
  }));
}

// Backwards helper: payload for the first menu message only.
export function buildGameRoleMenuPayload() {
  return buildGameRoleMenuPayloads()[0];
}

function plainPageText(entries) {
  return entries
    .map((entry) => {
      const suffix = entry.chunkCount > 1 ? ` (${entry.chunkIndex + 1}/${entry.chunkCount})` : '';
      return `**${entry.group.label}${suffix}**\n${entry.roles.map((role) => role.name).join(' · ')}`;
    })
    .join('\n\n');
}

function gameRoleMenuPlainPayloads() {
  const pages = gameRoleMenuPages();
  return pages.map((entries, pageIndex) => ({
    content: `**${ROLE_MENU.gameTitle}${pages.length > 1 ? ` (${pageIndex + 1}/${pages.length})` : ''}**\n${ROLE_MENU.gameHint}\n\n${plainPageText(entries)}`,
    components: entries.map(entryRow),
  }));
}

// Create or update the game role menu in #pick-your-roles.
// If the bot already posted a menu there, it edits those messages in place (and sends
// or removes extra pages as needed). It only deletes its own old menu messages.
export async function postRoleMenu(guild) {
  const def = CHANNELS.find((c) => c.name === '✿・pick-your-roles');
  const channel = def ? findExistingChannel(guild, def) : null;
  if (!channel) {
    return {
      status: 'blocked',
      reason: 'Channel #pick-your-roles was not found. Create it first (or fix Manage Channels).',
    };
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

  let existing = [];
  try {
    const messages = await channel.messages.fetch({ limit: 50 });
    existing = [...messages.values()]
      .filter(
        (m) =>
          m.author?.id === channel.client.user?.id &&
          m.embeds.some((embed) => hasMarker(embed, ROLE_MENU_MARKER)),
      )
      .sort((a, b) => a.createdTimestamp - b.createdTimestamp);
  } catch {
    // Missing Read Message History: treat as no old menu and post a new one.
  }

  const canEmbed = perms.has(PermissionFlagsBits.EmbedLinks);
  const payloads = canEmbed ? buildGameRoleMenuPayloads() : gameRoleMenuPlainPayloads();

  if (existing.length === 0) {
    for (const payload of payloads) await channel.send(payload);
    return { status: 'posted', channel, pages: payloads.length, plain: !canEmbed };
  }

  const edited = Math.min(existing.length, payloads.length);
  for (let i = 0; i < edited; i += 1) await existing[i].edit(payloads[i]);
  for (let i = existing.length; i < payloads.length; i += 1) await channel.send(payloads[i]);
  for (let i = payloads.length; i < existing.length; i += 1) {
    await existing[i].delete().catch(() => {});
  }
  return { status: 'updated', channel, pages: payloads.length, plain: !canEmbed };
}
