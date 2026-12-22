// Fixes the Community leftovers in Room 0:
// - set the Community rules channel to #read-this-first and the updates channel to #announcements (if Discord allows it)
// - move the uncategorized #rules and #moderator-only into the noticeboard and backroom categories (never deletes)
// - turn the welcome screen on with #read-this-first, #introductions and #room-0 (if Discord allows it)
// Run with: npm run community
import { ChannelType, PermissionFlagsBits } from 'discord.js';
import { COMMUNITY, GUILD_ID } from './config.js';
import { connectGuild, normalize, resolveChannel, runCli } from './lib.js';

function findTextChannel(guild, name) {
  const wanted = normalize(name);
  return (
    guild.channels.cache.find(
      (c) => (c.type === ChannelType.GuildText || c.type === ChannelType.GuildAnnouncement) && normalize(c.name) === wanted,
    ) ?? null
  );
}

function findCategoryByName(guild, name) {
  const wanted = normalize(name);
  return guild.channels.cache.find((c) => c.type === ChannelType.GuildCategory && normalize(c.name) === wanted) ?? null;
}

async function main() {
  const { client, guild: initialGuild } = await connectGuild();
  const failures = [];
  try {
    let guild = initialGuild;
    const me = guild.members.me;
    console.log(`Community feature: ${guild.features.includes('COMMUNITY') ? 'ON' : 'OFF'}`);
    if (!me.permissions.has(PermissionFlagsBits.ManageGuild)) {
      console.log('Bot is missing Manage Server (Manage Guild). Some settings below may fail.');
    }

    // 1. Rules channel + updates channel.
    const rulesChannel = findTextChannel(guild, COMMUNITY.rulesChannel);
    const updatesChannel = findTextChannel(guild, COMMUNITY.updatesChannel);
    const edit = {};
    if (rulesChannel && guild.rulesChannelId !== rulesChannel.id) edit.rulesChannel = rulesChannel.id;
    if (updatesChannel && guild.publicUpdatesChannelId !== updatesChannel.id) edit.publicUpdatesChannel = updatesChannel.id;

    if (!rulesChannel) failures.push(`Channel #${COMMUNITY.rulesChannel} was not found.`);
    if (!updatesChannel) failures.push(`Channel #${COMMUNITY.updatesChannel} was not found.`);

    if (Object.keys(edit).length > 0) {
      try {
        await guild.edit(edit, 'Room 0 community setup: rules and updates channels');
        const updated = await (await client.guilds.fetch(GUILD_ID)).fetch();
        if (edit.rulesChannel) {
          if (updated.rulesChannelId === rulesChannel.id) console.log(`Rules channel: set to #${updated.rulesChannel?.name ?? rulesChannel.name}`);
          else failures.push('Discord did not save the rules channel setting.');
        }
        if (edit.publicUpdatesChannel) {
          if (updated.publicUpdatesChannelId === updatesChannel.id) console.log(`Updates channel: set to #${updated.publicUpdatesChannel?.name ?? updatesChannel.name}`);
          else failures.push('Discord did not save the updates channel setting.');
        }
      } catch (error) {
        failures.push(
          `Discord refused the rules/updates channel setting: ${error.message}. Set it by hand: Server Settings → Community → Rules Channel = #${COMMUNITY.rulesChannel}, Updates Channel = #${COMMUNITY.updatesChannel}.`,
        );
      }
    } else {
      console.log('Rules channel and updates channel were already set.');
    }

    // 2. Move the uncategorized channels (keep their permissions). Never deletes.
    guild = await (await client.guilds.fetch(GUILD_ID)).fetch();
    for (const move of COMMUNITY.channelMoves) {
      const channel = findTextChannel(guild, move.channel);
      const category = findCategoryByName(guild, move.categoryName);
      if (!channel) {
        failures.push(`Channel #${move.channel} was not found, so it was not moved.`);
        continue;
      }
      if (!category) {
        failures.push(`Category ${move.categoryName} was not found, so #${channel.name} was not moved.`);
        continue;
      }
      if (channel.parentId === category.id) {
        console.log(`#${channel.name}: already in ${category.name}.`);
        continue;
      }
      const fromName = channel.parent?.name ?? 'no category';
      try {
        await channel.setParent(category, { lockPermissions: false, reason: 'Room 0 community setup: tidy category' });
        console.log(`#${channel.name}: moved from ${fromName} to ${category.name}.`);
      } catch (error) {
        failures.push(`Could not move #${channel.name} to ${category.name}: ${error.message}`);
      }
    }

    // 3. Welcome screen.
    guild = await (await client.guilds.fetch(GUILD_ID)).fetch();
    if (!guild.features.includes('COMMUNITY')) {
      failures.push('Community is OFF, so the welcome screen cannot be set.');
    } else {
      const welcomeChannels = [];
      for (const item of COMMUNITY.welcomeScreen.channels) {
        const channel = resolveChannel(guild, item.channel);
        if (channel) welcomeChannels.push({ channel: channel.id, description: item.description, emoji: item.emoji });
        else failures.push(`Welcome screen channel #${item.channel} was not found.`);
      }
      if (welcomeChannels.length === 0) {
        failures.push('No welcome screen channels found, so the welcome screen was not set.');
      } else {
        try {
          await guild.editWelcomeScreen({
            enabled: true,
            description: COMMUNITY.welcomeScreen.description,
            welcomeChannels,
          });
          const check = await (await client.guilds.fetch(GUILD_ID)).fetch();
          if (check.features.includes('WELCOME_SCREEN_ENABLED')) {
            console.log(`Welcome screen: ON (${welcomeChannels.length} channels: ${COMMUNITY.welcomeScreen.channels.map((c) => `#${c.channel}`).join(', ')}).`);
          } else {
            failures.push(
              'Discord accepted the welcome screen request, but the welcome screen is still OFF (WELCOME_SCREEN_ENABLED flag is missing). Set it by hand: Server Settings → Welcome Screen → turn it on, add #read-this-first, #introductions and #room-0.',
            );
          }
        } catch (error) {
          failures.push(
            `Discord refused the welcome screen: ${error.message}. Set it by hand: Server Settings → Welcome Screen → turn it on, add #read-this-first, #introductions and #room-0.`,
          );
        }
      }
    }

    // Final state from Discord.
    guild = await (await client.guilds.fetch(GUILD_ID)).fetch();
    console.log('\nCurrent state:');
    console.log(`  Rules channel: ${guild.rulesChannel?.name ?? 'not set'}`);
    console.log(`  Updates channel: ${guild.publicUpdatesChannel?.name ?? 'not set'}`);
    console.log(`  Welcome screen: ${guild.features.includes('WELCOME_SCREEN_ENABLED') ? 'ON (channels: check in the app)' : 'OFF'}`);
    for (const move of COMMUNITY.channelMoves) {
      const channel = findTextChannel(guild, move.channel);
      console.log(`  #${move.channel}: ${channel ? (channel.parent?.name ?? 'no category') : 'not found'}`);
    }

    if (failures.length) {
      console.log('\nStill to fix by hand:');
      for (const line of failures) console.log(`  - ${line}`);
      process.exitCode = 1;
    } else {
      console.log('\nAll community settings are done.');
    }
  } finally {
    client.destroy();
  }
}

await runCli(main);
