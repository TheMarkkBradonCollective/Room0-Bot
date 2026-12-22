// Read-only audit of Room 0.
// Lists categories, channels, roles, key settings, and what is missing for the hangout plan.
import { PermissionFlagsBits } from 'discord.js';
import { CATEGORIES, CHANNELS, ROLES, GUILD_ID } from './config.js';
import {
  connectGuild,
  findCategory,
  findExistingChannel,
  findChannelDuplicates,
  findRole,
  channelHasMarker,
  channelTypeLabel,
  permissionReport,
  runCli,
} from './lib.js';

function permissionSummary(permissions) {
  const names = permissions.toArray();
  if (names.length === 0) return 'none';
  if (names.length > 6) return `${names.length} permissions (${names.slice(0, 6).join(', ')}, ...)`;
  return names.join(', ');
}

function channelLabel(channel) {
  if (channel.type === 4) return `[category] ${channel.name}`;
  const prefix = channel.type === 2 ? '[voice]' : channel.type === 5 ? '[announcement]' : '#';
  return `${prefix} ${channel.name}`;
}

async function main() {
  const { client, guild } = await connectGuild();
  try {
    const perms = permissionReport(guild);
    const owner = await guild.fetchOwner();

    console.log(`AUDIT: Room 0 (${guild.name})`);
    console.log(`Guild id: ${guild.id}`);
    console.log(`Owner: ${owner.user.tag}`);
    console.log(`Members: ${guild.memberCount}`);
    console.log('');

    console.log('KEY SETTINGS');
    console.log(`  Community feature: ${guild.features.includes('COMMUNITY') ? 'ON' : 'OFF'}`);
    console.log(`  Verification level: ${guild.verificationLevel}`);
    console.log(`  Default notifications: ${guild.defaultMessageNotifications}`);
    console.log(`  Explicit content filter: ${guild.explicitContentFilter}`);
    console.log(`  Preferred locale: ${guild.preferredLocale}`);
    console.log(`  System channel: ${guild.systemChannel?.name ?? 'not set'}`);
    console.log(`  Rules channel: ${guild.rulesChannel?.name ?? 'not set'}`);
    console.log(`  Updates channel: ${guild.publicUpdatesChannel?.name ?? 'not set'}`);
    console.log(`  AFK channel: ${guild.afkChannel?.name ?? 'not set'} (timeout ${guild.afkTimeout}s)`);
    console.log(`  Boosts: tier ${guild.premiumTier}, ${guild.premiumSubscriptionCount ?? 0} boosts`);
    console.log(`  Welcome screen: ${guild.welcomeScreen ? 'ON' : 'OFF'}`);
    if (guild.welcomeScreen) {
      console.log(`    Description: ${guild.welcomeScreen.description ?? 'not set'}`);
      for (const entry of guild.welcomeScreen.welcomeChannels) {
        console.log(`    - #${entry.channel?.name ?? entry.channelId}: ${entry.description ?? ''}`);
      }
    }
    console.log(
      `  Bot permissions missing: ${perms.missing.length ? perms.missing.join(', ') : 'none'}`,
    );
    if (perms.missingRecommended.length) {
      console.log(`  Optional permissions missing: ${perms.missingRecommended.join(', ')}`);
    }
    console.log('');

    console.log('CATEGORIES AND CHANNELS');
    const categories = [...guild.channels.cache.filter((c) => c.type === 4).values()].sort(
      (a, b) => a.position - b.position,
    );
    for (const category of categories) {
      console.log(`  [category] ${category.name} (id ${category.id})`);
      const children = [...category.children.cache.values()].sort((a, b) => a.position - b.position);
      if (children.length === 0) console.log('    (empty)');
      for (const channel of children) {
        const extra = [];
        if (channel.topic) extra.push(`topic: ${channel.topic}`);
        if (channel.nsfw) extra.push('NSFW');
        if (channel.type === 2) {
          extra.push(`limit ${channel.userLimit || 'none'}`);
        }
        console.log(
          `    ${channelLabel(channel)} (id ${channel.id})${extra.length ? ` — ${extra.join('; ')}` : ''}`,
        );
      }
    }
    const orphans = [...guild.channels.cache.values()]
      .filter((c) => c.type !== 4 && !c.parentId)
      .sort((a, b) => a.position - b.position);
    console.log(`  [no category] (${orphans.length})`);
    for (const channel of orphans) {
      console.log(`    ${channelLabel(channel)} (id ${channel.id})`);
    }
    console.log(
      `  Total: ${categories.length} categories, ${guild.channels.cache.size - categories.length} channels`,
    );
    console.log('');

    console.log('ROLES (top to bottom)');
    const roles = [...guild.roles.cache.values()].sort((a, b) => b.position - a.position);
    for (const role of roles) {
      const flags = [];
      if (role.managed) flags.push('managed by app');
      if (role.hoist) flags.push('shown separately');
      if (role.mentionable) flags.push('mentionable');
      if (role.color) flags.push(`#${role.color.toString(16).padStart(6, '0')}`);
      if (role.id !== guild.id) flags.push(`perms: ${permissionSummary(role.permissions)}`);
      console.log(`  @${role.name} (id ${role.id})${flags.length ? ` — ${flags.join('; ')}` : ''}`);
    }
    console.log('');

    // Compare the server against the hangout plan.
    const missing = [];
    const wrongCategory = [];
    const duplicates = [];
    const plannedChannelIds = new Set();

    for (const category of CATEGORIES) {
      if (!findCategory(guild, category)) missing.push(`Category "${category.name}"`);
    }

    for (const def of CHANNELS) {
      const existing = findExistingChannel(guild, def);
      for (const duplicate of findChannelDuplicates(guild, def, existing)) {
        duplicates.push(`${channelLabel(duplicate)} (id ${duplicate.id})`);
      }
      if (!existing) {
        missing.push(`${def.type === 'voice' ? '[voice]' : '#'} ${def.name}`);
        continue;
      }
      plannedChannelIds.add(existing.id);
      const target = findCategory(guild, CATEGORIES.find((c) => c.key === def.category));
      if (target && existing.parentId !== target.id) {
        wrongCategory.push(`#${existing.name}: under "${existing.parent?.name ?? 'no category'}", should be "${target.name}"`);
      }
    }

    for (const def of ROLES) {
      if (!findRole(guild, def)) missing.push(`Role "${def.name}"`);
    }

    if (!guild.features.includes('COMMUNITY')) {
      missing.push('Community feature (optional: Server Settings → Enable Community)');
    }
    if (!guild.rulesChannel) missing.push('Rules channel setting (Server Settings → Rules Screening / Onboarding)');
    if (!guild.welcomeScreen) missing.push('Welcome screen (set it after enabling Community)');

    const startHere = findExistingChannel(guild, CHANNELS.find((c) => c.name === 'start-here'));
    let rulesStatus = 'not posted (no #read-this-first channel)';
    if (startHere) {
      const has = await channelHasMarker(startHere, 'Room 0 · rules');
      rulesStatus = has ? `posted in #${startHere.name}` : `not posted in #${startHere.name}`;
    }

    const pickRolesDef = CHANNELS.find((c) => c.name === '✿・pick-your-roles');
    const pickRolesChannel = pickRolesDef ? findExistingChannel(guild, pickRolesDef) : null;
    let roleMenuStatus = 'not posted (no #pick-your-roles channel)';
    if (pickRolesChannel) {
      const has = await channelHasMarker(pickRolesChannel, 'Room 0 · roles');
      roleMenuStatus = has ? `posted in #${pickRolesChannel.name}` : `not posted in #${pickRolesChannel.name}`;
    }

    console.log('WHAT IS MISSING (compared with the hangout plan)');
    if (missing.length === 0 && wrongCategory.length === 0 && duplicates.length === 0) {
      console.log('  Nothing. Everything in the plan is in place.');
    }
    if (missing.length) {
      console.log('  To add:');
      for (const item of missing) console.log(`    - ${item}`);
    }
    if (wrongCategory.length) {
      console.log('  Existing channels in the wrong category (setup would move them):');
      for (const item of wrongCategory) console.log(`    - ${item}`);
    }
    if (duplicates.length) {
      console.log('  Duplicate matches (left untouched by setup):');
      for (const item of duplicates) console.log(`    - ${item}`);
    }
    console.log(`  Rules and role buttons message: ${rulesStatus}`);
    console.log(`  Game role menu message: ${roleMenuStatus}`);
    console.log('');

    const extras = [...guild.channels.cache.values()]
      .filter((c) => c.type !== 4 && !plannedChannelIds.has(c.id))
      .sort((a, b) => (a.parentId ?? '').localeCompare(b.parentId ?? '') || a.position - b.position);
    console.log(`EXISTING CHANNELS OUTSIDE THE PLAN (kept as they are): ${extras.length}`);
    for (const channel of extras) {
      console.log(`  ${channelLabel(channel)} (id ${channel.id}) in "${channel.parent?.name ?? 'no category'}"`);
    }
  } finally {
    client.destroy();
  }
}

await runCli(main);
