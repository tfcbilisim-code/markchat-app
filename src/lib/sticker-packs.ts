/**
 * Sticker packs for direct messages, sold in the Market. A pack sticker is sent as message content
 * "[sticker:<pack>-<nn>]" (sticker_id stays empty). A bought pack is an item_purchases row with
 * kind "sticker" and item = the pack's numeric id; the database item_price function holds the price.
 */
const FILES = import.meta.glob<string>("../assets/stickers/*/*.webp", { eager: true, import: "default" });

/** Price of one pack in jetons; duplicated in the item_price database function, change both together. */
export const STICKER_PACK_PRICE = 100;

export type PackSticker = { key: string; name: string; url: string };
export type StickerPack = { id: string; item: number; name: string; stickers: PackSticker[] };

/** Five picked stickers per pack; numbers are the artwork file numbers, kept stable so sent stickers keep their keys. */
const PACKS: { id: string; item: number; name: string; items: [number, string][] }[] = [
  { id: "kis", item: 1, name: "Kış", items: [[1, "Kardan Adam"], [2, "Üşüyen Oyuncu"], [5, "Sıcak Kakao"], [6, "Kar Tanesi"], [14, "Penguen"]] },
  { id: "mantar", item: 2, name: "Mantar", items: [[1, "Mantar"], [3, "Havalı Mantar"], [7, "Aşık Mantar"], [8, "Gülen Mantar"], [12, "Kral Mantar"]] },
  { id: "oyuncu", item: 3, name: "Oyuncu", items: [[1, "Havalı Oyuncu"], [2, "Gülmekten Ağlayan"], [3, "Aşık"], [9, "Creeper"], [10, "Elmas Kılıç"]] },
];

export const STICKER_PACKS: StickerPack[] = PACKS.map(({ id, item, name, items }) => ({
  id,
  item,
  name,
  stickers: items.map(([n, stickerName]) => {
    const nn = String(n).padStart(2, "0");
    return { key: `${id}-${nn}`, name: stickerName, url: FILES[`../assets/stickers/${id}/${nn}.webp`] ?? "" };
  }),
}));

const BY_KEY = new Map(STICKER_PACKS.flatMap((p) => p.stickers.map((s) => [s.key, s] as const)));
const CONTENT = /^\[sticker:([a-z]+-\d{2})\]$/;

export function packStickerContent(sticker: PackSticker): string {
  return `[sticker:${sticker.key}]`;
}

/** The pack sticker a message content stands for, if any. */
export function packStickerFromContent(content: string | null | undefined): PackSticker | null {
  const match = content ? CONTENT.exec(content.trim()) : null;
  return match?.[1] ? BY_KEY.get(match[1]) ?? null : null;
}

/** Readable text for chat lists and notifications. */
export function messagePreview(content: string | null | undefined): string {
  const sticker = packStickerFromContent(content);
  if (sticker) return `Sticker: ${sticker.name}`;
  if (content && CONTENT.test(content.trim())) return "Sticker";
  return content ?? "";
}
