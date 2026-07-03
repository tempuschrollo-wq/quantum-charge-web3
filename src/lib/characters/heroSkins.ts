import type { ActiveArchetypeId } from '@/types/archetype';
import type { ArchetypeStats } from '@/types/archetype';
import type { CharacterGender } from '@/types/character';
import type { Player } from '@/types';
import { BATTLE_PASS_HERO_ID } from '@/lib/battlePass/config';
import { PREMIUM_HERO_USDC } from '@/lib/solana/config';

export type HeroSkinTier = 'base' | 'premium';

/** Where this skin is unlocked — gallery USDC shop vs battle pass */
export type HeroSkinSource = 'gallery' | 'battle_pass';

export interface HeroSkin {
  id: string;
  name: string;
  archetype: ActiveArchetypeId;
  gender: CharacterGender;
  /** Public URL e.g. /male-fighter.png */
  imagePath: string;
  tier: HeroSkinTier;
  /** USDC price — paid on-chain to merchant wallet (gallery only) */
  usdcCost: number;
  statBonus: ArchetypeStats;
  tagline: string;
  /** Omit or 'gallery' for hero shop listing */
  source?: HeroSkinSource;
}

/** $5 USDC sent directly to merchant wallet */
export const PREMIUM_HERO_USDC_COST = PREMIUM_HERO_USDC;

export const HERO_SKINS: HeroSkin[] = [
  // ─── Base (free) ─────────────────────────────────────────────────────────
  {
    id: 'base-female-fighter',
    name: 'Recruit',
    archetype: 'fighter',
    gender: 'female',
    imagePath: '/female-fighter.png',
    tier: 'base',
    usdcCost: 0,
    statBonus: { attack: 0, defense: 0, intelligence: 0, agility: 0 },
    tagline: 'Standard vanguard kit.',
  },
  {
    id: 'base-female-archer',
    name: 'Scout',
    archetype: 'archer',
    gender: 'female',
    imagePath: '/female-archer.png',
    tier: 'base',
    usdcCost: 0,
    statBonus: { attack: 0, defense: 0, intelligence: 0, agility: 0 },
    tagline: 'Standard ranger kit.',
  },
  {
    id: 'base-female-mage',
    name: 'Apprentice',
    archetype: 'mage',
    gender: 'female',
    imagePath: '/female-mage.png',
    tier: 'base',
    usdcCost: 0,
    statBonus: { attack: 0, defense: 0, intelligence: 0, agility: 0 },
    tagline: 'Standard arcanist kit.',
  },
  {
    id: 'base-male-fighter',
    name: 'Recruit',
    archetype: 'fighter',
    gender: 'male',
    imagePath: '/male-fighter.png',
    tier: 'base',
    usdcCost: 0,
    statBonus: { attack: 0, defense: 0, intelligence: 0, agility: 0 },
    tagline: 'Standard vanguard kit.',
  },
  {
    id: 'base-male-archer',
    name: 'Scout',
    archetype: 'archer',
    gender: 'male',
    imagePath: '/male-archer.png',
    tier: 'base',
    usdcCost: 0,
    statBonus: { attack: 0, defense: 0, intelligence: 0, agility: 0 },
    tagline: 'Standard ranger kit.',
  },

  {
    id: 'base-male-mage',
    name: 'Apprentice',
    archetype: 'mage',
    gender: 'male',
    imagePath: '/male-mage.png',
    tier: 'base',
    usdcCost: 0,
    statBonus: { attack: 0, defense: 0, intelligence: 0, agility: 0 },
    tagline: 'Standard arcanist kit.',
  },

  // ─── Premium ($5 USDC) ───────────────────────────────────────────────────
  {
    id: 'andre',
    name: 'Andre',
    archetype: 'fighter',
    gender: 'male',
    imagePath: '/male-fighter-andre.png',
    tier: 'premium',
    usdcCost: PREMIUM_HERO_USDC_COST,
    statBonus: { attack: 4, defense: 2, intelligence: 0, agility: 1 },
    tagline: 'Iron Vanguard — crushing frontline pressure.',
  },
  {
    id: 'gremory',
    name: 'Gremory',
    archetype: 'fighter',
    gender: 'female',
    imagePath: '/female-fighter-gremory.png',
    tier: 'premium',
    usdcCost: PREMIUM_HERO_USDC_COST,
    statBonus: { attack: 3, defense: 3, intelligence: 0, agility: 2 },
    tagline: 'Royal Guard — balanced offense and hold.',
  },
  {
    id: 'will',
    name: 'Will',
    archetype: 'archer',
    gender: 'male',
    imagePath: '/male-archer-will.png',
    tier: 'premium',
    usdcCost: PREMIUM_HERO_USDC_COST,
    statBonus: { attack: 2, defense: 0, intelligence: 1, agility: 4 },
    tagline: 'Wind Stalker — extreme mobility.',
  },
  {
    id: 'maria',
    name: 'Maria',
    archetype: 'archer',
    gender: 'female',
    imagePath: '/female-archer-maria.png',
    tier: 'premium',
    usdcCost: PREMIUM_HERO_USDC_COST,
    statBonus: { attack: 3, defense: 1, intelligence: 2, agility: 3 },
    tagline: 'Arcane Ranger — precision with spell sense.',
  },
  {
    id: 'loki',
    name: 'Loki',
    archetype: 'mage',
    gender: 'male',
    imagePath: '/male-mage-loki.png',
    tier: 'premium',
    usdcCost: PREMIUM_HERO_USDC_COST,
    statBonus: { attack: 0, defense: 1, intelligence: 5, agility: 2 },
    tagline: 'Trickster Archmage — raw spell power.',
  },
  {
    id: 'roxxy',
    name: 'Roxxy',
    archetype: 'mage',
    gender: 'female',
    imagePath: '/female-mage-roxxy.png',
    tier: 'premium',
    usdcCost: PREMIUM_HERO_USDC_COST,
    statBonus: { attack: 1, defense: 2, intelligence: 4, agility: 2 },
    tagline: 'Star Sorceress — arcane burst and control.',
  },
  {
    id: 'julio',
    name: 'Julio',
    archetype: 'fighter',
    gender: 'male',
    imagePath: '/male-fighter-Julio.png',
    tier: 'premium',
    usdcCost: 0,
    statBonus: { attack: 5, defense: 3, intelligence: 0, agility: 2 },
    tagline: 'Battle Pass Vanguard — elite frontline striker.',
    source: 'battle_pass',
  },
];

