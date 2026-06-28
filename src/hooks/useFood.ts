import { useCallback, useState } from 'react';
import { FOOD_CATALOG, getFoodById } from '@/data/foods';
import { usePlayerStore } from '@/stores/playerStore';

export function useFood() {
  const player = usePlayerStore((s) => s.player);
  const applyFoodPurchase = usePlayerStore((s) => s.applyFoodPurchase);
  const [isBuying, setIsBuying] = useState(false);

  const buyFood = useCallback(
    async (foodId: string): Promise<{ success: boolean; message: string }> => {
      if (!player) return { success: false, message: 'Connect wallet first.' };

      const food = getFoodById(foodId);
      if (!food) return { success: false, message: 'Unknown food.' };
      if (player.gold < food.price) {
        return { success: false, message: `Need ${food.price} Gold.` };
      }

      setIsBuying(true);
      try {
        applyFoodPurchase(player.gold - food.price, food.id, food.durationRuns);
        return {
          success: true,
          message: `${food.name} ready — buff active for ${food.durationRuns} run(s).`,
        };
      } finally {
        setIsBuying(false);
      }
    },
    [player, applyFoodPurchase],
  );

  return {
    foods: FOOD_CATALOG,
    gold: player?.gold ?? 0,
    activeFoodBuff: player?.activeFoodBuff ?? null,
    isBuying,
    buyFood,
  };
}
