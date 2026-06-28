import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { ActiveArchetypeId } from '@/types/archetype';
import type { PlayerAppearance } from '@/lib/api/player';

/** Set archetype + appearance for existing player who hasn't chosen yet (no burn) */
export async function setInitialArchetype(
  playerId: string,
  archetype: ActiveArchetypeId,
  appearance?: PlayerAppearance,
): Promise<{ success: boolean; message: string }> {
  if (!isSupabaseConfigured) {
    return { success: false, message: 'Supabase not configured.' };
  }

  const payload: {
    archetype: ActiveArchetypeId;
    gender?: string;
    hair_color?: string;
    outfit_color?: string;
  } = { archetype };
  if (appearance) {
    payload.gender = appearance.gender;
    payload.hair_color = appearance.hairColor;
    payload.outfit_color = appearance.outfitColor;
  }

  const { error } = await supabase
    .from('players')
    .update(payload)
    .eq('id', playerId)
    .is('archetype', null);

  if (error) {
    return { success: false, message: error.message };
  }

  return { success: true, message: `${archetype} archetype selected!` };
}
