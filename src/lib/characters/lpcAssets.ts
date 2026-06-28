import type { CharacterCustomization, HairColor, OutfitColor } from '@/types/character';
import hairPalettes from '@/assets/characters/palettes/hair.json';
import { STANCE_STEP_COUNT, WALK_STEP_COUNT } from '@/lib/characters/lpcPreview';

export const LPC_FRAME_SIZE = 64;

export type LpcAnimationId = 'walk' | 'slash' | 'shoot' | 'spellcast';
export type LayerSlot =
  | 'weapon_back'
  | 'body'
  | 'legs'
  | 'torso'
  | 'head'
  | 'face'
  | 'hair'
  | 'weapon_front';

export interface LpcAnimationDef {
  row: number;
  frameCount: number;
  frameMs: number;
  loop: boolean;
}

export const LPC_ANIMATIONS: Record<LpcAnimationId, LpcAnimationDef> = {
  walk: { row: 2, frameCount: 9, frameMs: 165, loop: true },
  slash: { row: 14, frameCount: 6, frameMs: 70, loop: false },
  shoot: { row: 18, frameCount: 13, frameMs: 55, loop: false },
  spellcast: { row: 2, frameCount: 7, frameMs: 85, loop: false },
};

export { STANCE_STEP_COUNT, WALK_STEP_COUNT };
export const LPC_WALK_STEP_COUNT = WALK_STEP_COUNT;
export const LPC_WALK_ROW = 2;
export const LPC_WALK_FRAME_COUNT = LPC_ANIMATIONS.walk.frameCount;
export const LPC_WALK_FRAME_MS = LPC_ANIMATIONS.walk.frameMs;

export function getCombatAnimation(archetype: CharacterCustomization['archetype']): LpcAnimationId {
  switch (archetype) {
    case 'fighter':
      return 'slash';
    case 'archer':
      return 'shoot';
    case 'mage':
      return 'spellcast';
  }
}

const OUTFIT_FILE: Record<OutfitColor, string> = {
  black: 'black',
  blue: 'blue',
  brown: 'brown',
  green: 'forest',
  red: 'red',
  purple: 'purple',
  white: 'white',
  gray: 'gray',
};

const ASSET_GLOB_PREFIX = '../../assets/characters/layers/';

const sheetUrls = import.meta.glob<string>('../../assets/characters/layers/**/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
});

function assetUrl(relative: string): string {
  const key = `${ASSET_GLOB_PREFIX}${relative}`;
  const url = sheetUrls[key];
  if (!url) {
    console.warn(`[LPC] Missing asset: ${relative}`);
    return '';
  }
  return url;
}

export interface CharacterLayer {
  url: string;
  zIndex: number;
  slot: LayerSlot;
  recolorHair?: boolean;
}

function L(
  url: string,
  zIndex: number,
  slot: LayerSlot,
  recolorHair = false,
): CharacterLayer {
  return { url, zIndex, slot, ...(recolorHair ? { recolorHair: true } : {}) };
}

/**
 * Full LPC south-facing stack (walk sheets, aligned):
 * weapon_back → body → legs → torso → head → face → hair → weapon_front
 */
export function resolveCharacterLayers(custom: CharacterCustomization): CharacterLayer[] {
  const { archetype, gender, outfitColor } = custom;
  const outfitFile = OUTFIT_FILE[outfitColor];

  const body = L(assetUrl(`body/${gender}/walk.png`), 20, 'body');
  const legs = L(assetUrl(`legs/${gender}/walk/${outfitFile}.png`), 30, 'legs');
  const head = L(assetUrl(`head/${gender}/walk.png`), 34, 'head');
  const face = L(assetUrl(`face/${gender}/walk.png`), 38, 'face');
  const hair = L(
    assetUrl(`hair/${gender}/walk.png`) || assetUrl('hair/natural/walk.png'),
    48,
    'hair',
    true,
  );

  const layers: CharacterLayer[] = [body, legs, head, face];

  if (archetype === 'fighter') {
    layers.unshift(L(assetUrl('fighter/weapon/behind.png'), 5, 'weapon_back'));
    layers.push(L(assetUrl(`fighter/torso/${gender}/walk.png`), 32, 'torso'));
    layers.push(hair);
    layers.push(L(assetUrl('fighter/weapon/front.png'), 70, 'weapon_front'));
  } else if (archetype === 'archer') {
    layers.unshift(L(assetUrl('archer/weapon/behind.png'), 5, 'weapon_back'));
    layers.push(L(assetUrl(`archer/torso/${gender}/walk/${outfitFile}.png`), 32, 'torso'));
    layers.push(hair);
    layers.push(L(assetUrl('archer/weapon/front.png'), 72, 'weapon_front'));
  } else {
    layers.unshift(L(assetUrl('mage/weapon/behind.png'), 5, 'weapon_back'));
    layers.push(L(assetUrl(`mage/torso/${gender}/walk/${outfitFile}.png`), 32, 'torso'));
    layers.push(hair);
    layers.push(L(assetUrl('mage/weapon/front.png'), 68, 'weapon_front'));
  }

  return layers.filter((l) => l.url).sort((a, b) => a.zIndex - b.zIndex);
}

export const HAIR_PALETTE_SOURCE = 'chestnut' as const;

export const HAIR_PALETTE_MAP: Record<HairColor, string> = {
  black: 'black',
  blonde: 'blonde',
  brown: 'chestnut',
  red: 'red',
  gray: 'gray',
  white: 'platinum',
};

export type HairPaletteTable = Record<string, string[]>;

export function getHairPalettes(): HairPaletteTable {
  return hairPalettes as HairPaletteTable;
}
