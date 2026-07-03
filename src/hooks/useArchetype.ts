import { useCallback, useState } from 'react';
import type { ActiveArchetypeId } from '@/types/archetype';
import {
  changeArchetypeInDb,
  createPlayerWithArchetype,
  fetchGlobalBurnTotal,
  fetchPersonalBurn,
  fetchPlayerGears,
  setInitialArchetype,
} from '@/lib/api';
import { hasPremiumUnlock } from '@/lib/characters/heroSkins';
import { isSupabaseConfigured } from '@/lib/supabase';
import { usePlayerStore } from '@/stores/playerStore';
import { getDefaultSkinId } from '@/lib/characters/heroSkins';
import { computePlayerBaseStats, getArchetypeChangeCost } from '@/utils/archetype';
import { createDefaultGears } from '@/utils/gear';
import { useQucPrice } from '@/hooks/useQucPrice';

export function useArchetype() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    player,
    needsNewPlayer,
    needsArchetypeSelection,
    pendingWalletAddress,
    isOfflineMode,
    setPlayer,
    setGears,
    setGlobalBurnTotal,
    setNeedsNewPlayer,
    setNeedsArchetypeSelection,
    applyArchetypeChange,
    applyPlayerUpdate,
  } = usePlayerStore();

  const { qucUsdPrice } = useQucPrice();
  const changeCost = getArchetypeChangeCost(qucUsdPrice);
  const premiumUnlocked =
    hasPremiumUnlock(player?.ownedPremiumSkins) || Boolean(player?.battlePassOwned);

  const selectArchetype = useCallback(
    async (archetype: ActiveArchetypeId): Promise<{ success: boolean; message: string }> => {
      setIsProcessing(true);
      setError(null);

      try {
        if (isOfflineMode || !isSupabaseConfigured) {
          if (needsNewPlayer) {
            const demoPlayer = {
              id: 'demo-player',
              walletAddress: pendingWalletAddress ?? 'demo',
              username: null,
              archetype,
              level: 1,
              exp: 0,
              totalMobKills: 0,
              gold: 500,
              qucBalance: 2500,
              personalBurn: 0,
              healthPotion: 0,
              manaPotion: 0,
              energy: 10,
              expEnergyBuffer: 0,
              gender: null,
              hairColor: null,
              outfitColor: null,
              heroSkinId: getDefaultSkinId(archetype, 'male'),
              ownedPremiumSkins: [] as string[],
              battlePassOwned: false,
              activeFoodBuff: null,
              baseStats: computePlayerBaseStats(archetype, 1, getDefaultSkinId(archetype, 'male')),
              createdAt: new Date().toISOString(),
              lastLogin: new Date().toISOString(),
            };
            setPlayer(demoPlayer);
            setGears(createDefaultGears(archetype));
            setNeedsNewPlayer(false);
            return { success: true, message: `${archetype} selected! (Demo Mode)` };
          }
          applyPlayerUpdate({ archetype, baseStats: computePlayerBaseStats(archetype, player?.level ?? 1) });
          setGears(createDefaultGears(archetype));
          setNeedsArchetypeSelection(false);
          return { success: true, message: `${archetype} selected! (Demo Mode)` };
        }

        if (needsNewPlayer && pendingWalletAddress) {
          const created = await createPlayerWithArchetype(pendingWalletAddress, archetype);
          if (!created) {
            return { success: false, message: 'Failed to create player.' };
          }

          const [gears, personalBurn, burnTotal] = await Promise.all([
            fetchPlayerGears(created.id, archetype),
            fetchPersonalBurn(created.id),
            fetchGlobalBurnTotal(),
          ]);

          setPlayer({
            ...created,
            personalBurn,
            ownedPremiumSkins: created.ownedPremiumSkins ?? [],
            activeFoodBuff: created.activeFoodBuff ?? null,
          });
          setGears(gears ?? createDefaultGears(archetype));
          setGlobalBurnTotal(burnTotal);
          setNeedsNewPlayer(false);
          return { success: true, message: `Welcome, ${archetype}! Your adventure begins.` };
        }

        if (needsArchetypeSelection && player) {
          const result = await setInitialArchetype(player.id, archetype);
          if (!result.success) return result;

          const gears = await fetchPlayerGears(player.id, archetype);
          applyPlayerUpdate({
            archetype,
            baseStats: computePlayerBaseStats(archetype, player.level),
          });
          setGears(gears ?? createDefaultGears(archetype));
          setNeedsArchetypeSelection(false);
          return { success: true, message: result.message };
        }

        return { success: false, message: 'No archetype selection needed.' };
      } finally {
        setIsProcessing(false);
      }
    },
    [
      isOfflineMode,
      needsNewPlayer,
      needsArchetypeSelection,
      pendingWalletAddress,
      player,
      setPlayer,
      setGears,
      setGlobalBurnTotal,
      setNeedsNewPlayer,
      setNeedsArchetypeSelection,
      applyPlayerUpdate,
    ],
  );

  const changeArchetype = useCallback(
    async (newArchetype: ActiveArchetypeId): Promise<{ success: boolean; message: string }> => {
      if (!player) return { success: false, message: 'Connect wallet first.' };
      if (player.archetype === newArchetype) {
        return { success: false, message: 'Already this archetype.' };
      }

      const burnAmount = premiumUnlocked ? 0 : changeCost.qucAmount;

      setIsProcessing(true);
      setError(null);

      try {
        if (isOfflineMode || !isSupabaseConfigured) {
          if (!premiumUnlocked && player.qucBalance < burnAmount) {
            return { success: false, message: `Need ${burnAmount} $QUC.` };
          }
          applyArchetypeChange(newArchetype, burnAmount);
          const note = premiumUnlocked
            ? `Changed to ${newArchetype}! (Premium — free swap)`
            : `Changed to ${newArchetype}! ${burnAmount} $QUC burned. (Demo)`;
          return { success: true, message: note };
        }

        const result = await changeArchetypeInDb(player.id, newArchetype, burnAmount);
        if (!result.success) {
          setError(result.message);
          return result;
        }

        applyArchetypeChange(newArchetype, burnAmount);
        if (result.qucBalance !== undefined) {
          applyPlayerUpdate({ qucBalance: result.qucBalance });
        }

        const burnTotal = await fetchGlobalBurnTotal();
        setGlobalBurnTotal(burnTotal);

        return result;
      } finally {
        setIsProcessing(false);
      }
    },
    [
      player,
      isOfflineMode,
      premiumUnlocked,
      changeCost.qucAmount,
      applyArchetypeChange,
      applyPlayerUpdate,
      setGlobalBurnTotal,
    ],
  );

  const canChangeArchetype = player
    ? player.archetype !== null &&
      (premiumUnlocked || player.qucBalance >= changeCost.qucAmount)
    : false;

  return {
    player,
    selectArchetype,
    changeArchetype,
    canChangeArchetype,
    changeCost,
    premiumUnlocked,
    isProcessing,
    error,
    needsSelection: needsNewPlayer || needsArchetypeSelection,
  };
}
