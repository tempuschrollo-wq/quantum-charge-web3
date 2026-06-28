import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { EnergyStatus } from '@/types/energy';
import { DUNGEON_ENERGY_COST, EXP_PER_ENERGY, MAX_ENERGY } from '@/types/energy';

export function mapEnergyStatus(raw: Record<string, unknown>): EnergyStatus {
  return {
    energy: (raw.energy as number) ?? 0,
    maxEnergy: (raw.max_energy as number) ?? MAX_ENERGY,
    dungeonEnergyCost: (raw.dungeon_energy_cost as number) ?? DUNGEON_ENERGY_COST,
    expPerEnergy: (raw.exp_per_energy as number) ?? EXP_PER_ENERGY,
    expEnergyBuffer: (raw.exp_energy_buffer as number) ?? 0,
    expToNextEnergy: (raw.exp_to_next_energy as number) ?? EXP_PER_ENERGY,
    onCooldown: (raw.on_cooldown as boolean) ?? false,
    cooldownEndsAt: (raw.cooldown_ends_at as string) ?? null,
    cooldownSecondsRemaining: (raw.cooldown_seconds_remaining as number) ?? 0,
    canEnterDungeon: (raw.can_enter_dungeon as boolean) ?? false,
    hasEnoughEnergy: (raw.has_enough_energy as boolean) ?? false,
  };
}

export async function fetchEnergyStatus(playerId: string): Promise<EnergyStatus | null> {
  if (!isSupabaseConfigured) return null;

  const { data, error } = await supabase.rpc('get_player_energy_status', {
    p_player_id: playerId,
  });

  if (error || !data) {
    console.error('[EnergyAPI] get_player_energy_status:', error?.message);
    return null;
  }

  return mapEnergyStatus(data as Record<string, unknown>);
}
