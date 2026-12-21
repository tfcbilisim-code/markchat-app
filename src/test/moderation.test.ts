import { beforeEach, expect, it, vi } from "vitest";

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc } }));
import { setBan, setVerified } from "@/lib/data";
import { banKind, canDeletePost, isBanDuration, moderationProblem } from "@/lib/moderation";

beforeEach(() => rpc.mockReset());

it("lets only admins ban, verify or delete other non-admin accounts", () => {
  expect(moderationProblem(false, false, false)).toBe("Bu işlem için yetkin yok");
  expect(moderationProblem(true, true, true)).toBe("Bu işlemi kendi hesabına uygulayamazsın");
  expect(moderationProblem(true, true, false)).toBe("Yönetici hesaplarına işlem yapılamaz");
  expect(moderationProblem(true, false, false)).toBeNull();
});

it("shows a dated ban as temp until it ends and a ban without an end as locked", () => {
  const now = Date.parse("2026-12-21T12:00:00Z");
  expect(banKind(null, now)).toBeNull();
  expect(banKind({ until: null }, now)).toBe("locked");
  expect(banKind({ until: "2026-12-22T12:00:00Z" }, now)).toBe("temp");
  expect(banKind({ until: "2026-12-21T11:59:59Z" }, now)).toBeNull();
});

it("accepts only the listed temporary ban lengths", () => {
  expect([24, 72, 168, 720].every(isBanDuration)).toBe(true);
  expect(isBanDuration(1)).toBe(false);
  expect(isBanDuration(100000)).toBe(false);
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

it("bans for a set time, for good, and lifts a ban through the database", async () => {
  rpc.mockResolvedValue({ data: null, error: null });
  await setBan("player", true, 72);
  expect(rpc).toHaveBeenLastCalledWith("admin_set_ban", { _user: "player", _banned: true, _hours: 72 });
  await setBan("player", true, null);
  expect(rpc).toHaveBeenLastCalledWith("admin_set_ban", { _user: "player", _banned: true });
  await setBan("player", false, null);
  expect(rpc).toHaveBeenLastCalledWith("admin_set_ban", { _user: "player", _banned: false });
  rpc.mockResolvedValue({ data: null, error: { message: "Yönetici hesaplarına işlem yapılamaz" } });
  await expect(setBan("admin", true, null)).rejects.toThrow("Yönetici hesaplarına işlem yapılamaz");
});
