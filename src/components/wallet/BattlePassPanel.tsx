import { HeroPortraitImage } from '@/components/character/HeroPortraitImage';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { useBattlePass } from '@/hooks/useBattlePass';
import { formatQuc } from '@/utils/gear';

export function BattlePassPanel() {
  const {
    hero,
    owned,
    canAfford,
    isProcessing,
    message,
    purchase,
    usdPrice,
    qucCost,
    energyBonus,
    maxEnergy,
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
            One-time unlock — ${usdPrice} worth of $QUC ({formatQuc(qucCost)}) credited to the game
            treasury.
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
                disabled={isProcessing || !canAfford}
                onClick={() => purchase()}
              >
                {isProcessing
                  ? 'Processing…'
                  : `Unlock for ${formatQuc(qucCost)} $QUC ($${usdPrice})`}
              </Button>
            )}
            {!owned && !canAfford && (
              <p className="battle-pass-panel__hint">Not enough $QUC in your in-game balance.</p>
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
