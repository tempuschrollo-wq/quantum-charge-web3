import { create } from 'zustand';
import type { ActiveArchetypeId } from '@/types/archetype';
import type { Player, PlayerGears } from '@/types';
import { buildGearsFromDb, createDefaultGears, createGearItem } from '@/utils/gear';
import { computePlayerBaseStats } from '@/utils/archetype';
import { resolveSkinForArchetype } from '@/lib/characters/heroSkins';

interface PlayerState {
  player: Player | null;
  gears: PlayerGears;
  globalBurnTotal: number;
  isLoading: boolean;
  isOfflineMode: boolean;
  needsNewPlayer: boolean;
  needsArchetypeSelection: boolean;
  pendingWalletAddress: string | null;
  demoCooldownUntil: number;

  setPlayer: (player: Player | null) => void;
  setGears: (gears: PlayerGears) => void;
  setGlobalBurnTotal: (total: number) => void;
  setLoading: (loading: boolean) => void;
  setOfflineMode: (offline: boolean) => void;
  setNeedsNewPlayer: (needs: boolean, wallet?: string | null) => void;
  setNeedsArchetypeSelection: (needs: boolean) => void;
  setDemoCooldownUntil: (until: number) => void;

  applyPlayerUpdate: (partial: Partial<Player>) => void;
  applyGearSlotUpdate: (slot: keyof PlayerGears, level: number) => void;
  applyArchetypeChange: (archetype: ActiveArchetypeId, burnAmount: number) => void;
  applyGearUpgrade: (slot: keyof PlayerGears, newLevel: number, burnAmount: number, qucBalance: number) => void;
  applyDungeonClear: (payload: {
    gold: number;
    qucBalance: number;
    exp: number;
    healthPotion?: number;
    manaPotion?: number;
    energy?: number;
    expEnergyBuffer?: number;
  }) => void;
  applyPotionPurchase: (gold: number, healthPotion: number, manaPotion: number) => void;
  applyFoodPurchase: (gold: number, foodId: string, durationRuns: number) => void;
  consumeFoodBuffRun: () => void;
  addOwnedPremiumSkin: (skinId: string) => void;
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  player: null,
  gears: createDefaultGears(),
  globalBurnTotal: 0,
  isLoading: false,
  isOfflineMode: false,
  needsNewPlayer: false,
  needsArchetypeSelection: false,
  pendingWalletAddress: null,
  demoCooldownUntil: 0,

  setPlayer: (player) => set({ player }),
  setGears: (gears) => set({ gears }),
  setGlobalBurnTotal: (total) => set({ globalBurnTotal: total }),
  setLoading: (isLoading) => set({ isLoading }),
  setOfflineMode: (isOfflineMode) => set({ isOfflineMode }),
  setNeedsNewPlayer: (needs, wallet = null) =>
    set({ needsNewPlayer: needs, pendingWalletAddress: needs ? wallet : null }),
  setNeedsArchetypeSelection: (needs) => set({ needsArchetypeSelection: needs }),
  setDemoCooldownUntil: (demoCooldownUntil) => set({ demoCooldownUntil }),

  applyPlayerUpdate: (partial) => {
    const { player } = get();
    if (!player) return;
    const updated = { ...player, ...partial };
    if (partial.archetype) {
      updated.baseStats = computePlayerBaseStats(
        partial.archetype,
        updated.level,
        updated.heroSkinId,
      );
    } else if (partial.heroSkinId !== undefined && updated.archetype) {
      updated.baseStats = computePlayerBaseStats(
        updated.archetype,
        updated.level,
        partial.heroSkinId,
      );
    }
    set({ player: updated });
  },

  applyGearSlotUpdate: (slot, level) => {
    const { gears, player } = get();
    set({
      gears: {
        ...gears,
        [slot]: createGearItem(slot, level, player?.archetype),
      },
    });
  },

