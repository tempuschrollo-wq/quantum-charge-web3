import type { ArchetypeStats } from '@/types/archetype';
import type { ActiveFoodBuff } from '@/types/food';
import { getFoodById } from '@/data/foods';

export function applyFoodBuffToStats(
  stats: ArchetypeStats,
  buff: ActiveFoodBuff | null | undefined,
): ArchetypeStats {
  if (!buff || buff.runsLeft <= 0) return stats;
  const food = getFoodById(buff.foodId);
  if (!food) return stats;

  return {
    attack: stats.attack + (food.effects.attack ?? 0),
    defense: stats.defense + (food.effects.defense ?? 0),
    intelligence: stats.intelligence + (food.effects.intelligence ?? 0),
    agility: stats.agility + (food.effects.agility ?? 0),
  };
}

export function getFoodMaxHpModifier(buff: ActiveFoodBuff | null | undefined): number {
  if (!buff || buff.runsLeft <= 0) return 0;
  const food = getFoodById(buff.foodId);
  return food?.effects.maxHp ?? 0;
}

export function formatFoodEffects(food: { effects: Partial<ArchetypeStats & { maxHp: number }> }): string {
  const parts: string[] = [];
  if (food.effects.attack) parts.push(`ATK ${food.effects.attack > 0 ? '+' : ''}${food.effects.attack}`);
  if (food.effects.defense) parts.push(`DEF ${food.effects.defense > 0 ? '+' : ''}${food.effects.defense}`);
  if (food.effects.intelligence) parts.push(`INT ${food.effects.intelligence > 0 ? '+' : ''}${food.effects.intelligence}`);
  if (food.effects.agility) parts.push(`AGI ${food.effects.agility > 0 ? '+' : ''}${food.effects.agility}`);
  if (food.effects.maxHp) parts.push(`HP ${food.effects.maxHp > 0 ? '+' : ''}${food.effects.maxHp}`);
  return parts.join(' · ');
}
