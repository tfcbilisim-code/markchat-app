import { QueryClient } from "@tanstack/react-query";
import { expect, it } from "vitest";
import { invalidateActivityRewards } from "@/lib/activity-rewards";

it("invalidates cached jeton balances and XP after activity changes", async () => {
  const client = new QueryClient();
  client.setQueryData(["wallet", "player"], { balance: 100, ownedFrames: [] });
  client.setQueryData(["xp", "player"], 0);
  expect(client.getQueryState(["wallet", "player"])?.isInvalidated).toBe(false);
  await invalidateActivityRewards(client);
  expect(client.getQueryState(["wallet", "player"])?.isInvalidated).toBe(true);
  expect(client.getQueryState(["xp", "player"])?.isInvalidated).toBe(true);
});