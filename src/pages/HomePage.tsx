import { PageLayout } from '@/components/ui/PageLayout';
import { InventoryPanel } from '@/components/inventory/InventoryPanel';
import { CharacterHeroCard } from '@/components/character/CharacterHeroCard';
import { GearLoadoutPanel } from '@/components/character/GearLoadoutPanel';
import { ArchetypePanel } from '@/components/archetype/ArchetypePanel';
import { UnlockedHeroPicker } from '@/components/character/UnlockedHeroPicker';
import { usePlayerStore } from '@/stores/playerStore';
import { getArchetype } from '@/utils/archetype';
import { getAverageGearLevel } from '@/utils/gear';

export function HomePage() {
  const player = usePlayerStore((s) => s.player);
  const gears = usePlayerStore((s) => s.gears);
  const archetype = player?.archetype ? getArchetype(player.archetype) : null;
  const avgGear = getAverageGearLevel(gears);

  const subtitle = player
    ? `${archetype ? `${archetype.icon} ${archetype.name}` : '—'} · Level ${player.level} · Avg gear ${avgGear.toFixed(1)}`
    : 'Connect your wallet to load your character.';

  return (
    <PageLayout title={player?.username ?? 'Character'} subtitle={subtitle} className="character-page">
      <div className="qc-page__grid qc-page__grid--2 character-page__body">
        <div className="character-page__main">
          <CharacterHeroCard />
          <GearLoadoutPanel />
        </div>
        <aside className="character-page__aside">
          <UnlockedHeroPicker />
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
    </PageLayout>
  );
}
