import type { ActiveArchetypeId } from '@/types/archetype';

/** SPD hero classes used in Quantum Charge embed */
export type SpdHeroClass = 'WARRIOR' | 'HUNTRESS' | 'MAGE';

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
