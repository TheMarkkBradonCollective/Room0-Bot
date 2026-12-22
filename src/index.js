// Keeps the bot online so the role buttons in #start-here work.
// Start with: npm run start
import { MessageFlags } from 'discord.js';
import { GUILD_ID, ROLES } from './config.js';
import {
  createClient,
  fetchRoom0Guild,
  findRole,
  normalize,
  requireToken,
  runCli,
} from './lib.js';

async function main() {
  const client = createClient();

  client.on('interactionCreate', async (interaction) => {
    if (!interaction.isButton()) return;
    if (!interaction.customId.startsWith('role:')) return;

    const reply = (content) =>
      interaction.reply({ content, flags: MessageFlags.Ephemeral }).catch(() => {});

    if (!interaction.inGuild() || interaction.guildId !== GUILD_ID) {
      await reply('This role button only works in Room 0.');
      return;
    }

    const key = interaction.customId.slice('role:'.length);
    const def = ROLES.find((role) => normalize(role.name) === key);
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
        const otherColors = ROLES.filter((r) => r.kind === 'color' && r.name !== def.name)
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
  });

  client.once('clientReady', () => {
    console.log(`Room 0 Bot is online as ${client.user.tag}.`);
    console.log('Role buttons are active. Keep this running and press Ctrl+C to stop.');
  });

  await client.login(requireToken());
  try {
    const guild = await fetchRoom0Guild(client);
    console.log(`Connected to ${guild.name} (${guild.id}).`);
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
