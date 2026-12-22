// Game picker for #🎮・games-you-play:
// one embed list of the 58 game roles, each game on its own line with its emoji, in groups.
// One reaction per game, in the same order as the list. Reacting adds that game's role;
// removing the reaction removes it. The channel is read-only for members.
// Discord allows at most 20 different reactions on one message, so the list is split into
// pages of at most 20 games (one embed message per page): 18 + 20 + 20 = 58.
// Run with: npm run gamepicker
import { pathToFileURL } from 'node:url';
import { ChannelType, EmbedBuilder, PermissionFlagsBits } from 'discord.js';
import { GAME_PICKER, GUILD_ID, ROLES, ROLE_GROUPS, ROOM0_THEME } from './config.js';
import { connectGuild, findRole, normalize, runCli, TEXT_TYPES } from './lib.js';

const segmenter = new Intl.Segmenter('en', { granularity: 'grapheme' });

// Role name is "<emoji> <GAME>". Split it into the emoji and the plain game name.
export function splitRoleEmoji(roleName) {
  const text = String(roleName);
  const first = [...segmenter.segment(text)][0]?.segment ?? '';
  return { emoji: first, gameName: text.slice(first.length).trim() };
}

// Emoji compare key: drop the variation selector so "🎖️" and "🎖" match.
export function emojiKey(emoji) {
  return String(emoji ?? '').replace(/\uFE0F/g, '').trim();
}

export function gameEmoji(roleDef) {
  return splitRoleEmoji(roleDef.name).emoji;
}

// Every game role, in group order: { group, gameName, emoji, key, def }.
export function gameList() {
  const list = [];
  for (const group of ROLE_GROUPS) {
    for (const def of ROLES.filter((role) => role.kind === 'group' && role.group === group.key)) {
      const { emoji, gameName } = splitRoleEmoji(def.name);
      list.push({ group, gameName, emoji, key: normalize(def.name), def });
    }
  }
  return list;
}

// Emoji -> game role. All 58 game emoji are distinct, so one emoji maps to one role.
export function gameReactionMap() {
  const map = new Map();
  for (const item of gameList()) map.set(emojiKey(item.emoji), item);
  return map;
}

// Pages of at most GAME_PICKER.maxReactions games. Splits only between groups when possible.
export function gamePickerPages() {
  const pages = [];
  let current = [];
  const flush = () => {
    if (current.length) {
      pages.push(current);
      current = [];
    }
  };
  for (const group of ROLE_GROUPS) {
    const games = gameList().filter((item) => item.group.key === group.key);
    if (games.length === 0) continue;
    if (current.length > 0 && current.length + games.length > GAME_PICKER.maxReactions) flush();
    for (const game of games) {
      if (current.length >= GAME_PICKER.maxReactions) flush();
      current.push(game);
    }
  }
  flush();
  return pages;
}

export function isGamePickerChannel(channel) {
  return Boolean(channel) && normalize(channel.name) === normalize(GAME_PICKER.channel);
}

function pageFooter(pageIndex, pageCount) {
  return `${GAME_PICKER.footerPrefix}${pageIndex + 1}/${pageCount}`;
}

// Embed for one page: title, one short hint line, then each group as a bold heading with
// one game per line (emoji + name). The line order is the reaction order.
export function buildGamePagePayload(games, pageIndex, pageCount) {
  const lines = [GAME_PICKER.hint, ''];
  let lastGroup = null;
  for (const game of games) {
    if (game.group.key !== lastGroup) {
      if (lastGroup !== null) lines.push('');
      lines.push(`**${game.group.label}**`);
      lastGroup = game.group.key;
    }
    lines.push(game.def.name);
  }
  const title =
    pageCount > 1 && pageIndex > 0 ? `${GAME_PICKER.title} (${pageIndex + 1}/${pageCount})` : GAME_PICKER.title;
  return {
    embeds: [
      new EmbedBuilder()
        .setTitle(title)
        .setDescription(lines.join('\n'))
        .setColor(ROOM0_THEME.color)
        .setFooter({ text: pageFooter(pageIndex, pageCount) }),
    ],
  };
}

export function gamePickerPlan() {
  const pages = gamePickerPages();
  return pages.map((games, pageIndex) => ({
    games,
    footer: pageFooter(pageIndex, pages.length),
    payload: buildGamePagePayload(games, pageIndex, pages.length),
  }));
}

function isPickerMessage(message, botId) {
  if (message.author?.id !== botId) return false;
  const footer = message.embeds?.[0]?.footer?.text ?? '';
  return footer.startsWith(GAME_PICKER.footerPrefix);
}

// Find the channel. Creates it in the PLAYROOM category when missing, with the same
// read-only overwrites as #read-this-first (members can view and react, not post).
export async function ensureGamePickerChannel(guild) {
  const wanted = normalize(GAME_PICKER.channel);
  let channel =
    [...guild.channels.cache.values()].find(
      (c) => TEXT_TYPES.includes(c.type) && normalize(c.name) === wanted,
    ) ?? null;

  const category =
    [...guild.channels.cache.values()].find(
      (c) => c.type === ChannelType.GuildCategory && normalize(c.name) === normalize(GAME_PICKER.category),
    ) ?? null;
  if (!category) {
    return { status: 'blocked', reason: `Category "${GAME_PICKER.category}" was not found.` };
  }

  if (!channel) {
    channel = await guild.channels.create({
      name: GAME_PICKER.channel,
      type: ChannelType.GuildText,
      parent: category.id,
      topic: GAME_PICKER.topic,
      permissionOverwrites: [
        {
          id: guild.id,
          allow: [PermissionFlagsBits.ViewChannel],
          deny: [PermissionFlagsBits.SendMessages],
        },
      ],
      reason: 'Game picker channel: game list with reaction roles',
    });
    return { status: 'created', channel };
  }

  // Keep an existing channel readable but read-only for @everyone.
  const everyone = channel.permissionOverwrites?.cache?.get(guild.id);
  const readOnly = Boolean(everyone) && everyone.deny.has(PermissionFlagsBits.SendMessages);
  if (!readOnly) {
    await channel.permissionOverwrites.edit(guild.id, {
      ViewChannel: true,
      SendMessages: false,
    });
  }
  return { status: 'existing', channel };
}

