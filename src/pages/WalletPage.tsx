import { PixelPanel } from '@/components/ui/PixelPanel';
import { PixelButton } from '@/components/ui/PixelButton';
import { usePlayerStore } from '@/stores/playerStore';
import { formatQuc } from '@/utils/gear';
import { getMinWithdrawQuc, MIN_WITHDRAW_USD } from '@/utils/upgrade';

export function WalletPage() {
  const player = usePlayerStore((s) => s.player);
  const minWithdraw = getMinWithdrawQuc();

  const canWithdraw = player && player.qucBalance >= minWithdraw;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <PixelPanel title="In-Game Balance">
        {player ? (
          <div className="space-y-3 text-[8px]">
            <p>
              $QUC Balance: <span className="pixel-text-quc">{formatQuc(player.qucBalance)}</span>
            </p>
            <p>
              Personal Burn: <span className="pixel-text-burn">{formatQuc(player.personalBurn)}</span>
            </p>
            <div className="pixel-divider" />
            <p className="text-[7px] text-dungeon-muted">
              Minimum withdraw: ${MIN_WITHDRAW_USD} USD ({formatQuc(minWithdraw)})
            </p>
          </div>
        ) : (
          <p className="text-[8px] text-dungeon-muted text-center py-6">
            Connect wallet to view balance
          </p>
        )}
      </PixelPanel>

      <PixelPanel title="On-Chain Actions">
        <p className="text-[7px] text-dungeon-muted mb-4">
          Deposit & Withdraw via Anchor smart contract — Phase 2.
        </p>
        <div className="flex flex-col gap-3">
          <PixelButton variant="primary" disabled={!player}>
            DEPOSIT $QUC
          </PixelButton>
          <PixelButton variant="danger" disabled={!canWithdraw}>
            WITHDRAW $QUC
          </PixelButton>
          {!canWithdraw && player && (
            <p className="text-[7px] text-dungeon-muted text-center">
              Need {formatQuc(minWithdraw - player.qucBalance)} more to withdraw
            </p>
          )}
        </div>
      </PixelPanel>
    </div>
  );
}
