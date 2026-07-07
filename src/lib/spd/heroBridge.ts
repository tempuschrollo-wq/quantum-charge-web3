import type { ActiveArchetypeId } from '@/types/archetype';
import type { CharacterGender } from '@/types/character';

/** SPD hero classes used in Quantum Charge embed */
export type SpdHeroClass = 'WARRIOR' | 'HUNTRESS' | 'MAGE';

/** SPD sprite sheets for appearance (may differ from gameplay class for gender) */
export type SpdDisplayClass = SpdHeroClass | 'DUELIST' | 'CLERIC';

/** Flagship premium hero per archetype (shown locked until purchased) */
export const SPD_PREMIUM_HERO_IDS: Record<ActiveArchetypeId, string> = {
  fighter: 'andre',
  archer: 'will',
  mage: 'loki',
};

/** Alternate premium skins that also unlock the archetype premium slot */
export const SPD_PREMIUM_ALTERNATES: Record<ActiveArchetypeId, string[]> = {
  fighter: ['gremory', 'julio'],
  archer: ['maria'],
  mage: ['roxxy'],
};

export const ARCHETYPE_TO_SPD_CLASS: Record<ActiveArchetypeId, SpdHeroClass> = {
  fighter: 'WARRIOR',
  archer: 'HUNTRESS',
  mage: 'MAGE',
};

export function spdClassForArchetype(archetype: ActiveArchetypeId): SpdHeroClass {
  return ARCHETYPE_TO_SPD_CLASS[archetype];
}

/** In-game sprite — female fighters use Duelist art, female mages use Cleric art */
export function spdDisplayClassForHero(
  archetype: ActiveArchetypeId,
  gender: CharacterGender,
): SpdDisplayClass {
  if (archetype === 'archer') return 'HUNTRESS';
  if (archetype === 'mage') return gender === 'female' ? 'CLERIC' : 'MAGE';
  return gender === 'female' ? 'DUELIST' : 'WARRIOR';
}

export function isPremiumUnlockedForArchetype(
  archetype: ActiveArchetypeId,
  ownedSkinIds: string[],
): boolean {
  const flagship = SPD_PREMIUM_HERO_IDS[archetype];
  const alts = SPD_PREMIUM_ALTERNATES[archetype];
  return ownedSkinIds.includes(flagship) || alts.some((id) => ownedSkinIds.includes(id));
}

export function resolvePremiumSkinId(
  archetype: ActiveArchetypeId,
  ownedSkinIds: string[],
): string | null {
  const flagship = SPD_PREMIUM_HERO_IDS[archetype];
  if (ownedSkinIds.includes(flagship)) return flagship;
  const alt = SPD_PREMIUM_ALTERNATES[archetype].find((id) => ownedSkinIds.includes(id));
  return alt ?? null;
}

/** Target dungeon depth for a gate (matches Supabase spd_gate_target_depth) */
export function gateTargetDepth(gateLevel: number): number {
  return Math.min(26, Math.max(4, 2 + gateLevel * 2));
}
