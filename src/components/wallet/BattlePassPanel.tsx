import { HeroPortraitImage } from '@/components/character/HeroPortraitImage';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { useBattlePass } from '@/hooks/useBattlePass';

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
  } = useBattlePass();

  if (!hero) return null;

  return (
    <Panel title="Premium Battle Pass" className="battle-pass-panel">
      <div className="battle-pass-panel__layout">
        <div className="battle-pass-panel__hero">
          <HeroPortraitImage skin={hero} variant="portrait" portraitFit="contain" />
        </div>

        <div className="battle-pass-panel__details">
          <p className="battle-pass-panel__lead">
            One-time unlock — <strong>${usdPrice} USDC</strong> to the shop wallet (not in-game $QUC).
          </p>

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
          </ul>

          <div className="battle-pass-panel__actions">
            {owned ? (
              <p className="battle-pass-panel__owned">Owned · perks active</p>
            ) : (
              <Button
                variant="primary"
                disabled={isProcessing || !canPurchase}
                onClick={() => purchase()}
              >
                {isProcessing ? 'Processing…' : `Unlock for $${usdPrice} USDC`}
              </Button>
            )}
            {!owned && !canPurchase && paymentsLive && (
              <p className="battle-pass-panel__hint">Connect your game wallet to pay with USDC.</p>
            )}
            {!owned && !paymentsLive && (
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
