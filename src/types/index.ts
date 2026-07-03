import type { ActiveArchetypeId } from '@/types/archetype';
import type { ArchetypeStats } from '@/types/archetype';
import type { CharacterGender, HairColor, OutfitColor } from '@/types/character';
import type { ActiveFoodBuff } from '@/types/food';

export type { ActiveFoodBuff } from '@/types/food';

export type { ActiveArchetypeId, ArchetypeId, ArchetypeStats, BurnType } from '@/types/archetype';
export type { CharacterCustomization, CharacterGender, HairColor, OutfitColor } from '@/types/character';

export type GearSlot = 'weapon' | 'helmet' | 'armor' | 'boots';
export interface GearItem {
  slot: GearSlot;
  level: number;
  attack: number;
  defense: number;
}

export interface Player {
  id: string;
  walletAddress: string;
  username: string | null;
  archetype: ActiveArchetypeId | null;
  level: number;
  exp: number;
  /** Lifetime mob kills in Monster Fields (persisted) */
  totalMobKills: number;
  gold: number;
  qucBalance: number;
  personalBurn: number;
  healthPotion: number;
  manaPotion: number;
  energy: number;
  expEnergyBuffer: number;
  baseStats: ArchetypeStats | null;
  gender: CharacterGender | null;
  hairColor: HairColor | null;
  outfitColor: OutfitColor | null;
  heroSkinId: string | null;
  /** Permanently unlocked premium hero skin IDs */
  ownedPremiumSkins: string[];
  /** Premium Battle Pass — +10 energy cap & Julio fighter */
  battlePassOwned: boolean;
  /** Active food buff for upcoming dungeon/field runs */
  activeFoodBuff: ActiveFoodBuff | null;
  createdAt: string;
  lastLogin: string;
}

export interface PlayerGears {
  weapon: GearItem;
  helmet: GearItem;
  armor: GearItem;
  boots: GearItem;
}

export interface UpgradeCost {
  qucAmount: number;
  usdEstimate: number;
  fromLevel: number;
  toLevel: number;
}

export interface GlobalBurnStats {
  totalBurned: number;
}

export type NavPage =
  | 'home'
  | 'heroes'
  | 'wallet'
  | 'dungeon'
  | 'monster'
  | 'merchant'
  | 'leaderboard';
