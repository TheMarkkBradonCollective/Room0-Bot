// Emoji helpers shared by the reaction pickers (games and profile).
const segmenter = new Intl.Segmenter('en', { granularity: 'grapheme' });

// Role name is "<emoji> <NAME>". Split it into the emoji and the plain name.
export function splitRoleEmoji(roleName) {
  const text = String(roleName);
  const first = [...segmenter.segment(text)][0]?.segment ?? '';
  return { emoji: first, gameName: text.slice(first.length).trim() };
}

// Emoji compare key: drop the variation selector so "🎖️" and "🎖" match.
export function emojiKey(emoji) {
  return String(emoji ?? '').replace(/\uFE0F/g, '').trim();
}

export function roleEmoji(roleDef) {
  return splitRoleEmoji(roleDef.name).emoji;
}
