import { BATTLE_PASS_HERO_ID } from '@/lib/battlePass/config';
import { getAllPremiumSkinIds } from '@/lib/characters/heroSkins';
import type { Player } from '@/types';
import type { ActiveArchetypeId } from '@/types/archetype';
import type { PlayerGears } from '@/types';
import { createGearItem } from '@/utils/gear';
import { PROMO_GEAR_LEVEL } from '@/lib/promo/config';

export function applyPromoPlayerPerks(player: Player): Player {
  const allSkins = getAllPremiumSkinIds();
  return {
    ...player,
    battlePassOwned: true,
    ownedPremiumSkins: [...new Set([...(player.ownedPremiumSkins ?? []), ...allSkins, BATTLE_PASS_HERO_ID])],
  };
}

export function applyPromoGears(
  gears: PlayerGears,
  archetype: ActiveArchetypeId | null | undefined,
): PlayerGears {
  const arch = archetype ?? undefined;
  return {
    weapon: createGearItem('weapon', PROMO_GEAR_LEVEL, arch),
    helmet: createGearItem('helmet', PROMO_GEAR_LEVEL, arch),
    armor: createGearItem('armor', PROMO_GEAR_LEVEL, arch),
    boots: createGearItem('boots', PROMO_GEAR_LEVEL, arch),
  };
}
