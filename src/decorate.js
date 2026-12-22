// Decorate channel names in the Friendr style: "✿・name" for text, "🔊・NAME" for
// voice rooms that already have the speaker emoji. Safe to run again. Never deletes.
// #read-this-first and #announcements are not touched. The join-to-create hub goes to
// the top of the voice section.
import { ChannelType } from 'discord.js';
import { CHANNELS, RENAMES } from './config.js';
import { connectGuild, findExistingChannel, normalize, runCli } from './lib.js';

async function main() {
  const { client, guild } = await connectGuild();
  try {
    const renamed = [];
    const skipped = [];
    const missing = [];
    const failures = [];

    for (const [from, to, type] of RENAMES) {
      const types =
        type === 'voice' ? [ChannelType.GuildVoice] : [ChannelType.GuildText, ChannelType.GuildAnnouncement];
      const current =
        guild.channels.cache.find((c) => types.includes(c.type) && c.name === from) ??
        guild.channels.cache.find((c) => types.includes(c.type) && normalize(c.name) === normalize(from));

      if (!current) {
        missing.push(from);
        continue;
      }
      if (current.name === to) {
        skipped.push(`${current.name} (already decorated)`);
        continue;
      }
      if (current.id === guild.channels.cache.find((c) => normalize(c.name) === normalize('read-this-first'))?.id) {
        skipped.push(`${current.name} (protected)`);
        continue;
      }
      const before = current.name;
      try {
        await current.setName(to, 'Room 0 decoration: Friendr-style prefix and separator');
        renamed.push(`${before}  →  ${to}`);
      } catch (error) {
        failures.push(`${before} not renamed: ${error.message}`);
      }
    }

    // Keep the join-to-create hub at the top of the voice section.
    const hubDef = CHANNELS.find((c) => c.joinToCreate);
    const hub = hubDef ? findExistingChannel(guild, hubDef) : null;
    if (hub) {
      try {
        await hub.setPosition(0, { reason: 'Room 0: keep join-to-create at the top of the voice section' });
      } catch (error) {
        failures.push(`Hub not moved to the top: ${error.message}`);
      }
    }

    console.log('DECORATION');
    console.log(`Renamed: ${renamed.length}`);
    for (const item of renamed) console.log(`  - ${item}`);
    console.log(`Already done: ${skipped.join(', ') || 'none'}`);
    if (missing.length) console.log(`Not found: ${missing.join(', ')}`);
    if (failures.length) {
      console.log('FAILED');
      for (const item of failures) console.log(`  - ${item}`);
      process.exitCode = 1;
    }
    if (hub) console.log(`Join-to-create hub: ${hub.name} (top of "${hub.parent?.name ?? 'voice'}")`);
  } finally {
    client.destroy();
  }
}

await runCli(main);
