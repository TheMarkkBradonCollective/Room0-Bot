// Profile pickers for #✿・pick-your-profile (in 👥 PEOPLE):
// one embed per group, one reaction per option, single choice for every group.
// Reuses existing roles with the same name (e.g. 🌹 ROSE) and creates the missing ones.
// The channel is read-only for members; the bot adds every reaction.
// Run with: npm run profilepicker
import { pathToFileURL } from 'node:url';
import { ChannelType, EmbedBuilder, PermissionFlagsBits } from 'discord.js';
import { ROOM0_THEME } from './config.js';
import { PROFILE_GROUPS, PROFILE_PICKER } from './profileconfig.js';
import { connectGuild, findRole, normalize, runCli, TEXT_TYPES } from './lib.js';
import { emojiKey } from './emoji.js';

// Role name for an option: "<emoji> <LABEL IN CAPS>", e.g. "🇺🇸 UNITED STATES".
export function profileRoleName(option) {
  return `${option.emoji} ${String(option.label).toUpperCase()}`;
}

// Pages of at most 20 options for each group (Discord reaction limit).
export function profileGroupPages(group) {
  const pages = [];
  for (let i = 0; i < group.options.length; i += PROFILE_PICKER.maxReactions) {
    pages.push(group.options.slice(i, i + PROFILE_PICKER.maxReactions));
  }
  return pages;
}

function profileFooter(groupKey, pageIndex, pageCount) {
  return `${PROFILE_PICKER.footerPrefix}${groupKey} · ${pageIndex + 1}/${pageCount}`;
}

// Embed: title, one option per line (emoji + name), then one short instruction line.
export function buildProfilePagePayload(group, options, pageIndex, pageCount) {
  const lines = options.map((option) => `${option.emoji} ${option.label}`);
  lines.push('', group.hint);
  const title = pageCount > 1 ? `${group.title} (${pageIndex + 1}/${pageCount})` : group.title;
  return {
    embeds: [
      new EmbedBuilder()
        .setTitle(title)
        .setDescription(lines.join('\n'))
        .setColor(ROOM0_THEME.color)
        .setFooter({ text: profileFooter(group.key, pageIndex, pageCount) }),
    ],
  };
}

// All profile picker messages, top to bottom: groups in config order, pages in order.
export function profilePickerPlan() {
  const plan = [];
  for (const group of PROFILE_GROUPS) {
    const pages = profileGroupPages(group);
    pages.forEach((options, pageIndex) => {
      plan.push({
        group,
        options,
        footer: profileFooter(group.key, pageIndex, pages.length),
        payload: buildProfilePagePayload(group, options, pageIndex, pages.length),
      });
    });
  }
  return plan;
}

// Create the missing roles. Existing roles (same name ignoring emoji/spacing/case) are reused.
export async function ensureProfileRoles(guild) {
  const created = [];
  const reused = [];
  for (const group of PROFILE_GROUPS) {
    for (const option of group.options) {
      const def = { name: profileRoleName(option) };
      if (findRole(guild, def)) {
        reused.push(def.name);
        continue;
      }
      try {
        const role = await guild.roles.create({
          name: def.name,
          ...(option.color ? { colors: { primaryColor: option.color } } : {}),
          hoist: false,
          mentionable: false,
          permissions: [],
          reason: 'Profile picker role',
        });
        created.push(role.name);
      } catch (error) {
        console.error(`Could not create role ${def.name}:`, error.message);
      }
    }
  }
  return { created, reused };
}

