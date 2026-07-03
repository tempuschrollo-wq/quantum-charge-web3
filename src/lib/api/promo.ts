import type { PromoTier } from '@/lib/promo/config';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

export type PromoSyncResult = {
  success: boolean;
  isPromo: boolean;
  tier?: PromoTier;
  message?: string;
};

function parsePromoTier(value: unknown): PromoTier | undefined {
  if (value === 'full' || value === 'starter') return value;
  return undefined;
}

/** Server-side promo perks: battle pass + gear level for wallets in promo_wallets table */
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
      return { success: false, isPromo: false, message: 'Run migration 018/019 promo_wallets.sql.' };
    }
    return { success: false, isPromo: false, message: msg };
  }

  const row = data as { success?: boolean; promo?: boolean; tier?: string };
  const tier = parsePromoTier(row.tier);
  return {
    success: Boolean(row.success),
    isPromo: Boolean(row.promo),
    tier,
  };
}
