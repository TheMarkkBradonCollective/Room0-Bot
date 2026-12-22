// Keeps the bot online for the role buttons, the game role menus, the game picker
// reaction roles and the join-to-create voice rooms. Start with: npm run start
import { ChannelType, MessageFlags } from 'discord.js';
import { CHANNELS, GREETINGS, GUILD_ID, ROLE_GROUPS, ROLES } from './config.js';
import { colourRoleDefs, handleReactionRole } from './reactionroles.js';
import {
  PORTAL_FLAGS,
  appHasFlag,
  buildGameRoleMenuPayloads,
  buildGreetingEmbed,
  createClient,
  fetchAppInfo,
  fetchRoom0Guild,
  findExistingChannel,
  findRole,
  groupRoleChunks,
  normalize,
  requireToken,
  resolveChannel,
  runCli,
} from './lib.js';

const MEMBERS_INTENT_HELP =
  'Server Members Intent is OFF in the Developer Portal, so welcome and goodbye messages are paused. ' +
  'Turn it on: https://discord.com/developers/applications → Room 0 → Bot → Privileged Gateway Intents → Server Members Intent → Save Changes. Then restart the bot.';

// Temporary voice rooms made by the join-to-create hub.
const TEMP_ROOM_REGEX = /^✿・.+['’]s room$/;
const tempOwners = new Map(); // channelId -> memberId

function isTempRoom(channel) {
  return Boolean(channel) && channel.type === ChannelType.GuildVoice && TEMP_ROOM_REGEX.test(channel.name);
}

function getHub(guild) {
  const hubDef = CHANNELS.find((c) => c.joinToCreate);
  return hubDef ? findExistingChannel(guild, hubDef) : null;
}

function tempRoomName(member) {
  const raw = member.displayName ?? member.user.username;
  const clean = raw.replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 80) || 'room';
  // Always "'s room" so TEMP_ROOM_REGEX matches every name (including names ending in s).
  return `✿・${clean}'s room`;
}

async function deleteIfEmpty(channel) {
  if (!isTempRoom(channel)) return;
  if (channel.members.size > 0) return;
  tempOwners.delete(channel.id);
  await channel.delete('Temporary room is empty').catch(() => {});
}

async function handleJoinToCreate(guild, hub, member) {
  // Reuse a room this member already owns (tracked in memory or found by name after a restart).
  let room = null;
  const owned = [...tempOwners.entries()].find(([, ownerId]) => ownerId === member.id);
  if (owned) room = guild.channels.cache.get(owned[0]) ?? null;
  if (!room) room = guild.channels.cache.find((c) => isTempRoom(c) && c.name === tempRoomName(member)) ?? null;
  if (room && room.userLimit > 0 && room.members.size >= room.userLimit) room = null;

  let created = false;
  if (!room) {
    room = await guild.channels.create({
      name: tempRoomName(member),
      type: ChannelType.GuildVoice,
      parent: hub.parentId,
      reason: `Join-to-create room for ${member.user.tag}`,
    });
    created = true;
  }
  tempOwners.set(room.id, member.id);

  try {
    await member.voice.setChannel(room, 'Moved into their temporary room');
  } catch (error) {
    console.error(`Could not move ${member.user.tag} into a room:`, error.message);
    tempOwners.delete(room.id);
    if (created && room.members.size === 0) await room.delete('Temporary room cleanup').catch(() => {});
  }
}

async function cleanupTempRooms(guild) {
  for (const channel of guild.channels.cache.values()) {
    if (isTempRoom(channel) && channel.members.size === 0) {
      await channel.delete('Cleanup: empty temporary room').catch(() => {});
      tempOwners.delete(channel.id);
    }
  }
  const hub = getHub(guild);
  if (hub) await hub.setPosition(0).catch(() => {});
}

