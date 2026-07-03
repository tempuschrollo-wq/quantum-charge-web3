import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { ApiResult } from '@/lib/api/player';
import { BATTLE_PASS_USD } from '@/lib/battlePass/config';

export type BattlePassPurchaseResult = {
  battlePassOwned: boolean;
  heroSkinId: string;
  usdcPaid: number;
};

export async function purchaseBattlePass(
  playerId: string,
  options: {
    usdcAmount?: number;
    txSignature: string;
    payerWallet: string;
  },
): Promise<ApiResult<BattlePassPurchaseResult>> {
  if (!isSupabaseConfigured) {
    return { success: false, message: 'Database not configured.' };
  }

  const { data, error } = await supabase.rpc('purchase_battle_pass', {
    p_player_id: playerId,
    p_usdc_amount: options.usdcAmount ?? BATTLE_PASS_USD,
    p_tx_signature: options.txSignature,
    p_payer_wallet: options.payerWallet,
  });

  if (error) {
    return { success: false, message: error.message };
  }

  const raw = data as Record<string, unknown>;
  if (!raw?.success) {
    return { success: false, message: (raw?.error as string) ?? 'Purchase failed.' };
  }

  return {
    success: true,
    data: {
      battlePassOwned: Boolean(raw.battle_pass_owned),
      heroSkinId: (raw.hero_skin as string) ?? 'julio',
      usdcPaid: (raw.usdc_paid as number) ?? BATTLE_PASS_USD,
    },
  };
}
