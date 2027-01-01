import f01 from "@/assets/frames-v3/frame-01.png.asset.json";
import f02 from "@/assets/frames-v3/frame-02.png.asset.json";
import f03 from "@/assets/frames-v3/frame-03.png.asset.json";
import f04 from "@/assets/frames-v3/frame-04.png.asset.json";
import f05 from "@/assets/frames-v3/frame-05.png.asset.json";
import f06 from "@/assets/frames-v3/frame-06.png.asset.json";
import f07 from "@/assets/frames-v3/frame-07.png.asset.json";
import f08 from "@/assets/frames-v3/frame-08.png.asset.json";
import f09 from "@/assets/frames-v3/frame-09.png.asset.json";
import f10 from "@/assets/frames-v3/frame-10.png.asset.json";
import f11 from "@/assets/frames-v3/frame-11.png.asset.json";
import f12 from "@/assets/frames-v3/frame-12.png.asset.json";
import f13 from "@/assets/frames-v3/frame-13.png.asset.json";
import f14 from "@/assets/frames-v3/frame-14.png.asset.json";
import f15 from "@/assets/frames-v3/frame-15.png.asset.json";
import f16 from "@/assets/frames-v3/frame-16.png.asset.json";
import f17 from "@/assets/frames-v3/frame-17.png.asset.json";
import f18 from "@/assets/frames-v3/frame-18.png.asset.json";
import f19 from "@/assets/frames-v3/frame-19.png.asset.json";
import f20 from "@/assets/frames-v3/frame-20.png.asset.json";
import f21 from "@/assets/frames-v3/frame-21.png.asset.json";
import f22 from "@/assets/frames-v3/frame-22.png.asset.json";
import f23 from "@/assets/frames-v3/frame-23.png.asset.json";
import f24 from "@/assets/frames-v3/frame-24.png.asset.json";
import f25 from "@/assets/frames-v3/frame-25.png.asset.json";
import f26 from "@/assets/frames-v3/frame-26.png.asset.json";
import f27 from "@/assets/frames-v3/frame-27.png.asset.json";
import f28 from "@/assets/frames-v3/frame-28.png.asset.json";
import f29 from "@/assets/shop/frame-29.png.asset.json";
import f30 from "@/assets/shop/frame-30.png.asset.json";
import f31 from "@/assets/shop/frame-31.png.asset.json";
import f32 from "@/assets/winter/frame-32.png";
import f33 from "@/assets/winter/frame-33.png";
import f34 from "@/assets/winter/frame-34.png";

/**
 * scale: frame image width as a multiple of the avatar diameter, measured so the ring's inner edge
 * sits on the avatar's edge. cx/cy: where the ring's centre is inside the image (0-1), since the
 * ornaments make most rings off-centre.
 */
export type AvatarFrame = { id: number; name: string; url: string; scale: number; cx: number; cy: number; price: number };

