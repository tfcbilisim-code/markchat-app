/** Level rules. XP itself is computed in the database (profile_xp); keep these weights in sync with it. */
export const XP_RULES: { label: string; xp: number }[] = [
  { label: "Gönderi paylaş", xp: 10 },
  { label: "Takım ilanı ver", xp: 5 },
  { label: "Yeni bir takipçi kazan", xp: 5 },
  { label: "Yorum yaz", xp: 3 },
  { label: "Gönderin beğenilsin", xp: 2 },
];

/** Total XP needed to reach a level: each level costs 50 XP more than the previous one. */
export function xpForLevel(level: number): number {
  return 25 * level * (level - 1);
}

export function levelFromXp(xp: number): number {
  let level = 1;
  while (xpForLevel(level + 1) <= xp) level += 1;
  return level;
}

export function levelProgress(xp: number): { level: number; into: number; span: number; percent: number } {
  const level = levelFromXp(xp);
  const into = xp - xpForLevel(level);
  const span = xpForLevel(level + 1) - xpForLevel(level);
  return { level, into, span, percent: Math.round((into / span) * 100) };
}

/** Badge look per level range; the badge itself always shows the exact level. */
export const LEVEL_TIERS = [
  { from: 100, id: "legend", name: "Efsane", colors: ["#ff5fd2", "#7b5cff", "#35d6ff"] },
  { from: 75, id: "diamond", name: "Elmas", colors: ["#b9f4ff", "#4fc3f7", "#2b6cff"] },
  { from: 50, id: "gold", name: "Altın", colors: ["#fff2a8", "#ffc93c", "#e08a00"] },
  { from: 25, id: "silver", name: "Gümüş", colors: ["#ffffff", "#c9d2e0", "#7f8aa3"] },
  { from: 10, id: "bronze", name: "Bronz", colors: ["#ffd0a1", "#d98545", "#8a4a1c"] },
  { from: 1, id: "rookie", name: "Çaylak", colors: ["#c8ffd9", "#58d68d", "#1f8f55"] },
] as const;

export function levelTier(level: number) {
  return LEVEL_TIERS.find((tier) => level >= tier.from) ?? LEVEL_TIERS[LEVEL_TIERS.length - 1]!;
}
