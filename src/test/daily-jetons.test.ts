import { beforeEach, expect, it, vi } from "vitest";

import { DAILY_JETON_INTERVAL_MS, dailyRewardState } from "@/lib/daily-jetons";

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc } }));
import { claimDailyJetons } from "@/lib/data";

beforeEach(() => rpc.mockReset());

it("does not make the daily reward available before 24 hours have passed", () => {
  const claimedAt = Date.parse("2026-12-08T16:00:00.000Z");
  const nextClaimAt = new Date(claimedAt + DAILY_JETON_INTERVAL_MS).toISOString();
  expect(dailyRewardState(nextClaimAt, claimedAt + DAILY_JETON_INTERVAL_MS - 1).ready).toBe(false);
  expect(dailyRewardState(nextClaimAt, claimedAt + DAILY_JETON_INTERVAL_MS).ready).toBe(true);
});

it("returns the server's 25-jeton reward and updated balance", async () => {
  rpc.mockResolvedValue({
    data: [{ claimed: true, balance: 125, next_claim_at: "2026-12-09T16:00:00.000Z", reward: 25 }],
    error: null,
  });
  expect(await claimDailyJetons()).toEqual({
    claimed: true,
    balance: 125,
    nextClaimAt: "2026-12-09T16:00:00.000Z",
    reward: 25,
  });
  expect(rpc).toHaveBeenCalledWith("claim_daily_jetons");
});
