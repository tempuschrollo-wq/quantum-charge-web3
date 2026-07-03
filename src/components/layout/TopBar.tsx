import type { NavPage } from '@/types';
import { WalletConnectButton } from '@/components/wallet/WalletConnectButton';
import { EnergyIcon, GoldIcon, QucIcon, TokenBurnIcon } from '@/components/icons/GameIcons';
import { getPageTitle } from '@/data/navigation';
import { usePlayerStore } from '@/stores/playerStore';
import { formatNumber } from '@/utils/gear';
import { getPlayerMaxEnergy } from '@/utils/playerEnergy';
import { getExpRequiredForLevel } from '@/utils/playerLevel';

interface TopBarProps {
  currentPage: NavPage;
  isLoading?: boolean;
  isOfflineMode?: boolean;
}

export function TopBar({ currentPage, isLoading, isOfflineMode }: TopBarProps) {
  const player = usePlayerStore((s) => s.player);
  const globalBurn = usePlayerStore((s) => s.globalBurnTotal);

  const expToNext = player ? getExpRequiredForLevel(player.level) : 100;
  const expPct = player ? Math.min(100, (player.exp / expToNext) * 100) : 0;
  const maxEnergy = getPlayerMaxEnergy(player);

  return (
    <header className="game-topbar">
      <div className="game-topbar__left">
        <h1 className="game-topbar__title">{getPageTitle(currentPage)}</h1>
        {isLoading && <span className="game-topbar__badge">Loading…</span>}
        {isOfflineMode && <span className="game-topbar__badge game-topbar__badge--demo">Demo</span>}
      </div>

      <div className="game-topbar__currencies">
        <div className="game-topbar__chip" title="Gold">
          <GoldIcon size={16} />
          <span>{player ? formatNumber(player.gold) : '—'}</span>
        </div>
        <div className="game-topbar__chip" title="$QUC Balance">
          <QucIcon size={16} />
          <span>{player ? formatNumber(player.qucBalance) : '—'}</span>
        </div>
        <div className="game-topbar__chip" title="Energy">
          <EnergyIcon size={16} />
          <span>{player ? `${player.energy}/${maxEnergy}` : '—'}</span>
        </div>
        <div className="game-topbar__chip game-topbar__chip--burn" title="Global burn">
          <TokenBurnIcon size={16} />
          <span>{formatNumber(globalBurn)}</span>
        </div>
      </div>

      {player && (
        <div className="game-topbar__level">
          <span className="game-topbar__level-label">Lv.{player.level}</span>
          <div className="game-topbar__xp-track">
            <div className="game-topbar__xp-fill" style={{ width: `${expPct}%` }} />
          </div>
          <span className="game-topbar__xp-text">
            {formatNumber(player.exp)} / {formatNumber(expToNext)}
          </span>
        </div>
      )}

      <div className="game-topbar__wallet">
        <WalletConnectButton />
      </div>
    </header>
  );
}
