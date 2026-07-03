import type { ActiveArchetypeId, ArchetypeStats } from '@/types/archetype';
import type { PlayerGears } from '@/types';
import type { ActiveFoodBuff } from '@/types/food';
import { applySkinStatBonus, getHeroSkin } from '@/lib/characters/heroSkins';
import { computeCombatPower } from '@/utils/combat';
import type { Player } from '@/types';

/** Bonuses applied at SPD run start — scaled from full combat power */
export interface SpdPowerBonuses {
  hpBonus: number;
  strBonus: number;
  defBonus: number;
  combatPower: number;
}

const MAX_HP_BONUS = 15;
const MAX_STR_BONUS = 12;
const MAX_DEF_BONUS = 10;

export function computeSpdPowerBonuses(input: {
  archetype: ActiveArchetypeId;
  baseStats: ArchetypeStats | null;
  heroSkinId: string | null;
  gears: PlayerGears;
  foodBuff: ActiveFoodBuff | null;
  usePremium: boolean;
  player?: Player | null;
}): SpdPowerBonuses {
  const skin = input.usePremium ? getHeroSkin(input.heroSkinId) : undefined;
  const stats = applySkinStatBonus(
    input.baseStats ?? { attack: 0, defense: 0, intelligence: 0, agility: 0 },
    skin,
  );

  const playerStub: Player | null = input.player
    ? input.player
    : input.baseStats
      ? ({
          archetype: input.archetype,
          baseStats: stats,
          activeFoodBuff: input.foodBuff,
        } as Player)
      : null;

  const combatPower = computeCombatPower(playerStub, input.gears);

  const hpBonus = Math.min(MAX_HP_BONUS, Math.floor(stats.defense / 4) + Math.floor(combatPower / 18));
  const strBonus = Math.min(MAX_STR_BONUS, Math.floor(combatPower / 10));
  const defBonus = Math.min(MAX_DEF_BONUS, Math.floor(stats.defense / 8) + Math.floor(combatPower / 25));

  return { hpBonus, strBonus, defBonus, combatPower };
}
