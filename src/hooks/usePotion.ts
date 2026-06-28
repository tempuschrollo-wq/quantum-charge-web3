import { useCallback, useState } from 'react';
import { buyPotionPackInDb } from '@/lib/api/potion';
import { isSupabaseConfigured } from '@/lib/supabase';
import type { BuyPotionResult, PotionType } from '@/types/potion';
import { usePlayerStore } from '@/stores/playerStore';
import { HEALTH_PACK_PRICE, MANA_PACK_PRICE, POTION_PACK_SIZE } from '@/utils/dungeon';

export function usePotion(onPurchased?: () => void) {  const player = usePlayerStore((s) => s.player);
  const isOfflineMode = usePlayerStore((s) => s.isOfflineMode);
  const applyPotionPurchase = usePlayerStore((s) => s.applyPotionPurchase);
  const [isBuying, setIsBuying] = useState(false);

  const buyPotionPack = useCallback(
    async (potionType: PotionType): Promise<BuyPotionResult> => {
      if (!player) return { success: false, message: 'Connect wallet first.' };

      const price = potionType === 'health' ? HEALTH_PACK_PRICE : MANA_PACK_PRICE;

      if (player.gold < price) {
        return { success: false, message: `Need ${price} Gold.` };
      }

      setIsBuying(true);
      try {
        if (isOfflineMode || !isSupabaseConfigured) {
          const healthPotion =
            potionType === 'health'
              ? player.healthPotion + POTION_PACK_SIZE
              : player.healthPotion;
          const manaPotion =
            potionType === 'mana'
              ? player.manaPotion + POTION_PACK_SIZE
              : player.manaPotion;
          const newGold = player.gold - price;

          applyPotionPurchase(newGold, healthPotion, manaPotion);
          onPurchased?.();
          return {            success: true,
            message: `+${POTION_PACK_SIZE} ${potionType} potions (Demo)`,
            potionType,
            packSize: POTION_PACK_SIZE,
            goldSpent: price,
            newGold,
            healthPotion,
            manaPotion,
          };
        }

        const result = await buyPotionPackInDb(player.id, potionType);
        if (result.success && result.newGold !== undefined) {
          applyPotionPurchase(
            result.newGold,
            result.healthPotion ?? player.healthPotion,
            result.manaPotion ?? player.manaPotion,
          );
          onPurchased?.();
        }
        return result;
      } finally {
        setIsBuying(false);
      }
    },
    [player, isOfflineMode, applyPotionPurchase, onPurchased],
  );
  return {
    healthPotion: player?.healthPotion ?? 0,
    manaPotion: player?.manaPotion ?? 0,
    gold: player?.gold ?? 0,
    healthPackPrice: HEALTH_PACK_PRICE,
    manaPackPrice: MANA_PACK_PRICE,
    packSize: POTION_PACK_SIZE,
    isBuying,
    buyPotionPack,
  };
}
