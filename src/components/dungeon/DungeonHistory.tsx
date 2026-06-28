import type { DungeonStats } from '@/types/dungeon';
import { PixelPanel } from '@/components/ui/PixelPanel';
import { formatNumber, formatQuc } from '@/utils/gear';

interface DungeonStatsPanelProps {
  stats: DungeonStats | null;
  isLoading: boolean;
}

export function DungeonStatsPanel({ stats, isLoading }: DungeonStatsPanelProps) {
  if (isLoading && !stats) {
    return (
      <PixelPanel title="Dungeon Stats">
        <p className="text-[7px] text-dungeon-muted text-center py-4 animate-pulse">Loading...</p>
      </PixelPanel>
    );
  }

  if (!stats) {
    return (
      <PixelPanel title="Dungeon Stats">
        <p className="text-[7px] text-dungeon-muted text-center py-4">No dungeon data yet</p>
      </PixelPanel>
    );
  }

  return (
    <PixelPanel title="Dungeon Stats">
      <div className="grid grid-cols-2 gap-2 text-[8px]">
        <p>
          Highest Clear:{' '}
          <span className="text-dungeon-quc">D{stats.highestCleared || '—'}</span>
        </p>
        <p>
          Total Clears:{' '}
          <span className="text-dungeon-gold">{stats.totalClears}</span>
        </p>
      </div>
    </PixelPanel>
  );
}

interface DungeonHistoryProps {
  stats: DungeonStats | null;
}

export function DungeonHistory({ stats }: DungeonHistoryProps) {
  const logs = stats?.recentLogs ?? [];

  return (
    <PixelPanel title="Recent Runs">
      {logs.length === 0 ? (
        <p className="text-[7px] text-dungeon-muted text-center py-4">
          No dungeon runs yet. Clear a dungeon to earn Gold & $QUC!
        </p>
      ) : (
        <div className="space-y-2 max-h-48 overflow-y-auto">
          {logs.map((log) => (
            <div key={log.id} className="pixel-panel p-2 text-[7px]">
              <div className="flex justify-between">
                <span className="text-dungeon-accent">
                  D{log.dungeonLevel} {log.cleared ? '✓' : '✗'}
                </span>
                <span className="text-dungeon-muted">
                  {new Date(log.playedAt).toLocaleDateString()}
                </span>
              </div>
              <p className="text-dungeon-gold mt-1">+{formatNumber(log.goldReward)} Gold</p>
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