// Post (or refresh) the game list. Only edits or deletes the bot's own picker messages.
// After each page message exists, the bot adds one reaction per game in list order.
export async function postGamePicker(guild) {
  const ensured = await ensureGamePickerChannel(guild);
  if (ensured.status === 'blocked') return ensured;
  const { channel } = ensured;

  const perms = guild.members.me.permissionsIn(channel);
  const needed = [
    ['View Channels', PermissionFlagsBits.ViewChannels],
    ['Send Messages', PermissionFlagsBits.SendMessages],
    ['Add Reactions', PermissionFlagsBits.AddReactions],
  ].filter(([, bit]) => !perms.has(bit));
  if (needed.length) {
    return {
      status: 'blocked',
      channel,
      reason: `Missing ${needed.map(([name]) => name).join(', ')} in #${channel.name}.`,
    };
  }

  const botId = guild.client.user.id;
  const plan = gamePickerPlan();

  let existing = [];
  try {
    const messages = await channel.messages.fetch({ limit: 100 });
    existing = [...messages.values()]
      .filter((m) => isPickerMessage(m, botId))
      .sort((a, b) => a.createdTimestamp - b.createdTimestamp);
  } catch {
    // Missing Read Message History: treat as an empty channel.
  }

  const sameOrder =
    existing.length === plan.length &&
    existing.every((m, i) => (m.embeds[0]?.footer?.text ?? '') === plan[i].footer);

  const messages = [];
  let status;
  if (sameOrder) {
    for (let i = 0; i < plan.length; i += 1) messages.push(await existing[i].edit(plan[i].payload));
    status = 'updated';
  } else {
    // Remove only the bot's old picker messages, then post the full list in order.
    for (const m of existing) await m.delete().catch(() => {});
    for (const step of plan) messages.push(await channel.send(step.payload));
    status = ensured.status === 'created' ? 'posted' : 'rebuilt';
  }

  // Bot reactions: one per game, in the same order as the lines in the embed.
  const counts = [];
  for (let i = 0; i < plan.length; i += 1) {
    let ok = 0;
    for (const game of plan[i].games) {
      try {
        await messages[i].react(game.emoji);
        ok += 1;
      } catch (error) {
        console.error(`Could not react ${game.emoji} (${game.gameName}):`, error.message);
      }
    }
    counts.push(ok);
  }

  return {
    status,
    channel,
    messages: plan.length,
    games: plan.reduce((sum, step) => sum + step.games.length, 0),
    reactionsPerMessage: counts,
  };
}

// Handle a reaction add/remove on a game picker message. Returns what happened.
// Ignores bots, other channels, other messages and emoji that are not in the game list.
export async function handleGameReaction(reaction, user, type = 'add') {
  const ignored = { status: 'ignored' };
  if (!user || user.bot) return { ...ignored, reason: 'bot' };
  if (!['add', 'remove'].includes(type)) return { ...ignored, reason: 'type' };

  if (reaction.partial) await reaction.fetch().catch(() => {});
  const message = reaction.message;
  if (!message) return { ...ignored, reason: 'no message' };

  const guild = message.guild ?? message.channel?.guild ?? null;
  if (!guild || guild.id !== GUILD_ID) return { ...ignored, reason: 'guild' };

  const botId = message.client?.user?.id ?? reaction.client?.user?.id ?? null;
  if (!botId || !isPickerMessage(message, botId)) return { ...ignored, reason: 'message' };

  const channel = message.channel ?? (await guild.channels.fetch(message.channelId).catch(() => null));
  if (!isGamePickerChannel(channel)) return { ...ignored, reason: 'channel' };

  const item = gameReactionMap().get(emojiKey(reaction.emoji?.name));
  if (!item) return { ...ignored, reason: 'emoji' };

  const role = findRole(guild, item.def);
  if (!role) return { status: 'error', reason: `Role ${item.def.name} is missing.` };

  try {
    const member = await guild.members.fetch(user.id);
    const has = member.roles.cache.has(role.id);
    if (type === 'add') {
      if (has) return { status: 'noop', role, reason: 'already has role' };
      await member.roles.add(role, 'Game picker reaction');
      return { status: 'added', role };
    }
    if (!has) return { status: 'noop', role, reason: 'does not have role' };
    await member.roles.remove(role, 'Game picker reaction');
    return { status: 'removed', role };
  } catch (error) {
    return { status: 'error', role, reason: error.message };
  }
}

async function main() {
  const { client, guild } = await connectGuild();
  try {
    console.log(`Game picker for ${guild.name} (${guild.id})`);
    const result = await postGamePicker(guild);
    if (result.status === 'blocked') {
      console.log(`BLOCKED: ${result.reason}`);
      process.exitCode = 1;
    } else {
      const verb = { posted: 'created channel and posted', updated: 'updated', rebuilt: 'rebuilt' }[result.status] ?? result.status;
      console.log(`#${result.channel.name} (${result.channel.id}): ${verb} ${result.messages} embed message(s).`);
      console.log(`  games on the list: ${result.games}. reactions added per message: ${result.reactionsPerMessage.join(', ')}.`);
      console.log('  channel is read-only for @everyone (members can view and react, not post).');
    }
  } finally {
    client.destroy();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await runCli(main);
}
