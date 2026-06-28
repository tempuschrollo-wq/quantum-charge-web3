import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { useCallback, useState } from 'react';
import { fetchPlayerById, purchaseHeroSkin } from '@/lib/api';
import {
  getAllPremiumHeroes,
  getHeroSkin,
  isPremiumSkin,
  skinMatchesPlayer,
  type HeroSkin,
} from '@/lib/characters/heroSkins';
import { isMerchantWalletConfigured, isPaymentsLive } from '@/lib/solana/config';
import { isSupabaseConfigured } from '@/lib/supabase';
import { usePlayerStore } from '@/stores/playerStore';
import { computePlayerBaseStats } from '@/utils/archetype';

export function useHeroShop() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const { connection } = useConnection();
  const { publicKey, sendTransaction } = useWallet();
  const player = usePlayerStore((s) => s.player);
  const isOfflineMode = usePlayerStore((s) => s.isOfflineMode);
  const applyPlayerUpdate = usePlayerStore((s) => s.applyPlayerUpdate);
  const addOwnedPremiumSkin = usePlayerStore((s) => s.addOwnedPremiumSkin);

  const availableSkins: HeroSkin[] = getAllPremiumHeroes();

  const equippedSkinId = player?.heroSkinId ?? null;

  const purchaseAndEquip = useCallback(
    async (skinId: string) => {
      if (!player?.archetype || !player.gender) {
        return { success: false, message: 'Create a character first.' };
      }

      const skin = getHeroSkin(skinId);
      if (!skin) return { success: false, message: 'Invalid hero.' };
      if (!skinMatchesPlayer(skin, player.archetype, player.gender)) {
        return {
          success: false,
          message: `${skin.name} is ${skin.gender} ${skin.archetype} only.`,
        };
      }
      const owned = player.ownedPremiumSkins ?? [];
      if (owned.includes(skinId) && skinMatchesPlayer(skin, player.archetype, player.gender)) {
        applyPlayerUpdate({
          heroSkinId: skin.id,
          baseStats: computePlayerBaseStats(player.archetype, player.level, skin.id),
        });
        const msg = `${skin.name} equipped!`;
        setMessage(msg);
        return { success: true, message: msg };
      }

      if (equippedSkinId === skinId) {
        return { success: true, message: `${skin.name} is already equipped.` };
      }

      const isPremium = isPremiumSkin(skin);
      const usdcAmount = isPremium && isPaymentsLive() ? skin.usdcCost : 0;

      setIsProcessing(true);
      setMessage(null);

      try {
        if (isOfflineMode || !isSupabaseConfigured) {
          addOwnedPremiumSkin(skin.id);
          applyPlayerUpdate({
            heroSkinId: skin.id,
            baseStats: computePlayerBaseStats(player.archetype, player.level, skin.id),
          });
          const note = isPremium ? ` ${skin.name} equipped (demo).` : ` Switched to ${skin.name}.`;
          setMessage(note.trim());
          return { success: true, message: note.trim() };
        }

        let payment: { txSignature: string; payerWallet: string } | undefined;
        if (usdcAmount > 0) {
          if (!publicKey) return { success: false, message: 'Connect wallet for USDC payment.' };
          if (!sendTransaction) return { success: false, message: 'Wallet cannot send transactions.' };
          if (!isMerchantWalletConfigured()) {
            return { success: false, message: 'Merchant wallet not configured.' };
          }

          const { sendUsdcPayment } = await import('@/lib/solana/usdcPayment');
          try {
            const txSignature = await sendUsdcPayment({
              connection,
              payer: publicKey,
              sendTransaction,
              amountUsdc: usdcAmount,
            });
            payment = { txSignature, payerWallet: publicKey.toBase58() };
          } catch (err) {
            const msg = err instanceof Error ? err.message : 'USDC payment failed.';
            return { success: false, message: msg };
          }
        }

        const result = await purchaseHeroSkin(player.id, skin.id, {
          burnAmount: 0,
          usdcAmount,
          txSignature: payment?.txSignature,
          payerWallet: payment?.payerWallet,
        });

        if (!result.success) return { success: false, message: result.message };

        const refreshed = await fetchPlayerById(player.id);
        if (refreshed) {
          addOwnedPremiumSkin(skin.id);
          applyPlayerUpdate({
            ...refreshed,
            heroSkinId: skin.id,
            ownedPremiumSkins: [...new Set([...(refreshed.ownedPremiumSkins ?? []), skin.id])],
            baseStats: computePlayerBaseStats(player.archetype, player.level, skin.id),
          });
        } else {
          addOwnedPremiumSkin(skin.id);
          applyPlayerUpdate({
            heroSkinId: skin.id,
            qucBalance: result.data.qucBalance,
            baseStats: computePlayerBaseStats(player.archetype, player.level, skin.id),
          });
        }

        const payNote = usdcAmount > 0 ? ` ${usdcAmount} USDC paid.` : '';
        const successMsg = `${skin.name} equipped!${payNote}`;
        setMessage(successMsg);
        return { success: true, message: successMsg };
      } finally {
        setIsProcessing(false);
      }
    },
    [
      player,
      equippedSkinId,
      isOfflineMode,
      connection,
      publicKey,
      sendTransaction,
      applyPlayerUpdate,
      addOwnedPremiumSkin,
    ],
  );

  return {
    availableSkins,
    equippedSkinId,
    isProcessing,
    message,
    setMessage,
    purchaseAndEquip,
    paymentsLive: isPaymentsLive(),
    isOfflineMode,
  };
}
