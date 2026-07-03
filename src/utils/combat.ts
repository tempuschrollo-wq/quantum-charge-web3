import type { ActiveArchetypeId, ArchetypeStats } from '@/types/archetype';
import type { Player } from '@/types';
import type { PlayerGears } from '@/types';
import { applyFoodBuffToStats } from '@/utils/buffs';
import { getAverageGearLevel } from '@/utils/gear';

export function sumGearCombatStats(gears: PlayerGears): { attack: number; defense: number } {
  const slots = ['weapon', 'helmet', 'armor', 'boots'] as const;
  return slots.reduce(
    (acc, slot) => ({
      attack: acc.attack + gears[slot].attack,
      defense: acc.defense + gears[slot].defense,
    }),
    { attack: 0, defense: 0 },
  );
}

function archetypeDamageMult(archetype: ActiveArchetypeId): number {
  if (archetype === 'fighter') return 1.2;
  if (archetype === 'mage') return 1.15;
  return 1.1;
}

/** Single combat rating — gear, stats, archetype, food buffs */
export function computeCombatPower(
  player: Player | null,
  gears: PlayerGears,
): number {
  if (!player?.baseStats || !player.archetype) return 0;

  const buffed = applyFoodBuffToStats(player.baseStats, player.activeFoodBuff);
  const gear = sumGearCombatStats(gears);
  const avgGear = getAverageGearLevel(gears);
  const mult = archetypeDamageMult(player.archetype);

  const raw =
    (buffed.attack + buffed.intelligence * 0.35 + gear.attack + avgGear * 2.5) * mult +
    gear.defense * 0.3 +
    buffed.defense * 0.2;

  return Math.max(1, Math.round(raw));
}

export function rollHitDamage(input: {
  archetype: ActiveArchetypeId;
  baseStats: ArchetypeStats;
  gears: PlayerGears;
  critChance?: number;
  critMult?: number;
}): { damage: number; isCrit: boolean } {
  const gear = sumGearCombatStats(input.gears);
  const avgGear = getAverageGearLevel(input.gears);
  const mult = archetypeDamageMult(input.archetype);
  const intWeight = input.archetype === 'mage' ? 0.55 : 0.35;

  const base = Math.round(
    (input.baseStats.attack + input.baseStats.intelligence * intWeight + gear.attack + avgGear * 2.5) *
      mult,
  );
  const variance = 0.88 + Math.random() * 0.24;
  const critChance = input.critChance ?? 0.18;
  const critMult = input.critMult ?? 1.75;
  const isCrit = Math.random() < critChance;
  const damage = Math.max(8, Math.round(base * variance * (isCrit ? critMult : 1)));

  return { damage, isCrit };
}
