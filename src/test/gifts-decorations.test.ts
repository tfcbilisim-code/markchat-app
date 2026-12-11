import { beforeEach, expect, it, vi } from "vitest";

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc } }));
import { channelName } from "@/lib/channels";
import { buyDecoration, giftJetons } from "@/lib/data";
import { DECORATION_PRICE, DECORATIONS } from "@/lib/decorations";
import { FRAMES } from "@/lib/frames";
import { giftProblem } from "@/lib/gifts";

beforeEach(() => rpc.mockReset());

it("only lets mutual followers gift jetons they actually have", () => {
  expect(giftProblem(50, 100, false)).toBe("Jeton hediye etmek için karşılıklı takipleşmelisiniz");
  expect(giftProblem(0, 100, true)).toBe("En az 1 jeton gönderebilirsin");
  expect(giftProblem(101, 100, true)).toBe("Yeterli jetonun yok");
  expect(giftProblem(100, 100, true)).toBeNull();
});

it("sends the gift through the database and returns the sender's new balance", async () => {
  rpc.mockResolvedValue({ data: 40, error: null });
  expect(await giftJetons("friend", 60)).toBe(40);
  expect(rpc).toHaveBeenCalledWith("gift_jetons", { _recipient: "friend", _amount: 60 });
});

it("sells every profile decoration for 80 jetons through the database", async () => {
  expect(DECORATION_PRICE).toBe(80);
  expect(DECORATIONS).toHaveLength(20);
  rpc.mockResolvedValue({ data: 20, error: null });
  expect(await buyDecoration(3)).toBe(20);
  expect(rpc).toHaveBeenCalledWith("buy_decoration", { _decoration: 3 });
});

it("gives all 20 new frames a unique name", () => {
  expect(new Set(FRAMES.map((f) => f.name)).size).toBe(20);
});

it("turns a typed channel name into a Discord-style one", () => {
  expect(channelName("  Oyun Sohbeti! ")).toBe("oyun-sohbeti");
});
