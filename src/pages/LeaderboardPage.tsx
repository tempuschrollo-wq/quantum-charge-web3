import { useEffect, useRef } from 'react';
import { PageLayout } from '@/components/ui/PageLayout';
import { LeaderboardCategoryTable } from '@/components/leaderboard/LeaderboardCategoryTable';
import { LeaderboardHeroBanner } from '@/components/leaderboard/LeaderboardHeroBanner';
import { useLeaderboard } from '@/hooks/useLeaderboard';
import { LEADERBOARD_SEASON_1_END } from '@/lib/assets/gameAssets';
import { usePlayerStore } from '@/stores/playerStore';

interface LeaderboardPageProps {
  onGoHeroGallery?: () => void;
}

export function LeaderboardPage({ onGoHeroGallery }: LeaderboardPageProps) {
  const player = usePlayerStore((s) => s.player);
  const {
    standings,
    isLoading,
    isEnrolling,
    message,
    enroll,
    canEnroll,
    needsBattlePass,
    isOfflineMode,
  } = useLeaderboard();

  const autoEnrollAttempted = useRef(false);

  useEffect(() => {
    if (
      autoEnrollAttempted.current ||
      !player?.battlePassOwned ||
      !standings?.season ||
      standings.enrolled
    ) {
      return;
    }
    autoEnrollAttempted.current = true;
    enroll();
  }, [player?.battlePassOwned, standings?.season, standings?.enrolled, enroll]);

  const seasonEndsAt = standings?.season?.endsAt ?? LEADERBOARD_SEASON_1_END;

  return (
    <PageLayout
      title="Leaderboard"
      subtitle="Battle Pass holders compete for $QUC — dungeon earnings & level."
      className="leaderboard-page"
    >
      <div className="leaderboard-page__stage">
      <LeaderboardHeroBanner
        seasonEndsAt={seasonEndsAt}
        isLoading={isLoading}
        isOfflineMode={isOfflineMode}
        enrolled={Boolean(standings?.enrolled)}
        canEnroll={canEnroll}
        needsBattlePass={needsBattlePass}
        isEnrolling={isEnrolling}
        message={message}
        hasPlayer={Boolean(player)}
        onEnroll={enroll}
        onGoHeroGallery={onGoHeroGallery}
      />

      {!isOfflineMode && !isLoading && standings?.season && (
        <div className="leaderboard-page__grid leaderboard-page__grid--overlap">
          <LeaderboardCategoryTable
            category="dungeon_quc"
            data={standings.categories.dungeon_quc}
            highlightPlayerId={player?.id}
          />
          <LeaderboardCategoryTable
            category="player_level"
            data={standings.categories.player_level}
            highlightPlayerId={player?.id}
          />
        </div>
      )}

      {!isOfflineMode && !isLoading && !standings?.season && (
        <p className="leaderboard-page__fallback">
          Rankings load from the server after migration <code>020_leaderboard.sql</code> is applied.
        </p>
      )}
      </div>
    </PageLayout>
  );
}
