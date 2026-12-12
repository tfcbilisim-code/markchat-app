import orange from "@/assets/player-avatars/turuncu-oyuncu.jpg.asset.json";
import blue from "@/assets/player-avatars/mavi-oyuncu.jpg.asset.json";
import masked from "@/assets/player-avatars/maskeli-oyuncu.jpg.asset.json";
import green from "@/assets/player-avatars/yesil-oyuncu.jpg.asset.json";
import gold from "@/assets/player-avatars/altin-oyuncu.jpg.asset.json";

/** Stable references stored on profiles, resolved only against this trusted public catalog. */
export const PLAYER_AVATARS = [
  { ref: "preset:player-orange", name: "Turuncu Oyuncu", url: orange.url },
  { ref: "preset:player-blue", name: "Mavi Oyuncu", url: blue.url },
  { ref: "preset:player-masked", name: "Maskeli Oyuncu", url: masked.url },
  { ref: "preset:player-green", name: "Yeşil Oyuncu", url: green.url },
  { ref: "preset:player-gold", name: "Altın Oyuncu", url: gold.url },
] as const;
export function playerAvatarUrl(ref: string | null | undefined): string | null {
  return PLAYER_AVATARS.find((avatar) => avatar.ref === ref)?.url ?? null;
}
