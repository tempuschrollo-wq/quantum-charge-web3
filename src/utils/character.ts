import type { Player } from '@/types';
import type { CharacterCustomization } from '@/types/character';
import { DEFAULT_CHARACTER_CUSTOMIZATION } from '@/types/character';
import { getDefaultSkinId, getHeroSkin } from '@/lib/characters/heroSkins';

export function playerToCustomization(player: Player): CharacterCustomization {
  const archetype = player.archetype ?? DEFAULT_CHARACTER_CUSTOMIZATION.archetype;
  const gender = player.gender ?? DEFAULT_CHARACTER_CUSTOMIZATION.gender;

  return {
    archetype,
    gender,
    skinId: player.heroSkinId ?? getDefaultSkinId(archetype, gender),
    hairColor: player.hairColor ?? DEFAULT_CHARACTER_CUSTOMIZATION.hairColor,
    outfitColor: player.outfitColor ?? DEFAULT_CHARACTER_CUSTOMIZATION.outfitColor,
  };
}

export function playerHasAppearance(player: Player): boolean {
  return player.gender !== null && player.heroSkinId !== null;
}

export function getPlayerHeroImage(player: Player): string {
  const skin = getHeroSkin(player.heroSkinId);
  if (skin) return skin.imagePath;
  const archetype = player.archetype ?? 'fighter';
  const gender = player.gender ?? 'male';
  return getHeroSkin(getDefaultSkinId(archetype, gender))?.imagePath ?? '/male-fighter.png';
}
