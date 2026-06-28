import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { BuyPotionResult, PlayerPotions, PotionType } from '@/types/potion';

function mapPotions(raw: Record<string, unknown>): PlayerPotions {
  return {
    healthPotion: (raw.health_potion as number) ?? 0,
    manaPotion: (raw.mana_potion as number) ?? 0,
    healthPackPrice: (raw.health_pack_price as number) ?? 800,
    manaPackPrice: (raw.mana_pack_price as number) ?? 600,
    packSize: (raw.pack_size as number) ?? 20,
  };
}

export async function fetchPlayerPotions(playerId: string): Promise<PlayerPotions | null> {
  if (!isSupabaseConfigured) return null;

  const { data, error } = await supabase.rpc('get_player_potion', {
    p_player_id: playerId,
  });

  if (error || !data) {
    console.error('[PotionAPI] get_player_potion:', error?.message);
    return null;
  }

  return mapPotions(data as Record<string, unknown>);
}

export async function buyPotionPackInDb(
  playerId: string,
  potionType: PotionType,
): Promise<BuyPotionResult> {
  if (!isSupabaseConfigured) {
    return { success: false, message: 'Supabase not configured.' };
  }

  const { data, error } = await supabase.rpc('buy_potion_pack', {
    p_player_id: playerId,
    p_potion_type: potionType,
  });

  if (error) {
    const msg = error.message.includes('Not enough Gold')
      ? error.message
      : error.message;
    return { success: false, message: msg };
  }

  const r = data as Record<string, unknown>;
  return {
    success: true,
    message: `Bought ${r.pack_size} ${potionType} potions!`,
    potionType,
    packSize: r.pack_size as number,
    goldSpent: r.gold_spent as number,
    newGold: r.new_gold as number,
    healthPotion: r.health_potion as number,
    manaPotion: r.mana_potion as number,
  };
}

export { mapPotions };
