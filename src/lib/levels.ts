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
