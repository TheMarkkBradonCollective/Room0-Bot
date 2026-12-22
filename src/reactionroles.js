// One reaction-role handler and one map for every reaction picker:
// the games list in #🎮・games-you-play (multi-select) and the profile pickers in
// #✿・pick-your-profile (single choice per group).
// A message is known by its embed footer plus the emoji: "<footer>|<emoji key>".
// Anything else (other bots, other channels, other messages, unknown emoji) is ignored.
import { GAME_PICKER, GUILD_ID } from './config.js';
import { PROFILE_GROUPS, PROFILE_PICKER } from './profileconfig.js';
import { profilePickerPlan, profileRoleName } from './profilepicker.js';
import { gamePickerPlan } from './gamepicker.js';
import { emojiKey } from './emoji.js';
import { normalize } from './lib.js';

// Every picker option: which message (footer), which picker, which group, which role.
export function reactionEntries() {
  const entries = [];

  for (const step of gamePickerPlan()) {
    for (const game of step.games) {
      entries.push({
        picker: 'games',
        groupKey: 'games',
        single: false,
        footer: step.footer,
        channel: GAME_PICKER.channel,
        emoji: game.emoji,
        roleName: game.def.name,
      });
    }
  }

  for (const step of profilePickerPlan()) {
    for (const option of step.options) {
      entries.push({
        picker: 'profile',
        groupKey: step.group.key,
        single: true,
        footer: step.footer,
        channel: PROFILE_PICKER.channel,
        emoji: option.emoji,
        roleName: profileRoleName(option),
      });
    }
  }

  return entries;
}

// The one map for all pickers: "<footer>|<emoji key>" -> entry.
export function reactionRoleMap() {
  const map = new Map();
  for (const entry of reactionEntries()) map.set(`${entry.footer}|${emojiKey(entry.emoji)}`, entry);
  return map;
}

// All role names that belong to a single-choice group (for example every country role).
export function groupRoleNames(groupKey) {
  const names = new Map();
  for (const entry of reactionEntries()) {
    if (entry.groupKey === groupKey) names.set(normalize(entry.roleName), entry.roleName);
  }
  return [...names.values()];
}

// Every colour role (existing rose, sky, mint, sunny + the palette). Used by the
// colour buttons in #read-this-first so buttons and reactions switch colours the same way.
export function colourRoleDefs() {
  const group = PROFILE_GROUPS.find((g) => g.key === 'colour');
  return group ? group.options.map((option) => ({ name: profileRoleName(option) })) : [];
}

function findPickerRole(guild, roleName) {
  return guild.roles.cache.find((role) => normalize(role.name) === normalize(roleName)) ?? null;
}

// Handle a reaction add/remove on any picker message. Returns what happened.
export async function handleReactionRole(reaction, user, type = 'add') {
  const ignored = { status: 'ignored' };
  if (!user || user.bot) return { ...ignored, reason: 'bot' };
  if (!['add', 'remove'].includes(type)) return { ...ignored, reason: 'type' };

  if (reaction.partial) await reaction.fetch().catch(() => {});
  const message = reaction.message;
  if (!message) return { ...ignored, reason: 'no message' };

  const guild = message.guild ?? message.channel?.guild ?? null;
  if (!guild || guild.id !== GUILD_ID) return { ...ignored, reason: 'guild' };

  const botId = message.client?.user?.id ?? reaction.client?.user?.id ?? null;
  if (!botId || message.author?.id !== botId) return { ...ignored, reason: 'message' };

  // Only the bot's own picker messages (known by footer) are used.
  const footer = message.embeds?.[0]?.footer?.text ?? '';
  const isGame = footer.startsWith(GAME_PICKER.footerPrefix);
  const isProfile = footer.startsWith(PROFILE_PICKER.footerPrefix);
  if (!isGame && !isProfile) return { ...ignored, reason: 'message' };

  const channel = message.channel ?? (await guild.channels.fetch(message.channelId).catch(() => null));
  const wantedChannel = isGame ? GAME_PICKER.channel : PROFILE_PICKER.channel;
  if (!channel || normalize(channel.name) !== normalize(wantedChannel)) {
    return { ...ignored, reason: 'channel' };
  }

  const entry = reactionRoleMap().get(`${footer}|${emojiKey(reaction.emoji?.name)}`);
  if (!entry) return { ...ignored, reason: 'emoji' };

  const role = findPickerRole(guild, entry.roleName);
  if (!role) return { status: 'error', reason: `Role ${entry.roleName} is missing.` };

  try {
    const member = await guild.members.fetch(user.id);
    const has = member.roles.cache.has(role.id);

    if (type === 'remove') {
      if (!has) return { status: 'noop', role, reason: 'does not have role' };
      await member.roles.remove(role, 'Reaction role picker (reaction removed)');
      return { status: 'removed', role };
    }

    if (has) return { status: 'noop', role, reason: 'already has role' };

    // Single-choice groups: remove the member's other roles in the same group first.
    const removed = [];
    if (entry.single) {
      for (const name of groupRoleNames(entry.groupKey)) {
        if (normalize(name) === normalize(entry.roleName)) continue;
        const other = findPickerRole(guild, name);
        if (other && member.roles.cache.has(other.id)) removed.push(other);
      }
      if (removed.length) await member.roles.remove(removed, 'Reaction role picker (switch option)');
    }

    await member.roles.add(role, 'Reaction role picker (reaction added)');
    return { status: 'added', role, removed: removed.map((r) => r.name) };
  } catch (error) {
    return { status: 'error', role, reason: error.message };
  }
}