// Find the channel. Creates it in the PEOPLE category when missing, read-only for @everyone
// (members can view and react, not post), same as #read-this-first.
export async function ensureProfileChannel(guild) {
  const wanted = normalize(PROFILE_PICKER.channel);
  let channel =
    [...guild.channels.cache.values()].find(
      (c) => TEXT_TYPES.includes(c.type) && normalize(c.name) === wanted,
    ) ?? null;

  const category =
    [...guild.channels.cache.values()].find(
      (c) => c.type === ChannelType.GuildCategory && normalize(c.name) === normalize(PROFILE_PICKER.category),
    ) ?? null;
  if (!category) {
    return { status: 'blocked', reason: `Category "${PROFILE_PICKER.category}" was not found.` };
  }

  if (!channel) {
    channel = await guild.channels.create({
      name: PROFILE_PICKER.channel,
      type: ChannelType.GuildText,
      parent: category.id,
      topic: PROFILE_PICKER.topic,
      permissionOverwrites: [
        {
          id: guild.id,
          allow: [PermissionFlagsBits.ViewChannel],
          deny: [PermissionFlagsBits.SendMessages],
        },
      ],
      reason: 'Profile picker channel: reaction roles',
    });
    return { status: 'created', channel };
  }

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

function isPickerMessage(message, botId) {
  if (message.author?.id !== botId) return false;
  const footer = message.embeds?.[0]?.footer?.text ?? '';
  return footer.startsWith(PROFILE_PICKER.footerPrefix);
}

// Create missing roles, then post or refresh the profile picker embeds and reactions.
export async function postProfilePicker(guild) {
  const rolesResult = await ensureProfileRoles(guild);
  const ensured = await ensureProfileChannel(guild);
  if (ensured.status === 'blocked') return { ...ensured, rolesResult };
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
      rolesResult,
      reason: `Missing ${needed.map(([name]) => name).join(', ')} in #${channel.name}.`,
    };
  }

  const botId = guild.client.user.id;
  const plan = profilePickerPlan();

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
    // Remove only the bot's old profile picker messages, then post the full list in order.
    for (const m of existing) await m.delete().catch(() => {});
    for (const step of plan) messages.push(await channel.send(step.payload));
    status = ensured.status === 'created' ? 'posted' : 'rebuilt';
  }

  // Bot reactions: one per option, in the same order as the lines in the embed.
  const counts = [];
  for (let i = 0; i < plan.length; i += 1) {
    let ok = 0;
    for (const option of plan[i].options) {
      try {
        await messages[i].react(option.emoji);
        ok += 1;
      } catch (error) {
        console.error(`Could not react ${option.emoji} (${option.label}):`, error.message);
      }
    }
    counts.push(ok);
  }

  // Discord shows reactions in the order they were added. If an older run left them out
  // of line order, remove the bot's reactions on that message and add them again in order.
  let orderFixed = 0;
  for (let i = 0; i < plan.length; i += 1) {
    const desired = plan[i].options.map((option) => option.emoji);
    const current = [...messages[i].reactions.cache.values()];
    const inOrder =
      current.length === desired.length &&
      current.every((r, j) => emojiKey(r.emoji.name) === emojiKey(desired[j]));
    if (inOrder) continue;
    for (const r of current) {
      if (r.me) await r.users.remove(guild.client.user.id).catch(() => {});
    }
    for (const emoji of desired) {
      await messages[i].react(emoji).catch((error) => {
        console.error(`Could not react ${emoji} again:`, error.message);
      });
    }
    orderFixed += 1;
  }

  return {
    status,
    channel,
    rolesResult,
    orderFixed,
    messages: plan.length,
    pages: plan.map((step) => ({
      footer: step.footer,
      title: step.payload.embeds[0].toJSON().title,
      options: step.options.length,
      reactions: counts[plan.indexOf(step)],
    })),
  };
}

async function main() {
  const { client, guild } = await connectGuild();
  try {
    console.log(`Profile picker for ${guild.name} (${guild.id})`);
    const result = await postProfilePicker(guild);
    console.log(`Roles created: ${result.rolesResult.created.length}, reused: ${result.rolesResult.reused.length}`);
    if (result.status === 'blocked') {
      console.log(`BLOCKED: ${result.reason}`);
      process.exitCode = 1;
    } else {
      const verb = { posted: 'created channel and posted', updated: 'updated', rebuilt: 'rebuilt' }[result.status] ?? result.status;
      console.log(`#${result.channel.name} (${result.channel.id}): ${verb} ${result.messages} embed message(s).`);
      for (const page of result.pages) {
        console.log(`  ${page.title} [${page.footer}]: ${page.options} options, ${page.reactions} reactions`);
      }
      console.log('  channel is read-only for @everyone (members can view and react, not post).');
    }
  } finally {
    client.destroy();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await runCli(main);
}
