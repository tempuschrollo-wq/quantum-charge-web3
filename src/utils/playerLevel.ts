/** EXP needed to advance from `level` to `level + 1` */
export function getExpRequiredForLevel(level: number): number {
  return Math.max(100, level * 100);
}

export function resolvePlayerLevelExp(
  level: number,
  exp: number,
): { level: number; exp: number; levelsGained: number } {
  let nextLevel = level;
  let remaining = exp;
  let levelsGained = 0;

  while (remaining >= getExpRequiredForLevel(nextLevel)) {
    remaining -= getExpRequiredForLevel(nextLevel);
    nextLevel += 1;
    levelsGained += 1;
  }

  return { level: nextLevel, exp: remaining, levelsGained };
}
