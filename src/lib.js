import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  Client,
  EmbedBuilder,
  GatewayIntentBits,
  Partials,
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
export const ROLE_PICKER_MARKER = 'Room 0 · role picker';
export const MY_PICKS_MARKER = 'Room 0 · my picks';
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
  // GuildMessageReactions = game picker reaction roles (not privileged).
  // GuildMembers = welcome and goodbye messages. It is privileged: only ask for
  // it when the Server Members Intent is ON in the Developer Portal, or login fails.
  // Partials let reaction events work for old picker messages after a restart.
  const intents = [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildMessageReactions,
  ];
  if (guildMembers) intents.push(GatewayIntentBits.GuildMembers);
  return new Client({
    intents,
    partials: [Partials.Message, Partials.Channel, Partials.Reaction],
  });
}

// Text block with one clean divider line above the text (Room 0 look).
export function withDivider(text) {
  return `${ROOM0_THEME.divider}\n\n${text}`;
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

// The rules message: one title, one divider, the owner's rule lines as he wrote them.
export function buildRulesPayload() {
  const rules = new EmbedBuilder()
    .setTitle(RULES.title)
    .setDescription(withDivider(RULES.body))
    .setColor(ROOM0_THEME.color)
    .setFooter({ text: RULES_MARKER });
  // components: [] clears old buttons if this message used to hold the role picker.
  return { embeds: [rules], components: [] };
}

export function buildRulesPlainText() {
  return { content: `**${RULES.title}**\n${RULES.body}`, components: [] };
}

// Role picker message (ping roles + color roles), posted under the rules message.
export function buildRolePickerPayload() {
  const roles = new EmbedBuilder()
    .setTitle(ROLE_MENU.pickerTitle)
    .setDescription(roleMenuText().split('\n').slice(1).join('\n'))
    .setColor(0x2b2d31)
    .setFooter({ text: ROLE_PICKER_MARKER });
  return { embeds: [roles], components: rolePickerRows() };
}

export function buildRolePickerPlainText() {
  return {
    content: `**${ROLE_MENU.pickerTitle}**\n${roleMenuText().split('\n').slice(1).join('\n')}`,
    components: rolePickerRows(),
  };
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

// A bot message in #read-this-first that is the rules message or the role picker.
// Includes the old combined message and the owner-embed message that used to sit there.
function isRulesOrPickerMessage(message) {
  const isRules = message.embeds.some(
    (e) =>
      hasMarker(e, RULES_MARKER) ||
      (e.title === RULES.title && e.footer?.text === ROOM0_THEME.footer),
  );
  const isPicker =
    message.components.length > 0 ||
    message.embeds.some((e) => hasMarker(e, ROLE_PICKER_MARKER) || e.title === ROLE_MENU.pickerTitle);
  return isRules || isPicker;
}

// Create or update the rules message and the role picker message in #read-this-first.
// The rules message is always the first (oldest) of the two, so rules sit at the top.
// Only edits or deletes the bot's own rules/picker messages.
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

  const canEmbed = perms.has(PermissionFlagsBits.EmbedLinks);
  const rulesPayload = canEmbed ? buildRulesPayload() : buildRulesPlainText();
  const pickerPayload = canEmbed ? buildRolePickerPayload() : buildRolePickerPlainText();

  let containers = [];
  try {
    const messages = await channel.messages.fetch({ limit: 50 });
    containers = [...messages.values()]
      .filter((m) => m.author?.id === channel.client.user?.id && isRulesOrPickerMessage(m))
      .sort((a, b) => a.createdTimestamp - b.createdTimestamp);
  } catch {
    // Missing Read Message History: post a fresh pair.
  }

  if (force) {
    for (const m of containers) await m.delete().catch(() => {});
    containers = [];
  }

  if (containers.length === 0) {
    await channel.send(rulesPayload);
    await channel.send(pickerPayload);
    return { status: 'posted', channel, plain: !canEmbed };
  }

  // Oldest container shows the rules; the next one shows the role picker.
  await containers[0].edit(rulesPayload);
  if (containers.length >= 2) {
    await containers[1].edit(pickerPayload);
    for (const extra of containers.slice(2)) await extra.delete().catch(() => {});
  } else {
    await channel.send(pickerPayload);
  }
  return { status: 'updated', channel, plain: !canEmbed };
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

// One select menu per group chunk. Multi-select: min 0, max = number of options (optional).
// With `member`, the member's current roles in this chunk are the defaults.
function entryRow(entry, member = null) {
  const { group, chunkIndex, chunkCount, roles } = entry;
  const suffix = chunkCount > 1 ? ` (${chunkIndex + 1}/${chunkCount})` : '';
  const menu = new StringSelectMenuBuilder()
    .setCustomId(chunkIndex === 0 ? `games:${group.key}` : `games:${group.key}:${chunkIndex}`)
    .setPlaceholder(`Pick your roles: ${group.label}${suffix}`)
    .setMinValues(0)
    .setMaxValues(Math.max(roles.length, 1))
    .addOptions(
      roles.map((role) => {
        const option = { label: role.name, value: normalize(role.name) };
        if (member) {
          const discordRole = findRole(member.guild, role);
          if (discordRole && member.roles.cache.has(discordRole.id)) option.default = true;
        }
        return option;
      }),
    );
  return new ActionRowBuilder().addComponents(menu);
}

function myPicksButtonRow() {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('myroles:open')
      .setLabel(ROLE_MENU.myPicksButton)
      .setStyle(ButtonStyle.Secondary),
  );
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

function pageText(entries, pageIndex, pageCount, personal = false) {
  const lines = [personal ? ROLE_MENU.myPicksHint : ROLE_MENU.gameHint];
  if (pageCount > 1) {
    lines.push(
      '',
      personal
        ? `Part ${pageIndex + 1} of ${pageCount}.`
        : `Menus ${pageIndex + 1} of ${pageCount}. Scroll down for the rest.`,
    );
  }
  for (const entry of entries) {
    const suffix = entry.chunkCount > 1 ? ` (${entry.chunkIndex + 1}/${entry.chunkCount})` : '';
    lines.push('', `**${entry.group.label}${suffix}** (${entry.roles.length})`, entry.roles.map((role) => role.name).join(' · '));
  }
  return lines.join('\n');
}

function pageFooter(pageIndex, pageCount) {
  return pageCount > 1 ? `${ROLE_MENU_MARKER} (${pageIndex + 1}/${pageCount})` : ROLE_MENU_MARKER;
}

// Payload for every shared menu page. Today: 9 groups -> 2 messages (page 1: 5 menus;
// page 2: 4 menus + the "load my current picks" button).
// Pass `member` to build a private copy with that member's current roles as the defaults.
export function buildGameRoleMenuPayloads({ member = null, includeButton = true } = {}) {
  const pages = gameRoleMenuPages();
  return pages.map((entries, pageIndex) => {
    const rows = entries.map((entry) => entryRow(entry, member));
    if (!member && includeButton && pageIndex === pages.length - 1) rows.push(myPicksButtonRow());
    const title = member
      ? `${ROLE_MENU.myPicksTitle}${pages.length > 1 ? ` (${pageIndex + 1}/${pages.length})` : ''}`
      : pageIndex === 0
        ? ROLE_MENU.gameTitle
        : `${ROLE_MENU.gameTitle} (${pageIndex + 1}/${pages.length})`;
    return {
      embeds: [
        new EmbedBuilder()
          .setTitle(title)
          .setDescription(pageText(entries, pageIndex, pages.length, Boolean(member)))
          .setColor(member ? ROOM0_THEME.color : 0x5865f2)
          .setFooter({ text: member ? MY_PICKS_MARKER : pageFooter(pageIndex, pages.length) }),
      ],
      components: rows,
    };
  });
}

// Backwards helper: payload for the first shared menu message only.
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
  return pages.map((entries, pageIndex) => {
    const rows = entries.map((entry) => entryRow(entry));
    if (pageIndex === pages.length - 1) rows.push(myPicksButtonRow());
    return {
      content: `**${ROLE_MENU.gameTitle}${pages.length > 1 ? ` (${pageIndex + 1}/${pages.length})` : ''}**\n${ROLE_MENU.gameHint}\n\n${plainPageText(entries)}`,
      components: rows,
    };
  });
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
