import { beforeEach, expect, it, vi } from "vitest";

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc } }));
import { buyNft, setNftPrice } from "@/lib/data";
import { NFT_CREATE_PRICE, nftBuyProblem, nftCreateProblem, nftPriceProblem } from "@/lib/nfts";
import { unseenCount } from "@/lib/notifications";

beforeEach(() => rpc.mockReset());

it("charges 1000 jetons to create an NFT", () => {
  expect(NFT_CREATE_PRICE).toBe(1000);
  expect(nftCreateProblem("Ejder", true, 999)).toBe("NFT oluşturmak için 1000 jeton gerekli");
  expect(nftCreateProblem("Ejder", true, 1000)).toBeNull();
  expect(nftCreateProblem("E", true, 5000)).toBe("NFT adı 2-40 karakter olmalı");
  expect(nftCreateProblem("Ejder", false, 5000)).toBe("Bir görsel seç");
});

it("accepts only whole sale prices between 1 and 100.000 jetons", () => {
  expect(nftPriceProblem(0)).not.toBeNull();
  expect(nftPriceProblem(1.5)).not.toBeNull();
  expect(nftPriceProblem(100_001)).not.toBeNull();
  expect(nftPriceProblem(250)).toBeNull();
});

it("lets me buy only NFTs on sale that I do not own and can afford", () => {
  expect(nftBuyProblem(200, "me", "me", 500)).toBe("Bu NFT zaten senin");
  expect(nftBuyProblem(null, "other", "me", 500)).toBe("Bu NFT satışta değil");
  expect(nftBuyProblem(200, "other", "me", 150)).toBe("50 jeton daha gerekli");
  expect(nftBuyProblem(200, "other", "me", 200)).toBeNull();
});

it("buys and lists through the database", async () => {
  rpc.mockResolvedValue({ data: 300, error: null });
  expect(await buyNft("nft-1")).toBe(300);
  expect(rpc).toHaveBeenCalledWith("buy_nft", { _nft: "nft-1" });
  rpc.mockResolvedValue({ data: null, error: null });
  await setNftPrice("nft-1", null);
  expect(rpc).toHaveBeenCalledWith("set_nft_price", { _nft: "nft-1", _price: null });
});

it("counts notifications newer than the last visit", () => {
  const items = [{ createdAt: "2026-12-11T10:00:00Z" }, { createdAt: "2026-12-11T12:00:00Z" }];
  expect(unseenCount(items, null)).toBe(2);
  expect(unseenCount(items, "2026-12-11T11:00:00Z")).toBe(1);
  expect(unseenCount(items, "2026-12-11T13:00:00Z")).toBe(0);
});
