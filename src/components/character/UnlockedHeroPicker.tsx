import { useState } from 'react';
import { HeroPortraitImage } from '@/components/character/HeroPortraitImage';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { useHeroShop } from '@/hooks/useHeroShop';
import { getSelectableUnlockedHeroes } from '@/lib/characters/heroSkins';
import { getArchetype } from '@/utils/archetype';
import { usePlayerStore } from '@/stores/playerStore';

/** Pick among unlocked premium heroes (gallery + battle pass Julio) */
export function UnlockedHeroPicker() {
  const player = usePlayerStore((s) => s.player);
  const { purchaseAndEquip, isProcessing, message, equippedSkinId } = useHeroShop();
  const [localMsg, setLocalMsg] = useState<string | null>(null);

  const heroes = getSelectableUnlockedHeroes(player);

  if (!player?.archetype) return null;

  if (heroes.length === 0) {
    return (
      <Panel title="Unlocked heroes" className="unlocked-hero-picker">
        <p className="unlocked-hero-picker__empty">
          No premium heroes unlocked yet. Buy in Hero Gallery, Battle Pass, or use a promo wallet.
        </p>
      </Panel>
    );
  }

  const handleSelect = async (skinId: string) => {
    setLocalMsg(null);
    const result = await purchaseAndEquip(skinId);
    setLocalMsg(result.message);
  };

  const feedback = localMsg ?? message;

  return (
    <Panel title="Unlocked heroes" className="unlocked-hero-picker">
      <p className="unlocked-hero-picker__lead">
        Tap a hero to equip. Switching class is free if you own any premium hero.
      </p>
      <div className="unlocked-hero-picker__grid">
        {heroes.map((skin) => {
          const arch = getArchetype(skin.archetype);
          const equipped = equippedSkinId === skin.id;
          return (
            <article
              key={skin.id}
              className={`unlocked-hero-picker__card ${equipped ? 'unlocked-hero-picker__card--active' : ''}`}
            >
              <HeroPortraitImage skin={skin} variant="portrait" portraitFit="contain" />
              <div className="unlocked-hero-picker__meta">
                <p className="unlocked-hero-picker__name">{skin.name}</p>
                <p className="unlocked-hero-picker__class">
                  {arch?.icon} {skin.archetype}
                </p>
              </div>
              <Button
                variant={equipped ? 'default' : 'primary'}
                className="unlocked-hero-picker__btn"
                disabled={isProcessing || equipped}
                onClick={() => handleSelect(skin.id)}
              >
                {equipped ? 'Equipped' : 'Equip'}
              </Button>
            </article>
          );
        })}
      </div>
      {feedback && (
        <p
          className={`unlocked-hero-picker__feedback ${feedback.includes('equipped') || feedback.includes('Equipped') ? 'unlocked-hero-picker__feedback--ok' : ''}`}
        >
          {feedback}
        </p>
      )}
    </Panel>
  );
}
