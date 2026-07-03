import { BATTLE_PASS_HERO_ID } from '@/lib/battlePass/config';
import { getAllPremiumSkinIds } from '@/lib/characters/heroSkins';
import type { PromoTier } from '@/lib/promo/config';
import { gearLevelForPromoTier, PROMO_STARTER_SKIN_IDS } from '@/lib/promo/config';
import type { Player } from '@/types';
import type { ActiveArchetypeId } from '@/types/archetype';
import type { PlayerGears } from '@/types';
import { createGearItem } from '@/utils/gear';

function skinIdsForTier(tier: PromoTier): string[] {
  if (tier === 'starter') {
    return [...PROMO_STARTER_SKIN_IDS, BATTLE_PASS_HERO_ID];
  }
  return [...getAllPremiumSkinIds(), BATTLE_PASS_HERO_ID];
}

export function applyPromoPlayerPerks(player: Player, tier: PromoTier): Player {
  const granted = skinIdsForTier(tier);
  return {
    ...player,
    battlePassOwned: true,
    ownedPremiumSkins: [...new Set([...(player.ownedPremiumSkins ?? []), ...granted])],
  };
}

export function applyPromoGears(
  _gears: PlayerGears,
  archetype: ActiveArchetypeId | null | undefined,
  tier: PromoTier,
): PlayerGears {
  const level = gearLevelForPromoTier(tier);
  const arch = archetype ?? undefined;
  return {
    weapon: createGearItem('weapon', level, arch),
    helmet: createGearItem('helmet', level, arch),
    armor: createGearItem('armor', level, arch),
    boots: createGearItem('boots', level, arch),
  };
}
