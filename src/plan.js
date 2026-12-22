// Offline plan: prints what setup will do. Needs no token and no Discord connection.
import {
  CATEGORIES,
  CHANNELS,
  INVITE_PERMISSIONS,
  POSTS,
  ROLES,
  inviteUrl,
} from './config.js';

const text = CHANNELS.filter((c) => c.type === 'text');
const voice = CHANNELS.filter((c) => c.type === 'voice');

console.log('Room 0 hangout plan (offline)');
console.log('');
console.log(`Categories (${CATEGORIES.length}):`);
for (const category of CATEGORIES) {
  console.log(`  ${category.name}`);
  for (const channel of CHANNELS.filter((c) => c.category === category.key)) {
    console.log(`    - ${channel.type === 'voice' ? '[voice]' : '#'} ${channel.name}`);
  }
}
console.log('');
console.log(`Channels: ${CHANNELS.length} total (${text.length} text, ${voice.length} voice)`);
console.log(`Self-assign roles (${ROLES.length}): ${ROLES.map((r) => r.name).join(', ')}`);
console.log(`Starter posts: rules in #start-here, plus optional npm run post keys: ${Object.keys(POSTS).join(', ')}`);
console.log('');
console.log(`Invite permissions integer: ${INVITE_PERMISSIONS}`);
console.log(`Invite URL: ${inviteUrl()}`);
