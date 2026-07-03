import { useState } from 'react';
import { PageLayout } from '@/components/ui/PageLayout';
import { Panel } from '@/components/ui/Panel';
import { Button } from '@/components/ui/Button';
import { BattlePassPanel } from '@/components/wallet/BattlePassPanel';
import { useQucPrice } from '@/hooks/useQucPrice';
import { useQucTreasury } from '@/hooks/useQucTreasury';
import { usePlayerStore } from '@/stores/playerStore';
import { formatQuc } from '@/utils/gear';
import { MIN_WITHDRAW_USD } from '@/utils/upgrade';

export function WalletPage() {
  const player = usePlayerStore((s) => s.player);
  const { qucUsdPrice, minWithdrawQuc, isLoading: priceLoading } = useQucPrice();
  const {
    deposit,
    withdraw,
    isDepositing,
    isWithdrawing,
    message,
    onchainLive,
  } = useQucTreasury();

  const [depositAmount, setDepositAmount] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('');

  const canWithdraw = player && player.qucBalance >= minWithdrawQuc;
  const priceLabel = priceLoading
    ? '…'
    : `$${qucUsdPrice < 0.0001 ? qucUsdPrice.toExponential(2) : qucUsdPrice.toFixed(6)}`;

  const handleDeposit = async () => {
    const amount = Math.floor(Number(depositAmount));
    if (!amount) return;
    const result = await deposit(amount);
    if (result.success) setDepositAmount('');
  };

  const handleWithdraw = async () => {
    const amount = Math.floor(Number(withdrawAmount));
    if (!amount) return;
    const result = await withdraw(amount);
    if (result.success) setWithdrawAmount('');
  };

  return (
    <PageLayout
      title="Wallet"
      subtitle="In-game $QUC balance, on-chain deposit to treasury, and withdraw queue."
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
                Live price: {priceLabel} / QUC (Jupiter, 5 min cache)
              </p>
              <p className="wallet-balance__hint">
                Minimum withdraw: ${MIN_WITHDRAW_USD} USD ({formatQuc(minWithdrawQuc)} $QUC)
              </p>
            </div>
          ) : (
            <p className="wallet-balance__empty">Connect wallet to view balance.</p>
          )}
        </Panel>

        <Panel title="On-chain $QUC">
          {!onchainLive ? (
            <p className="wallet-balance__hint">
              Treasury not configured. Set VITE_GAME_TREASURY_WALLET and VITE_QUC_MINT in .env.
            </p>
          ) : (
            <>
              <p className="wallet-balance__hint">
                Deposit sends Token-2022 $QUC from your wallet to the game treasury. Withdraw queues
                a manual send back to your linked wallet.
              </p>

              <div className="wallet-actions wallet-actions--form">
                <label className="wallet-field">
                  <span>Deposit amount ($QUC)</span>
                  <input
                    type="number"
                    min={1}
                    step={1}
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(e.target.value)}
                    disabled={!player || isDepositing}
                    className="wallet-field__input"
                  />
                </label>
                <Button
                  variant="primary"
                  disabled={!player || isDepositing || !depositAmount}
                  onClick={handleDeposit}
                >
                  {isDepositing ? 'Depositing…' : 'Deposit $QUC'}
                </Button>

                <label className="wallet-field">
                  <span>Withdraw amount ($QUC)</span>
                  <input
                    type="number"
                    min={minWithdrawQuc}
                    step={1}
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                    disabled={!player || isWithdrawing}
                    className="wallet-field__input"
                  />
                </label>
                <Button
                  variant="danger"
                  disabled={!canWithdraw || isWithdrawing || !withdrawAmount}
                  onClick={handleWithdraw}
                >
                  {isWithdrawing ? 'Queuing…' : 'Withdraw $QUC'}
                </Button>

                {!canWithdraw && player && (
                  <p className="wallet-balance__hint">
                    Need {formatQuc(Math.max(0, minWithdrawQuc - player.qucBalance))} more $QUC to
                    withdraw.
                  </p>
                )}
              </div>
            </>
          )}

          {message && <p className="wallet-balance__feedback">{message}</p>}
        </Panel>
      </div>

      <BattlePassPanel />
    </PageLayout>
  );
}
