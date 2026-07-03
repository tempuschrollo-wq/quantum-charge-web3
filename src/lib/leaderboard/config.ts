export type LeaderboardCategory = 'dungeon_quc' | 'player_level';

export interface LeaderboardRewardTier {
  rank: number;
  quc: number;
}

export const LEADERBOARD_REWARD_TIERS: LeaderboardRewardTier[] = [
  { rank: 1, quc: 10_000 },
  { rank: 2, quc: 5_000 },
  { rank: 3, quc: 3_000 },
];

export const LEADERBOARD_POOL_PER_CATEGORY = LEADERBOARD_REWARD_TIERS.reduce(
  (sum, t) => sum + t.quc,
  0,
);

export const LEADERBOARD_POOL_TOTAL = LEADERBOARD_POOL_PER_CATEGORY * 2;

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
