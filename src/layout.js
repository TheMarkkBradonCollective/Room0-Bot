// Layout pass for Room 0:
// 1. Clean the owner embeds in #you-found-it and #✿・room-0 (one divider line, same words).
// 2. Put the clean rules embed at the top of #read-this-first and the role picker under it.
// 3. Update the game role menus in #✿・pick-your-roles (multi-select + "load my current picks" button).
// 4. Put categories and key channels in the order from CHANNEL_ORDER.
// Only edits or reorders. Never deletes a channel, and never touches another member's message.
// Run with: npm run layout
import { EmbedBuilder } from 'discord.js';
import { OWNER_EMBEDS, ROOM0_THEME } from './config.js';
import { connectGuild, postRoleMenu, postRules, resolveChannel, runCli, withDivider } from './lib.js';
import { applyChannelOrder, printOrder } from './order.js';

// Remove divider lines (old ✦/┈ line and the plain line of box characters), but keep the
// owner's words and blank lines.
function isDividerLine(line) {
  return line.includes('✦') || line.includes('┈') || /^[─━═\s]{3,}$/.test(line);
}

function stripOldDividers(text) {
  const lines = String(text ?? '').split('\n');
  const kept = lines.filter((line) => !isDividerLine(line));
  while (kept.length && kept[0].trim() === '') kept.shift();
  while (kept.length && kept[kept.length - 1].trim() === '') kept.pop();
  return kept.join('\n');
}

// Rebuild the bot embeds that hold the owner's words (#you-found-it, #✿・room-0).
// #read-this-first is handled by postRules.
async function refreshOwnerEmbeds(guild) {
  const results = [];
  for (const item of OWNER_EMBEDS) {
    if (item.channel === 'read-this-first') continue; // becomes the role picker (postRules)
    const channel = resolveChannel(guild, item.channel);
    if (!channel) {
      results.push(`#${item.channel}: channel not found`);
      continue;
    }
    const messages = await channel.messages.fetch({ limit: 50 }).catch(() => null);
    if (!messages) {
      results.push(`#${channel.name}: could not read messages`);
      continue;
    }
    const ownerEmbeds = [...messages.values()].filter(
      (m) =>
        m.author?.id === channel.client.user?.id &&
        m.embeds.length === 1 &&
        m.components.length === 0 &&
        m.embeds[0].footer?.text === ROOM0_THEME.footer,
    );
    for (const message of ownerEmbeds) {
      const old = message.embeds[0];
      const body = stripOldDividers(old.description);
      if (!body) continue;
      const description = withDivider(body);
      if ((old.description ?? '') === description) {
        results.push(`#${channel.name}: already clean (msg ${message.id})`);
        continue;
      }
      const embed = new EmbedBuilder()
        .setTitle(old.title ?? item.title)
        .setDescription(description)
        .setColor(old.color ?? ROOM0_THEME.color)
        .setFooter({ text: ROOM0_THEME.footer });
      if (old.thumbnail?.url) embed.setThumbnail(old.thumbnail.url);
      await message.edit({ embeds: [embed] });
      results.push(`#${channel.name}: cleaned rule/owner embed (msg ${message.id})`);
    }
  }
  return results;
}

async function main() {
  const { client, guild } = await connectGuild();
  try {
    console.log(`Layout pass for ${guild.name} (${guild.id})`);

    console.log('\n1. Owner embeds');
    for (const line of await refreshOwnerEmbeds(guild)) console.log(`  - ${line}`);

    console.log('\n2. Rules and role picker in #read-this-first');
    const rulesResult = await postRules(guild);
    console.log(`  - ${rulesResult.status === 'blocked' ? `BLOCKED: ${rulesResult.reason}` : `${rulesResult.status} in #${rulesResult.channel.name}`}`);
    if (rulesResult.status === 'blocked') process.exitCode = 1;

    console.log('\n3. Game role menus in #pick-your-roles');
    const roleMenuResult = await postRoleMenu(guild);
    console.log(`  - ${roleMenuResult.status === 'blocked' ? `BLOCKED: ${roleMenuResult.reason}` : `${roleMenuResult.status} in #${roleMenuResult.channel.name} (${roleMenuResult.pages} messages)`}`);
    if (roleMenuResult.status === 'blocked') process.exitCode = 1;

    console.log('\n4. Channel order');
    const order = await applyChannelOrder(guild);
    if (order.moved.length) for (const line of order.moved) console.log(`  - ${line}`);
    else console.log('  - already in order');
    if (order.missing.length) {
      for (const line of order.missing) console.log(`  - not found: ${line}`);
      process.exitCode = 1;
    }

    const fresh = await (await client.guilds.fetch(guild.id)).fetch();
    console.log('\nCurrent order:');
    printOrder(fresh);
  } finally {
    client.destroy();
  }
}

await runCli(main);
