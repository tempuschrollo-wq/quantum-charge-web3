import type { ActiveArchetypeId } from '@/types/archetype';
import type { GearSlot } from '@/types';

/** Shared equipment art in /public */
export const GEAR_SLOT_IMAGES: Record<Exclude<GearSlot, 'weapon'>, string> = {
  helmet: '/helmet.png',
  armor: '/armor.png',
  boots: '/boots.png',
};

/** Class-specific weapon art in /public */
export const WEAPON_IMAGES: Record<ActiveArchetypeId, string> = {
  fighter: '/swords.png',
  archer: '/bow.png',
  mage: '/staff.png',
};

export function getGearImagePath(slot: GearSlot, archetype?: ActiveArchetypeId | null): string {
  if (slot === 'weapon') {
    return WEAPON_IMAGES[archetype ?? 'fighter'];
  }
  return GEAR_SLOT_IMAGES[slot];
}
