// Plain-text helpers for posts/comments: mentions are stored inline as
// "@[Display Name](userId)" so content stays self-describing; hashtags are
// parsed on save into Post.hashtags.

export const MENTION_RE = /@\[([^\]]{1,80})\]\(([a-f0-9]{24})\)/g;
export const HASHTAG_RE = /(^|[\s(])#([\p{L}\p{N}_]{2,40})/gu;
export const URL_RE = /(https?:\/\/[^\s<]+[^\s<.,;:!?)\]])/g;

export function extractHashtags(content: string, max = 10): string[] {
  const tags = new Set<string>();
  for (const m of content.matchAll(HASHTAG_RE)) {
    tags.add(m[2].toLowerCase());
    if (tags.size >= max) break;
  }
  return Array.from(tags);
}

export function extractMentionIds(content: string): string[] {
  const ids = new Set<string>();
  for (const m of content.matchAll(MENTION_RE)) ids.add(m[2]);
  return Array.from(ids);
}

/** "@[Jane Doe](id)" → "@Jane Doe" — for previews, notifications, search. */
export function stripMarkup(content: string): string {
  return content.replace(MENTION_RE, "@$1");
}

export function excerpt(content: string, max = 120): string {
  const flat = stripMarkup(content).replace(/\s+/g, " ").trim();
  return flat.length > max ? flat.slice(0, max - 1).trimEnd() + "…" : flat;
}

export function timeAgo(input: string | Date, now = new Date()): string {
  const date = typeof input === "string" ? new Date(input) : input;
  const diff = Math.max(0, (now.getTime() - date.getTime()) / 1000);
  if (diff < 45) return "just now";
  const mins = Math.round(diff / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  const weeks = Math.round(days / 7);
  if (weeks < 5) return `${weeks}w ago`;
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: date.getFullYear() === now.getFullYear() ? undefined : "numeric" }).format(date);
}

export function isValidUsername(u: string): boolean {
  return /^[a-z0-9][a-z0-9_-]{2,23}$/.test(u);
}
