import badge1 from "@/assets/shop/badge-1.png.asset.json";
import badge2 from "@/assets/shop/badge-2.png.asset.json";
import badge3 from "@/assets/shop/badge-3.png.asset.json";
import bubble1 from "@/assets/shop/bubble-1.png.asset.json";
import bubble2 from "@/assets/shop/bubble-2.png.asset.json";
import bubble3 from "@/assets/shop/bubble-3.png.asset.json";
import badge4 from "@/assets/winter/badge-4.png";
import badge5 from "@/assets/winter/badge-5.png";
import badge6 from "@/assets/winter/badge-6.png";
import bubble4 from "@/assets/winter/bubble-4.png";
import bubble5 from "@/assets/winter/bubble-5.png";
import bubble6 from "@/assets/winter/bubble-6.png";

/** Prices are duplicated in the item_price database function; change both together. */
export const BUBBLE_PRICE = 200;
export const BADGE_PRICE = 150;

/** w/h: artwork size in px. slice: top, right, bottom, left edges (px) kept unstretched around the message. */
export type ChatBubble = { id: number; name: string; url: string; w: number; h: number; slice: [number, number, number, number] };

export const CHAT_BUBBLES: ChatBubble[] = [
  { id: 4, name: "Kar Tanesi", url: bubble4, w: 1340, h: 330, slice: [130, 300, 120, 300] },
  { id: 5, name: "Karlı Çam", url: bubble5, w: 1379, h: 330, slice: [130, 320, 120, 280] },
  { id: 6, name: "Kış Feneri", url: bubble6, w: 1365, h: 330, slice: [130, 300, 120, 260] },
  { id: 1, name: "Noel Baba", url: bubble1.url, w: 988, h: 330, slice: [130, 330, 120, 250] },
  { id: 2, name: "Kardan Adam", url: bubble2.url, w: 902, h: 320, slice: [130, 300, 120, 250] },
  { id: 3, name: "Yılbaşı Işıkları", url: bubble3.url, w: 904, h: 309, slice: [125, 320, 115, 230] },
];

export const SHOP_BADGES = [
  { id: 4, name: "Kar Tanesi", url: badge4 },
  { id: 5, name: "Kardan Adam", url: badge5 },
  { id: 6, name: "Karlı Dağ", url: badge6 },
  { id: 1, name: "Kızıl Kar Tanesi", url: badge1.url },
  { id: 2, name: "Buz Kristali", url: badge2.url },
  { id: 3, name: "Yılbaşı Çamı", url: badge3.url },
];

export function chatBubbleById(id: number | null | undefined): ChatBubble | null {
  return CHAT_BUBBLES.find((b) => b.id === id) ?? null;
}

export function shopBadgeById(id: number | null | undefined) {
  return SHOP_BADGES.find((b) => b.id === id) ?? null;
}

/** Inline style that wraps a message in the bubble artwork, keeping its corner ornaments at one scale. */
export function chatBubbleStyle(bubble: ChatBubble, scale = 0.15) {
  const [top, right, bottom, left] = bubble.slice;
  const px = (n: number) => `${Math.round(n * scale)}px`;
  return {
    borderStyle: "solid",
    borderColor: "transparent",
    borderWidth: `${px(top)} ${px(right)} ${px(bottom)} ${px(left)}`,
    borderImageSource: `url(${bubble.url})`,
    borderImageSlice: `${top} ${right} ${bottom} ${left} fill`,
    borderImageRepeat: "stretch",
  } as const;
}
