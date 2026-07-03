import { useCallback, useEffect, useState } from 'react';
import {
  enrollInLeaderboard,
  fetchLeaderboardStandings,
  type LeaderboardStandings,
} from '@/lib/api/leaderboard';
import { isSupabaseConfigured } from '@/lib/supabase';
import { usePlayerStore } from '@/stores/playerStore';

export function useLeaderboard() {
  const player = usePlayerStore((s) => s.player);
  const isOfflineMode = usePlayerStore((s) => s.isOfflineMode);
  const [standings, setStandings] = useState<LeaderboardStandings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEnrolling, setIsEnrolling] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (isOfflineMode || !isSupabaseConfigured) {
      setStandings(null);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    const data = await fetchLeaderboardStandings(player?.id);
    setStandings(data);
    setIsLoading(false);
  }, [player?.id, isOfflineMode]);

  useEffect(() => {
    refresh();
    const id = window.setInterval(refresh, 60_000);
    return () => window.clearInterval(id);
  }, [refresh]);

  const enroll = useCallback(async () => {
    if (!player) return { success: false, message: 'Connect wallet first.' };
    if (!player.battlePassOwned) {
      return {
        success: false,
        message: 'Unlock Premium Battle Pass in Hero Gallery first.',
      };
    }
    setIsEnrolling(true);
    setMessage(null);
    try {
      const result = await enrollInLeaderboard(player.id);
      setMessage(result.message);
      if (result.success) await refresh();
      return result;
    } finally {
      setIsEnrolling(false);
    }
  }, [player, refresh]);

  /** Auto-enroll when player already owns battle pass */
  const tryAutoEnroll = useCallback(async () => {
    if (!player?.battlePassOwned || standings?.enrolled) return;
    await enroll();
  }, [player?.battlePassOwned, standings?.enrolled, enroll]);

  return {
    standings,
    isLoading,
    isEnrolling,
    message,
    enroll,
    tryAutoEnroll,
    refresh,
    canEnroll: Boolean(player?.battlePassOwned && standings?.season && !standings.enrolled),
    needsBattlePass: Boolean(player && !player.battlePassOwned),
    isOfflineMode,
  };
}
