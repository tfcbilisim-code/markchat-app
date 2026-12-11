export function canOpenLevelGift(level: number, achievedLevel: number, claimed: readonly number[]) {
 return Number.isInteger(level) && level >= 2 && level <= achievedLevel && !claimed.includes(level);
}
