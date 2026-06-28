import type { ArchetypeStats } from '@/types/archetype';

export interface FoodItem {
  id: string;
  name: string;
  emoji: string;
  price: number;
  description: string;
  /** Stat modifiers for the next run(s) */
  effects: Partial<ArchetypeStats & { maxHp: number }>;
  durationRuns: number;
}

export interface ActiveFoodBuff {
  foodId: string;
  runsLeft: number;
}
