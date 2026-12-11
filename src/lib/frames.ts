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

export type AvatarFrame = { id: number; name: string; url: string; scale: number; price: number };

/** Prices are duplicated in the frame_price database function; change both together. */
export const FRAMES: AvatarFrame[] = [
  { id: 1, name: "Buz Kristali", url: f01.url, scale: 2.102, price: 50 },
  { id: 2, name: "Neon Oyuncu", url: f02.url, scale: 1.808, price: 50 },
  { id: 3, name: "Ateş Ejderi", url: f03.url, scale: 1.974, price: 100 },
  { id: 4, name: "Orman Sarmaşığı", url: f04.url, scale: 2.245, price: 100 },
  { id: 5, name: "Galaksi", url: f05.url, scale: 2.066, price: 150 },
  { id: 6, name: "Kral Tacı", url: f06.url, scale: 2.021, price: 150 },
  { id: 7, name: "Siber Çelik", url: f07.url, scale: 1.56, price: 200 },
  { id: 8, name: "Sakura Fiyonk", url: f08.url, scale: 2.085, price: 250 },
  { id: 9, name: "İblis Boynuzu", url: f09.url, scale: 1.944, price: 300 },
  { id: 10, name: "Gölge Kurdu", url: f10.url, scale: 1.962, price: 350 },
  { id: 11, name: "Buzul Tacı", url: f11.url, scale: 2.519, price: 400 },
  { id: 12, name: "Kedi Kulaklık", url: f12.url, scale: 2.141, price: 500 },
  { id: 13, name: "Karanlık Suikastçı", url: f13.url, scale: 2.484, price: 600 },
  { id: 14, name: "Altın Yıldız", url: f14.url, scale: 2.079, price: 800 },
  { id: 15, name: "Çiçek Çelengi", url: f15.url, scale: 2.139, price: 1000 },
  { id: 16, name: "Gezegenler", url: f16.url, scale: 1.878, price: 1000 },
  { id: 17, name: "Radyoaktif", url: f17.url, scale: 2.112, price: 1000 },
  { id: 18, name: "Samuray", url: f18.url, scale: 2.97, price: 1000 },
  { id: 19, name: "Şimşek", url: f19.url, scale: 1.975, price: 1000 },
  { id: 20, name: "Ametist", url: f20.url, scale: 2.467, price: 1000 },
];

export function frameById(id: number | null | undefined): AvatarFrame | null {
  return FRAMES.find((f) => f.id === id) ?? null;
}

export const WELCOME_JETONS = 100;

export function canAfford(frame: AvatarFrame, balance: number): boolean {
  return balance >= frame.price;
}
