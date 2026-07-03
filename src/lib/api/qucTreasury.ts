import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { ApiResult } from '@/lib/api/player';

export async function confirmQucDeposit(
  playerId: string,
  walletAddress: string,
  txSignature: string,
  qucAmount: number,
): Promise<ApiResult<{ newQucBalance: number; qucAmount: number }>> {
  if (!isSupabaseConfigured) {
    return { success: false, message: 'Database not configured.' };
  }

  const { data, error } = await supabase.rpc('confirm_quc_deposit', {
    p_player_id: playerId,
    p_wallet_address: walletAddress,
    p_tx_signature: txSignature,
    p_quc_amount: qucAmount,
  });

  if (error) {
    return { success: false, message: error.message };
  }

  const raw = data as Record<string, unknown>;
  if (!raw?.success) {
    return { success: false, message: (raw?.error as string) ?? 'Deposit failed.' };
  }

  return {
    success: true,
    data: {
      qucAmount: (raw.quc_amount as number) ?? qucAmount,
      newQucBalance: (raw.new_quc_balance as number) ?? 0,
    },
  };
}

export async function requestQucWithdraw(
  playerId: string,
  qucAmount: number,
  qucUsdPrice: number,
): Promise<ApiResult<{ newQucBalance: number; message: string }>> {
  if (!isSupabaseConfigured) {
    return { success: false, message: 'Database not configured.' };
  }

  const { data, error } = await supabase.rpc('request_quc_withdraw', {
    p_player_id: playerId,
    p_quc_amount: qucAmount,
    p_quc_usd_price: qucUsdPrice,
  });

  if (error) {
    return { success: false, message: error.message };
  }

  const raw = data as Record<string, unknown>;
  if (!raw?.success) {
    return { success: false, message: (raw?.error as string) ?? 'Withdraw failed.' };
  }

  return {
    success: true,
    data: {
      newQucBalance: (raw.new_quc_balance as number) ?? 0,
      message: (raw.message as string) ?? 'Withdrawal queued.',
    },
  };
}
