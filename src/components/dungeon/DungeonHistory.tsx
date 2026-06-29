import type { DungeonStats } from '@/types/dungeon';
import { PixelPanel } from '@/components/ui/PixelPanel';
import { formatNumber, formatQuc } from '@/utils/gear';

interface DungeonStatsPanelProps {
  stats: DungeonStats | null;
  isLoading: boolean;
  compact?: boolean;
}

export function DungeonStatsPanel({ stats, isLoading, compact = false }: DungeonStatsPanelProps) {
  if (isLoading && !stats) {
    return compact ? (
      <span className="dungeon-inline-stat dungeon-inline-stat--loading">Stats…</span>
    ) : (
      <PixelPanel title="Dungeon Stats">
        <p className="dungeon-stats__empty animate-pulse">Loading…</p>
      </PixelPanel>
    );
  }

  if (!stats) {
    return compact ? (
      <span className="dungeon-inline-stat">Highest: — · Clears: 0</span>
    ) : (
      <PixelPanel title="Dungeon Stats">
        <p className="dungeon-stats__empty">No dungeon data yet</p>
      </PixelPanel>
    );
  }

  if (compact) {
    return (
      <span className="dungeon-inline-stat">
        Highest: <span className="text-dungeon-quc">D{stats.highestCleared || '—'}</span>
        {' · '}
        Clears: <span className="text-dungeon-gold">{stats.totalClears}</span>
      </span>
    );
  }

  return (
    <PixelPanel title="Dungeon Stats">
      <div className="dungeon-stats__grid">
        <p>
          Highest clear:{' '}
          <span className="text-dungeon-quc">D{stats.highestCleared || '—'}</span>
        </p>
        <p>
          Total clears:{' '}
          <span className="text-dungeon-gold">{stats.totalClears}</span>
        </p>
      </div>
    </PixelPanel>
  );
}

interface DungeonHistoryProps {
  stats: DungeonStats | null;
  compact?: boolean;
}

export function DungeonHistory({ stats, compact = false }: DungeonHistoryProps) {
  const logs = stats?.recentLogs ?? [];

  if (compact) {
    if (logs.length === 0) {
      return <span className="dungeon-inline-stat">Recent: no runs yet</span>;
    }
    const log = logs[0];
    return (
      <span className="dungeon-inline-stat">
        Recent: D{log.dungeonLevel} {log.cleared ? '✓' : '✗'}
        {' · '}
        <span className="text-dungeon-gold">+{formatNumber(log.goldReward)} G</span>
        {' · '}
        <span className="text-dungeon-quc">+{formatQuc(log.qucReward)}</span>
      </span>
    );
  }

  return (
    <PixelPanel title="Recent Runs">
      {logs.length === 0 ? (
        <p className="dungeon-history__empty">
          No dungeon runs yet. Clear a dungeon to earn gold and $QUC.
        </p>
      ) : (
        <div className="dungeon-history__list">
          {logs.map((log) => (
            <div key={log.id} className="dungeon-history__item qc-panel">
              <div className="dungeon-history__row">
                <span className="text-dungeon-accent">
                  D{log.dungeonLevel} {log.cleared ? '✓' : '✗'}
                </span>
                <span className="text-dungeon-muted">
                  {new Date(log.playedAt).toLocaleDateString()}
                </span>
              </div>
              <p className="text-dungeon-gold mt-1">+{formatNumber(log.goldReward)} gold</p>
              <p className="text-dungeon-quc">+{formatQuc(log.qucReward)}</p>
              {log.gearLevelAtPlay !== null && (
                <p className="text-dungeon-muted mt-1">Gear Lv.{log.gearLevelAtPlay} at play</p>
              )}
            </div>
          ))}
        </div>
      )}
    </PixelPanel>
  );
}
