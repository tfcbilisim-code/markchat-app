/** Emoji reactions on messages; the database accepts exactly this list. */
export const REACTIONS = ["👍", "🧡", "😂", "😮", "😢", "🔥"] as const;
export type Reaction = (typeof REACTIONS)[number];
export type ReactionRow = { emoji: string; user_id: string };
/** Which kind of message a reaction belongs to. */
export type ReactionScope = "dm" | "community" | "room" | "game";

export type ReactionCount = { emoji: Reaction; count: number; mine: boolean };

/** Reactions of one message as counted chips in the fixed emoji order; unknown emoji are ignored. */
export function reactionSummary(rows: readonly ReactionRow[], meId: string): ReactionCount[] {
  return REACTIONS.flatMap((emoji) => {
    const hits = rows.filter((r) => r.emoji === emoji);
    return hits.length > 0 ? [{ emoji, count: hits.length, mine: hits.some((r) => r.user_id === meId) }] : [];
  });
}
