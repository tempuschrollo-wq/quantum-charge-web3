import type { HeroSkin } from '@/lib/characters/heroSkins';
import {
  getDefaultSkinId,
  getHeroSkin,
  getSelectableUnlockedHeroes,
} from '@/lib/characters/heroSkins';
import type { SpdHeroClass } from '@/lib/spd/heroBridge';
import { spdClassForArchetype, spdDisplayClassForHero } from '@/lib/spd/heroBridge';
import type { ActiveArchetypeId } from '@/types/archetype';
import type { Player } from '@/types';

export interface SpdRunHeroConfig {
  runHeroSkinId: string;
  archetype: ActiveArchetypeId;
  spdClass: SpdHeroClass;
  spdDisplayClass: SpdHeroClass | 'DUELIST' | 'CLERIC';
  heroGender: HeroSkin['gender'];
  heroSkinId: string;
  premiumSkinId: string | null;
  premiumUnlocked: boolean;
  usePremium: boolean;
}

/** Heroes available for this dungeon run — base kit + every owned premium / battle pass hero */
export function getDungeonHeroOptions(player: Player | null): HeroSkin[] {
  if (!player?.archetype || !player.gender) return [];

  const seen = new Set<string>();
  const options: HeroSkin[] = [];

  const push = (skin: HeroSkin | undefined) => {
    if (!skin || seen.has(skin.id)) return;
    seen.add(skin.id);
    options.push(skin);
  };

  push(getHeroSkin(getDefaultSkinId(player.archetype, player.gender)));
  push(getHeroSkin(player.heroSkinId));
  for (const skin of getSelectableUnlockedHeroes(player)) {
    push(skin);
  }

  return options;
}

export function defaultDungeonHeroSkinId(player: Player | null): string | null {
  const options = getDungeonHeroOptions(player);
  if (options.length === 0) return null;

  if (player?.heroSkinId && options.some((s) => s.id === player.heroSkinId)) {
    return player.heroSkinId;
  }

  const premium = options.find((s) => s.tier === 'premium');
  return premium?.id ?? options[0]!.id;
}

/** Max merchant potions transferred into each SPD run */
export const SPD_MAX_POTIONS_PER_RUN = 15;

export function computeSpdPotionGrant(stock: number): number {
  return Math.max(0, Math.min(stock, SPD_MAX_POTIONS_PER_RUN));
}

export function resolveSpdRunHero(
  player: Player,
  runHeroSkinId: string,
): SpdRunHeroConfig | null {
  const skin = getHeroSkin(runHeroSkinId);
  if (!skin) return null;

  const owned = new Set(player.ownedPremiumSkins ?? []);
  if (player.battlePassOwned) owned.add('julio');

  const isPremium = skin.tier === 'premium';
  const ownedPremium = isPremium && owned.has(skin.id);
  const archetype = skin.archetype;

  return {
    runHeroSkinId: skin.id,
    archetype,
    spdClass: spdClassForArchetype(archetype),
    spdDisplayClass: spdDisplayClassForHero(archetype, skin.gender),
    heroGender: skin.gender,
    heroSkinId: skin.id,
    premiumSkinId: isPremium ? skin.id : null,
    premiumUnlocked: ownedPremium,
    usePremium: ownedPremium,
  };
}
