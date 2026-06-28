import type { ActiveArchetypeId } from '@/types/archetype';
import type { GearItem, GearSlot, PlayerGears } from '@/types';
import { getArchetype } from '@/utils/archetype';

/** Base stats per gear level — combined with archetype bonuses on weapon slot */
const BASE_STATS: Record<GearSlot, { attack: number; defense: number }> = {  weapon: { attack: 10, defense: 0 },
  helmet: { attack: 0, defense: 5 },
  armor: { attack: 0, defense: 12 },
  boots: { attack: 2, defense: 4 },
};

const SLOT_LABELS: Record<GearSlot, string> = {
  weapon: 'Weapon',
  helmet: 'Helmet',
  armor: 'Armor',
  boots: 'Boots',
};

const SLOT_ICONS: Record<GearSlot, string> = {
  weapon: '⚔',
  helmet: '⛑',
  armor: '🛡',
  boots: '👢',
};

export function getGearSlotLabel(slot: GearSlot): string {
  return SLOT_LABELS[slot];
}

export function getGearSlotIcon(slot: GearSlot): string {
  return SLOT_ICONS[slot];
}

export function createGearItem(
  slot: GearSlot,
  level = 1,
  archetype?: ActiveArchetypeId | null,
): GearItem {
  const base = BASE_STATS[slot];
  let attack = Math.floor(base.attack * (1 + (level - 1) * 0.35));
  let defense = Math.floor(base.defense * (1 + (level - 1) * 0.35));

  // Weapon slot gets archetype ATK/INT scaling
  if (slot === 'weapon' && archetype) {
    const arch = getArchetype(archetype);
    if (arch) {
      attack += Math.floor(arch.baseStats.attack * 0.2);
      defense += Math.floor(arch.baseStats.defense * 0.1);
    }
  }

  return { slot, level, attack, defense };
}

export function createDefaultGears(archetype?: ActiveArchetypeId | null): PlayerGears {
  return {
    weapon: createGearItem('weapon', 1, archetype),
    helmet: createGearItem('helmet', 1, archetype),
    armor: createGearItem('armor', 1, archetype),
    boots: createGearItem('boots', 1, archetype),
  };
}

export function buildGearsFromDb(
  rows: { slot: string; gear_level: number }[],
  archetype?: ActiveArchetypeId | null,
): PlayerGears {
  const gears = createDefaultGears(archetype);
  for (const row of rows) {
    const slot = row.slot as GearSlot;
    if (gears[slot]) {
      gears[slot] = createGearItem(slot, row.gear_level, archetype);
    }
  }
  return gears;
}
/** Minimum gear level required to enter a dungeon (PRD: Lv1 gear → D1, Lv3+ → D3+) */
export function getMinGearLevelForDungeon(dungeonLevel: number): number {
  if (dungeonLevel <= 1) return 1;
  if (dungeonLevel === 2) return 2;
  return dungeonLevel;
}

/** Average gear level across all slots */
export function getAverageGearLevel(gears: PlayerGears): number {
  const slots: GearSlot[] = ['weapon', 'helmet', 'armor', 'boots'];
  const total = slots.reduce((sum, slot) => sum + gears[slot].level, 0);
  return total / slots.length;
}

export function formatNumber(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return value.toLocaleString();
}

export function formatQuc(amount: number): string {
  return `${formatNumber(amount)} $QUC`;
}
