import { beforeEach, expect, it, vi } from "vitest";

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc } }));

import { claimReferral, redeemCoupon } from "@/lib/data";
import { inviteLink } from "@/lib/invites";

beforeEach(() => rpc.mockReset());

it("builds the invite link from the member's username", () => {
  expect(inviteLink("https://markchat-app.lovable.app", "oyuncu_1")).toBe("https://markchat-app.lovable.app/auth?davet=oyuncu_1");
});

it("claims an invite through the database and returns the new balance", async () => {
  rpc.mockResolvedValue({ data: 150, error: null });
  expect(await claimReferral("arkadas")).toBe(150);
  expect(rpc).toHaveBeenCalledWith("claim_referral", { _username: "arkadas" });
});

it("gives no invite reward when the database rejects the code", async () => {
  rpc.mockResolvedValue({ data: null, error: { message: "Zaten bir davet kodu kullandın" } });
  await expect(claimReferral("arkadas")).rejects.toThrow("Zaten bir davet kodu kullandın");
});

it("gives no jetons for a coupon the database rejects", async () => {
  rpc.mockResolvedValue({ data: null, error: { message: "Bu kuponu zaten kullandın" } });
  await expect(redeemCoupon("HOSGELDIN")).rejects.toThrow("Bu kuponu zaten kullandın");
});
