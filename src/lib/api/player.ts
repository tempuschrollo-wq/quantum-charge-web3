import type { HeroSkin } from '@/lib/characters/heroSkins';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { ActiveArchetypeId } from '@/types/archetype';
import type { Player } from '@/types';
import type { CharacterGender, HairColor, OutfitColor } from '@/types/character';
import { computePlayerBaseStats } from '@/utils/archetype';
import { BATTLE_PASS_HERO_ID } from '@/lib/battlePass/config';

type PlayerRow = {
  id: string;
  wallet_address: string;
  username: string | null;
  archetype: string | null;
  level: number;
  exp: number;
  gold: number;
  quc_balance: number;
  health_potion?: number;
  mana_potion?: number;
  energy?: number;
  exp_energy_buffer?: number;
  battle_pass_owned?: boolean;
  total_mob_kills?: number;
  gender?: string | null;
  hair_color?: string | null;
  outfit_color?: string | null;
  hero_skin?: string | null;
  created_at: string;
  last_login: string;
};

export type ApiResult<T> =
  | { success: true; data: T }
  | { success: false; message: string };

async function fetchOwnedPremiumSkins(playerId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('hero_skin_payments')
    .select('hero_skin')
    .eq('player_id', playerId);

  if (error || !data) return [];
  return [...new Set(data.map((row) => row.hero_skin as string))];
}

export function mapPlayerRow(
  row: PlayerRow,
  personalBurn = 0,
  ownedPremiumSkins: string[] = [],
): Player {
  const archetype = row.archetype as ActiveArchetypeId | null;
  const battlePassOwned = row.battle_pass_owned ?? false;
  const mergedSkins = battlePassOwned
    ? [...new Set([...ownedPremiumSkins, BATTLE_PASS_HERO_ID])]
    : ownedPremiumSkins;

  return {
    id: row.id,
    walletAddress: row.wallet_address,
    username: row.username,
    archetype,
    level: row.level,
    exp: row.exp,
    totalMobKills: row.total_mob_kills ?? 0,
    gold: row.gold,
    qucBalance: row.quc_balance,
    personalBurn,
    healthPotion: row.health_potion ?? 0,
    manaPotion: row.mana_potion ?? 0,
    energy: row.energy ?? 10,
    expEnergyBuffer: row.exp_energy_buffer ?? 0,
    gender: (row.gender as CharacterGender) ?? null,
    hairColor: (row.hair_color as HairColor) ?? null,
    outfitColor: (row.outfit_color as OutfitColor) ?? null,
    heroSkinId: row.hero_skin ?? null,
    ownedPremiumSkins: mergedSkins,
    battlePassOwned,
    activeFoodBuff: null,
    baseStats: archetype
      ? computePlayerBaseStats(archetype, row.level, row.hero_skin)
      : null,
    createdAt: row.created_at,
    lastLogin: row.last_login,
  };
}

function mapSupabaseError(error: { message: string }): string {
  const msg = error.message;
  if (msg.includes('Player already exists')) {
    return 'This wallet already has a character. Reconnect or refresh the page.';
  }
  if (msg.includes('Invalid archetype')) {
    return 'Invalid archetype selected.';
  }
  if (msg.includes('column') && msg.includes('does not exist')) {
    return 'Database missing appearance columns. Run migration 008_character_appearance.sql.';
  }
  if (msg.includes('function') && msg.includes('does not exist')) {
    return 'Database RPC not found. Run Supabase migrations (through 017).';
  }
  if (msg.includes('hero_skin_payments')) {
    return 'Database missing hero_skin_payments. Run migration 011b_hero_skin_payments_fix.sql.';
  }
  if (msg.includes('total_mob_kills')) {
    return 'Database missing total_mob_kills. Run migration 017_player_progress_sync.sql.';
  }
  return msg;
}

/** Check if wallet already has a player record */
export async function fetchPlayerByWallet(walletAddress: string): Promise<Player | null> {
  if (!isSupabaseConfigured) return null;

  const { data, error } = await supabase
    .from('players')
    .select('*')
    .eq('wallet_address', walletAddress)
    .maybeSingle();

  if (error) {
    console.error('[PlayerAPI] fetch failed:', error.message);
    return null;
  }

  if (!data) return null;

  const ownedPremiumSkins = await fetchOwnedPremiumSkins(data.id);

  await supabase
    .from('players')
    .update({ last_login: new Date().toISOString() })
    .eq('id', data.id);

  return mapPlayerRow(data, 0, ownedPremiumSkins);
}

