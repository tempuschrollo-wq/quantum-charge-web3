import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { useCallback, useState } from 'react';
import { fetchPlayerById } from '@/lib/api';
import { purchaseBattlePass } from '@/lib/api/battlePass';
import {
  BATTLE_PASS_ENERGY_BONUS,
  BATTLE_PASS_USD,
} from '@/lib/battlePass/config';
import { BATTLE_PASS_HERO_ID } from '@/lib/battlePass/config';
import { getBattlePassHero } from '@/lib/characters/heroSkins';
import { isMerchantWalletConfigured, isPaymentsLive } from '@/lib/solana/config';
import { formatSolanaRpcError } from '@/lib/solana/rpcErrors';
import { enrollInLeaderboard } from '@/lib/api/leaderboard';
import { isSupabaseConfigured } from '@/lib/supabase';
import { usePlayerStore } from '@/stores/playerStore';
import { BASE_MAX_ENERGY } from '@/types/energy';

export function useBattlePass() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const { connection } = useConnection();
  const { publicKey, sendTransaction } = useWallet();
  const player = usePlayerStore((s) => s.player);
  const isOfflineMode = usePlayerStore((s) => s.isOfflineMode);
  const applyBattlePass = usePlayerStore((s) => s.applyBattlePass);

  const hero = getBattlePassHero();
  const owned =
    Boolean(player?.battlePassOwned) ||
    (player?.ownedPremiumSkins ?? []).includes(BATTLE_PASS_HERO_ID);
  const paymentsLive = isPaymentsLive();
  const walletReady = Boolean(publicKey && sendTransaction);
  const canPurchase = owned || isOfflineMode || !isSupabaseConfigured || (paymentsLive && walletReady);

  const purchase = useCallback(async () => {
    if (!player) {
      return { success: false, message: 'Connect wallet first.' };
    }
    if (owned) {
      return { success: true, message: 'Battle pass already owned.' };
    }

    setIsProcessing(true);
    setMessage(null);

    try {
      if (isOfflineMode || !isSupabaseConfigured) {
        applyBattlePass();
        const msg = `Battle pass unlocked! Energy cap ${BASE_MAX_ENERGY}→${BASE_MAX_ENERGY + BATTLE_PASS_ENERGY_BONUS}, Julio fighter added.`;
        setMessage(msg);
        return { success: true, message: msg };
      }

      if (!publicKey || !sendTransaction) {
        return { success: false, message: 'Connect Phantom wallet for USDC payment.' };
      }
      if (!isMerchantWalletConfigured()) {
        return { success: false, message: 'Shop wallet not configured.' };
      }

      const wallet = publicKey.toBase58();
      if (wallet.toLowerCase() !== player.walletAddress.toLowerCase()) {
        return {
          success: false,
          message: 'Connected wallet must match your game account.',
        };
      }

      const { sendUsdcPayment } = await import('@/lib/solana/usdcPayment');
      const txSignature = await sendUsdcPayment({
        connection,
        payer: publicKey,
        sendTransaction,
        amountUsdc: BATTLE_PASS_USD,
      });

      const result = await purchaseBattlePass(player.id, {
        usdcAmount: BATTLE_PASS_USD,
        txSignature,
        payerWallet: wallet,
      });

      if (!result.success) {
        setMessage(result.message);
        return result;
      }

      applyBattlePass();

      const refreshed = await fetchPlayerById(player.id);
      if (refreshed) {
        usePlayerStore.getState().setPlayer({
          ...refreshed,
          battlePassOwned: true,
          ownedPremiumSkins: [
            ...new Set([...(refreshed.ownedPremiumSkins ?? []), result.data.heroSkinId]),
          ],
        });
      }

      await enrollInLeaderboard(player.id).catch(() => undefined);

      const msg = `Battle pass unlocked! ${BATTLE_PASS_USD} USDC paid to shop wallet.`;
      setMessage(msg);
      return { success: true, message: msg };
    } catch (err) {
      const msg = formatSolanaRpcError(err);
      setMessage(msg);
      return { success: false, message: msg };
    } finally {
      setIsProcessing(false);
    }
  }, [
    player,
    owned,
    isOfflineMode,
    connection,
    publicKey,
    sendTransaction,
    applyBattlePass,
  ]);

  return {
    hero,
    owned,
    canPurchase,
    isProcessing,
    message,
    purchase,
    usdPrice: BATTLE_PASS_USD,
    energyBonus: BATTLE_PASS_ENERGY_BONUS,
    maxEnergy: BASE_MAX_ENERGY + BATTLE_PASS_ENERGY_BONUS,
    paymentsLive,
    walletReady,
    isOfflineMode,
    supabaseConfigured: isSupabaseConfigured,
  };
}