async function handleRoleButton(interaction) {
  const reply = (content) => interaction.reply({ content, flags: MessageFlags.Ephemeral }).catch(() => {});

  if (!interaction.inGuild() || interaction.guildId !== GUILD_ID) {
    await reply('This role button only works in Room 0.');
    return;
  }

  const key = interaction.customId.slice('role:'.length);
  const def = ROLES.find((role) => role.kind !== 'group' && normalize(role.name) === key);
  if (!def) {
    await reply('That role is no longer available.');
    return;
  }

  const guild = interaction.guild;
  const role = findRole(guild, def);
  if (!role) {
    await reply(`The role ${def.name} is missing. Ask an admin to run "npm run setup".`);
    return;
  }

  try {
    const member = await guild.members.fetch(interaction.user.id);

    if (member.roles.cache.has(role.id)) {
      await member.roles.remove(role, 'Self-assign role (member clicked the button)');
      await reply(`Removed **${role.name}**.`);
      return;
    }

    if (def.kind === 'color') {
      // Single colour choice across the whole palette (buttons and profile picker agree).
      const otherColors = colourRoleDefs()
        .filter((r) => normalize(r.name) !== normalize(def.name))
        .map((r) => findRole(guild, r))
        .filter((r) => r && member.roles.cache.has(r.id));
      if (otherColors.length) {
        await member.roles.remove(otherColors, 'Switch color role');
      }
    }

    await member.roles.add(role, 'Self-assign role (member clicked the button)');
    await reply(`Added **${role.name}**.`);
  } catch (error) {
    console.error(`Role change failed for ${interaction.user.tag}:`, error.message);
    await reply(
      'I could not change that role. The bot role must be above it in Server Settings → Roles.',
    );
  }
}

async function handleGameSelect(interaction) {
  const reply = (content) => interaction.reply({ content, flags: MessageFlags.Ephemeral }).catch(() => {});

  if (!interaction.inGuild() || interaction.guildId !== GUILD_ID) {
    await reply('This role menu only works in Room 0.');
    return;
  }

  // Custom id: games:<groupKey> or games:<groupKey>:<chunkIndex> when a group has over 25 roles.
  const [groupKey, chunkPart] = interaction.customId.slice('games:'.length).split(':');
  const chunkIndex = Number.parseInt(chunkPart ?? '0', 10) || 0;
  const group = ROLE_GROUPS.find((g) => g.key === groupKey);
  const defs = groupRoleChunks(groupKey)[chunkIndex] ?? [];
  if (!group || defs.length === 0) {
    await reply('That role group is no longer available.');
    return;
  }

  const guild = interaction.guild;
  try {
    const member = await guild.members.fetch(interaction.user.id);
    const selected = new Set(interaction.values);
    const toAdd = [];
    const toRemove = [];

    for (const def of defs) {
      const role = findRole(guild, def);
      if (!role) continue;
      const wants = selected.has(normalize(def.name));
      const has = member.roles.cache.has(role.id);
      if (wants && !has) toAdd.push(role);
      if (!wants && has) toRemove.push(role);
    }

    if (toAdd.length) await member.roles.add(toAdd, 'Self-assign game roles (menu)');
    if (toRemove.length) await member.roles.remove(toRemove, 'Self-assign game roles (menu)');

    const names = defs.filter((d) => selected.has(normalize(d.name))).map((d) => d.name);
    await reply(
      names.length
        ? `Saved your ${group.label} roles: ${names.join(', ')}.`
        : `Cleared your ${group.label} roles.`,
    );
  } catch (error) {
    console.error(`Game role menu failed for ${interaction.user.tag}:`, error.message);
    await reply(
      'I could not change those roles. The bot role must be above them in Server Settings → Roles.',
    );
  }
}

// Button under the shared menus: opens a private copy of all group menus with the
// member's current roles already selected (the defaults). Works across both pages.
async function handleMyRolesButton(interaction) {
  const reply = (content) =>
    (interaction.replied || interaction.deferred
      ? interaction.followUp({ content, flags: MessageFlags.Ephemeral })
      : interaction.reply({ content, flags: MessageFlags.Ephemeral })
    ).catch(() => {});

  if (!interaction.inGuild() || interaction.guildId !== GUILD_ID) {
    await reply('This button only works in Room 0.');
    return;
  }

  try {
    const member = await interaction.guild.members.fetch(interaction.user.id);
    const payloads = buildGameRoleMenuPayloads({ member });
    for (let i = 0; i < payloads.length; i += 1) {
      const payload = { ...payloads[i], flags: MessageFlags.Ephemeral };
      if (i === 0) await interaction.reply(payload);
      else await interaction.followUp(payload);
    }
  } catch (error) {
    console.error(`My roles button failed for ${interaction.user.tag}:`, error.message);
    await reply('I could not open your roles right now. Please try again.');
  }
}

function greetingValues(member, guild) {
  const rules = resolveChannel(guild, 'read-this-first');
  const intro = resolveChannel(guild, 'introductions');
  return {
    mention: `<@${member.id}>`,
    username: member.user.username,
    displayName: member.displayName ?? member.user.username,
    server: guild.name,
    rulesChannel: rules ? `<#${rules.id}>` : '#read-this-first',
    introChannel: intro ? `<#${intro.id}>` : '#introductions',
  };
}