export interface PlayerAppearance {
  gender: CharacterGender;
  hairColor: HairColor;
  outfitColor: OutfitColor;
}

export interface CreatePlayerInput {
  walletAddress: string;
  archetype: ActiveArchetypeId;
  appearance: PlayerAppearance;
}

/**
 * Create player via RPC with archetype + LPC appearance (migration 009).
 * Falls back to create + separate appearance update for older DB schemas.
 */
export async function createPlayerWithCharacter(
  input: CreatePlayerInput,
): Promise<ApiResult<Player>> {
  if (!isSupabaseConfigured) {
    return { success: false, message: 'Supabase is not configured.' };
  }

  const { walletAddress, archetype, appearance } = input;

  const { data, error } = await supabase.rpc('create_player_with_archetype', {
    p_wallet_address: walletAddress,
    p_archetype: archetype,
    p_gender: appearance.gender,
    p_hair_color: appearance.hairColor,
    p_outfit_color: appearance.outfitColor,
  });

  if (error) {
    const msg = error.message ?? '';
    const useLegacy =
      msg.includes('does not exist') ||
      msg.includes('Could not find the function') ||
      msg.includes('404') ||
      (error as { code?: string }).code === '42883';

    if (useLegacy) {
      return createPlayerLegacyFallback(walletAddress, archetype, appearance);
    }

    return { success: false, message: mapSupabaseError(error) };
  }

  const result = data as { success?: boolean; player_id?: string; message?: string };
  if (!result?.player_id) {
    return {
      success: false,
      message: result?.message ?? 'Create player failed — no player id returned.',
    };
  }

  const player = await fetchPlayerById(result.player_id);
  if (!player) {
    return { success: false, message: 'Character created but could not be loaded. Please refresh.' };
  }

  return { success: true, data: player };
}

/** Pre-009 RPC: create then patch appearance */
async function createPlayerLegacyFallback(
  walletAddress: string,
  archetype: ActiveArchetypeId,
  appearance: PlayerAppearance,
): Promise<ApiResult<Player>> {
  const { data, error } = await supabase.rpc('create_player_with_archetype', {
    p_wallet_address: walletAddress,
    p_archetype: archetype,
  });

  if (error) {
    return { success: false, message: mapSupabaseError(error) };
  }

  const result = data as { player_id?: string };
  if (!result?.player_id) {
    return { success: false, message: 'Create player failed.' };
  }

  const saved = await updatePlayerAppearance(result.player_id, appearance);
  if (!saved.success) {
    return {
      success: false,
      message: `Character created but appearance save failed: ${saved.message}`,
    };
  }

  const player = await fetchPlayerById(result.player_id);
  if (!player) {
    return { success: false, message: 'Character created but could not be loaded.' };
  }

  return { success: true, data: player };
}

/** @deprecated Use createPlayerWithCharacter */
export async function createPlayerWithArchetype(
  walletAddress: string,
  archetype: ActiveArchetypeId,
): Promise<Player | null> {
  const result = await createPlayerLegacyFallback(walletAddress, archetype, {
    gender: 'male',
    hairColor: 'brown',
    outfitColor: 'blue',
  });
  return result.success ? result.data : null;
}

export async function fetchPlayerById(playerId: string): Promise<Player | null> {
  if (!isSupabaseConfigured) return null;

  const { data, error } = await supabase
    .from('players')
    .select('*')
    .eq('id', playerId)
    .maybeSingle();

  if (error || !data) return null;
  const ownedPremiumSkins = await fetchOwnedPremiumSkins(data.id);
  return mapPlayerRow(data, 0, ownedPremiumSkins);
}

export async function updatePlayerUsername(
  playerId: string,
  username: string,
): Promise<ApiResult<void>> {
  if (!isSupabaseConfigured) {
    return { success: false, message: 'Supabase is not configured.' };
  }

  const { error } = await supabase
    .from('players')
    .update({ username })
    .eq('id', playerId);

  if (error) {
    return { success: false, message: mapSupabaseError(error) };
  }

  return { success: true, data: undefined };
}

