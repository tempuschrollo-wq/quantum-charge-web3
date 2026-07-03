import { useCallback, useState } from 'react';
import type { CharacterCustomization } from '@/types/character';
import {
  createPlayerWithCharacter,
  fetchGlobalBurnTotal,
  fetchPersonalBurn,
  fetchPlayerById,
  fetchPlayerGears,
  purchaseHeroSkin,
  setInitialArchetype,
  updatePlayerUsername,
} from '@/lib/api';
import { getDefaultSkinId, getHeroSkin } from '@/lib/characters/heroSkins';
import { isSupabaseConfigured } from '@/lib/supabase';
import { usePlayerStore } from '@/stores/playerStore';
import { createDefaultGears } from '@/utils/gear';
import { computePlayerBaseStats } from '@/utils/archetype';

export type CreateCharacterResult = { success: boolean; message: string };

export function useCharacterCreation() {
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
  } = usePlayerStore();

  const createCharacter = useCallback(
    async (custom: CharacterCustomization, username: string): Promise<CreateCharacterResult> => {
      setIsProcessing(true);
      setError(null);

      const trimmedName = username.trim();
      const skinId = getDefaultSkinId(custom.archetype, custom.gender);
      const skin = getHeroSkin(skinId);
      if (!skin) {
        return { success: false, message: 'Invalid class/gender combination.' };
      }

      const appearance = {
        gender: custom.gender,
        hairColor: custom.hairColor,
        outfitColor: custom.outfitColor,
      };

      try {
        if (!needsNewPlayer && !needsArchetypeSelection) {
          return { success: false, message: 'Character already exists for this session.' };
        }

        if (isOfflineMode || !isSupabaseConfigured) {
          const baseStats = computePlayerBaseStats(custom.archetype, 1, skin.id);

          if (needsNewPlayer) {
            setPlayer({
              id: 'demo-player',
              walletAddress: pendingWalletAddress ?? 'demo',
              username: trimmedName,
              archetype: custom.archetype,
              level: 1,
              exp: 0,
              totalMobKills: 0,
              gold: 500,
              qucBalance: player?.qucBalance ?? 2500,
              personalBurn: player?.personalBurn ?? 0,
              healthPotion: 0,
              manaPotion: 0,
              energy: 10,
              expEnergyBuffer: 0,
              heroSkinId: skin.id,
              ownedPremiumSkins: player?.ownedPremiumSkins ?? [],
              battlePassOwned: player?.battlePassOwned ?? false,
              activeFoodBuff: player?.activeFoodBuff ?? null,
              ...appearance,
              baseStats,
              createdAt: new Date().toISOString(),
              lastLogin: new Date().toISOString(),
            });
            setGears(createDefaultGears(custom.archetype));
            setNeedsNewPlayer(false);
            return { success: true, message: `Welcome, ${trimmedName}! (Demo)` };
          }

          if (needsArchetypeSelection && player) {
            setPlayer({
              ...player,
              username: trimmedName,
              archetype: custom.archetype,
              heroSkinId: skin.id,
              ownedPremiumSkins: player?.ownedPremiumSkins ?? [],
              battlePassOwned: player?.battlePassOwned ?? false,
              activeFoodBuff: player?.activeFoodBuff ?? null,
              ...appearance,
              baseStats: computePlayerBaseStats(custom.archetype, player.level, skin.id),
            });
            setGears(createDefaultGears(custom.archetype));
            setNeedsArchetypeSelection(false);
            return { success: true, message: `${trimmedName} is ready! (Demo)` };
          }

          return { success: false, message: 'Connect wallet to create a character.' };
        }

        if (needsNewPlayer) {
          if (!pendingWalletAddress) {
            return { success: false, message: 'Wallet not connected.' };
          }

          const created = await createPlayerWithCharacter({
            walletAddress: pendingWalletAddress,
            archetype: custom.archetype,
            appearance,
          });

          if (!created.success) {
            setError(created.message);
            return { success: false, message: created.message };
          }

          const skinResult = await purchaseHeroSkin(created.data.id, skin.id, { burnAmount: 0 });
          if (!skinResult.success) {
            return { success: false, message: skinResult.message };
          }

          const nameResult = await updatePlayerUsername(created.data.id, trimmedName);
          if (!nameResult.success) {
            return { success: false, message: nameResult.message };
          }

          const [gears, personalBurn, burnTotal] = await Promise.all([
            fetchPlayerGears(created.data.id, custom.archetype),
            fetchPersonalBurn(created.data.id),
            fetchGlobalBurnTotal(),
          ]);

          const refreshed = await fetchPlayerById(created.data.id);
          setPlayer(
            refreshed
              ? { ...refreshed, username: trimmedName, personalBurn }
              : {
                  ...created.data,
                  username: trimmedName,
                  heroSkinId: skin.id,
                  totalMobKills: created.data.totalMobKills ?? 0,
                  qucBalance: skinResult.data.qucBalance,
                  personalBurn,
                  baseStats: computePlayerBaseStats(custom.archetype, 1, skin.id),
                },
          );
          setGears(gears ?? createDefaultGears(custom.archetype));
          setGlobalBurnTotal(burnTotal);
          setNeedsNewPlayer(false);

          return { success: true, message: `Welcome, ${trimmedName}!` };
        }

        if (needsArchetypeSelection && player) {
          const result = await setInitialArchetype(player.id, custom.archetype, appearance);
          if (!result.success) {
            setError(result.message);
            return result;
          }

          const skinResult = await purchaseHeroSkin(player.id, skin.id, { burnAmount: 0 });
          if (!skinResult.success) {
            return { success: false, message: skinResult.message };
          }

          await updatePlayerUsername(player.id, trimmedName);

          const [refreshed, gears, personalBurn] = await Promise.all([
            fetchPlayerById(player.id),
            fetchPlayerGears(player.id, custom.archetype),
            fetchPersonalBurn(player.id),
          ]);

          if (refreshed) {
            setPlayer({ ...refreshed, username: trimmedName, personalBurn });
          } else {
            setPlayer({
              ...player,
              username: trimmedName,
              archetype: custom.archetype,
              heroSkinId: skin.id,
              qucBalance: skinResult.data.qucBalance,
              ...appearance,
              baseStats: computePlayerBaseStats(custom.archetype, player.level, skin.id),
              personalBurn,
            });
          }

          setGears(gears ?? createDefaultGears(custom.archetype));
          setNeedsArchetypeSelection(false);
          return { success: true, message: result.message };
        }

        return { success: false, message: 'Unable to create character.' };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Character creation failed.';
        setError(msg);
        return { success: false, message: msg };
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
    ],
  );

  return {
    createCharacter,
    isProcessing,
    error,
    needsSelection: needsNewPlayer || needsArchetypeSelection,
  };
}
