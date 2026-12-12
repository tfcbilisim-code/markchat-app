import sunset from "@/assets/profile-scenes/gunbatimi-sehri.jpg.asset.json";
import arena from "@/assets/profile-scenes/mavi-arena.jpg.asset.json";
import forest from "@/assets/profile-scenes/ay-isigi-ormani.jpg.asset.json";
import valley from "@/assets/profile-scenes/blok-vadisi.jpg.asset.json";
import track from "@/assets/profile-scenes/col-pisti.jpg.asset.json";
import galaxy from "@/assets/profile-scenes/kizil-galaksi.jpg.asset.json";

export const PROFILE_BACKGROUNDS = [
  { ref: "preset:scene-sunset", name: "Günbatımı Şehri", url: sunset.url },
  { ref: "preset:scene-arena", name: "Mavi Arena", url: arena.url },
  { ref: "preset:scene-forest", name: "Ay Işığı Ormanı", url: forest.url },
  { ref: "preset:scene-valley", name: "Blok Vadisi", url: valley.url },
  { ref: "preset:scene-track", name: "Çöl Pisti", url: track.url },
  { ref: "preset:scene-galaxy", name: "Kızıl Galaksi", url: galaxy.url },
] as const;

/** Only curated references resolve to public artwork; uploads remain private media paths. */
export function profileBackgroundUrl(ref: string | null | undefined): string | null {
  return PROFILE_BACKGROUNDS.find((background) => background.ref === ref)?.url ?? null;
}