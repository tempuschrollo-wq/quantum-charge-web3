import { gateTargetDepth } from '@/lib/spd/heroBridge';

/** Client-side mirror of calc_spd_performance_score (demo / UI preview) */
export function previewSpdPerformanceScore(
  gate: number,
  depth: number,
  kills: number,
  cleared: boolean,
): number {
  const target = gateTargetDepth(gate);
  const minDepth = Math.max(2, Math.floor(target * 0.35));
  if (depth < minDepth) return 0;

  const depthPart = Math.min(1, depth / target);
  const killPart = Math.min(1, kills / (target * 5));
  const clearPart = cleared ? 0.25 : 0;
  return Math.min(1, depthPart * 0.55 + killPart * 0.2 + clearPart);
}

const CLEAR_QUC_RANGES: Record<number, [number, number]> = {
  1: [50, 100],
  2: [120, 200],
  3: [300, 500],
  4: [600, 900],
  5: [1000, 1500],
  6: [1800, 2400],
  7: [2600, 3400],
  8: [3800, 4800],
  9: [5500, 7000],
  10: [8000, 12000],
};

export function previewSpdQucReward(
  gate: number,
  depth: number,
  kills: number,
  cleared: boolean,
): number {
  const [min, max] = CLEAR_QUC_RANGES[gate] ?? CLEAR_QUC_RANGES[1];
  const score = previewSpdPerformanceScore(gate, depth, kills, cleared);
  if (score <= 0) return 0;
  return min + Math.floor((max - min) * score);
}

export function previewSpdGoldExp(
  gate: number,
  depth: number,
  kills: number,
  spdGold: number,
): { gold: number; exp: number } {
  const gateMult = 1 + (Math.max(1, gate) - 1) * 0.12;
  const gold = Math.max(0, Math.floor(spdGold * gateMult));
  const exp = Math.min(depth * 90 + 40, kills * (2 + gate));
  return { gold, exp: Math.max(0, exp) };
}
