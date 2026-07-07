import type { LeaderboardCategory } from '@/lib/leaderboard/config';
import {
  LEADERBOARD_CATEGORY_META,
  LEADERBOARD_REWARD_TIERS,
  getLeaderboardRewardForRank,
  isLeaderboardPrizeRank,
} from '@/lib/leaderboard/config';
import type { LeaderboardCategoryData } from '@/lib/api/leaderboard';
import { Panel } from '@/components/ui/Panel';
import { formatQuc } from '@/utils/gear';

function shortWallet(address: string): string {
  if (address.length < 10) return address;
  return `${address.slice(0, 4)}…${address.slice(-4)}`;
}

interface LeaderboardCategoryTableProps {
  category: LeaderboardCategory;
  data: LeaderboardCategoryData;
  highlightPlayerId?: string;
}

export function LeaderboardCategoryTable({
  category,
  data,
  highlightPlayerId,
}: LeaderboardCategoryTableProps) {
  const meta = LEADERBOARD_CATEGORY_META[category];

  return (
    <Panel title={meta.label} className="leaderboard-category">
      <p className="leaderboard-category__hint">{meta.hint}</p>

      <div className="leaderboard-category__prizes" aria-label="Prize breakdown top 20">
        {LEADERBOARD_REWARD_TIERS.map((tier) => (
          <span key={tier.rank} className="leaderboard-category__prize">
            #{tier.rank} {formatQuc(tier.quc)}
          </span>
        ))}
      </div>

      {data.myRank && (
        <p className="leaderboard-category__you">
          Your rank: <strong>#{data.myRank.rank}</strong> · {meta.scoreLabel}{' '}
          <strong>
            {category === 'dungeon_quc'
              ? formatQuc(data.myRank.score)
              : data.myRank.score}
          </strong>
          {isLeaderboardPrizeRank(data.myRank.rank) && (
            <>
              {' '}
              · Prize{' '}
              <strong>{formatQuc(getLeaderboardRewardForRank(data.myRank.rank) ?? 0)}</strong>
            </>
          )}
        </p>
      )}

      <div className="leaderboard-table-wrap">
        <table className="leaderboard-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Player</th>
              <th>{meta.scoreLabel}</th>
              <th>Prize</th>
            </tr>
          </thead>
          <tbody>
            {data.rows.length === 0 ? (
              <tr>
                <td colSpan={4} className="leaderboard-table__empty">
                  No entries yet — be the first!
                </td>
              </tr>
            ) : (
              data.rows.map((row) => {
                const isYou = row.playerId === highlightPlayerId;
                const isPrize = isLeaderboardPrizeRank(row.rank);
                const prizeQuc = getLeaderboardRewardForRank(row.rank);
                return (
                  <tr
                    key={`${category}-${row.playerId}`}
                    className={`${isYou ? 'leaderboard-table__row--you' : ''} ${isPrize ? 'leaderboard-table__row--prize' : ''}`}
                  >
                    <td>
                      {row.rank <= 3 ? (
                        <span className={`leaderboard-table__medal leaderboard-table__medal--${row.rank}`}>
                          {row.rank}
                        </span>
                      ) : (
                        row.rank
                      )}
                    </td>
                    <td>
                      <span className="leaderboard-table__name">
                        {row.username}
                        {isYou && ' (you)'}
                      </span>
                      <span className="leaderboard-table__wallet">{shortWallet(row.walletAddress)}</span>
                    </td>
                    <td>
                      <strong>
                        {category === 'dungeon_quc' ? formatQuc(row.score) : row.score}
                      </strong>
                      {category === 'player_level' && row.secondaryScore > 0 && (
                        <span className="leaderboard-table__sub"> · {row.secondaryScore} EXP</span>
                      )}
                    </td>
                    <td className="leaderboard-table__prize-cell">
                      {prizeQuc ? formatQuc(prizeQuc) : '—'}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
