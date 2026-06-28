import { usePlayerStore } from '@/stores/playerStore';
import { formatNumber, formatQuc } from '@/utils/gear';

export function BurnStatsBar() {
  const { globalBurnTotal, player } = usePlayerStore();

  return (
    <div className="pixel-panel p-3 flex flex-wrap gap-4 justify-between items-center text-[8px]">
      <div className="flex items-center gap-2">
        <span className="text-dungeon-muted">GLOBAL BURN</span>
        <span className="pixel-text-burn">{formatQuc(globalBurnTotal)}</span>
      </div>
      {player && (
        <>
          <div className="flex items-center gap-2">
            <span className="text-dungeon-muted">YOUR BURN</span>
            <span className="pixel-text-burn">{formatQuc(player.personalBurn)}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-dungeon-muted">BALANCE</span>
            <span className="pixel-text-quc">{formatQuc(player.qucBalance)}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-dungeon-muted">GOLD</span>
            <span className="pixel-text-gold">{formatNumber(player.gold)} G</span>
          </div>
        </>
      )}
    </div>
  );
}
