import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { ApiResult } from '@/lib/api/player';
import { BATTLE_PASS_QUC_COST } from '@/lib/battlePass/config';

export type BattlePassPurchaseResult = {
  battlePassOwned: boolean;
  qucBalance: number;
  heroSkinId: string;
};

export async function purchaseBattlePass(
  playerId: string,
  qucCost = BATTLE_PASS_QUC_COST,
): Promise<ApiResult<BattlePassPurchaseResult>> {
  if (!isSupabaseConfigured) {
    return { success: false, message: 'Database not configured.' };
  }

  const { data, error } = await supabase.rpc('purchase_battle_pass', {
    p_player_id: playerId,
    p_quc_cost: qucCost,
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
      qucBalance: (raw.quc_balance as number) ?? 0,
      heroSkinId: (raw.hero_skin as string) ?? 'julio',
    },
  };
}
