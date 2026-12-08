import f01 from "@/assets/frames/frame-01.png.asset.json";
import f02 from "@/assets/frames/frame-02.png.asset.json";
import f03 from "@/assets/frames/frame-03.png.asset.json";
import f04 from "@/assets/frames/frame-04.png.asset.json";
import f05 from "@/assets/frames/frame-05.png.asset.json";
import f06 from "@/assets/frames/frame-06.png.asset.json";
import f07 from "@/assets/frames/frame-07.png.asset.json";
import f08 from "@/assets/frames/frame-08.png.asset.json";
import f09 from "@/assets/frames/frame-09.png.asset.json";
import f10 from "@/assets/frames/frame-10.png.asset.json";
import f11 from "@/assets/frames/frame-11.png.asset.json";
import f12 from "@/assets/frames/frame-12.png.asset.json";
import f13 from "@/assets/frames/frame-13.png.asset.json";
import f14 from "@/assets/frames/frame-14.png.asset.json";
import f15 from "@/assets/frames/frame-15.png.asset.json";

export type AvatarFrame = {
  /** Stored in profiles.avatar_frame (1-based). */
  id: number;
  name: string;
  url: string;
  /** Frame image size relative to the avatar it surrounds. */
  scale: number;
  /** Cost in jetons; the database function frame_price holds the same list and is the one that charges. */
  price: number;
};

export const FRAMES: AvatarFrame[] = [
  { id: 1, name: "Taş Halka", url: f01.url, scale: 1.484, price: 50 },
  { id: 2, name: "Altın Kolye", url: f02.url, scale: 2.055, price: 50 },
  { id: 3, name: "Çelik Örgü", url: f03.url, scale: 1.452, price: 100 },
  { id: 4, name: "Yakut Pusula", url: f04.url, scale: 1.775, price: 100 },
  { id: 5, name: "Meşe Halka", url: f05.url, scale: 1.553, price: 150 },
  { id: 6, name: "Dikenli Taç", url: f06.url, scale: 1.715, price: 150 },
  { id: 7, name: "Kızıl Çelik", url: f07.url, scale: 1.498, price: 200 },
  { id: 8, name: "Zümrüt Güneş", url: f08.url, scale: 1.828, price: 250 },
  { id: 9, name: "Gümüş Kanat", url: f09.url, scale: 1.942, price: 300 },
  { id: 10, name: "Altın Kalkan", url: f10.url, scale: 2.063, price: 350 },
  { id: 11, name: "Buz Muhafızı", url: f11.url, scale: 1.821, price: 400 },
  { id: 12, name: "Kor Halka", url: f12.url, scale: 1.618, price: 500 },
  { id: 13, name: "Fırtına", url: f13.url, scale: 1.639, price: 600 },
  { id: 14, name: "Ejder Ateşi", url: f14.url, scale: 1.627, price: 800 },
  { id: 15, name: "Titan", url: f15.url, scale: 1.703, price: 1000 },
];

export function frameById(id: number | null | undefined): AvatarFrame | null {
  return FRAMES.find((f) => f.id === id) ?? null;
}

/** Jetons every player starts with; the database adds 1 jeton per XP earned (see jeton_balance). */
export const WELCOME_JETONS = 100;

export function canAfford(frame: AvatarFrame, balance: number): boolean {
  return balance >= frame.price;
}
