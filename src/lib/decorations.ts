import d01 from "@/assets/decorations/deco-01.png.asset.json";
import d02 from "@/assets/decorations/deco-02.png.asset.json";
import d03 from "@/assets/decorations/deco-03.png.asset.json";
import d04 from "@/assets/decorations/deco-04.png.asset.json";
import d05 from "@/assets/decorations/deco-05.png.asset.json";
import d06 from "@/assets/decorations/deco-06.png.asset.json";
import d07 from "@/assets/decorations/deco-07.png.asset.json";
import d08 from "@/assets/decorations/deco-08.png.asset.json";
import d09 from "@/assets/decorations/deco-09.png.asset.json";
import d10 from "@/assets/decorations/deco-10.png.asset.json";
import d11 from "@/assets/decorations/deco-11.png.asset.json";
import d12 from "@/assets/decorations/deco-12.png.asset.json";
import d13 from "@/assets/decorations/deco-13.png.asset.json";
import d14 from "@/assets/decorations/deco-14.png.asset.json";
import d15 from "@/assets/decorations/deco-15.png.asset.json";
import d16 from "@/assets/decorations/deco-16.png.asset.json";
import d17 from "@/assets/decorations/deco-17.png.asset.json";
import d18 from "@/assets/decorations/deco-18.png.asset.json";
import d19 from "@/assets/decorations/deco-19.png.asset.json";
import d20 from "@/assets/decorations/deco-20.png.asset.json";
import d21 from "@/assets/decorations/deco-21.png.asset.json";
import d22 from "@/assets/decorations/deco-22.png.asset.json";
import d23 from "@/assets/decorations/deco-23.png.asset.json";
import d24 from "@/assets/shop/deco-24.png.asset.json";
import d25 from "@/assets/shop/deco-25.png.asset.json";
import d26 from "@/assets/shop/deco-26.png.asset.json";
import d27 from "@/assets/winter/deco-27.png";
import d28 from "@/assets/winter/deco-28.png";
import d29 from "@/assets/winter/deco-29.png";

/** Small ornaments worn at the corner of the profile photo; the price is duplicated in the buy_decoration database function. */
export const DECORATION_PRICE = 80;

export const DECORATIONS = [
  { id: 1, name: "Kor Devre", url: d01.url },
  { id: 2, name: "Neon Taç", url: d02.url },
  { id: 3, name: "Buz Kristali", url: d03.url },
  { id: 4, name: "Kızıl Ejder", url: d04.url },
  { id: 5, name: "Sakura Dalı", url: d05.url },
  { id: 6, name: "Altın Defne", url: d06.url },
  { id: 7, name: "Gölge Pelerin", url: d07.url },
  { id: 8, name: "Satürn", url: d08.url },
  { id: 9, name: "Sarmaşık", url: d09.url },
  { id: 10, name: "Melek Kanadı", url: d10.url },
  { id: 11, name: "Dalga", url: d11.url },
  { id: 12, name: "Mor Duman", url: d12.url },
  { id: 13, name: "Blok Toprak", url: d13.url },
  { id: 14, name: "Zincir", url: d14.url },
  { id: 15, name: "Kanlı Taç", url: d15.url },
  { id: 16, name: "Buz Sarkıtı", url: d16.url },
  { id: 17, name: "Neon Kalp", url: d17.url },
  { id: 18, name: "Mor Yılan", url: d18.url },
  { id: 19, name: "Alev", url: d19.url },
  { id: 20, name: "Nişangâh", url: d20.url },
  { id: 21, name: "Şampiyon Arması", url: d21.url },
  { id: 22, name: "Creeper Adası", url: d22.url },
  { id: 23, name: "Oyuncu Kedi", url: d23.url },
  { id: 24, name: "2027 Noel", url: d24.url },
  { id: 25, name: "2027 Buz", url: d25.url },
  { id: 26, name: "2027 Kraliyet", url: d26.url },
  { id: 27, name: "Kış Feneri", url: d27 },
  { id: 28, name: "Kristal Köşe", url: d28 },
  { id: 29, name: "Karlı Dal", url: d29 },
];

/** Shop order: the winter collection comes first. */
export const WINTER_DECORATION_IDS = [27, 28, 29, 24, 25, 26];
export const SHOP_DECORATIONS = [
  ...WINTER_DECORATION_IDS.map((id) => DECORATIONS.find((d) => d.id === id)!),
  ...DECORATIONS.filter((d) => !WINTER_DECORATION_IDS.includes(d.id)),
];

export function decorationById(id: number | null | undefined) {
  return DECORATIONS.find((d) => d.id === id) ?? null;
}
