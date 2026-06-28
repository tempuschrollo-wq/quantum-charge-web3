import { WalletConnectButton } from '@/components/wallet/WalletConnectButton';
import { usePlayerData } from '@/hooks/usePlayerData';

export function GameHeader() {
  const { connected, isOfflineMode, isLoading } = usePlayerData();

  return (
    <header className="pixel-panel p-4 mb-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-sm text-dungeon-quc tracking-wider">QUANTUM CHARGE</h1>
          <p className="text-[7px] text-dungeon-muted mt-2">Semi-Idle RPG • $QUC</p>
        </div>

        <div className="flex flex-col items-end gap-2">
          <WalletConnectButton />
          {isLoading && (
            <span className="text-[7px] text-dungeon-muted animate-pulse">Loading...</span>
          )}
          {isOfflineMode && connected && (
            <span className="text-[7px] text-dungeon-gold">Demo Mode (no Supabase)</span>
          )}
        </div>
      </div>
    </header>
  );
}
