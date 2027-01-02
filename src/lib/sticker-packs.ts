/**
 * Built-in sticker packs for direct messages. A pack sticker is sent as message content
 * "[sticker:<pack>-<nn>]" (sticker_id stays empty), so no database change is needed.
 */
const FILES = import.meta.glob<string>("../assets/stickers/*/*.webp", { eager: true, import: "default" });

export type PackSticker = { key: string; name: string; url: string };
export type StickerPack = { id: string; name: string; stickers: PackSticker[] };

const NAMES: Record<string, { name: string; items: string[] }> = {
  kis: {
    name: "Kış",
    items: [
      "Kardan Adam", "Üşüyen Oyuncu", "Karlı Çam", "Karlı Kulübe", "Sıcak Kakao", "Kar Tanesi",
      "Karda Gülen Oyuncu", "Buz Sarkıtları", "Kar Topları", "Kızak", "Kış Beresi", "Eldivenler",
      "Kar Meleği", "Penguen", "Uyuyan Kedi", "Kamp Ateşi", "Soğuk Hava", "Kar Bulutu",
      "Karlı Çit", "Sokak Lambası", "Hediye", "Kar Küresi", "Buz Pateni", "Kayakçı Kardan Adam",
    ],
  },
  mantar: {
    name: "Mantar",
    items: [
      "Mantar", "Kulaklıklı Mantar", "Havalı Mantar", "Parti Mantarı", "Göz Kırpan Mantar", "Sinirli Mantar",
      "Aşık Mantar", "Gülen Mantar", "Şaşkın Mantar", "Düşünen Mantar", "Uykulu Mantar", "Kral Mantar",
      "Oyun Kolu", "Kupa", "Kanatlı Rozet", "Kalkan", "Klaket", "Canlı Yayın",
      "Roket", "Hazine Sandığı", "Hediye Kutusu", "Jeton", "Yıldız", "Duyuru",
    ],
  },
  oyuncu: {
    name: "Oyuncu",
    items: [
      "Havalı Oyuncu", "Gülmekten Ağlayan", "Aşık", "Sinirli", "Düşünen", "Korkmuş", "Havalı Kedi",
      "Çimen Bloğu", "Creeper", "Elmas Kılıç", "Oyun Kolu", "Kulaklık", "Mikrofon", "Kamera",
      "Taç", "Kupa", "Rozet", "Ateş", "Şimşek", "Parıltı", "Kalp",
      "Kırık Kalp", "Uykulu", "Patlamış Mısır", "İçecek", "Hamburger", "Pizza", "Hediye",
    ],
  },
};

export const STICKER_PACKS: StickerPack[] = Object.entries(NAMES).map(([id, pack]) => ({
  id,
  name: pack.name,
  stickers: pack.items.map((name, i) => {
    const nn = String(i + 1).padStart(2, "0");
    return { key: `${id}-${nn}`, name, url: FILES[`../assets/stickers/${id}/${nn}.webp`] ?? "" };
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
  return sticker ? `Sticker: ${sticker.name}` : content ?? "";
}
