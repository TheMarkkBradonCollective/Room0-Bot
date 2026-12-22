// Puts the categories and key channels in the right order. Nothing is renamed, created
// or deleted. Order comes from CHANNEL_ORDER in src/config.js.
// Run with: npm run order
import { pathToFileURL } from 'node:url';
import { ChannelType } from 'discord.js';
import { CHANNEL_ORDER, GUILD_ID } from './config.js';
import { connectGuild, normalize, runCli } from './lib.js';

function findCategoryByName(guild, name) {
  const wanted = normalize(name);
  return (
    [...guild.channels.cache.values()].find(
      (c) => c.type === ChannelType.GuildCategory && normalize(c.name) === wanted,
    ) ?? null
  );
}

// Apply CHANNEL_ORDER to the guild. Returns { moved: [...], missing: [...] }.
export async function applyChannelOrder(guild) {
  const moved = [];
  const missing = [];

  // 1. Category order, top to bottom.
  for (let i = 0; i < CHANNEL_ORDER.categories.length; i += 1) {
    const name = CHANNEL_ORDER.categories[i];
    const category = findCategoryByName(guild, name);
    if (!category) {
      missing.push(`Category "${name}"`);
      continue;
    }
    if (category.position !== i) {
      const from = category.position;
      await category.setPosition(i);
      moved.push(`${category.name}: category moved from ${from} to ${i}`);
    }
  }

  // 2. Channel order inside the listed categories. Other channels keep their order after them.
  for (const [categoryName, wantedNames] of Object.entries(CHANNEL_ORDER.channels)) {
    const category = findCategoryByName(guild, categoryName);
    if (!category) continue;
    const children = [...category.children.cache.values()].sort((a, b) => a.position - b.position);
    const ordered = [];
    for (const wantedName of wantedNames) {
      const channel = children.find((c) => normalize(c.name) === normalize(wantedName));
      if (channel) ordered.push(channel);
      else missing.push(`#${wantedName} in ${category.name}`);
    }
    for (const child of children) {
      if (!ordered.includes(child)) ordered.push(child);
    }
    for (let i = 0; i < ordered.length; i += 1) {
      const channel = ordered[i];
      if (channel.position !== i) {
        await channel.setPosition(i);
        moved.push(`${category.name} / #${channel.name}: moved to position ${i}`);
      }
    }
  }

  return { moved, missing };
}

export function printOrder(guild) {
  const categories = [...guild.channels.cache.values()]
    .filter((c) => c.type === ChannelType.GuildCategory)
    .sort((a, b) => a.position - b.position);
  for (const category of categories) {
    console.log(`[${category.position}] ${category.name}`);
    const children = [...category.children.cache.values()].sort((a, b) => a.position - b.position);
    console.log(`    ${children.map((c) => c.name).join(', ')}`);
  }
}

async function main() {
  const { client, guild: initialGuild } = await connectGuild();
  try {
    console.log(`Channel order for ${initialGuild.name} (${initialGuild.id})`);
    const { moved, missing } = await applyChannelOrder(initialGuild);
    console.log(moved.length ? 'Moved:' : 'Nothing to move.');
    for (const line of moved) console.log(`  - ${line}`);
    if (missing.length) {
      console.log('Not found (not moved):');
      for (const line of missing) console.log(`  - ${line}`);
      process.exitCode = 1;
    }
    const guild = await (await client.guilds.fetch(GUILD_ID)).fetch();
    console.log('\nCurrent order:');
    printOrder(guild);
  } finally {
    client.destroy();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await runCli(main);
}