/** Prices are duplicated in the frame_price database function; change both together. */
export const FRAMES: AvatarFrame[] = [
  { id: 1, name: "Buz Kristali", url: f01.url, scale: 1.639, cx: 0.532, cy: 0.506, price: 50 },
  { id: 2, name: "Neon Oyuncu", url: f02.url, scale: 1.588, cx: 0.495, cy: 0.516, price: 50 },
  { id: 3, name: "Ateş Ejderi", url: f03.url, scale: 1.642, cx: 0.513, cy: 0.514, price: 100 },
  { id: 4, name: "Orman Sarmaşığı", url: f04.url, scale: 1.648, cx: 0.452, cy: 0.555, price: 100 },
  { id: 5, name: "Galaksi", url: f05.url, scale: 1.628, cx: 0.527, cy: 0.498, price: 150 },
  { id: 6, name: "Kral Tacı", url: f06.url, scale: 1.553, cx: 0.568, cy: 0.52, price: 150 },
  { id: 7, name: "Siber Çelik", url: f07.url, scale: 1.378, cx: 0.503, cy: 0.528, price: 200 },
  { id: 8, name: "Sakura Fiyonk", url: f08.url, scale: 1.567, cx: 0.501, cy: 0.521, price: 250 },
  { id: 9, name: "İblis Boynuzu", url: f09.url, scale: 1.553, cx: 0.501, cy: 0.544, price: 300 },
  { id: 10, name: "Gölge Kurdu", url: f10.url, scale: 1.567, cx: 0.468, cy: 0.488, price: 350 },
  { id: 11, name: "Buzul Tacı", url: f11.url, scale: 1.775, cx: 0.551, cy: 0.492, price: 400 },
  { id: 12, name: "Kedi Kulaklık", url: f12.url, scale: 1.91, cx: 0.501, cy: 0.508, price: 500 },
  { id: 13, name: "Karanlık Suikastçı", url: f13.url, scale: 1.747, cx: 0.461, cy: 0.504, price: 600 },
  { id: 14, name: "Altın Yıldız", url: f14.url, scale: 1.74, cx: 0.503, cy: 0.512, price: 800 },
  { id: 15, name: "Çiçek Çelengi", url: f15.url, scale: 1.589, cx: 0.498, cy: 0.492, price: 1000 },
  { id: 16, name: "Gezegenler", url: f16.url, scale: 1.453, cx: 0.499, cy: 0.499, price: 1000 },
  { id: 17, name: "Radyoaktif", url: f17.url, scale: 1.805, cx: 0.491, cy: 0.497, price: 1000 },
  { id: 18, name: "Samuray", url: f18.url, scale: 1.981, cx: 0.501, cy: 0.458, price: 1000 },
  { id: 19, name: "Şimşek", url: f19.url, scale: 1.66, cx: 0.501, cy: 0.48, price: 1000 },
  { id: 20, name: "Ametist", url: f20.url, scale: 1.856, cx: 0.52, cy: 0.523, price: 1000 },
  { id: 21, name: "Minecraft Çayırı", url: f21.url, scale: 1.522, cx: 0.459, cy: 0.494, price: 300 },
  { id: 22, name: "Nether Kapısı", url: f22.url, scale: 1.644, cx: 0.5, cy: 0.498, price: 300 },
  { id: 23, name: "Elmas Madeni", url: f23.url, scale: 1.625, cx: 0.501, cy: 0.482, price: 300 },
  { id: 24, name: "Beyaz Halka", url: f24.url, scale: 1.161, cx: 0.5, cy: 0.5, price: 0 },
  { id: 25, name: "Turuncu Halka", url: f25.url, scale: 1.164, cx: 0.5, cy: 0.5, price: 0 },
  { id: 26, name: "Mavi Halka", url: f26.url, scale: 1.166, cx: 0.5, cy: 0.5, price: 0 },
  { id: 27, name: "Mor Halka", url: f27.url, scale: 1.16, cx: 0.5, cy: 0.5, price: 0 },
  { id: 28, name: "Kırmızı Halka", url: f28.url, scale: 1.156, cx: 0.5, cy: 0.5, price: 0 },
  { id: 29, name: "Noel Baba", url: f29.url, scale: 1.568, cx: 0.515, cy: 0.484, price: 300 },
  { id: 30, name: "Yılbaşı Çelengi", url: f30.url, scale: 1.634, cx: 0.51, cy: 0.513, price: 300 },
  { id: 31, name: "Kar Gecesi", url: f31.url, scale: 1.538, cx: 0.49, cy: 0.45, price: 300 },
  { id: 32, name: "Buzlu Orman", url: f32, scale: 1.341, cx: 0.497, cy: 0.508, price: 300 },
  { id: 33, name: "Kristal Kar Tanesi", url: f33, scale: 1.403, cx: 0.502, cy: 0.541, price: 300 },
  { id: 34, name: "Kış Atkısı", url: f34, scale: 1.368, cx: 0.502, cy: 0.484, price: 300 },
];

/** The winter collection, shown first in the shop. */
export const WINTER_FRAME_IDS = [32, 33, 34, 29, 30, 31];
export const WINTER_FRAMES: AvatarFrame[] = WINTER_FRAME_IDS.map((id) => FRAMES.find((f) => f.id === id)!);
/** The newest winter frames, shown large at the top of the shop. */
export const FEATURED_WINTER_FRAMES: AvatarFrame[] = WINTER_FRAMES.slice(0, 3);

/** Shop order: the free frames come first, then the winter collection. */
export const SHOP_FRAMES: AvatarFrame[] = [
  ...FRAMES.filter((f) => f.price === 0),
  ...WINTER_FRAMES,
  ...FRAMES.filter((f) => f.price > 0 && !WINTER_FRAME_IDS.includes(f.id)),
];

export const priceLabel = (frame: AvatarFrame): string => (frame.price === 0 ? "Ücretsiz" : `${frame.price} jeton`);

export function frameById(id: number | null | undefined): AvatarFrame | null {
  return FRAMES.find((f) => f.id === id) ?? null;
}

export const WELCOME_JETONS = 100;

export function canAfford(frame: AvatarFrame, balance: number): boolean {
  return balance >= frame.price;
}
