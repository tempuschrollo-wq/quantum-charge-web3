import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { ActiveArchetypeId } from '@/types/archetype';

export async function fetchGlobalBurnTotal(): Promise<number> {
  if (!isSupabaseConfigured) return 0;

  const { data, error } = await supabase.rpc('get_global_burn_total');

  if (!error && typeof data === 'number') return data;

  // Fallback if RPC not deployed yet
  const { data: rows, error: fetchError } = await supabase
    .from('token_burns')
    .select('amount_burned');

  if (fetchError || !rows) return 0;
  return rows.reduce((sum, row) => sum + row.amount_burned, 0);
}

export async function fetchPersonalBurn(playerId: string): Promise<number> {
  if (!isSupabaseConfigured) return 0;

  const { data, error } = await supabase
    .from('token_burns')
    .select('amount_burned')
    .eq('player_id', playerId);

  if (error || !data) return 0;
  return data.reduce((sum, row) => sum + row.amount_burned, 0);
}

export interface ChangeArchetypeResult {
  success: boolean;
  message: string;
  qucBalance?: number;
}

/**
 * Atomic archetype change via RPC — burns $5 worth of $QUC.
 */
export async function changeArchetypeInDb(
  playerId: string,
  newArchetype: ActiveArchetypeId,
  burnAmount: number,
): Promise<ChangeArchetypeResult> {
  if (!isSupabaseConfigured) {
    return { success: false, message: 'Supabase not configured.' };
  }

  const { data, error } = await supabase.rpc('change_archetype_with_burn', {
    p_player_id: playerId,
    p_new_archetype: newArchetype,
    p_burn_amount: burnAmount,
  });

  if (error) {
    const msg = error.message.includes('Insufficient')
      ? `Need ${burnAmount} $QUC to change archetype.`
      : error.message.includes('Already using')
        ? 'You are already this archetype.'
        : error.message;
    return { success: false, message: msg };
  }

  const result = data as { success?: boolean; quc_balance?: number };
  return {
    success: true,
    message: `Archetype changed to ${newArchetype}! ${burnAmount} $QUC burned.`,
    qucBalance: result.quc_balance,
  };
}
