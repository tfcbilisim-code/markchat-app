import { describe, expect, it } from "vitest";
import { STICKER_PACKS, messagePreview, packStickerContent, packStickerFromContent } from "@/lib/sticker-packs";

describe("sticker packs", () => {
  it("has three five-sticker packs with an image for every sticker", () => {
    expect(STICKER_PACKS.map((p) => [p.id, p.item, p.stickers.length])).toEqual([["kis", 1, 5], ["mantar", 2, 5], ["oyuncu", 3, 5]]);
    for (const pack of STICKER_PACKS) for (const s of pack.stickers) expect(s.url).toBeTruthy();
  });
  it("round-trips a sticker through message content", () => {
    const s = STICKER_PACKS[1]!.stickers[0]!;
    expect(packStickerFromContent(packStickerContent(s))).toEqual(s);
    expect(messagePreview(packStickerContent(s))).toBe("Sticker: Mantar");
    expect(messagePreview("merhaba")).toBe("merhaba");
    expect(packStickerFromContent("[sticker:yok-99]")).toBeNull();
    expect(messagePreview("[sticker:kis-24]")).toBe("Sticker");
  });
});
