import type { Player } from '@/types';
import type { PlayerGears } from '@/types';
import { fetchPlayerById, fetchPlayerGears } from '@/lib/api';
import { syncPromoWalletInDb } from '@/lib/api/promo';
import type { PromoTier } from '@/lib/promo/config';
import { getPromoTier } from '@/lib/promo/config';
import { isSupabaseConfigured } from '@/lib/supabase';
import { applyPromoGears, applyPromoPlayerPerks } from '@/lib/promo/applyPerks';

/** Apply ad/promo perks from env list and/or promo_wallets table in Supabase */
export async function resolvePromoPlayerState(
  walletAddress: string,
  player: Player,
  gears: PlayerGears,
  personalBurn: number,
): Promise<{ player: Player; gears: PlayerGears; isPromo: boolean }> {
  let tier: PromoTier | null = getPromoTier(walletAddress);

  if (isSupabaseConfigured) {
    const sync = await syncPromoWalletInDb(player.id);
    if (sync.isPromo) {
      tier = sync.tier ?? tier ?? 'full';
    }
  }

  if (!tier) {
    return { player, gears, isPromo: false };
  }

  let nextPlayer = player;
  let nextGears = gears;

  if (isSupabaseConfigured) {
    const refreshed = await fetchPlayerById(player.id);
    if (refreshed) {
      nextPlayer = { ...refreshed, personalBurn };
      const refreshedGears = await fetchPlayerGears(player.id, refreshed.archetype);
      if (refreshedGears) nextGears = refreshedGears;
    }
  }

  return {
    player: applyPromoPlayerPerks(nextPlayer, tier),
    gears: applyPromoGears(nextGears, nextPlayer.archetype, tier),
    isPromo: true,
  };
}
