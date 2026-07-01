import { CharacterPreview } from '@/components/character/CharacterPreview';
import { Panel } from '@/components/ui/Panel';
import { playerToCustomization } from '@/utils/character';
import { usePlayerStore } from '@/stores/playerStore';
import { getArchetype } from '@/utils/archetype';
import { hasPremiumUnlock } from '@/lib/characters/heroSkins';

export function CharacterHeroCard() {
  const player = usePlayerStore((s) => s.player);

  if (!player?.archetype) {
    return (
      <Panel>
        <p className="character-hero__empty">Connect wallet and create your character.</p>
      </Panel>
    );
  }

  const archetype = getArchetype(player.archetype);
  const premiumUnlocked = hasPremiumUnlock(player.ownedPremiumSkins);

  return (
    <Panel className="character-hero">
      <div className="character-hero__preview">
        <CharacterPreview
          customization={playerToCustomization(player)}
          variant="stage"
          portraitHeight={300}
          portraitFit="contain"
        />
      </div>
      <div className="character-hero__info">
        <p className="character-hero__class">
          {archetype?.icon} {archetype?.name} · {player.gender}
        </p>
        {player.baseStats && (
          <div className="character-hero__stats">
            <span>
              ATK <b>{player.baseStats.attack}</b>
            </span>
            <span>
              DEF <b>{player.baseStats.defense}</b>
            </span>
            <span>
              INT <b>{player.baseStats.intelligence}</b>
            </span>
            <span>
              AGI <b>{player.baseStats.agility}</b>
            </span>
          </div>
        )}
        {premiumUnlocked && (
          <p className="character-hero__premium">Premium hero owned — free archetype swap unlocked</p>
        )}
      </div>
    </Panel>
  );
}
