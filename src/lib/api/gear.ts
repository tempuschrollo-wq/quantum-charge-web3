import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { ActiveArchetypeId } from '@/types/archetype';
import type { GearSlot, PlayerGears } from '@/types';
import { buildGearsFromDb } from '@/utils/gear';

export async function fetchPlayerGears(
  playerId: string,
  archetype?: ActiveArchetypeId | null,
): Promise<PlayerGears | null> {
  if (!isSupabaseConfigured) return null;

  const { data, error } = await supabase
    .from('player_gears')
    .select('slot, gear_level')
    .eq('player_id', playerId);

  if (error || !data?.length) {
    console.error('[GearAPI] fetch failed:', error?.message);
    return null;
  }

  return buildGearsFromDb(data, archetype);
}

export interface UpgradeGearResult {
  success: boolean;
  message: string;
  newLevel?: number;
  qucBalance?: number;
}

/**
 * Atomic gear upgrade via Supabase RPC.
 * Deducts $QUC, updates gear level, records burn in token_burns.
 */
export async function upgradeGearInDb(
  playerId: string,
  slot: GearSlot,
  burnAmount: number,
  newLevel: number,
): Promise<UpgradeGearResult> {
  if (!isSupabaseConfigured) {
    return { success: false, message: 'Supabase not configured.' };
  }

  const { data, error } = await supabase.rpc('upgrade_gear_with_burn', {
    p_player_id: playerId,
    p_slot: slot,
    p_burn_amount: burnAmount,
    p_new_level: newLevel,
  });

  if (error) {
    const msg = error.message.includes('Insufficient')
      ? 'Not enough $QUC — clear Dungeons to earn more.'
      : error.message;
    return { success: false, message: msg };
  }

  const result = data as { success?: boolean; new_level?: number; quc_balance?: number };
  return {
    success: true,
    message: `${slot} upgraded to Lv.${result.new_level}! ${burnAmount} $QUC burned.`,
    newLevel: result.new_level,
    qucBalance: result.quc_balance,
  };
}
