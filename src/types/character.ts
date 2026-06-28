import type { ActiveArchetypeId } from '@/types/archetype';

/** Character creation / customization options (LPC sprites) */
export type CharacterGender = 'male' | 'female';

export type CharacterArchetype = ActiveArchetypeId;

export type HairColor = 'black' | 'blonde' | 'brown' | 'red' | 'gray' | 'white';

export type OutfitColor =
  | 'black'
  | 'blue'
  | 'brown'
  | 'green'
  | 'red'
  | 'purple'
  | 'white'
  | 'gray';

export interface CharacterCustomization {
  archetype: CharacterArchetype;
  gender: CharacterGender;
  skinId: string;
  /** @deprecated LPC legacy — kept for DB compat */
  hairColor: HairColor;
  /** @deprecated LPC legacy — kept for DB compat */
  outfitColor: OutfitColor;
}

export const GENDER_OPTIONS: { id: CharacterGender; label: string }[] = [
  { id: 'male', label: 'Male' },
  { id: 'female', label: 'Female' },
];

export const HAIR_COLOR_OPTIONS: { id: HairColor; label: string; hex: string }[] = [
  { id: 'black', label: 'Black', hex: '#1a1a1a' },
  { id: 'blonde', label: 'Blonde', hex: '#e8c872' },
  { id: 'brown', label: 'Brown', hex: '#6b4423' },
  { id: 'red', label: 'Red', hex: '#9c3b2b' },
  { id: 'gray', label: 'Gray', hex: '#8a8a8a' },
  { id: 'white', label: 'White', hex: '#e8e8e8' },
];

export const OUTFIT_COLOR_OPTIONS: { id: OutfitColor; label: string; hex: string }[] = [
  { id: 'black', label: 'Black', hex: '#1a1a1a' },
  { id: 'blue', label: 'Blue', hex: '#2b4c9c' },
  { id: 'brown', label: 'Brown', hex: '#6b4423' },
  { id: 'green', label: 'Green', hex: '#2d6a3e' },
  { id: 'red', label: 'Red', hex: '#9c2b2b' },
  { id: 'purple', label: 'Purple', hex: '#5c3d8c' },
  { id: 'white', label: 'White', hex: '#e8e8e8' },
  { id: 'gray', label: 'Gray', hex: '#6b6b6b' },
];

/** Default free hero — keep in sync with heroSkins base-male-fighter */
export const DEFAULT_CHARACTER_SKIN_ID = 'base-male-fighter';

export const DEFAULT_CHARACTER_CUSTOMIZATION: CharacterCustomization = {
  archetype: 'fighter',
  gender: 'male',
  skinId: DEFAULT_CHARACTER_SKIN_ID,
  hairColor: 'brown',
  outfitColor: 'blue',
};
