import type { ActiveArchetypeId, ArchetypeStats } from '@/types/archetype';
import type { PlayerGears } from '@/types';
import type { ActiveFoodBuff } from '@/types/food';
import { applySkinStatBonus, getHeroSkin } from '@/lib/characters/heroSkins';

/** Bonuses applied at SPD run start — kept small so roguelike balance holds */
export interface SpdPowerBonuses {
  hpBonus: number;
  strBonus: number;
  defBonus: number;
}

const MAX_HP_BONUS = 8;
const MAX_STR_BONUS = 5;
const MAX_DEF_BONUS = 4;

function sumGearStats(gears: PlayerGears): { attack: number; defense: number } {
  const slots = ['weapon', 'helmet', 'armor', 'boots'] as const;
  return slots.reduce(
    (acc, slot) => ({
      attack: acc.attack + gears[slot].attack,
      defense: acc.defense + gears[slot].defense,
    }),
    { attack: 0, defense: 0 },
  );
}

function foodStatBonus(buff: ActiveFoodBuff | null): Partial<ArchetypeStats & { maxHp: number }> {
  if (!buff) return {};
  // Food catalog is client-side today; buff id encodes effect in future DB sync.
  return {};
}

export function computeSpdPowerBonuses(input: {
  archetype: ActiveArchetypeId;
  baseStats: ArchetypeStats | null;
  heroSkinId: string | null;
  gears: PlayerGears;
  foodBuff: ActiveFoodBuff | null;
  usePremium: boolean;
}): SpdPowerBonuses {
  const gear = sumGearStats(input.gears);
  const skin = input.usePremium ? getHeroSkin(input.heroSkinId) : undefined;
  const stats = applySkinStatBonus(input.baseStats ?? { attack: 0, defense: 0, intelligence: 0, agility: 0 }, skin);
  const food = foodStatBonus(input.foodBuff);

  const hpBonus = Math.min(
    MAX_HP_BONUS,
    Math.floor(stats.defense / 6) + Math.floor(gear.defense / 10) + (food.maxHp ?? 0),
  );
  const strBonus = Math.min(
    MAX_STR_BONUS,
    Math.floor(stats.attack / 8) + Math.floor(gear.attack / 15) + Math.floor((food.attack ?? 0) / 2),
  );
  const defBonus = Math.min(
    MAX_DEF_BONUS,
    Math.floor(stats.defense / 10) + Math.floor((food.defense ?? 0) / 2),
  );

  return { hpBonus, strBonus, defBonus };
}
