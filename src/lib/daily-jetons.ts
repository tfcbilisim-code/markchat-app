export const DAILY_JETON_INTERVAL_MS = 24 * 60 * 60 * 1000;

export type DailyRewardState = {
  ready: boolean;
  hours: number;
  minutes: number;
};

/** Uses the next-claim timestamp returned by the database, never the device as the authority. */
export function dailyRewardState(nextClaimAt: string, now: number): DailyRewardState {
  const next = Date.parse(nextClaimAt);
  if (!Number.isFinite(next)) return { ready: false, hours: 0, minutes: 0 };
  const remainingMinutes = Math.ceil(Math.max(0, next - now) / 60_000);
  return {
    ready: now >= next,
    hours: Math.floor(remainingMinutes / 60),
    minutes: remainingMinutes % 60,
  };
}
