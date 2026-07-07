import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { LeaderboardCategory } from '@/lib/leaderboard/config';

export interface LeaderboardRow {
  rank: number;
  playerId: string;
  username: string;
  walletAddress: string;
  score: number;
  secondaryScore: number;
}

export interface LeaderboardSeason {
  id: string;
  name: string;
  startsAt: string;
  endsAt: string;
  status: string;
}

export interface LeaderboardCategoryData {
  label: string;
  rows: LeaderboardRow[];
  myRank: { rank: number; score: number } | null;
}

export interface LeaderboardStandings {
  season: LeaderboardSeason | null;
  enrolled: boolean;
  battlePassRequired: boolean;
  poolTotalQuc: number;
  rewardTiers: { rank: number; quc: number }[];
  categories: Record<LeaderboardCategory, LeaderboardCategoryData>;
}

function mapRow(raw: Record<string, unknown>): LeaderboardRow {
  return {
    rank: Number(raw.rank ?? 0),
    playerId: String(raw.playerId ?? ''),
    username: String(raw.username ?? 'Adventurer'),
    walletAddress: String(raw.walletAddress ?? ''),
    score: Number(raw.score ?? 0),
    secondaryScore: Number(raw.secondaryScore ?? 0),
  };
}

function mapCategory(raw: Record<string, unknown> | undefined): LeaderboardCategoryData {
  const rows = Array.isArray(raw?.rows)
    ? (raw.rows as Record<string, unknown>[]).map(mapRow)
    : [];
  const my = raw?.myRank as Record<string, unknown> | null | undefined;
  return {
    label: String(raw?.label ?? ''),
    rows,
    myRank: my ? { rank: Number(my.rank), score: Number(my.score) } : null,
  };
}

export async function fetchLeaderboardStandings(
  playerId?: string | null,
): Promise<LeaderboardStandings | null> {
  if (!isSupabaseConfigured) return null;

  const { data, error } = await supabase.rpc('get_leaderboard_standings', {
    p_player_id: playerId ?? null,
  });

  if (error) {
    console.warn('[Leaderboard] fetch failed:', error.message);
    return null;
  }

  const payload = data as Record<string, unknown>;
  if (!payload?.success) return null;

  const seasonRaw = payload.season as Record<string, unknown> | null;
  const cats = payload.categories as Record<string, unknown> | undefined;

  return {
    season: seasonRaw
      ? {
          id: String(seasonRaw.id),
          name: String(seasonRaw.name),
          startsAt: String(seasonRaw.startsAt),
          endsAt: String(seasonRaw.endsAt),
          status: String(seasonRaw.status),
        }
      : null,
    enrolled: Boolean(payload.enrolled),
    battlePassRequired: Boolean(payload.battlePassRequired ?? true),
    poolTotalQuc: Number(payload.poolTotalQuc ?? 10_000_000),
    rewardTiers: Array.isArray(payload.rewardTiers)
      ? (payload.rewardTiers as { rank: number; quc: number }[])
      : [],
    categories: {
      dungeon_quc: mapCategory(cats?.dungeon_quc as Record<string, unknown>),
      player_level: mapCategory(cats?.player_level as Record<string, unknown>),
    },
  };
}

export async function enrollInLeaderboard(
  playerId: string,
): Promise<{ success: boolean; message: string }> {
  if (!isSupabaseConfigured) {
    return { success: false, message: 'Supabase not configured.' };
  }

  const { data, error } = await supabase.rpc('enroll_leaderboard', {
    p_player_id: playerId,
  });

  if (error) {
    const msg = error.message ?? '';
    if (msg.includes('Battle Pass')) {
      return {
        success: false,
        message: 'Unlock Premium Battle Pass in Hero Gallery to join.',
      };
    }
    if (msg.includes('No active')) {
      return { success: false, message: 'No active leaderboard season right now.' };
    }
    return { success: false, message: msg };
  }

  const ok = Boolean((data as { success?: boolean })?.success);
  return {
    success: ok,
    message: ok ? 'You are on the leaderboard!' : 'Could not enroll.',
  };
}
