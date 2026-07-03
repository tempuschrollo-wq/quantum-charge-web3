import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { useCallback, useState } from 'react';
import { fetchPlayerById, purchaseHeroSkin, equipHeroSkin } from '@/lib/api';
import { changeArchetypeInDb } from '@/lib/api/burn';
import {
  getAllPremiumHeroes,
  getHeroSkin,
  hasPremiumUnlock,
  isPremiumSkin,
  type HeroSkin,
} from '@/lib/characters/heroSkins';
import { isMerchantWalletConfigured, isPaymentsLive } from '@/lib/solana/config';
import { formatSolanaRpcError } from '@/lib/solana/rpcErrors';
import { isSupabaseConfigured } from '@/lib/supabase';
import { usePlayerStore } from '@/stores/playerStore';
import { computePlayerBaseStats } from '@/utils/archetype';

function buildEquipUpdate(
  player: NonNullable<ReturnType<typeof usePlayerStore.getState>['player']>,
  skin: HeroSkin,
) {
  const archetype = skin.archetype;
  const gender = skin.gender;
  return {
    archetype,
    gender,
    heroSkinId: skin.id,
    baseStats: computePlayerBaseStats(archetype, player.level, skin.id),
  };
}

export function useHeroShop() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const { connection } = useConnection();
  const { publicKey, sendTransaction } = useWallet();
  const player = usePlayerStore((s) => s.player);
  const isOfflineMode = usePlayerStore((s) => s.isOfflineMode);
  const applyPlayerUpdate = usePlayerStore((s) => s.applyPlayerUpdate);
  const addOwnedPremiumSkin = usePlayerStore((s) => s.addOwnedPremiumSkin);
  const applyArchetypeChange = usePlayerStore((s) => s.applyArchetypeChange);

  const availableSkins: HeroSkin[] = getAllPremiumHeroes();

  const equippedSkinId = player?.heroSkinId ?? null;

  const purchaseAndEquip = useCallback(
    async (skinId: string) => {
      if (!player?.archetype || !player.gender) {
        return { success: false, message: 'Create a character first.' };
      }

      const skin = getHeroSkin(skinId);
      if (!skin) return { success: false, message: 'Invalid hero.' };

      const owned = player.ownedPremiumSkins ?? [];
      const premiumUnlocked = hasPremiumUnlock(owned) || player.battlePassOwned;

      if (owned.includes(skinId) || (skinId === 'julio' && player.battlePassOwned)) {
        setIsProcessing(true);
        setMessage(null);
        try {
          if (skin.archetype !== player.archetype) {
            if (!premiumUnlocked) {
              return { success: false, message: 'Need a premium hero to swap class for free.' };
            }
            if (!isOfflineMode && isSupabaseConfigured) {
              const archResult = await changeArchetypeInDb(player.id, skin.archetype, 0);
              if (!archResult.success) return archResult;
              applyArchetypeChange(skin.archetype, 0);
            } else {
              applyArchetypeChange(skin.archetype, 0);
            }
          }

          if (!isOfflineMode && isSupabaseConfigured) {
            const equipResult = await equipHeroSkin(player.id, skin.id);
            if (!equipResult.success) return equipResult;
          }

          const current = usePlayerStore.getState().player ?? player;
          applyPlayerUpdate(buildEquipUpdate(current, skin));
          const msg = `${skin.name} equipped!`;
          setMessage(msg);
          return { success: true, message: msg };
        } finally {
          setIsProcessing(false);
        }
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
          applyPlayerUpdate(buildEquipUpdate(player, skin));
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

        const refreshed = await fetchPlayerById(player.id);
        if (refreshed) {
          addOwnedPremiumSkin(skin.id);
          applyPlayerUpdate({
            ...refreshed,
            ...buildEquipUpdate({ ...player, ...refreshed }, skin),
            ownedPremiumSkins: [...new Set([...(refreshed.ownedPremiumSkins ?? []), skin.id])],
          });
        } else {
          addOwnedPremiumSkin(skin.id);
          applyPlayerUpdate({
            ...buildEquipUpdate(player, skin),
            qucBalance: result.data.qucBalance,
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
      applyArchetypeChange,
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
