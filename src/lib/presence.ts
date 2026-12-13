/** Devices a player can show on their profile; the list is duplicated in the profiles.devices check. */
export const DEVICES = ["Mobil", "PC", "PlayStation", "Xbox", "Nintendo Switch"] as const;

/** How often an open app says "I am here", and how long that counts as online. */
export const PRESENCE_BEAT_MS = 2 * 60_000;
export const ONLINE_WINDOW_MS = 5 * 60_000;

export function isOnline(lastSeenAt: string | null | undefined, now: number): boolean {
  if (!lastSeenAt) return false;
  const seen = new Date(lastSeenAt).getTime();
  return Number.isFinite(seen) && now - seen < ONLINE_WINDOW_MS;
}