/** Unlock premium hero portrait — USDC on-chain or legacy $QUC burn */
export async function purchaseHeroSkin(
  playerId: string,
  heroSkinId: string,
  options: {
    burnAmount?: number;
    usdcAmount?: number;
    txSignature?: string;
    payerWallet?: string;
  } = {},
): Promise<ApiResult<{ qucBalance: number }>> {
  if (!isSupabaseConfigured) {
    return { success: false, message: 'Supabase is not configured.' };
  }

  const burnAmount = options.burnAmount ?? 0;
  const usdcAmount = options.usdcAmount ?? 0;

  const { data, error } = await supabase.rpc('purchase_hero_skin', {
    p_player_id: playerId,
    p_hero_skin: heroSkinId,
    p_burn_amount: burnAmount,
    p_usdc_amount: usdcAmount,
    p_tx_signature: options.txSignature ?? null,
    p_payer_wallet: options.payerWallet ?? null,
  });

  if (error) {
    const msg = error.message ?? '';
    if (msg.includes('Insufficient')) {
      return { success: false, message: `Need ${burnAmount} $QUC for this hero.` };
    }
    if (msg.includes('USDC payment')) {
      return { success: false, message: 'USDC payment was not confirmed.' };
    }
    return { success: false, message: mapSupabaseError(error) };
  }

  const result = data as { quc_balance?: number };
  return {
    success: true,
    data: { qucBalance: result.quc_balance ?? 0 },
  };
}

/** Persist LPC cosmetic choices on existing player */
export async function updatePlayerAppearance(
  playerId: string,
  appearance: PlayerAppearance,
): Promise<ApiResult<void>> {
  if (!isSupabaseConfigured) {
    return { success: false, message: 'Supabase is not configured.' };
  }

  const { error } = await supabase
    .from('players')
    .update({
      gender: appearance.gender,
      hair_color: appearance.hairColor,
      outfit_color: appearance.outfitColor,
    })
    .eq('id', playerId);

  if (error) {
    console.error('[PlayerAPI] appearance update failed:', error.message);
    return { success: false, message: mapSupabaseError(error) };
  }

  return { success: true, data: undefined };
}

/** Equip owned hero — updates skin, archetype, and gender (free for premium owners) */
export async function equipOwnedHero(
  playerId: string,
  skin: Pick<HeroSkin, 'id' | 'archetype' | 'gender'>,
): Promise<ApiResult<void>> {
  if (!isSupabaseConfigured) {
    return { success: false, message: 'Supabase is not configured.' };
  }

  const { error } = await supabase
    .from('players')
    .update({
      hero_skin: skin.id,
      archetype: skin.archetype,
      gender: skin.gender,
    })
    .eq('id', playerId);

  if (error) {
    return { success: false, message: mapSupabaseError(error) };
  }

  return { success: true, data: undefined };
}

/** @deprecated use equipOwnedHero */
export async function equipHeroSkin(
  playerId: string,
  heroSkinId: string,
): Promise<ApiResult<void>> {
  if (!isSupabaseConfigured) {
    return { success: false, message: 'Supabase is not configured.' };
  }

  const { error } = await supabase
    .from('players')
    .update({ hero_skin: heroSkinId })
    .eq('id', playerId);

  if (error) {
    return { success: false, message: mapSupabaseError(error) };
  }

  return { success: true, data: undefined };
}

/** Persist Monster Fields kill rewards (gold, EXP, level, lifetime kills) */
export async function applyMonsterFieldKill(
  playerId: string,
  gold: number,
  exp: number,
): Promise<
  ApiResult<{
    gold: number;
    exp: number;
    level: number;
    totalMobKills: number;
    energy?: number;
    expEnergyBuffer?: number;
  }>
> {
  if (!isSupabaseConfigured) {
    return { success: false, message: 'Supabase is not configured.' };
  }

  const { data, error } = await supabase.rpc('apply_monster_field_kill', {
    p_player_id: playerId,
    p_gold: gold,
    p_exp: exp,
  });

  if (error) {
    return { success: false, message: mapSupabaseError(error) };
  }

  const row = data as Record<string, unknown>;
  return {
    success: true,
    data: {
      gold: row.new_gold as number,
      exp: row.new_exp as number,
      level: row.new_level as number,
      totalMobKills: row.total_mob_kills as number,
      energy: row.new_energy as number | undefined,
      expEnergyBuffer: row.exp_energy_buffer as number | undefined,
    },
  };
}

/** Returns true when player exists but has not chosen archetype yet */
export function playerNeedsArchetype(player: Player | null): boolean {
  return player !== null && player.archetype === null;
}

export function playerNeedsCharacterCreation(player: Player | null): boolean {
  if (!player) return true;
  if (player.archetype === null) return true;
  return false;
}

export function hasCompleteAppearance(player: Player): boolean {
  return player.gender !== null && player.heroSkinId !== null;
}
