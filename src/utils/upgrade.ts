import type { UpgradeCost } from '@/types';

/**
 * Upgrade cost table from PRD §4.3 — USD estimates at launch.
 * QUC amounts derived from configurable QUC_PER_USD rate.
 */
const USD_COST_TABLE: Record<number, number> = {
  1: 0.15,
  2: 0.45,
  3: 1.1,
  4: 2.4,
  5: 5.0,
  6: 10.0,
  7: 18.0,
  8: 30.0,
};

/** Placeholder rate — will be tied to oracle/market price at launch */
export const QUC_PER_USD = 100;

const MAX_GEAR_LEVEL = 10;

export function getMaxGearLevel(): number {
  return MAX_GEAR_LEVEL;
}

export function getUpgradeCost(currentLevel: number): UpgradeCost | null {
  if (currentLevel >= MAX_GEAR_LEVEL) return null;

  const usdEstimate = USD_COST_TABLE[currentLevel] ?? currentLevel * 5;
  const qucAmount = Math.ceil(usdEstimate * QUC_PER_USD);

  return {
    fromLevel: currentLevel,
    toLevel: currentLevel + 1,
    usdEstimate,
    qucAmount,
  };
}

export function getTotalBurnToLevel(targetLevel: number): number {
  let total = 0;
  for (let lvl = 1; lvl < targetLevel; lvl++) {
    const cost = getUpgradeCost(lvl);
    if (cost) total += cost.qucAmount;
  }
  return total;
}

/** Minimum withdraw in USD per PRD */
export const MIN_WITHDRAW_USD = 20;

export function getMinWithdrawQuc(): number {
  return MIN_WITHDRAW_USD * QUC_PER_USD;
}
