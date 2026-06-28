export type LootItemKind =
  | 'gold'
  | 'quc'
  | 'exp'
  | 'health_potion'
  | 'mana_potion'
  | 'gear'
  | 'material';

export type LootRarity = 'common' | 'uncommon' | 'rare' | 'epic';

export interface LootItemDef {
  id: string;
  label: string;
  kind: LootItemKind;
  rarity: LootRarity;
  iconPath?: string;
}
