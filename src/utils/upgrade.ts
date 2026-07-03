import { qucAmountForUsd, QUC_USD_FALLBACK } from '@/lib/solana/qucPrice';
import type { UpgradeCost } from '@/types';

/**
 * Upgrade cost table from PRD §4.3 — USD estimates at launch.
 * QUC amounts use live market price when available.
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

/** @deprecated Use qucAmountForUsd with live price — kept for fallback docs */
export const QUC_PER_USD = Math.round(1 / QUC_USD_FALLBACK);

const MAX_GEAR_LEVEL = 10;

export function getMaxGearLevel(): number {
  return MAX_GEAR_LEVEL;
}

export function getUpgradeCost(
  currentLevel: number,
  qucUsdPrice: number = QUC_USD_FALLBACK,
): UpgradeCost | null {
  if (currentLevel >= MAX_GEAR_LEVEL) return null;

  const usdEstimate = USD_COST_TABLE[currentLevel] ?? currentLevel * 5;
  const qucAmount = qucAmountForUsd(usdEstimate, qucUsdPrice);

  return {
    fromLevel: currentLevel,
    toLevel: currentLevel + 1,
    usdEstimate,
    qucAmount,
  };
}

export function getTotalBurnToLevel(targetLevel: number, qucUsdPrice = QUC_USD_FALLBACK): number {
  let total = 0;
  for (let lvl = 1; lvl < targetLevel; lvl++) {
    const cost = getUpgradeCost(lvl, qucUsdPrice);
    if (cost) total += cost.qucAmount;
  }
  return total;
}

/** Minimum withdraw in USD per PRD */
export const MIN_WITHDRAW_USD = 20;

export function getMinWithdrawQuc(qucUsdPrice: number = QUC_USD_FALLBACK): number {
  return qucAmountForUsd(MIN_WITHDRAW_USD, qucUsdPrice);
}
