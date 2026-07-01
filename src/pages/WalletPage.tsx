import { PageLayout } from '@/components/ui/PageLayout';
import { Panel } from '@/components/ui/Panel';
import { Button } from '@/components/ui/Button';
import { BattlePassPanel } from '@/components/wallet/BattlePassPanel';
import { usePlayerStore } from '@/stores/playerStore';
import { formatQuc } from '@/utils/gear';
import { getMinWithdrawQuc, MIN_WITHDRAW_USD } from '@/utils/upgrade';

export function WalletPage() {
  const player = usePlayerStore((s) => s.player);
  const minWithdraw = getMinWithdrawQuc();
  const canWithdraw = player && player.qucBalance >= minWithdraw;

  return (
    <PageLayout
      title="Wallet"
      subtitle="In-game balances and on-chain deposit / withdraw (Anchor — Phase 2)."
      className="wallet-page"
    >
      <div className="qc-page__grid qc-page__grid--2-equal">
        <Panel title="In-game balance">
          {player ? (
            <div className="wallet-balance">
              <p>
                $QUC balance{' '}
                <strong className="pixel-text-quc">{formatQuc(player.qucBalance)}</strong>
              </p>
              <p>
                Personal burn{' '}
                <strong className="pixel-text-burn">{formatQuc(player.personalBurn)}</strong>
              </p>
              <p className="wallet-balance__hint">
                Minimum withdraw: ${MIN_WITHDRAW_USD} USD ({formatQuc(minWithdraw)})
              </p>
            </div>
          ) : (
            <p className="wallet-balance__empty">Connect wallet to view balance.</p>
          )}
        </Panel>

        <Panel title="On-chain actions">
          <p className="wallet-balance__hint">
            Deposit and withdraw via Anchor smart contract — coming in Phase 2.
          </p>
          <div className="wallet-actions">
            <Button variant="primary" disabled={!player}>
              Deposit $QUC
            </Button>
            <Button variant="danger" disabled={!canWithdraw}>
              Withdraw $QUC
            </Button>
            {!canWithdraw && player && (
              <p className="wallet-balance__hint">
                Need {formatQuc(minWithdraw - player.qucBalance)} more $QUC to withdraw.
              </p>
            )}
          </div>
        </Panel>
      </div>

      <BattlePassPanel />
    </PageLayout>
  );
}
