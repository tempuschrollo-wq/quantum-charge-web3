export type PotionType = 'health' | 'mana';

export interface PlayerPotions {
  healthPotion: number;
  manaPotion: number;
  healthPackPrice: number;
  manaPackPrice: number;
  packSize: number;
}

export interface BuyPotionResult {
  success: boolean;
  message: string;
  potionType?: PotionType;
  packSize?: number;
  goldSpent?: number;
  newGold?: number;
  healthPotion?: number;
  manaPotion?: number;
}

/** Fixed dungeon rules (migration 005) */
export const DUNGEON_MOBS_REQUIRED = 20;
export const DUNGEON_MAX_DURATION_SECONDS = 300;
export const DUNGEON_MOB_SPAWN_SECONDS = 15;