  applyGearUpgrade: (slot, newLevel, burnAmount, qucBalance) => {
    const { player, globalBurnTotal } = get();
    if (!player) return;

    set({
      gears: {
        ...get().gears,
        [slot]: createGearItem(slot, newLevel, player.archetype),
      },
      player: {
        ...player,
        qucBalance,
        personalBurn: player.personalBurn + burnAmount,
      },
      globalBurnTotal: globalBurnTotal + burnAmount,
    });
  },

  applyArchetypeChange: (archetype, burnAmount) => {
    const { player, globalBurnTotal, gears } = get();
    if (!player) return;

    const gender = player.gender ?? 'male';
    const owned = player.ownedPremiumSkins ?? [];
    const heroSkinId = resolveSkinForArchetype(owned, archetype, gender);

    const rows = (['weapon', 'helmet', 'armor', 'boots'] as const).map((s) => ({
      slot: s,
      gear_level: gears[s].level,
    }));

    set({
      player: {
        ...player,
        archetype,
        heroSkinId,
        qucBalance: player.qucBalance - burnAmount,
        personalBurn: player.personalBurn + burnAmount,
        baseStats: computePlayerBaseStats(archetype, player.level, heroSkinId),
      },
      globalBurnTotal: globalBurnTotal + burnAmount,
      gears: buildGearsFromDb(rows, archetype),
    });
  },

  applyDungeonClear: ({ gold, qucBalance, exp, healthPotion, manaPotion, energy, expEnergyBuffer }) => {
    const { player } = get();
    if (!player) return;
    set({
      player: {
        ...player,
        gold,
        qucBalance,
        exp,
        ...(healthPotion !== undefined ? { healthPotion } : {}),
        ...(manaPotion !== undefined ? { manaPotion } : {}),
        ...(energy !== undefined ? { energy } : {}),
        ...(expEnergyBuffer !== undefined ? { expEnergyBuffer } : {}),
      },
    });
  },

  applyPotionPurchase: (gold: number, healthPotion: number, manaPotion: number) => {
    const { player } = get();
    if (!player) return;
    set({ player: { ...player, gold, healthPotion, manaPotion } });
  },

  applyFoodPurchase: (gold, foodId, durationRuns) => {
    const { player } = get();
    if (!player) return;
    set({
      player: {
        ...player,
        gold,
        activeFoodBuff: { foodId, runsLeft: durationRuns },
      },
    });
  },

  consumeFoodBuffRun: () => {
    const { player } = get();
    if (!player?.activeFoodBuff) return;
    const runsLeft = player.activeFoodBuff.runsLeft - 1;
    set({
      player: {
        ...player,
        activeFoodBuff: runsLeft > 0 ? { ...player.activeFoodBuff, runsLeft } : null,
      },
    });
  },

  addOwnedPremiumSkin: (skinId) => {
    const { player } = get();
    if (!player) return;
    const owned = player.ownedPremiumSkins ?? [];
    if (owned.includes(skinId)) return;
    set({ player: { ...player, ownedPremiumSkins: [...owned, skinId] } });
  },
}));

const DEMO_PLAYER: Player = {
  id: 'demo-player',
  walletAddress: 'Demo...Wallet',
  username: 'Adventurer',
  archetype: 'fighter',
  level: 1,
  exp: 0,
  gold: 500,
  qucBalance: 2500,
  personalBurn: 0,
  healthPotion: 0,
  manaPotion: 0,
  energy: 10,
  expEnergyBuffer: 0,
  gender: 'male',
  hairColor: 'brown',
  outfitColor: 'blue',
  heroSkinId: 'base-male-fighter',
  ownedPremiumSkins: [],
  activeFoodBuff: null,
  baseStats: computePlayerBaseStats('fighter', 1, 'base-male-fighter'),
  createdAt: new Date().toISOString(),
  lastLogin: new Date().toISOString(),
};

export function initDemoPlayer(): void {
  const store = usePlayerStore.getState();
  store.setOfflineMode(true);
  store.setPlayer(DEMO_PLAYER);
  store.setGears(createDefaultGears('fighter'));
  store.setNeedsNewPlayer(false);
  store.setNeedsArchetypeSelection(false);
}
