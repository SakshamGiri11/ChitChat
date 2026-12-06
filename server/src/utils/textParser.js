export function extractTagsAndMentions(text = '') {
  const tagMatches = text.match(/(?:^|\s)#([a-zA-Z0-9_]{2,30})\b/g) || [];
  const mentionMatches = text.match(/(?:^|\s)@([a-zA-Z0-9_]{3,24})\b/g) || [];

  const tags = [
    ...new Set(
      tagMatches
        .map((m) => m.trim().slice(1).toLowerCase())
        .filter(Boolean)
    ),
  ].slice(0, 10);

  const mentions = [
    ...new Set(
      mentionMatches
        .map((m) => m.trim().slice(1).toLowerCase())
        .filter(Boolean)
    ),
  ].slice(0, 10);

  return { tags, mentions };
}

export function escapeRegex(str = '') {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
