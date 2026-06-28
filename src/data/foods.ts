import type { FoodItem } from '@/types/food';

export const FOOD_CATALOG: FoodItem[] = [
  {
    id: 'herb-bread',
    name: 'Herb Bread',
    emoji: '🍞',
    price: 350,
    description: 'Warm loaf infused with sage. +2 INT for your next run.',
    effects: { intelligence: 2 },
    durationRuns: 1,
  },
  {
    id: 'warrior-stew',
    name: 'Warrior Stew',
    emoji: '🍲',
    price: 400,
    description: 'Hearty meat stew. +2 ATK for your next run.',
    effects: { attack: 2 },
    durationRuns: 1,
  },
  {
    id: 'scout-jerky',
    name: 'Scout Jerky',
    emoji: '🥩',
    price: 380,
    description: 'Dried trail rations. +2 AGI for your next run.',
    effects: { agility: 2 },
    durationRuns: 1,
  },
  {
    id: 'iron-broth',
    name: 'Iron Broth',
    emoji: '🫕',
    price: 420,
    description: 'Mineral-rich broth. +2 DEF for your next run.',
    effects: { defense: 2 },
    durationRuns: 1,
  },
  {
    id: 'mystic-brew',
    name: 'Mystic Brew',
    emoji: '🧪',
    price: 1200,
    description: 'Volatile arcane tonic. +10 INT, -5 max HP next run.',
    effects: { intelligence: 10, maxHp: -5 },
    durationRuns: 1,
  },
  {
    id: 'berserker-rage',
    name: 'Berserker Rage',
    emoji: '🌶️',
    price: 1100,
    description: 'Extreme spice blend. +10 ATK, -3 DEF next run.',
    effects: { attack: 10, defense: -3 },
    durationRuns: 1,
  },
  {
    id: 'glass-cannon',
    name: 'Glass Cannon Roast',
    emoji: '🔥',
    price: 1500,
    description: 'Risky delicacy. +8 AGI & +5 ATK, -8 DEF next run.',
    effects: { attack: 5, agility: 8, defense: -8 },
    durationRuns: 1,
  },
  {
    id: 'feast-plate',
    name: 'Adventurer Feast',
    emoji: '🍖',
    price: 2000,
    description: 'Full banquet. +3 to all stats for 3 runs.',
    effects: { attack: 3, defense: 3, intelligence: 3, agility: 3 },
    durationRuns: 3,
  },
];

export function getFoodById(id: string): FoodItem | undefined {
  return FOOD_CATALOG.find((f) => f.id === id);
}