// Welcome message on join: one mention of the new member, no server-wide pings.
async function handleMemberJoin(member) {
  const guild = member.guild;
  try {
    const channel = resolveChannel(guild, GREETINGS.channel);
    if (!channel) {
      console.warn(`Welcome message skipped: channel #${GREETINGS.channel} was not found.`);
      return;
    }
    const embed = buildGreetingEmbed(
      GREETINGS.join,
      greetingValues(member, guild),
      member.user.displayAvatarURL({ size: 256 }),
    );
    await channel.send({ embeds: [embed], allowedMentions: { parse: [], users: [member.id] } });
  } catch (error) {
    console.error(`Welcome message failed for ${member.user.tag}:`, error.message);
  }
}

// Goodbye message on leave: username only, no mentions.
async function handleMemberLeave(member) {
  const guild = member.guild;
  try {
    const channel = resolveChannel(guild, GREETINGS.channel);
    if (!channel) {
      console.warn(`Goodbye message skipped: channel #${GREETINGS.channel} was not found.`);
      return;
    }
    const embed = buildGreetingEmbed(
      GREETINGS.leave,
      greetingValues(member, guild),
      member.user.displayAvatarURL({ size: 256 }),
    );
    await channel.send({ embeds: [embed], allowedMentions: { parse: [] } });
  } catch (error) {
    console.error(`Goodbye message failed for ${member.user?.tag ?? member.id}:`, error.message);
  }
}

async function main() {
  const token = requireToken();
  const app = await fetchAppInfo(token);
  const membersIntent = appHasFlag(app, PORTAL_FLAGS.GUILD_MEMBERS);
  const client = createClient({ guildMembers: membersIntent });

  client.on('guildMemberAdd', async (member) => {
    if (member.guild.id !== GUILD_ID) return;
    await handleMemberJoin(member);
  });

  client.on('guildMemberRemove', async (member) => {
    if (member.guild.id !== GUILD_ID) return;
    await handleMemberLeave(member);
  });

  client.on('interactionCreate', async (interaction) => {
    if (interaction.isButton() && interaction.customId === 'myroles:open') {
      await handleMyRolesButton(interaction);
      return;
    }
    if (interaction.isButton() && interaction.customId.startsWith('role:')) {
      await handleRoleButton(interaction);
      return;
    }
    if (interaction.isStringSelectMenu() && interaction.customId.startsWith('games:')) {
      await handleGameSelect(interaction);
    }
  });

  // Reaction pickers (games and profile): react to get the role, remove the reaction to
  // remove it. Single-choice groups switch the role. Bots, other channels, other messages
  // and unknown emoji are ignored.
  client.on('messageReactionAdd', async (reaction, user) => {
    try {
      await handleReactionRole(reaction, user, 'add');
    } catch (error) {
      console.error('Reaction picker add error:', error.message);
    }
  });

  client.on('messageReactionRemove', async (reaction, user) => {
    try {
      await handleReactionRole(reaction, user, 'remove');
    } catch (error) {
      console.error('Reaction picker remove error:', error.message);
    }
  });

  // Join-to-create: hub -> temporary room named after the member -> delete when empty.
  client.on('voiceStateUpdate', async (oldState, newState) => {
    const guild = newState.guild;
    if (guild.id !== GUILD_ID) return;
    try {
      const leftId = oldState.channelId;
      if (leftId && leftId !== newState.channelId) {
        const left = oldState.channel ?? guild.channels.cache.get(leftId);
        await deleteIfEmpty(left);
      }

      const member = newState.member ?? oldState.member;
      if (!member || member.user.bot) return;
      if (newState.channelId && newState.channelId !== oldState.channelId) {
        const hub = getHub(guild);
        if (hub && newState.channelId === hub.id) await handleJoinToCreate(guild, hub, member);
      }
    } catch (error) {
      console.error('Join-to-create error:', error.message);
    }
  });

  client.on('channelDelete', (channel) => {
    if (channel?.id) tempOwners.delete(channel.id);
  });

  await client.login(token);
  try {
    const guild = await fetchRoom0Guild(client);
    await cleanupTempRooms(guild);
    console.log(`Room 0 Bot is online as ${client.user.tag}.`);
    console.log(`Connected to ${guild.name} (${guild.id}).`);
    console.log('Role buttons, game role menus, game and profile picker reactions and join-to-create rooms are active.');
    if (membersIntent) {
      console.log(`Welcome and goodbye messages are active in #${GREETINGS.channel}.`);
    } else {
      console.warn(MEMBERS_INTENT_HELP);
    }
    console.log('Keep this running and press Ctrl+C to stop.');
  } catch (error) {
    console.error(error.message);
    client.destroy();
    process.exitCode = 1;
    return;
  }

  const stop = () => {
    client.destroy();
    process.exit(0);
  };
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
}

await runCli(main);
