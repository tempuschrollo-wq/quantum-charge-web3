import type {
  ActiveArchetypeId,
  ArchetypeDefinition,
  ArchetypeId,
  ArchetypeStats,
} from '@/types/archetype';
import { applySkinStatBonus, getHeroSkin } from '@/lib/characters/heroSkins';
import { qucAmountForUsd, QUC_USD_FALLBACK } from '@/lib/solana/qucPrice';

/** Cost to change archetype — $2 USD worth of $QUC (burn, no refund) */
export const ARCHETYPE_CHANGE_USD = 2;

export function getArchetypeChangeQuc(qucUsdPrice: number = QUC_USD_FALLBACK): number {
  return qucAmountForUsd(ARCHETYPE_CHANGE_USD, qucUsdPrice);
}

export const ARCHETYPES: ArchetypeDefinition[] = [
  {
    id: 'fighter',
    name: 'Fighter',
    description: 'Frontline warrior with high ATK and solid DEF. Masters the sword.',
    primaryWeapon: 'Sword',
    baseStats: { attack: 15, defense: 12, intelligence: 3, agility: 6 },
    available: true,
    icon: '⚔️',
  },
  {
    id: 'archer',
    name: 'Archer',
    description: 'Ranged specialist with deadly agility. Masters the bow.',
    primaryWeapon: 'Bow',
    baseStats: { attack: 12, defense: 6, intelligence: 5, agility: 15 },
    available: true,
    icon: '🏹',
  },
  {
    id: 'mage',
    name: 'Mage',
    description: 'Arcane caster with devastating INT. Masters the staff.',
    primaryWeapon: 'Staff',
    baseStats: { attack: 5, defense: 6, intelligence: 18, agility: 8 },
    available: true,
    icon: '🔮',
  },
  {
    id: 'assassin',
    name: 'Assassin',
    description: 'Shadow striker — coming soon.',
    primaryWeapon: 'Dagger',
    baseStats: { attack: 14, defense: 5, intelligence: 6, agility: 16 },
    available: false,
    icon: '🗡️',
  },
  {
    id: 'naturalist',
    name: 'Naturalist',
    description: 'Nature-bound ranger — coming soon.',
    primaryWeapon: 'Spear',
    baseStats: { attack: 10, defense: 8, intelligence: 12, agility: 10 },
    available: false,
    icon: '🌿',
  },
  {
    id: 'guardian',
    name: 'Guardian',
    description: 'Immovable tank — coming soon.',
    primaryWeapon: 'Shield & Mace',
    baseStats: { attack: 8, defense: 18, intelligence: 4, agility: 4 },
    available: false,
    icon: '🛡️',
  },
  {
    id: 'poker',
    name: 'Poker',
    description: 'Luck-based gambler — coming soon.',
    primaryWeapon: 'Cards',
    baseStats: { attack: 9, defense: 7, intelligence: 10, agility: 12 },
    available: false,
    icon: '🃏',
  },
];

export function getArchetype(id: ArchetypeId): ArchetypeDefinition | undefined {
  return ARCHETYPES.find((a) => a.id === id);
}

export function getActiveArchetypes(): ArchetypeDefinition[] {
  return ARCHETYPES.filter((a) => a.available);
}

export function getComingSoonArchetypes(): ArchetypeDefinition[] {
  return ARCHETYPES.filter((a) => !a.available);
}

export function isActiveArchetype(id: ArchetypeId): id is ActiveArchetypeId {
  return getArchetype(id)?.available === true;
}

/** Player base stats from archetype + level scaling + optional hero skin bonus */
export function computePlayerBaseStats(
  archetypeId: ActiveArchetypeId,
  playerLevel: number,
  heroSkinId?: string | null,
): ArchetypeStats {
  const archetype = getArchetype(archetypeId);
  if (!archetype) {
    return { attack: 0, defense: 0, intelligence: 0, agility: 0 };
  }

  const levelBonus = Math.floor((playerLevel - 1) * 0.5);
  const base: ArchetypeStats = {
    attack: archetype.baseStats.attack + levelBonus,
    defense: archetype.baseStats.defense + levelBonus,
    intelligence: archetype.baseStats.intelligence + levelBonus,
    agility: archetype.baseStats.agility + levelBonus,
  };

  return applySkinStatBonus(base, getHeroSkin(heroSkinId));
}

export function getArchetypeChangeCost(
  qucUsdPrice?: number,
): { qucAmount: number; usdEstimate: number } {
  return {
    qucAmount: getArchetypeChangeQuc(qucUsdPrice),
    usdEstimate: ARCHETYPE_CHANGE_USD,
  };
}
