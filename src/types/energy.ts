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

export const MAX_ENERGY = 10;
export const DUNGEON_ENERGY_COST = 7;
export const EXP_PER_ENERGY = 300;
