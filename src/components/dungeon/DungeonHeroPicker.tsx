import { HeroPortraitImage } from '@/components/character/HeroPortraitImage';
import type { HeroSkin } from '@/lib/characters/heroSkins';
import { getArchetype } from '@/utils/archetype';

interface DungeonHeroPickerProps {
  heroes: HeroSkin[];
  selectedId: string | null;
  onSelect: (skinId: string) => void;
}

export function DungeonHeroPicker({ heroes, selectedId, onSelect }: DungeonHeroPickerProps) {
  if (heroes.length === 0) return null;

  return (
    <div className="dungeon-hero-picker qc-panel">
      <p className="dungeon-hero-picker__title">Choose your hero for this run</p>
      <p className="dungeon-hero-picker__hint">
        Pick any hero you own — class and gender match in-game (Maria = Huntress, Roxxy = Mage, etc.).
      </p>
      <div className="dungeon-hero-picker__grid">
        {heroes.map((skin) => {
          const arch = getArchetype(skin.archetype);
          const active = selectedId === skin.id;
          return (
            <button
              key={skin.id}
              type="button"
              className={`dungeon-hero-picker__card ${active ? 'dungeon-hero-picker__card--active' : ''}`}
              onClick={() => onSelect(skin.id)}
              aria-pressed={active}
            >
              <HeroPortraitImage skin={skin} variant="portrait" portraitFit="contain" />
              <span className="dungeon-hero-picker__name">{skin.name}</span>
              <span className="dungeon-hero-picker__class">
                {arch?.icon} {skin.archetype}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
