// Replaces the owner's plain info messages with bot embeds (same channel, same words),
// then deletes the old plain message after the embed is confirmed.
// Only messages written by the server owner are touched. Other members are never touched.
// Needs the Message Content Intent ON in the Developer Portal, because Discord hides
// message text from bots without it. If it is off, this script changes nothing.
// Run with: npm run replace-owner
import { EmbedBuilder } from 'discord.js';
import { OWNER_EMBEDS, ROOM0_THEME } from './config.js';
import {
  PORTAL_FLAGS,
  appHasFlag,
  connectGuild,
  fetchAppInfo,
  firstWords,
  requireToken,
  resolveChannel,
  runCli,
  withDivider,
} from './lib.js';

const INTENT_HELP =
  'Message Content Intent is OFF in the Developer Portal. Discord hides message text from the bot, ' +
  'so the owner messages cannot be read or replaced yet. Nothing was changed. ' +
  'Turn it on: https://discord.com/developers/applications → Room 0 → Bot → Privileged Gateway Intents → Message Content Intent → Save Changes. ' +
  'Then run: npm run replace-owner';

async function main() {
  const token = requireToken();
  const app = await fetchAppInfo(token);
  if (!appHasFlag(app, PORTAL_FLAGS.MESSAGE_CONTENT)) {
    console.log(INTENT_HELP);
    process.exitCode = 1;
    return;
  }

  const { client, guild } = await connectGuild();
  try {
    const owner = await guild.fetchOwner();
    const avatar = owner.user.displayAvatarURL({ size: 256 });
    const replaced = [];
    const skipped = [];
    let ownerPlain = 0;

    for (const item of OWNER_EMBEDS) {
      const channel = resolveChannel(guild, item.channel);
      if (!channel) {
        skipped.push(`#${item.channel}: channel not found`);
        continue;
      }

      let messages;
      try {
        messages = await channel.messages.fetch({ limit: 100 });
      } catch (error) {
        skipped.push(`#${channel.name}: could not read messages (${error.message})`);
        continue;
      }

      // Only the owner's own plain text messages (no bot, no embed, no file).
      const targets = [...messages.values()]
        .filter(
          (m) =>
            m.author.id === owner.id &&
            !m.author.bot &&
            m.embeds.length === 0 &&
            m.attachments.size === 0 &&
            (m.content ?? '').trim().length > 0,
        )
        .sort((a, b) => a.createdTimestamp - b.createdTimestamp);

      const ownerEmpty = [...messages.values()].filter(
        (m) => m.author.id === owner.id && !m.author.bot && m.embeds.length === 0 && (m.content ?? '').trim().length === 0,
      );
      if (ownerEmpty.length > 0 && targets.length === 0) {
        skipped.push(
          `#${channel.name}: ${ownerEmpty.length} owner message(s), but Discord returned empty text. Check that Message Content Intent is saved and the bot was restarted.`,
        );
      }

      for (const message of targets) {
        ownerPlain += 1;
        const embed = new EmbedBuilder()
          .setTitle(item.title)
          .setDescription(withDivider(message.content))
          .setColor(ROOM0_THEME.color)
          .setThumbnail(avatar)
          .setFooter({ text: ROOM0_THEME.footer });

        let posted;
        try {
          posted = await channel.send({ embeds: [embed], allowedMentions: { parse: [] } });
        } catch (error) {
          skipped.push(`#${channel.name}: could not post the embed for "${firstWords(message.content)}" (${error.message}); original kept.`);
          continue;
        }

        // Confirm the embed exists before deleting the old message.
        const check = await channel.messages.fetch(posted.id).catch(() => null);
        const ok = Boolean(check?.embeds?.length);
        if (!ok) {
          skipped.push(`#${channel.name}: embed ${posted.id} was not confirmed; original message kept.`);
          continue;
        }

        try {
          await message.delete();
        } catch (error) {
          skipped.push(`#${channel.name}: embed posted, but the old message could not be deleted (${error.message}).`);
          continue;
        }

        replaced.push({
          channel: channel.name,
          firstWords: firstWords(message.content),
          oldId: message.id,
          embedId: posted.id,
        });
      }
    }

    console.log(`Owner plain messages found: ${ownerPlain}`);
    if (replaced.length === 0) {
      console.log('Nothing was replaced or deleted.');
    } else {
      console.log('\nReplaced and deleted (old plain message -> new bot embed):');
      for (const r of replaced) console.log(`  #${r.channel}: "${r.firstWords}" (old ${r.oldId} -> embed ${r.embedId})`);
    }
    if (skipped.length) {
      console.log('\nSkipped:');
      for (const line of skipped) console.log(`  - ${line}`);
      process.exitCode = 1;
    }
  } finally {
    client.destroy();
  }
}

await runCli(main);
