import type { Player } from '@/types';
import { BASE_MAX_ENERGY, BATTLE_PASS_MAX_ENERGY } from '@/types/energy';

export function getPlayerMaxEnergy(player: Pick<Player, 'battlePassOwned'> | null | undefined): number {
  if (player?.battlePassOwned) return BATTLE_PASS_MAX_ENERGY;
  return BASE_MAX_ENERGY;
}
