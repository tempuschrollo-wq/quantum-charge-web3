import { Button } from '@/components/ui/Button';
import { CountdownDisplay, useSeasonCountdown } from '@/components/leaderboard/LeaderboardCountdown';
import { LEADERBOARD_HERO_BG } from '@/lib/assets/gameAssets';
import {
  LEADERBOARD_POOL_PER_CATEGORY,
  LEADERBOARD_POOL_TOTAL,
  LEADERBOARD_PRIZE_RANK_COUNT,
} from '@/lib/leaderboard/config';
import { formatQuc } from '@/utils/gear';

interface LeaderboardHeroBannerProps {
  seasonEndsAt: string | null;
  isLoading: boolean;
  isOfflineMode: boolean;
  enrolled: boolean;
  canEnroll: boolean;
  needsBattlePass: boolean;
  isEnrolling: boolean;
  message: string | null;
  hasPlayer: boolean;
  onEnroll: () => void;
  onGoHeroGallery?: () => void;
}

export function LeaderboardHeroBanner({
  seasonEndsAt,
  isLoading,
  isOfflineMode,
  enrolled,
  canEnroll,
  needsBattlePass,
  isEnrolling,
  message,
  hasPlayer,
  onEnroll,
  onGoHeroGallery,
}: LeaderboardHeroBannerProps) {
  const countdown = useSeasonCountdown(seasonEndsAt);

  return (
    <section
      className="leaderboard-hero-banner"
      style={{ backgroundImage: `url(${LEADERBOARD_HERO_BG})` }}
      aria-label="Leaderboard prizes and countdown"
    >
      <div className="leaderboard-hero-banner__overlay">
        {isOfflineMode ? (
          <p className="leaderboard-hero-banner__status">Leaderboard requires live server (not demo).</p>
        ) : isLoading ? (
          <p className="leaderboard-hero-banner__status">Loading rankings…</p>
        ) : (
          <>
            <div className="leaderboard-hero-banner__prize">
              <span className="leaderboard-hero-banner__prize-label">Total prize pool</span>
              <strong className="leaderboard-hero-banner__prize-value">{formatQuc(LEADERBOARD_POOL_TOTAL)}</strong>
              <span className="leaderboard-hero-banner__prize-detail">
                {formatQuc(LEADERBOARD_POOL_PER_CATEGORY)} per track · Top {LEADERBOARD_PRIZE_RANK_COUNT} per
                track · 40 winners total
              </span>
            </div>

            {seasonEndsAt && <CountdownDisplay parts={countdown} />}

            <ul className="leaderboard-hero-banner__tracks">
              <li>Dungeon $QUC earned</li>
              <li>Highest player level</li>
            </ul>
          </>
        )}

        {hasPlayer && seasonEndsAt && !countdown.ended && (
          <div className="leaderboard-hero-banner__actions">
            {needsBattlePass ? (
              <>
                <p className="leaderboard-hero-banner__gate">Premium Battle Pass required</p>
                {onGoHeroGallery && (
                  <Button variant="primary" onClick={onGoHeroGallery}>
                    Unlock Battle Pass
                  </Button>
                )}
              </>
            ) : canEnroll ? (
              <Button variant="primary" disabled={isEnrolling} onClick={onEnroll}>
                {isEnrolling ? 'Joining…' : 'Join competition'}
              </Button>
            ) : enrolled ? (
              <p className="leaderboard-hero-banner__joined">You are competing</p>
            ) : null}
          </div>
        )}

        {message && <p className="leaderboard-hero-banner__feedback">{message}</p>}
      </div>
    </section>
  );
}
