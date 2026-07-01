import { EXP_PER_ENERGY, BASE_MAX_ENERGY } from '@/types/energy';
import type { EnergyStatus } from '@/types/energy';
import { DUNGEON_ENERGY_COST } from '@/types/energy';

/** Demo-mode: grant energy from EXP earned */
export function grantEnergyFromExp(
  currentEnergy: number,
  expBuffer: number,
  expGained: number,
  maxEnergy = BASE_MAX_ENERGY,
): { energy: number; expEnergyBuffer: number; energyGained: number } {
  if (expGained <= 0) {
    return { energy: currentEnergy, expEnergyBuffer: expBuffer, energyGained: 0 };
  }

  if (currentEnergy >= maxEnergy) {
    return {
      energy: currentEnergy,
      expEnergyBuffer: expBuffer + expGained,
      energyGained: 0,
    };
  }

  let buffer = expBuffer + expGained;
  const points = Math.floor(buffer / EXP_PER_ENERGY);
  buffer = buffer % EXP_PER_ENERGY;

  const newEnergy = Math.min(maxEnergy, currentEnergy + points);
  const energyGained = newEnergy - currentEnergy;

  return { energy: newEnergy, expEnergyBuffer: buffer, energyGained };
}

export function canEnterDungeon(
  energy: number,
  onCooldown: boolean,
  cost = DUNGEON_ENERGY_COST,
): boolean {
  return energy >= cost && !onCooldown;
}

export function buildDemoEnergyStatus(
  energy: number,
  expEnergyBuffer: number,
  cooldownUntil: number,
  maxEnergy = BASE_MAX_ENERGY,
): EnergyStatus {
  const now = Date.now();
  const onCooldown = cooldownUntil > now;
  const bufferMod = expEnergyBuffer % EXP_PER_ENERGY;
  const expToNext = bufferMod === 0 ? EXP_PER_ENERGY : EXP_PER_ENERGY - bufferMod;

  return {
    energy,
    maxEnergy,
    dungeonEnergyCost: DUNGEON_ENERGY_COST,
    expPerEnergy: EXP_PER_ENERGY,
    expEnergyBuffer,
    expToNextEnergy: expToNext,
    onCooldown,
    cooldownEndsAt: onCooldown ? new Date(cooldownUntil).toISOString() : null,
    cooldownSecondsRemaining: onCooldown ? Math.ceil((cooldownUntil - now) / 1000) : 0,
    canEnterDungeon: canEnterDungeon(energy, onCooldown),
    hasEnoughEnergy: energy >= DUNGEON_ENERGY_COST,
  };
}
