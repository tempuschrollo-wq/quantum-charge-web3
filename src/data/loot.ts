import type { AvailableDungeon } from '@/types/dungeon';
import type { LootItemDef } from '@/types/loot';

/** Loot preview per dungeon — expand when drop tables exist */
export function getDungeonLootPreview(dungeon: AvailableDungeon | null): LootItemDef[] {
  if (!dungeon) return [];

  return [
    {
      id: 'quc-clear',
      label: `$QUC ${dungeon.qucClearMin}–${dungeon.qucClearMax}`,
      kind: 'quc',
      rarity: 'rare',
    },
    {
      id: 'gold-mob',
      label: `Gold ${dungeon.goldPerMinMin}–${dungeon.goldPerMinMax}/mob`,
      kind: 'gold',
      rarity: 'common',
    },
    {
      id: 'exp-mob',
      label: `EXP ${dungeon.expPerMinMin}–${dungeon.expPerMinMax}/mob`,
      kind: 'exp',
      rarity: 'common',
    },
    {
      id: 'health-chance',
      label: 'Health potion use',
      kind: 'health_potion',
      rarity: 'uncommon',
    },
    {
      id: 'mana-chance',
      label: 'Mana potion use',
      kind: 'mana_potion',
      rarity: 'uncommon',
    },
  ];
}
