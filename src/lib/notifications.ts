/** Whether a rise in the unread count should raise the in-app "new message" alert. */
export function shouldAlertNewMessage(
  before: number | undefined,
  now: number | undefined,
  enabled: boolean,
  onMessagesPage: boolean,
): boolean {
  if (!enabled || onMessagesPage) return false;
  if (before === undefined || now === undefined) return false;
  return now > before;
}

export const DEFAULT_NOTIFICATION_SETTINGS = { message_alerts: true, message_sound: true };

/** How many notifications arrived after the notifications page was last opened. */
export function unseenCount(items: { createdAt: string }[], seenAt: string | null): number {
  if (!seenAt) return items.length;
  const seen = Date.parse(seenAt);
  return items.filter((item) => Date.parse(item.createdAt) > seen).length;
}

/** Posts that raise a "new post" notification: only those shared after alerts were turned on for their author. */
export function alertedPosts<T extends { author_id: string; created_at: string }>(posts: T[], alerts: { target_id: string; created_at: string }[]): T[] {
  const since = new Map(alerts.map((a) => [a.target_id, Date.parse(a.created_at)]));
  return posts.filter((post) => {
    const from = since.get(post.author_id);
    return from !== undefined && Date.parse(post.created_at) > from;
  });
}
