import { useCallback, useState } from 'react';
import { fetchGlobalBurnTotal, fetchPlayerById } from '@/lib/api';
import { purchaseBattlePass } from '@/lib/api/battlePass';
import {
  BATTLE_PASS_ENERGY_BONUS,
  BATTLE_PASS_QUC_COST,
  BATTLE_PASS_USD,
} from '@/lib/battlePass/config';
import { getBattlePassHero } from '@/lib/characters/heroSkins';
import { isSupabaseConfigured } from '@/lib/supabase';
import { usePlayerStore } from '@/stores/playerStore';
import { BASE_MAX_ENERGY } from '@/types/energy';
import { formatQuc } from '@/utils/gear';

export function useBattlePass() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const player = usePlayerStore((s) => s.player);
  const isOfflineMode = usePlayerStore((s) => s.isOfflineMode);
  const applyBattlePass = usePlayerStore((s) => s.applyBattlePass);
  const setGlobalBurnTotal = usePlayerStore((s) => s.setGlobalBurnTotal);

  const hero = getBattlePassHero();
  const owned = Boolean(player?.battlePassOwned);
  const canAfford = Boolean(player && player.qucBalance >= BATTLE_PASS_QUC_COST);

  const purchase = useCallback(async () => {
    if (!player) {
      return { success: false, message: 'Connect wallet first.' };
    }
    if (owned) {
      return { success: true, message: 'Battle pass already owned.' };
    }
    if (!canAfford) {
      const need = formatQuc(BATTLE_PASS_QUC_COST - player.qucBalance);
      return {
        success: false,
        message: `Need ${need} more $QUC (${formatQuc(BATTLE_PASS_QUC_COST)} total).`,
      };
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

      const result = await purchaseBattlePass(player.id);
      if (!result.success) {
        setMessage(result.message);
        return result;
      }

      applyBattlePass(result.data.qucBalance);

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

      const burnTotal = await fetchGlobalBurnTotal();
      setGlobalBurnTotal(burnTotal);

      const msg = `Battle pass unlocked! ${formatQuc(BATTLE_PASS_QUC_COST)} $QUC sent to treasury.`;
      setMessage(msg);
      return { success: true, message: msg };
    } finally {
      setIsProcessing(false);
    }
  }, [player, owned, canAfford, isOfflineMode, applyBattlePass, setGlobalBurnTotal]);

  return {
    hero,
    owned,
    canAfford,
    isProcessing,
    message,
    purchase,
    usdPrice: BATTLE_PASS_USD,
    qucCost: BATTLE_PASS_QUC_COST,
    energyBonus: BATTLE_PASS_ENERGY_BONUS,
    maxEnergy: BASE_MAX_ENERGY + BATTLE_PASS_ENERGY_BONUS,
  };
}