const skinById = new Map(HERO_SKINS.map((s) => [s.id, s]));

export function getHeroSkin(id: string | null | undefined): HeroSkin | undefined {
  if (!id) return undefined;
  return skinById.get(id);
}

export function getSkinsForCombo(
  archetype: ActiveArchetypeId,
  gender: CharacterGender,
): HeroSkin[] {
  return HERO_SKINS.filter((s) => s.archetype === archetype && s.gender === gender);
}

/** All premium heroes for the gallery (catalog) — excludes battle pass exclusives */
export function getAllPremiumHeroes(): HeroSkin[] {
  return HERO_SKINS.filter((s) => s.tier === 'premium' && s.source !== 'battle_pass');
}

/** Every premium skin id (gallery + battle pass) — used for promo unlocks */
export function getAllPremiumSkinIds(): string[] {
  return HERO_SKINS.filter((s) => s.tier === 'premium').map((s) => s.id);
}

export function getBattlePassHero(): HeroSkin | undefined {
  return HERO_SKINS.find((s) => s.source === 'battle_pass');
}

/** Premium heroes the player can select (owned + battle pass Julio) */
export function getSelectableUnlockedHeroes(player: Player | null): HeroSkin[] {
  if (!player) return [];
  const owned = new Set(player.ownedPremiumSkins ?? []);
  if (player.battlePassOwned) owned.add(BATTLE_PASS_HERO_ID);

  return HERO_SKINS.filter((s) => s.tier === 'premium' && owned.has(s.id));
}

export function hasPremiumUnlock(ownedSkinIds: string[] | null | undefined): boolean {
  return Boolean(ownedSkinIds && ownedSkinIds.length > 0);
}

/** Best owned premium skin for archetype (any gender) */
export function getOwnedSkinForCombo(
  ownedSkinIds: string[],
  archetype: ActiveArchetypeId,
  gender: CharacterGender,
): string | null {
  const owned = HERO_SKINS.find(
    (s) =>
      s.tier === 'premium' &&
      ownedSkinIds.includes(s.id) &&
      s.archetype === archetype &&
      s.gender === gender,
  );
  if (owned) return owned.id;

  const anyGender = HERO_SKINS.find(
    (s) => s.tier === 'premium' && ownedSkinIds.includes(s.id) && s.archetype === archetype,
  );
  return anyGender?.id ?? null;
}

export function resolveSkinForArchetype(
  ownedSkinIds: string[],
  archetype: ActiveArchetypeId,
  gender: CharacterGender,
): string {
  return getOwnedSkinForCombo(ownedSkinIds, archetype, gender) ?? getDefaultSkinId(archetype, gender);
}

export function skinMatchesPlayer(
  skin: HeroSkin,
  archetype: ActiveArchetypeId,
  gender: CharacterGender,
): boolean {
  return skin.archetype === archetype && skin.gender === gender;
}

export function getDefaultSkinId(archetype: ActiveArchetypeId, gender: CharacterGender): string {
  const base = HERO_SKINS.find(
    (s) => s.tier === 'base' && s.archetype === archetype && s.gender === gender,
  );
  if (base) return base.id;
  const first = getSkinsForCombo(archetype, gender)[0];
  return first?.id ?? 'base-male-fighter';
}

export function isPremiumSkin(skin: HeroSkin): boolean {
  return skin.tier === 'premium';
}

export function applySkinStatBonus(stats: ArchetypeStats, skin: HeroSkin | undefined): ArchetypeStats {
  if (!skin) return stats;
  return {
    attack: stats.attack + skin.statBonus.attack,
    defense: stats.defense + skin.statBonus.defense,
    intelligence: stats.intelligence + skin.statBonus.intelligence,
    agility: stats.agility + skin.statBonus.agility,
  };
}
