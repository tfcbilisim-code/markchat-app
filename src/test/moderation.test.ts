import { beforeEach, expect, it, vi } from "vitest";

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc } }));
import { setVerified } from "@/lib/data";
import { canDeletePost, moderationProblem } from "@/lib/moderation";

beforeEach(() => rpc.mockReset());

it("lets only admins ban, verify or delete other non-admin accounts", () => {
  expect(moderationProblem(false, false, false)).toBe("Bu işlem için yetkin yok");
  expect(moderationProblem(true, true, true)).toBe("Bu işlemi kendi hesabına uygulayamazsın");
  expect(moderationProblem(true, true, false)).toBe("Yönetici hesaplarına işlem yapılamaz");
  expect(moderationProblem(true, false, false)).toBeNull();
});

it("lets admins delete any post and others only their own", () => {
  expect(canDeletePost(true, false)).toBe(true);
  expect(canDeletePost(false, true)).toBe(true);
  expect(canDeletePost(false, false)).toBe(false);
});

it("grants and removes the blue tick through the database", async () => {
  rpc.mockResolvedValue({ data: null, error: null });
  await setVerified("player", true);
  expect(rpc).toHaveBeenCalledWith("admin_set_verified", { _user: "player", _verified: true });
  rpc.mockResolvedValue({ data: null, error: { message: "Bu işlem için yetkin yok" } });
  await expect(setVerified("player", false)).rejects.toThrow("Bu işlem için yetkin yok");
});
