import f01 from "@/assets/frames-new/frame-01.png.asset.json";
import f02 from "@/assets/frames-new/frame-02.png.asset.json";
import f03 from "@/assets/frames-new/frame-03.png.asset.json";
import f04 from "@/assets/frames-new/frame-04.png.asset.json";
import f05 from "@/assets/frames-new/frame-05.png.asset.json";
import f06 from "@/assets/frames-new/frame-06.png.asset.json";
import f07 from "@/assets/frames-new/frame-07.png.asset.json";
import f08 from "@/assets/frames-new/frame-08.png.asset.json";
import f09 from "@/assets/frames-new/frame-09.png.asset.json";
import f10 from "@/assets/frames-new/frame-10.png.asset.json";
import f11 from "@/assets/frames-new/frame-11.png.asset.json";
import f12 from "@/assets/frames-new/frame-12.png.asset.json";
import f13 from "@/assets/frames-new/frame-13.png.asset.json";
import f14 from "@/assets/frames-new/frame-14.png.asset.json";
import f15 from "@/assets/frames-new/frame-15.png.asset.json";
import f16 from "@/assets/frames-new/frame-16.png.asset.json";
import f17 from "@/assets/frames-new/frame-17.png.asset.json";
import f18 from "@/assets/frames-new/frame-18.png.asset.json";
import f19 from "@/assets/frames-new/frame-19.png.asset.json";
import f20 from "@/assets/frames-new/frame-20.png.asset.json";

export type AvatarFrame = { id: number; name: string; url: string; scale: number; price: number };

export const FRAMES: AvatarFrame[] = [
  { id: 1, name: "Yılbaşı Hediyesi", url: f01.url, scale: 2.095, price: 50 },
  { id: 2, name: "Turuncu Taç", url: f02.url, scale: 1.9, price: 50 },
  { id: 3, name: "Karlı Orman", url: f03.url, scale: 1.644, price: 100 },
  { id: 4, name: "Oyuncu Tacı", url: f04.url, scale: 1.943, price: 100 },
  { id: 5, name: "Minecraft Macerası", url: f05.url, scale: 2.039, price: 150 },
  { id: 6, name: "Kraliyet Oyuncusu", url: f06.url, scale: 2.171, price: 150 },
  { id: 7, name: "Noel Şapkası", url: f07.url, scale: 2.008, price: 200 },
  { id: 8, name: "Altın Zafer", url: f08.url, scale: 2.483, price: 250 },
  { id: 9, name: "Zincir Kilit", url: f09.url, scale: 1.735, price: 300 },
  { id: 10, name: "Blok Ustası", url: f10.url, scale: 1.83, price: 350 },
  { id: 11, name: "Uzay Yolcusu", url: f11.url, scale: 1.691, price: 400 },
  { id: 12, name: "Hediye Yıldızları", url: f12.url, scale: 1.647, price: 500 },
  { id: 13, name: "Kulaklık Ustası", url: f13.url, scale: 1.957, price: 600 },
  { id: 14, name: "Yılbaşı Ağacı", url: f14.url, scale: 2.168, price: 800 },
  { id: 15, name: "Creeper Halkası", url: f15.url, scale: 1.852, price: 1000 },
  { id: 16, name: "Kardan Adam", url: f16.url, scale: 1.557, price: 1000 },
  { id: 17, name: "Kanatlı Taç", url: f17.url, scale: 2.325, price: 1000 },
  { id: 18, name: "Işıklı Hediye", url: f18.url, scale: 1.526, price: 1000 },
  { id: 19, name: "Konsol Ustası", url: f19.url, scale: 1.711, price: 1000 },
  { id: 20, name: "Yıldız Halkası", url: f20.url, scale: 1.889, price: 1000 },
];

export function frameById(id: number | null | undefined): AvatarFrame | null {
  return FRAMES.find((f) => f.id === id) ?? null;
}

export const WELCOME_JETONS = 100;

export function canAfford(frame: AvatarFrame, balance: number): boolean {
  return balance >= frame.price;
}
