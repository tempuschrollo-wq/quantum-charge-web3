export type LeaderboardCategory = 'dungeon_quc' | 'player_level';

export interface LeaderboardRewardTier {
  rank: number;
  quc: number;
}

/** Winners paid per category (each track) */
export const LEADERBOARD_PRIZE_RANK_COUNT = 20;

/**
 * 10M $QUC total season pool = 5M per track.
 * Top 10 share 80% (4M); ranks 11–20 share 20% (1M). #1 wins 1M $QUC per track.
 */
export const LEADERBOARD_REWARD_TIERS: LeaderboardRewardTier[] = [
  { rank: 1, quc: 1_000_000 },
  { rank: 2, quc: 600_000 },
  { rank: 3, quc: 500_000 },
  { rank: 4, quc: 400_000 },
  { rank: 5, quc: 340_000 },
  { rank: 6, quc: 300_000 },
  { rank: 7, quc: 260_000 },
  { rank: 8, quc: 220_000 },
  { rank: 9, quc: 200_000 },
  { rank: 10, quc: 180_000 },
  { rank: 11, quc: 170_000 },
  { rank: 12, quc: 140_000 },
  { rank: 13, quc: 125_000 },
  { rank: 14, quc: 110_000 },
  { rank: 15, quc: 100_000 },
  { rank: 16, quc: 90_000 },
  { rank: 17, quc: 80_000 },
  { rank: 18, quc: 70_000 },
  { rank: 19, quc: 65_000 },
  { rank: 20, quc: 50_000 },
];

export const LEADERBOARD_POOL_PER_CATEGORY = LEADERBOARD_REWARD_TIERS.reduce(
  (sum, t) => sum + t.quc,
  0,
);

export const LEADERBOARD_POOL_TOTAL = LEADERBOARD_POOL_PER_CATEGORY * 2;

export function getLeaderboardRewardForRank(rank: number): number | null {
  const tier = LEADERBOARD_REWARD_TIERS.find((t) => t.rank === rank);
  return tier?.quc ?? null;
}

export function isLeaderboardPrizeRank(rank: number): boolean {
  return rank >= 1 && rank <= LEADERBOARD_PRIZE_RANK_COUNT;
}

export const LEADERBOARD_CATEGORY_META: Record<
  LeaderboardCategory,
  { label: string; scoreLabel: string; hint: string }
> = {
  dungeon_quc: {
    label: 'Dungeon $QUC',
    scoreLabel: '$QUC earned',
    hint: 'Sum of $QUC from dungeon clears during the active season.',
  },
  player_level: {
    label: 'Player Level',
    scoreLabel: 'Level',
    hint: 'Highest character level when the season ends (EXP breaks ties).',
  },
};
