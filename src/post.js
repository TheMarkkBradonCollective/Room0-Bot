// Post starter messages. Usage:
//   npm run post -- intro showcase
//   npm run post -- all
//   npm run post -- rules --force
// Keys: rules, roles, intro, showcase, suggestions, media, off-topic, dev-log, help, all.
import { POSTS } from './config.js';
import {
  buildPostPayload,
  channelHasMarker,
  connectGuild,
  postMarker,
  postRoleMenu,
  postRules,
  resolveChannel,
  runCli,
} from './lib.js';

const KEYS = ['rules', 'roles', ...Object.keys(POSTS)];

async function postOne(guild, key, { force = false } = {}) {
  if (key === 'rules') {
    const result = await postRules(guild, { force });
    if (result.status === 'posted') {
      console.log(`#${result.channel.name}: posted the rules and role menu message.`);
    } else if (result.status === 'exists') {
      console.log(`#${result.channel.name}: the rules and role menu message is already there. Use --force to post it again.`);
    } else {
      console.log(`rules: NOT posted. ${result.reason}`);
      process.exitCode = 1;
    }
    return;
  }

  if (key === 'roles') {
    const result = await postRoleMenu(guild);
    if (result.status === 'posted') {
      console.log(`#${result.channel.name}: posted the game role menu (${result.pages} message${result.pages === 1 ? '' : 's'}).`);
    } else if (result.status === 'updated') {
      console.log(`#${result.channel.name}: updated the game role menu (${result.pages} message${result.pages === 1 ? '' : 's'}).`);
    } else {
      console.log(`roles: NOT posted. ${result.reason}`);
      process.exitCode = 1;
    }
    return;
  }

  const post = POSTS[key];
  const channel = resolveChannel(guild, post.channel);
  if (!channel) {
    console.log(`${key}: channel #${post.channel} was not found. Run "npm run setup" first.`);
    process.exitCode = 1;
    return;
  }
  if (!force && (await channelHasMarker(channel, postMarker(key)))) {
    console.log(`#${channel.name}: "${key}" message is already there. Use --force to post it again.`);
    return;
  }
  await channel.send(buildPostPayload(key));
  console.log(`#${channel.name}: posted the "${key}" message.`);
}

async function main() {
  const args = process.argv.slice(2);
  const force = args.includes('--force');
  const requested = args.filter((arg) => !arg.startsWith('--'));

  if (requested.length === 0) {
    console.log('Usage: npm run post -- <key> [key ...] [--force]');
    console.log(`Keys: ${KEYS.join(', ')}, all`);
    return;
  }

  const unknown = requested.filter((key) => key !== 'all' && !KEYS.includes(key));
  if (unknown.length) {
    console.log(`Unknown key: ${unknown.join(', ')}`);
    console.log(`Keys: ${KEYS.join(', ')}, all`);
    process.exitCode = 1;
    return;
  }

  const keys = requested.includes('all') ? KEYS : [...new Set(requested)];
  const { client, guild } = await connectGuild();
  try {
    console.log(`Posting to ${guild.name} (${guild.id})${force ? ' with --force' : ''}`);
    for (const key of keys) {
      await postOne(guild, key, { force });
    }
  } finally {
    client.destroy();
  }
}

await runCli(main);
