import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { mapEnergyStatus } from '@/lib/api/energy';
import { mapPotions } from '@/lib/api/potion';
import type {
  ActiveDungeonSession,
  AvailableDungeon,
  DungeonPotionUse,
  DungeonStats,
  DungeonStatus,
  EndDungeonResult,
  StartDungeonResult,
} from '@/types/dungeon';

function mapAvailableDungeon(raw: Record<string, unknown>): AvailableDungeon {
  return {
    dungeonLevel: raw.dungeon_level as number,
    name: raw.name as string,
    difficulty: raw.difficulty as string,
    minGearLevel: raw.min_gear_level as number,
    playerMinGear: raw.player_min_gear as number,
    isUnlocked: raw.is_unlocked as boolean,
    goldPerMinMin: (raw.gold_per_min_min ?? 40) as number,
    goldPerMinMax: (raw.gold_per_min_max ?? 60) as number,
    expPerMinMin: (raw.exp_per_min_min ?? 15) as number,
    expPerMinMax: (raw.exp_per_min_max ?? 25) as number,
    qucClearMin: (raw.quc_clear_min ?? 50) as number,
    qucClearMax: (raw.quc_clear_max ?? 100) as number,
    targetDepth: (raw.target_depth as number) ?? undefined,
    mobsRequired: (raw.mobs_required ?? 20) as number,
    mobSpawnSeconds: (raw.mob_spawn_seconds ?? 15) as number,
    maxDurationSeconds: (raw.max_duration_seconds ?? 300) as number,
  };
}

function mapPotionUse(raw: Record<string, unknown>): DungeonPotionUse {
  return {
    potionType: raw.potion_type as 'health' | 'mana',
    sessionHp: (raw.session_hp as number) ?? 0,
    sessionMana: (raw.session_mana as number) ?? 0,
    usedAt: (raw.used_at as string) ?? new Date().toISOString(),
  };
}

function mapActiveSession(raw: Record<string, unknown>): ActiveDungeonSession {
  const usesRaw = raw.recent_potion_uses;
  const recentPotionUses = Array.isArray(usesRaw)
    ? (usesRaw as Record<string, unknown>[]).map(mapPotionUse)
    : [];

  return {
    sessionId: raw.session_id as string,
    sessionToken: (raw.session_token as string) ?? undefined,
    dungeonLevel: raw.dungeon_level as number,
    startedAt: raw.started_at as string,
    totalMobsKilled: raw.total_mobs_killed as number,
    mobsRequired: raw.mobs_required as number,
    goldEarned: raw.gold_earned as number,
    expEarned: raw.exp_earned as number,
    gearLevelAtStart: raw.gear_level_at_start as number,
    mobSpawnSeconds: raw.mob_spawn_seconds as number,
    canComplete: raw.can_complete as boolean,
    elapsedSeconds: raw.elapsed_seconds as number,
    maxDurationSeconds: (raw.max_duration_seconds ?? 300) as number,
    timeRemainingSeconds: (raw.time_remaining_seconds ?? 0) as number,
    sessionHp: (raw.session_hp ?? 100) as number,
    sessionMana: (raw.session_mana ?? 100) as number,
    healthPotionsUsed: (raw.health_potions_used ?? 0) as number,
    manaPotionsUsed: (raw.mana_potions_used ?? 0) as number,
    recentPotionUses,
  };
}

function mapEndResult(raw: Record<string, unknown>): EndDungeonResult {
  const cleared = raw.cleared as boolean;
  const status = raw.status as 'completed' | 'abandoned' | 'timeout';
  return {
    success: true,
    message:
      status === 'timeout'
        ? 'Time expired! Gold & EXP saved. No $QUC.'
        : cleared
          ? `Dungeon cleared! +${raw.quc_earned} $QUC`
          : 'Dungeon ended. Gold & EXP kept.',
    status,
    cleared,
    dungeonLevel: raw.dungeon_level as number,
    spdDepth: (raw.spd_depth as number) ?? undefined,
    spdKills: (raw.spd_kills as number) ?? undefined,
    totalMobsKilled: (raw.spd_kills as number) ?? (raw.total_mobs_killed as number),
    goldEarned: raw.gold_earned as number,
    expEarned: raw.exp_earned as number,
    qucEarned: raw.quc_earned as number,
    healthPotionsUsed: raw.health_potions_used as number,
    manaPotionsUsed: raw.mana_potions_used as number,
    newGold: raw.new_gold as number,
    newQucBalance: raw.new_quc_balance as number,
    newExp: raw.new_exp as number,
    newLevel: raw.new_level as number | undefined,
    newEnergy: raw.new_energy as number,
    energyGained: (raw.energy_gained as number) ?? 0,
    expEnergyBuffer: raw.exp_energy_buffer as number,
    newHealthPotion: raw.new_health_potion as number,
    newManaPotion: raw.new_mana_potion as number,
    cooldownEndsAt: raw.cooldown_ends_at as string,
  };
}

function mapLogEntry(raw: Record<string, unknown>) {
  return {
    id: raw.id as string,
    dungeonLevel: raw.dungeon_level as number,
    cleared: raw.cleared as boolean,
    goldReward: raw.gold_reward as number,
    qucReward: raw.quc_reward as number,
    gearLevelAtPlay: (raw.gear_level_at_play as number) ?? null,
    playedAt: raw.played_at as string,
  };
}

function mapStats(raw: Record<string, unknown> | null): DungeonStats | null {
  if (!raw) return null;
  const logs = (raw.recent_logs as Record<string, unknown>[]) ?? [];
  return {
    highestCleared: raw.highest_cleared as number,
    totalClears: raw.total_clears as number,
    dungeonLevelUnlocked: raw.dungeon_level_unlocked as number,
    recentLogs: logs.map(mapLogEntry),
  };
}

