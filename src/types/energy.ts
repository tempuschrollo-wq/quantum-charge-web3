export interface EnergyStatus {
  energy: number;
  maxEnergy: number;
  dungeonEnergyCost: number;
  expPerEnergy: number;
  expEnergyBuffer: number;
  expToNextEnergy: number;
  onCooldown: boolean;
  cooldownEndsAt: string | null;
  cooldownSecondsRemaining: number;
  canEnterDungeon: boolean;
  hasEnoughEnergy: boolean;
}

export const BASE_MAX_ENERGY = 10;
export const BATTLE_PASS_MAX_ENERGY = 20;
/** @deprecated use getPlayerMaxEnergy(player) */
export const MAX_ENERGY = BASE_MAX_ENERGY;
export const DUNGEON_ENERGY_COST = 7;
export const EXP_PER_ENERGY = 300;
