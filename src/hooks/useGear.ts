import { useCallback } from 'react';
import type { GearSlot } from '@/types';
import { upgradeGearInDb, fetchGlobalBurnTotal } from '@/lib/api';
import { useQucPrice } from '@/hooks/useQucPrice';
import { isSupabaseConfigured } from '@/lib/supabase';
import { usePlayerStore } from '@/stores/playerStore';
import { getMaxGearLevel, getUpgradeCost } from '@/utils/upgrade';

export function useGear() {
  const { gears, player, isOfflineMode, applyGearUpgrade, setGlobalBurnTotal } = usePlayerStore();
  const { qucUsdPrice } = useQucPrice();

  const getCost = useCallback(
    (level: number) => getUpgradeCost(level, qucUsdPrice),
    [qucUsdPrice],
  );

  const canUpgrade = useCallback(
    (slot: GearSlot): boolean => {
      if (!player) return false;
      const gear = gears[slot];
      if (gear.level >= getMaxGearLevel()) return false;
      const cost = getCost(gear.level);
      if (!cost) return false;
      return player.qucBalance >= cost.qucAmount;
    },
    [gears, player, getCost],
  );

  const upgradeGear = useCallback(
    async (slot: GearSlot): Promise<{ success: boolean; message: string }> => {
      if (!player) {
        return { success: false, message: 'Connect wallet first.' };
      }

      const gear = gears[slot];
      if (gear.level >= getMaxGearLevel()) {
        return { success: false, message: 'Gear is already at max level.' };
      }

      const cost = getCost(gear.level);
      if (!cost) {
        return { success: false, message: 'Cannot calculate upgrade cost.' };
      }

      if (player.qucBalance < cost.qucAmount) {
        return {
          success: false,
          message: `Need ${cost.qucAmount} $QUC. Earn more from Dungeons.`,
        };
      }

      if (isOfflineMode || !isSupabaseConfigured) {
        const newBalance = player.qucBalance - cost.qucAmount;
        applyGearUpgrade(slot, cost.toLevel, cost.qucAmount, newBalance);
        return {
          success: true,
          message: `${slot} upgraded to Lv.${cost.toLevel}! ${cost.qucAmount} $QUC burned.`,
        };
      }

      const result = await upgradeGearInDb(player.id, slot, cost.qucAmount, cost.toLevel);

      if (result.success) {
        applyGearUpgrade(
          slot,
          result.newLevel ?? cost.toLevel,
          cost.qucAmount,
          result.qucBalance ?? player.qucBalance - cost.qucAmount,
        );
        setGlobalBurnTotal(await fetchGlobalBurnTotal());
      }

      return result;
    },
    [gears, player, isOfflineMode, applyGearUpgrade, setGlobalBurnTotal, getCost],
  );

  return {
    gears,
    player,
    canUpgrade,
    upgradeGear,
    getUpgradeCost: getCost,
    qucUsdPrice,
  };
}
