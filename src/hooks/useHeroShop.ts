import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { useCallback, useState } from 'react';
import { fetchPlayerById, purchaseHeroSkin, equipOwnedHero } from '@/lib/api';
import {
  getAllPremiumHeroes,
  getHeroSkin,
  isPremiumSkin,
  type HeroSkin,
} from '@/lib/characters/heroSkins';
import { isMerchantWalletConfigured, isPaymentsLive } from '@/lib/solana/config';
import { formatSolanaRpcError } from '@/lib/solana/rpcErrors';
import { isSupabaseConfigured } from '@/lib/supabase';
import { usePlayerStore } from '@/stores/playerStore';

export function useHeroShop() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const { connection } = useConnection();
  const { publicKey, sendTransaction } = useWallet();
  const player = usePlayerStore((s) => s.player);
  const isOfflineMode = usePlayerStore((s) => s.isOfflineMode);
  const applyPlayerUpdate = usePlayerStore((s) => s.applyPlayerUpdate);
  const addOwnedPremiumSkin = usePlayerStore((s) => s.addOwnedPremiumSkin);
  const applyHeroEquip = usePlayerStore((s) => s.applyHeroEquip);

  const availableSkins: HeroSkin[] = getAllPremiumHeroes();

  const equippedSkinId = player?.heroSkinId ?? null;

  const equipOwned = useCallback(
    async (skin: HeroSkin) => {
      if (!player) return { success: false, message: 'Connect wallet first.' };

      setIsProcessing(true);
      setMessage(null);
      try {
        if (!isOfflineMode && isSupabaseConfigured) {
          const result = await equipOwnedHero(player.id, skin);
          if (!result.success) return result;
        }

        applyHeroEquip(skin);
        const msg = `${skin.name} equipped!`;
        setMessage(msg);
        return { success: true, message: msg };
      } finally {
        setIsProcessing(false);
      }
    },
    [player, isOfflineMode, applyHeroEquip],
  );

  const purchaseAndEquip = useCallback(
    async (skinId: string) => {
      if (!player?.archetype || !player.gender) {
        return { success: false, message: 'Create a character first.' };
      }

      const skin = getHeroSkin(skinId);
      if (!skin) return { success: false, message: 'Invalid hero.' };

      const owned = player.ownedPremiumSkins ?? [];
      const battlePassOwned = skinId === 'julio' && player.battlePassOwned;

      if (owned.includes(skinId) || battlePassOwned) {
        return equipOwned(skin);
      }

      if (equippedSkinId === skinId) {
        return { success: true, message: `${skin.name} is already equipped.` };
      }

      const isPremium = isPremiumSkin(skin);
      if (isPremium && !isPaymentsLive()) {
        return {
          success: false,
          message:
            'Pembayaran USDC belum aktif (VITE_MERCHANT_WALLET_ADDRESS). Rebuild site dengan .env yang benar.',
        };
      }
      const usdcAmount = isPremium ? skin.usdcCost : 0;

      setIsProcessing(true);
      setMessage(null);

      try {
        if (isOfflineMode || !isSupabaseConfigured) {
          addOwnedPremiumSkin(skin.id);
          applyHeroEquip(skin);
          const note = isPremium ? `${skin.name} unlocked (demo).` : `Switched to ${skin.name}.`;
          setMessage(note);
          return { success: true, message: note };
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
            const msg = formatSolanaRpcError(err);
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

        addOwnedPremiumSkin(skin.id);

        const equipResult = await equipOwnedHero(player.id, skin);
        if (!equipResult.success) {
          setMessage(equipResult.message);
          return equipResult;
        }

        applyHeroEquip(skin);

        const refreshed = await fetchPlayerById(player.id);
        if (refreshed) {
          applyPlayerUpdate({
            ...refreshed,
            ownedPremiumSkins: [...new Set([...(refreshed.ownedPremiumSkins ?? []), skin.id])],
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
      applyHeroEquip,
      equipOwned,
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
