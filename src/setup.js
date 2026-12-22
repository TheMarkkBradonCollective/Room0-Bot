// Upgrade Room 0 into a community hangout.
// Safe to run more than once: it reuses existing categories, channels and roles, and never deletes
// or renames anything. Existing channels that match the plan are moved into the right category.
import { ChannelType, PermissionFlagsBits } from 'discord.js';
import { CATEGORIES, CHANNELS, GUILD_ID, ROLES } from './config.js';
import {
  connectGuild,
  findCategory,
  findExistingChannel,
  findChannelDuplicates,
  findRole,
  postRoleMenu,
  postRules,
  permissionReport,
  runCli,
} from './lib.js';

async function main() {
  const { client, guild } = await connectGuild();
  try {
    const perms = permissionReport(guild);
    const canChannels = perms.has('Manage Channels');
    const canRoles = perms.has('Manage Roles');
    const canSend = perms.has('Send Messages');
    const canView = perms.has('View Channels');

    const createdCategories = [];
    const reusedCategories = [];
    const createdChannels = [];
    const reusedChannels = [];
    const moved = [];
    const createdRoles = [];
    const reusedRoles = [];
    const duplicates = [];
    const warnings = [];
    const failures = [];

    console.log(`Room 0 setup: ${guild.name} (${guild.id})`);
    console.log(`Bot role: ${guild.members.me.roles.highest.name}`);
    if (perms.missing.length) {
      console.log(`\nMissing bot permissions: ${perms.missing.join(', ')}`);
      console.log('I will do what I can and list what was skipped at the end.');
    }
    if (perms.missingRecommended.length) {
      console.log(`Optional permissions missing: ${perms.missingRecommended.join(', ')} (some checks are skipped).`);
    }
    console.log('');

    // 1. Categories
    const categoryIds = new Map();
    for (const def of CATEGORIES) {
      let category = findCategory(guild, def);
      if (category) {
        reusedCategories.push(category.name);
      } else if (!canChannels) {
        failures.push(`Category "${def.name}" not created: missing Manage Channels.`);
        continue;
      } else {
        try {
          category = await guild.channels.create({
            name: def.name,
            type: ChannelType.GuildCategory,
            reason: 'Room 0 setup: hangout categories',
          });
          createdCategories.push(category.name);
        } catch (error) {
          failures.push(`Category "${def.name}" not created: ${error.message}`);
          continue;
        }
      }
      categoryIds.set(def.key, category.id);
    }

    // 2. Channels
    const reportedDuplicates = new Set();
    for (const def of CHANNELS) {
      const existing = findExistingChannel(guild, def);
      for (const duplicate of findChannelDuplicates(guild, def, existing)) {
        if (reportedDuplicates.has(duplicate.id)) continue;
        reportedDuplicates.add(duplicate.id);
        duplicates.push(`#${duplicate.name} (id ${duplicate.id}) in "${duplicate.parent?.name ?? 'no category'}"`);
      }

      const targetId = categoryIds.get(def.category);
      const targetName =
        CATEGORIES.find((c) => c.key === def.category)?.name ?? def.category.toUpperCase();

      if (existing) {
        reusedChannels.push(`#${existing.name}`);
        if (targetId && existing.parentId !== targetId) {
          const from = existing.parent?.name ?? 'no category';
          if (!canChannels) {
            failures.push(`#${existing.name} not moved from "${from}" to "${targetName}": missing Manage Channels.`);
          } else {
            try {
              await existing.setParent(targetId, {
                lockPermissions: false,
                reason: 'Room 0 setup: move to the right category',
              });
              moved.push(`#${existing.name}: "${from}" → "${targetName}"`);
            } catch (error) {
              failures.push(`#${existing.name} not moved: ${error.message}`);
            }
          }
        }
        continue;
      }

      if (!canChannels) {
        failures.push(`Channel "${def.name}" not created: missing Manage Channels.`);
        continue;
      }
      if (!targetId) {
        failures.push(`Channel "${def.name}" not created: category "${targetName}" is missing.`);
        continue;
      }
      try {
        const overwrites = def.readOnly
          ? [
              {
                id: guild.id,
                allow: [PermissionFlagsBits.ViewChannel],
                deny: [PermissionFlagsBits.SendMessages],
              },
            ]
          : undefined;
        const channel = await guild.channels.create({
          name: def.name,
          type: def.type === 'voice' ? ChannelType.GuildVoice : ChannelType.GuildText,
          parent: targetId,
          ...(def.topic ? { topic: def.topic } : {}),
          ...(overwrites ? { permissionOverwrites: overwrites } : {}),
          reason: 'Room 0 setup: hangout channels',
        });
        createdChannels.push(`${def.type === 'voice' ? '[voice]' : '#'} ${channel.name}`);
      } catch (error) {
        failures.push(`Channel "${def.name}" not created: ${error.message}`);
      }
    }

    // 3. Self-assign roles
    if (!canRoles) {
      failures.push('Self-assign roles not created or checked: missing Manage Roles.');
    } else {
      for (const def of ROLES) {
        if (findRole(guild, def)) {
          reusedRoles.push(def.name);
          continue;
        }
        try {
          const role = await guild.roles.create({
            name: def.name,
            ...(def.color ? { colors: { primaryColor: def.color } } : {}),
            hoist: false,
            mentionable: false,
            permissions: [],
            reason: 'Room 0 setup: self-assign role',
          });
          createdRoles.push(role.name);
          if (role.position >= guild.members.me.roles.highest.position) {
            warnings.push(
              `Bot role "${guild.members.me.roles.highest.name}" is not above "${role.name}". Move the bot role up in Server Settings → Roles, or members cannot pick this role.`,
            );
          }
        } catch (error) {
          failures.push(`Role "${def.name}" not created: ${error.message}`);
        }
      }
    }

    // 4. Rules + role picker in #read-this-first, and game role menus in #pick-your-roles
    let rulesResult;
    let roleMenuResult;
    if (!canView || !canSend) {
      const reason = `Missing ${!canView ? 'View Channels' : 'Send Messages'}.`;
      rulesResult = { status: 'blocked', reason };
      roleMenuResult = { status: 'blocked', reason };
    } else {
      rulesResult = await postRules(guild);
      roleMenuResult = await postRoleMenu(guild);
    }

    // Summary
    console.log('SUMMARY');
    console.log(`Categories created: ${createdCategories.join(', ') || 'none'}`);
    console.log(`Categories reused: ${reusedCategories.join(', ') || 'none'}`);
    console.log(`Channels created: ${createdChannels.join(', ') || 'none'}`);
    console.log(`Channels reused: ${reusedChannels.join(', ') || 'none'}`);
    console.log(`Channels moved: ${moved.length ? '' : 'none'}`);
    for (const item of moved) console.log(`  - ${item}`);
    console.log(`Roles created: ${createdRoles.join(', ') || 'none'}`);
    console.log(`Roles reused: ${reusedRoles.join(', ') || 'none'}`);
    if (rulesResult.status === 'posted') {
      console.log(
        `Rules message: posted in #${rulesResult.channel.name}, with the role picker under it${rulesResult.plain ? ' as plain text (missing Embed Links)' : ''}.`,
      );
    } else if (rulesResult.status === 'updated') {
      console.log(`Rules and role buttons: updated in #${rulesResult.channel.name}.`);
    } else {
      console.log(`Rules and role buttons: NOT posted. ${rulesResult.reason}`);
    }
    if (roleMenuResult.status === 'posted') {
      console.log(
        `Game role menu: posted in #${roleMenuResult.channel.name} (${roleMenuResult.pages} message${roleMenuResult.pages === 1 ? '' : 's'})${roleMenuResult.plain ? ' as plain text (missing Embed Links)' : ''}.`,
      );
    } else if (roleMenuResult.status === 'updated') {
      console.log(
        `Game role menu: updated in #${roleMenuResult.channel.name} (${roleMenuResult.pages} message${roleMenuResult.pages === 1 ? '' : 's'}).`,
      );
    } else {
      console.log(`Game role menu: NOT posted. ${roleMenuResult.reason}`);
    }
    if (duplicates.length) {
      console.log('Duplicate matches left untouched (check and remove or merge them by hand if you want):');
      for (const item of duplicates) console.log(`  - ${item}`);
    }
    if (warnings.length) {
      console.log('WARNINGS');
      for (const item of warnings) console.log(`  - ${item}`);
    }
    if (failures.length) {
      console.log('COULD NOT DO');
      for (const item of failures) console.log(`  - ${item}`);
    }
    console.log('');
    console.log('Next: run "npm run start" and keep it running so the role buttons answer clicks.');
    console.log('Guild checked: ' + GUILD_ID);
    if (failures.length) process.exitCode = 1;
  } finally {
    client.destroy();
  }
}

await runCli(main);
