import { InventoryPanel } from '@/components/inventory/InventoryPanel';
import { CharacterHeroCard } from '@/components/character/CharacterHeroCard';
import { GearLoadoutPanel } from '@/components/character/GearLoadoutPanel';
import { ArchetypePanel } from '@/components/archetype/ArchetypePanel';
import { usePlayerStore } from '@/stores/playerStore';
import { getArchetype } from '@/utils/archetype';
import { getAverageGearLevel } from '@/utils/gear';

export function HomePage() {
  const player = usePlayerStore((s) => s.player);
  const gears = usePlayerStore((s) => s.gears);
  const archetype = player?.archetype ? getArchetype(player.archetype) : null;
  const avgGear = getAverageGearLevel(gears);

  return (
    <div className="character-page">
      <header className="character-page__header raven-panel">
        {player ? (
          <>
            <div>
              <h2 className="character-page__name">{player.username ?? 'Adventurer'}</h2>
              <p className="character-page__meta">
                {archetype && (
                  <>
                    {archetype.icon} {archetype.name} · Lv.{player.level} · Avg gear Lv.
                    {avgGear.toFixed(1)}
                  </>
                )}
              </p>
            </div>
          </>
        ) : (
          <p className="character-page__meta">Connect wallet to load your character.</p>
        )}
      </header>

      <div className="character-page__body">
        <div className="character-page__main">
          <CharacterHeroCard />
          <GearLoadoutPanel />
        </div>
        <aside className="character-page__aside">
          <InventoryPanel
            healthPotion={player?.healthPotion ?? 0}
            manaPotion={player?.manaPotion ?? 0}
            gold={player?.gold ?? 0}
            qucBalance={player?.qucBalance ?? 0}
            gears={gears}
          />
          <ArchetypePanel />
        </aside>
      </div>
    </div>
  );
}
