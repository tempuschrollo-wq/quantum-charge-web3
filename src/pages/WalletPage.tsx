import { useState } from 'react';
import { PageLayout } from '@/components/ui/PageLayout';
import { Panel } from '@/components/ui/Panel';
import { Button } from '@/components/ui/Button';
import { BattlePassPanel } from '@/components/wallet/BattlePassPanel';
import { useQucOnchainBalance } from '@/hooks/useQucOnchainBalance';
import { useQucPrice } from '@/hooks/useQucPrice';
import { useQucTreasury } from '@/hooks/useQucTreasury';
import { getQucPumpFunUrl } from '@/lib/solana/config';
import { usePlayerStore } from '@/stores/playerStore';
import { formatQuc } from '@/utils/gear';
import { MIN_WITHDRAW_USD } from '@/utils/upgrade';

function shortenAddress(address: string): string {
  return `${address.slice(0, 4)}…${address.slice(-4)}`;
}

export function WalletPage() {
  const player = usePlayerStore((s) => s.player);
  const { qucUsdPrice, minWithdrawQuc, isLoading: priceLoading } = useQucPrice();
  const {
    onchainQucBalance,
    isLoadingOnchain,
    refreshOnchainBalance,
    onchainLive,
    walletAddress,
  } = useQucOnchainBalance();
  const {
    deposit,
    depositAll,
    withdraw,
    isDepositing,
    isWithdrawing,
    message,
    onchainLive: treasuryLive,
  } = useQucTreasury();

  const [depositAmount, setDepositAmount] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [copied, setCopied] = useState(false);

  const canWithdraw = player && player.qucBalance >= minWithdrawQuc;
  const priceLabel = priceLoading
    ? '…'
    : `$${qucUsdPrice < 0.0001 ? qucUsdPrice.toExponential(2) : qucUsdPrice.toFixed(6)}`;
  const pumpFunUrl = getQucPumpFunUrl();
  const onchainReady = Math.floor(onchainQucBalance) > 0;

  const handleDeposit = async () => {
    const amount = Math.floor(Number(depositAmount));
    if (!amount) return;
    const result = await deposit(amount);
    if (result.success) {
      setDepositAmount('');
      await refreshOnchainBalance();
    }
  };

  const handleDepositAll = async () => {
    const result = await depositAll(onchainQucBalance);
    if (result.success) {
      setDepositAmount('');
      await refreshOnchainBalance();
    }
  };

  const handleWithdraw = async () => {
    const amount = Math.floor(Number(withdrawAmount));
    if (!amount) return;
    const result = await withdraw(amount);
    if (result.success) setWithdrawAmount('');
  };

  const copyWallet = async () => {
    if (!walletAddress) return;
    await navigator.clipboard.writeText(walletAddress);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <PageLayout
      title="Wallet"
      subtitle="Pump.fun $QUC lives in Phantom first — then deposit to in-game balance."
      className="wallet-page"
    >
      <div className="qc-page__grid qc-page__grid--2-equal">
        <Panel title="Balances">
          {player ? (
            <div className="wallet-balance">
              <p>
                In-game $QUC{' '}
                <strong className="pixel-text-quc">{formatQuc(player.qucBalance)}</strong>
              </p>
              <p>
                Phantom wallet $QUC{' '}
                <strong>
                  {isLoadingOnchain ? '…' : formatQuc(Math.floor(onchainQucBalance))}
                </strong>
              </p>
              <p>
                Personal burn{' '}
                <strong className="pixel-text-burn">{formatQuc(player.personalBurn)}</strong>
              </p>
              <p className="wallet-balance__hint">
                In-game balance is separate from Pump.fun. You must{' '}
                <strong>send $QUC to Phantom</strong>, then tap Deposit.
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

        <Panel title="Deposit / withdraw">
          {!treasuryLive || !onchainLive ? (
            <p className="wallet-balance__hint">
              Treasury not configured. Set VITE_GAME_TREASURY_WALLET and VITE_QUC_MINT in .env.
            </p>
          ) : (
            <>
              <p className="wallet-balance__hint">
                Deposit moves $QUC from your connected Phantom wallet into the game treasury and
                credits your in-game balance.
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
                <div className="wallet-actions__row">
                  <Button
                    variant="primary"
                    disabled={!player || isDepositing || !depositAmount}
                    onClick={handleDeposit}
                  >
                    {isDepositing ? 'Depositing…' : 'Deposit $QUC'}
                  </Button>
                  <Button
                    variant="default"
                    disabled={!player || isDepositing || !onchainReady}
                    onClick={handleDepositAll}
                  >
                    Deposit all in Phantom
                  </Button>
                </div>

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
                    Need {formatQuc(Math.max(0, minWithdrawQuc - player.qucBalance))} more in-game
                    $QUC to withdraw.
                  </p>
                )}
              </div>
            </>
          )}

          {message && <p className="wallet-balance__feedback">{message}</p>}
        </Panel>
      </div>

      <Panel title="Pump.fun → Phantom → Game" className="wallet-pump-guide">
        <ol className="wallet-pump-guide__steps">
          <li>
            Open{' '}
            <a href={pumpFunUrl} target="_blank" rel="noopener noreferrer">
              $QUC on Pump.fun
            </a>{' '}
            and send / withdraw tokens to your Phantom address (not the Pump.fun custodial wallet).
          </li>
          <li>
            Connect the <strong>same Phantom wallet</strong> you used to create your character.
            {walletAddress && (
              <>
                {' '}
                Your address: <code className="wallet-pump-guide__addr">{shortenAddress(walletAddress)}</code>
                <button type="button" className="wallet-pump-guide__copy" onClick={copyWallet}>
                  {copied ? 'Copied!' : 'Copy'}
                </button>
              </>
            )}
          </li>
          <li>
            Check <strong>Phantom wallet $QUC</strong> above — if it shows 0, tokens are still on
            Pump.fun and need to be transferred out first.
          </li>
          <li>Tap <strong>Deposit $QUC</strong> (or Deposit all) to credit in-game balance.</li>
        </ol>
        <p className="wallet-balance__hint wallet-pump-guide__note">
          The game cannot read your Pump.fun internal balance automatically. Only $QUC in the
          connected Phantom wallet can be deposited.
        </p>
      </Panel>

      <BattlePassPanel />
    </PageLayout>
  );
}
