import { useCallback, useEffect } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import {
  fetchGlobalBurnTotal,
  fetchPersonalBurn,
  fetchPlayerByWallet,
  fetchPlayerGears,
  playerNeedsArchetype,
} from '@/lib/api';
import { resolvePromoPlayerState } from '@/lib/promo/resolvePromo';
import { isSupabaseConfigured } from '@/lib/supabase';
import { usePlayerStore } from '@/stores/playerStore';
import { createDefaultGears } from '@/utils/gear';

/**
 * Central hook for player data lifecycle:
 * wallet connect → fetch player → load gears + burn stats
 */
export function usePlayerData() {
  const { publicKey, connected } = useWallet();
  const player = usePlayerStore((s) => s.player);
  const gears = usePlayerStore((s) => s.gears);
  const globalBurnTotal = usePlayerStore((s) => s.globalBurnTotal);
  const isLoading = usePlayerStore((s) => s.isLoading);
  const isOfflineMode = usePlayerStore((s) => s.isOfflineMode);
  const needsNewPlayer = usePlayerStore((s) => s.needsNewPlayer);
  const needsArchetypeSelection = usePlayerStore((s) => s.needsArchetypeSelection);
  const pendingWalletAddress = usePlayerStore((s) => s.pendingWalletAddress);

  const loadPlayerData = useCallback(async () => {
    const {
      setPlayer,
      setGears,
      setGlobalBurnTotal,
      setLoading,
      setOfflineMode,
      setNeedsNewPlayer,
      setNeedsArchetypeSelection,
    } = usePlayerStore.getState();

    if (!connected || !publicKey) {
      setPlayer(null);
      setGears(createDefaultGears());
      setOfflineMode(false);
      setNeedsNewPlayer(false);
      setNeedsArchetypeSelection(false);
      return;
    }

    const walletAddress = publicKey.toBase58();
    setLoading(true);

    try {
      if (!isSupabaseConfigured) {
        const existing = usePlayerStore.getState().player;
        if (existing) {
          setPlayer(existing);
          setOfflineMode(true);
          setNeedsNewPlayer(false);
          setNeedsArchetypeSelection(existing.archetype === null);
          setGlobalBurnTotal(usePlayerStore.getState().globalBurnTotal || 12_450);
          if (existing.archetype && !usePlayerStore.getState().gears.weapon) {
            setGears(createDefaultGears(existing.archetype));
          }
          return;
        }
        setPlayer(null);
        setGears(createDefaultGears());
        setGlobalBurnTotal(12_450);
        setNeedsNewPlayer(true, walletAddress);
        setNeedsArchetypeSelection(false);
        setOfflineMode(true);
        return;
      }

      const [playerData, burnTotal] = await Promise.all([
        fetchPlayerByWallet(walletAddress),
        fetchGlobalBurnTotal(),
      ]);

      if (!playerData) {
        setPlayer(null);
        setGears(createDefaultGears());
        setGlobalBurnTotal(burnTotal);
        setNeedsNewPlayer(true, walletAddress);
        setNeedsArchetypeSelection(false);
        setOfflineMode(false);
        return;
      }

      const personalBurn = await fetchPersonalBurn(playerData.id);
      let fullPlayer = { ...playerData, personalBurn };

      if (playerNeedsArchetype(fullPlayer)) {
        const promo = await resolvePromoPlayerState(
          walletAddress,
          fullPlayer,
          createDefaultGears(),
          personalBurn,
        );
        setPlayer(promo.player);
        setGears(promo.gears);
        setGlobalBurnTotal(burnTotal);
        setNeedsArchetypeSelection(true);
        setNeedsNewPlayer(false);
        return;
      }

      const playerGears = await fetchPlayerGears(fullPlayer.id, fullPlayer.archetype);
      const promo = await resolvePromoPlayerState(
        walletAddress,
        fullPlayer,
        playerGears ?? createDefaultGears(fullPlayer.archetype),
        personalBurn,
      );
      fullPlayer = promo.player;

      setPlayer(fullPlayer);
      setGears(promo.gears);
      setGlobalBurnTotal(burnTotal);
      setNeedsNewPlayer(false);
      setNeedsArchetypeSelection(false);
      setOfflineMode(false);
    } finally {
      setLoading(false);
    }
  }, [connected, publicKey]);

  useEffect(() => {
    loadPlayerData();
  }, [loadPlayerData]);

  useEffect(() => {
    const { player, setPlayer } = usePlayerStore.getState();
    if (player) setPlayer(player);
  }, []);

  return {
    player,
    gears,
    globalBurnTotal,
    isLoading,
    isOfflineMode,
    needsNewPlayer,
    needsArchetypeSelection,
    pendingWalletAddress,
    walletAddress: publicKey?.toBase58() ?? null,
    connected,
    reload: loadPlayerData,
  };
}
