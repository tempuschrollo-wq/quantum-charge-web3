/** Archetypes available at launch */
export type ActiveArchetypeId = 'fighter' | 'archer' | 'mage';

/** Future archetypes — shown as Coming Soon */
export type ComingSoonArchetypeId = 'assassin' | 'naturalist' | 'guardian' | 'poker';

export type ArchetypeId = ActiveArchetypeId | ComingSoonArchetypeId;

export interface ArchetypeStats {
  attack: number;
  defense: number;
  intelligence: number;
  agility: number;
}

export interface ArchetypeDefinition {
  id: ArchetypeId;
  name: string;
  description: string;
  primaryWeapon: string;
  baseStats: ArchetypeStats;
  available: boolean;
  icon: string;
}

export type BurnType = 'upgrade_gear' | 'change_archetype';
