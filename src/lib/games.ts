/** The only games offered anywhere in the app: the owner's list, the same games that have rooms and logos. */
export const GAMES = [
  "Minecraft",
  "Brawl Stars",
  "Counter-Strike 2",
  "Valorant",
  "League of Legends",
  "Roblox",
  "Among Us",
  "PUBG Mobile",
  "Mobile Legends",
  "Clash Royale",
  "Clash of Clans",
  "Gacha Life",
  "IRL",
] as const;

/** Games saved before the list was shortened are no longer shown or selectable. */
export function listedGames(games: readonly string[]): string[] {
  return games.filter((g) => (GAMES as readonly string[]).includes(g));
}

export const PLATFORMS = ["PC", "PlayStation", "Xbox", "Nintendo Switch", "Mobil"] as const;

export const SKILL_LEVELS = ["Yeni başlayan", "Orta", "İleri", "Rekabetçi"] as const;

export const PLAY_TIMES = ["Sabah", "Öğleden sonra", "Akşam", "Gece", "Hafta sonu"] as const;
