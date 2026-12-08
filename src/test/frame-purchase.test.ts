import { beforeEach, expect, it, vi } from "vitest";

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc } }));
import { buyFrame } from "@/lib/data";

beforeEach(() => rpc.mockReset());

it("returns the database's remaining jetons after a frame purchase", async () => {
  rpc.mockResolvedValue({ data: 50, error: null });
  expect(await buyFrame(1)).toBe(50);
  expect(rpc).toHaveBeenCalledWith("buy_frame", { _frame: 1 });
});

it("does not report success when the database rejects insufficient jetons", async () => {
  rpc.mockResolvedValue({ data: null, error: { message: "Yeterli jetonun yok" } });
  await expect(buyFrame(15)).rejects.toThrow("Yeterli jetonun yok");
});