import { HeroPortraitImage } from '@/components/character/HeroPortraitImage';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { useBattlePass } from '@/hooks/useBattlePass';
import { useUsdcBalance } from '@/hooks/useUsdcBalance';

export function BattlePassPanel() {
  const {
    hero,
    owned,
    canPurchase,
    isProcessing,
    message,
    purchase,
    usdPrice,
    energyBonus,
    maxEnergy,
    paymentsLive,
    walletReady,
    isOfflineMode,
    supabaseConfigured,
  } = useBattlePass();
  const { usdcBalance, walletConnected, isLoadingBalance } = useUsdcBalance();
  const canAffordUsdc = usdcBalance >= usdPrice;

  if (!hero) return null;

  return (
    <Panel title="Premium Battle Pass" className="battle-pass-panel">
      <div className="battle-pass-panel__layout">
        <div className="battle-pass-panel__hero">
          <HeroPortraitImage skin={hero} variant="portrait" portraitFit="contain" />
        </div>

        <div className="battle-pass-panel__details">
          <p className="battle-pass-panel__lead">
            One-time unlock — <strong>${usdPrice} USDC</strong> from Phantom (not in-game $QUC).
          </p>
          {paymentsLive && !owned && (
            <p className="battle-pass-panel__hint">
              Phantom USDC:{' '}
              {!walletConnected
                ? 'connect wallet first'
                : isLoadingBalance
                  ? '…'
                  : `${usdcBalance.toFixed(2)} USDC`}
              {walletConnected && !isLoadingBalance && !canAffordUsdc && (
                <>
                  {' '}
                  — need at least ${usdPrice} USDC in Phantom.
                </>
              )}
            </p>
          )}

          <ul className="battle-pass-panel__perks">
            <li>
              <strong>+{energyBonus} energy cap</strong> — max {maxEnergy} energy (was 10)
            </li>
            <li>
              <strong>{hero.name}</strong> — {hero.tagline}
            </li>
            <li>
              ATK +{hero.statBonus.attack} · DEF +{hero.statBonus.defense} · INT +
              {hero.statBonus.intelligence} · AGI +{hero.statBonus.agility}
            </li>
            <li>Counts as a premium hero — unlocks free archetype swapping</li>
            <li>Season 1 leaderboard entry — compete for 10M $QUC prize pool</li>
          </ul>

          <div className="battle-pass-panel__actions">
            {owned ? (
              <p className="battle-pass-panel__owned">Owned · perks active</p>
            ) : (
              <Button
                variant="primary"
                disabled={isProcessing || (!paymentsLive && supabaseConfigured && !isOfflineMode)}
                onClick={() => purchase()}
              >
                {isProcessing
                  ? 'Processing…'
                  : !paymentsLive && supabaseConfigured && !isOfflineMode
                    ? 'USDC checkout unavailable'
                    : !walletReady && paymentsLive
                      ? 'Connect wallet to unlock'
                      : `Unlock for $${usdPrice} USDC`}
              </Button>
            )}
            {!owned && paymentsLive && !walletReady && (
              <p className="battle-pass-panel__hint">
                Connect the same Phantom wallet you used to create your character.
              </p>
            )}
            {!owned && !canPurchase && paymentsLive && walletReady && (
              <p className="battle-pass-panel__hint">Ready — tap the button above to pay with USDC.</p>
            )}
            {!owned && !paymentsLive && supabaseConfigured && !isOfflineMode && (
              <p className="battle-pass-panel__hint">USDC checkout not configured on this server.</p>
            )}
          </div>

          {message && (
            <p
              className={`battle-pass-panel__feedback ${owned || message.includes('unlocked') ? 'battle-pass-panel__feedback--ok' : 'battle-pass-panel__feedback--err'}`}
            >
              {message}
            </p>
          )}
        </div>
      </div>
    </Panel>
  );
}