export interface SpdRunEndInput {
  sessionId: string;
  playerId: string;
  sessionToken: string;
  depth: number;
  kills: number;
  gold: number;
  cleared: boolean;
  survivalSeconds?: number;
}

function parseRpcError(error: { message: string }): string {
  const m = error.message;
  if (m.includes('cooldown')) return 'Dungeon cooldown active. Wait 30 minutes.';
  if (m.includes('energy') || m.includes('Energy')) return m;
  if (m.includes('Gear level')) return m;
  if (m.includes('archetype')) return 'Select an archetype first.';
  if (m.includes('Already in')) return 'You are already in a dungeon.';
  if (m.includes('Session already ended')) return 'Run already finalized.';
  if (m.includes('Session not found')) return 'Dungeon session expired.';
  if (m.includes('Invalid dungeon session token')) return 'Session expired. Re-enter the dungeon.';
  return m;
}

export async function fetchDungeonStatus(playerId: string): Promise<DungeonStatus | null> {
  if (!isSupabaseConfigured) return null;

  const { data, error } = await supabase.rpc('get_dungeon_status', {
    p_player_id: playerId,
  });

  if (error || !data) {
    console.error('[DungeonAPI] get_dungeon_status:', error?.message);
    return null;
  }

  const r = data as Record<string, unknown>;
  const dungeonsRaw = r.available_dungeons;
  const dungeons = Array.isArray(dungeonsRaw)
    ? (dungeonsRaw as Record<string, unknown>[]).map(mapAvailableDungeon)
    : [];

  const sessionRaw = r.active_session as Record<string, unknown> | null;
  const timeoutRaw = r.timeout_result as Record<string, unknown> | null;
  const potionsRaw = r.potions as Record<string, unknown> | null;
  const energyRaw = r.energy as Record<string, unknown> | null;

  return {
    onCooldown: r.on_cooldown as boolean,
    cooldownEndsAt: (r.cooldown_ends_at as string) ?? null,
    cooldownSecondsRemaining: (r.cooldown_seconds_remaining as number) ?? 0,
    energy: energyRaw ? mapEnergyStatus(energyRaw) : null,
    activeSession: sessionRaw ? mapActiveSession(sessionRaw) : null,
    availableDungeons: dungeons,
    stats: mapStats(r.stats as Record<string, unknown> | null),
    potions: potionsRaw ? mapPotions(potionsRaw) : null,
    timeoutResult: timeoutRaw?.success ? mapEndResult(timeoutRaw) : null,
  };
}

export async function startDungeonInDb(
  playerId: string,
  dungeonLevel: number,
): Promise<StartDungeonResult> {
  if (!isSupabaseConfigured) {
    return { success: false, message: 'Supabase not configured.' };
  }

  const { data, error } = await supabase.rpc('start_dungeon', {
    p_player_id: playerId,
    p_dungeon_level: dungeonLevel,
  });

  if (error) {
    return { success: false, message: parseRpcError(error) };
  }

  const res = data as Record<string, unknown>;
  return {
    success: true,
    message: `Gate ${dungeonLevel} started! Survive deeper for more $QUC.`,
    sessionId: res.session_id as string,
    sessionToken: (res.session_token as string) ?? undefined,
    dungeonLevel: res.dungeon_level as number,
    mobsRequired: res.mobs_required as number,
    mobSpawnSeconds: res.mob_spawn_seconds as number,
    newEnergy: res.new_energy as number,
    energySpent: res.energy_spent as number,
  };
}

export async function endSpdRunInDb(input: SpdRunEndInput): Promise<EndDungeonResult> {
  if (!isSupabaseConfigured) {
    return { success: false, message: 'Supabase not configured.' };
  }

  const { data, error } = await supabase.rpc('end_spd_run', {
    p_session_id: input.sessionId,
    p_player_id: input.playerId,
    p_session_token: input.sessionToken,
    p_depth: input.depth,
    p_kills: input.kills,
    p_gold: input.gold,
    p_cleared: input.cleared,
    p_survival_seconds: input.survivalSeconds ?? 0,
  });

  if (error) {
    return { success: false, message: parseRpcError(error) };
  }

  const raw = data as Record<string, unknown>;
  const cleared = raw.cleared as boolean;
  const quc = (raw.quc_earned as number) ?? 0;
  return {
    ...mapEndResult(raw),
    message: cleared
      ? `Gate cleared! +${quc} $QUC`
      : quc > 0
        ? `Run ended · depth ${raw.spd_depth} · +${quc} $QUC`
        : `Run ended · depth ${raw.spd_depth ?? 0} · no $QUC`,
  };
}

export async function endDungeonInDb(
  sessionId: string,
  playerId: string,
  completed: boolean,
  sessionToken: string,
): Promise<EndDungeonResult> {
  if (!isSupabaseConfigured) {
    return { success: false, message: 'Supabase not configured.' };
  }

  const { data, error } = await supabase.rpc('end_dungeon', {
    p_session_id: sessionId,
    p_player_id: playerId,
    p_completed: completed,
    p_session_token: sessionToken,
  });

  if (error) {
    return { success: false, message: parseRpcError(error) };
  }

  return mapEndResult(data as Record<string, unknown>);
}

export async function fetchAvailableDungeons(playerId: string): Promise<AvailableDungeon[]> {
  const status = await fetchDungeonStatus(playerId);
  return status?.availableDungeons ?? [];
}

export async function fetchDungeonStats(playerId: string): Promise<DungeonStats | null> {
  const status = await fetchDungeonStatus(playerId);
  return status?.stats ?? null;
}
