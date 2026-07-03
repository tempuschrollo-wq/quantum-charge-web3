import { isSupabaseConfigured, supabase } from '@/lib/supabase';

export type PromoSyncResult = {
  success: boolean;
  isPromo: boolean;
  message?: string;
};

/** Server-side promo perks: battle pass + gear Lv.10 for wallets in promo_wallets table */
export async function syncPromoWalletInDb(playerId: string): Promise<PromoSyncResult> {
  if (!isSupabaseConfigured) {
    return { success: false, isPromo: false, message: 'Supabase not configured.' };
  }

  const { data, error } = await supabase.rpc('sync_promo_wallet_perks', {
    p_player_id: playerId,
  });

  if (error) {
    const msg = error.message ?? '';
    if (msg.includes('does not exist')) {
      return { success: false, isPromo: false, message: 'Run migration 018_promo_wallets.sql.' };
    }
    return { success: false, isPromo: false, message: msg };
  }

  const row = data as { success?: boolean; promo?: boolean };
  return {
    success: Boolean(row.success),
    isPromo: Boolean(row.promo),
  };
}
