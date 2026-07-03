import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  endDungeonInDb,
  endSpdRunInDb,
  fetchDungeonStatus,
  startDungeonInDb,
} from '@/lib/api';
import { isSupabaseConfigured } from '@/lib/supabase';
import type {
  ActiveDungeonSession,
  DungeonPotionUse,
  DungeonStatus,
  EndDungeonResult,
  StartDungeonResult,
} from '@/types/dungeon';
import type { PlayerPotions } from '@/types/potion';
import { DUNGEON_ENERGY_COST } from '@/types/energy';
import { usePlayerStore } from '@/stores/playerStore';
import {
  applyDemoSustain,
  buildAvailableDungeons,
  DUNGEON_COOLDOWN_MINUTES,
  DUNGEON_MAX_DURATION_SECONDS,
  DUNGEON_MOB_SPAWN_SECONDS,
  DUNGEON_MOBS_REQUIRED,
  HEALTH_PACK_PRICE,
  MANA_PACK_PRICE,
  POTION_PACK_SIZE,
  rollClearQuc,
  rollMobKillRewards,
  SPD_MAX_DURATION_SECONDS,
} from '@/utils/dungeon';
import { previewSpdGoldExp, previewSpdQucReward } from '@/lib/spd/rewards';
import type { SpdRunEndPayload } from '@/lib/spd/messages';
import { gateTargetDepth } from '@/lib/spd/heroBridge';
import { buildDemoEnergyStatus, grantEnergyFromExp } from '@/utils/energy';
import { getPlayerMaxEnergy } from '@/utils/playerEnergy';
import { getMinGearLevelForDungeon } from '@/utils/gear';

const POLL_INTERVAL_MS = 3000;

interface DemoSession extends ActiveDungeonSession {
  lastTickAt: number;
  demoHealthPotion: number;
  demoManaPotion: number;
  recentPotionUses: DungeonPotionUse[];
  runMode: 'spd' | 'idle';
}

function withLiveTimer(session: ActiveDungeonSession): ActiveDungeonSession {
  const elapsed = Math.floor((Date.now() - new Date(session.startedAt).getTime()) / 1000);
  return {
    ...session,
    elapsedSeconds: elapsed,
    timeRemainingSeconds: Math.max(0, session.maxDurationSeconds - elapsed),
    canComplete: session.totalMobsKilled >= session.mobsRequired,
  };
}

function pushDemoPotionUse(
  session: DemoSession,
  type: 'health' | 'mana',
): void {
  session.recentPotionUses.unshift({
    potionType: type,
    sessionHp: session.sessionHp,
    sessionMana: session.sessionMana,
    usedAt: new Date().toISOString(),
  });
  session.recentPotionUses = session.recentPotionUses.slice(0, 10);
}

export function useDungeon() {
  const player = usePlayerStore((s) => s.player);
  const gears = usePlayerStore((s) => s.gears);
  const isOfflineMode = usePlayerStore((s) => s.isOfflineMode);
  const demoCooldownUntil = usePlayerStore((s) => s.demoCooldownUntil);
  const applyDungeonClear = usePlayerStore((s) => s.applyDungeonClear);
  const applyPlayerUpdate = usePlayerStore((s) => s.applyPlayerUpdate);
  const setDemoCooldownUntil = usePlayerStore((s) => s.setDemoCooldownUntil);

  const [status, setStatus] = useState<DungeonStatus | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isActioning, setIsActioning] = useState(false);
  const [lastResult, setLastResult] = useState<EndDungeonResult | null>(null);
  const [clockTick, setClockTick] = useState(0);

  const demoSessionRef = useRef<DemoSession | null>(null);
  const sessionTokenRef = useRef<string | null>(null);

  const resolveSessionToken = useCallback(
    (session?: ActiveDungeonSession | null): string | null =>
      sessionTokenRef.current ?? session?.sessionToken ?? null,
    [],
  );

  const playerMinGear = Math.min(
    gears.weapon.level,
    gears.helmet.level,
    gears.armor.level,
    gears.boots.level,
  );

  const defaultPotions = (): PlayerPotions => ({
    healthPotion: player?.healthPotion ?? 0,
    manaPotion: player?.manaPotion ?? 0,
    healthPackPrice: HEALTH_PACK_PRICE,
    manaPackPrice: MANA_PACK_PRICE,
    packSize: POTION_PACK_SIZE,
  });

  const demoEnergy = useCallback(() => {
    if (!player) return null;
    return buildDemoEnergyStatus(
      player.energy,
      player.expEnergyBuffer,
      demoCooldownUntil,
      getPlayerMaxEnergy(player),
    );
  }, [player, demoCooldownUntil]);

  const syncDemoTicks = useCallback(() => {
    const session = demoSessionRef.current;
    if (!session || !player) return;

    const now = Date.now();
    const elapsedTotal = (now - new Date(session.startedAt).getTime()) / 1000;

    if (elapsedTotal >= DUNGEON_MAX_DURATION_SECONDS) return;

    const elapsed = (now - session.lastTickAt) / 1000;
    if (elapsed < session.mobSpawnSeconds || session.totalMobsKilled >= DUNGEON_MOBS_REQUIRED) {
      return;
    }

    const newMobs = Math.min(
      Math.floor(elapsed / session.mobSpawnSeconds),
      DUNGEON_MOBS_REQUIRED - session.totalMobsKilled,
    );

    for (let i = 0; i < newMobs; i++) {
      const rewards = rollMobKillRewards(session.dungeonLevel);
      const hpUsedBefore = session.healthPotionsUsed;
      const mpUsedBefore = session.manaPotionsUsed;
      session.totalMobsKilled += 1;
      session.goldEarned += rewards.gold;
      session.expEarned += rewards.exp;
      applyDemoSustain({
        sessionHp: session.sessionHp,
        sessionMana: session.sessionMana,
        healthPotion: session.demoHealthPotion,
        manaPotion: session.demoManaPotion,
        healthPotionsUsed: session.healthPotionsUsed,
        manaPotionsUsed: session.manaPotionsUsed,
        dungeonLevel: session.dungeonLevel,
      });
      if (session.healthPotionsUsed > hpUsedBefore) pushDemoPotionUse(session, 'health');
      if (session.manaPotionsUsed > mpUsedBefore) pushDemoPotionUse(session, 'mana');
    }
    session.lastTickAt = now;
  }, [player]);

  const buildDemoStatus = useCallback((): DungeonStatus => {
    const now = Date.now();
    const onCooldown = demoCooldownUntil > now;
    const session = demoSessionRef.current;
    let timeoutResult: EndDungeonResult | null = null;

    if (session) {
      const maxDuration =
        session.runMode === 'spd' ? SPD_MAX_DURATION_SECONDS : DUNGEON_MAX_DURATION_SECONDS;
      const elapsed = Math.floor((now - new Date(session.startedAt).getTime()) / 1000);
      session.elapsedSeconds = elapsed;
      session.timeRemainingSeconds = Math.max(0, maxDuration - elapsed);
      session.canComplete =
        session.runMode === 'spd'
          ? false
          : session.totalMobsKilled >= session.mobsRequired;

      if (session.runMode !== 'spd' && elapsed >= DUNGEON_MAX_DURATION_SECONDS && player) {
        const newGold = player.gold + session.goldEarned;
        const newExp = player.exp + session.expEarned;
        const energyGrant = grantEnergyFromExp(
          player.energy,
          player.expEnergyBuffer,
          session.expEarned,
          getPlayerMaxEnergy(player),
        );
        applyDungeonClear({
          gold: newGold,
          qucBalance: player.qucBalance,
          exp: newExp,
          healthPotion: session.demoHealthPotion,
          manaPotion: session.demoManaPotion,
          energy: energyGrant.energy,
          expEnergyBuffer: energyGrant.expEnergyBuffer,
        });
        setDemoCooldownUntil(now + DUNGEON_COOLDOWN_MINUTES * 60 * 1000);
        timeoutResult = {
          success: true,
          message: 'Time expired! (Demo)',
          status: 'timeout',
          cleared: false,
          goldEarned: session.goldEarned,
          expEarned: session.expEarned,
          totalMobsKilled: session.totalMobsKilled,
          energyGained: energyGrant.energyGained,
        };
        demoSessionRef.current = null;
      }
    }

    const active = demoSessionRef.current
      ? {
          ...demoSessionRef.current,
          recentPotionUses: demoSessionRef.current.recentPotionUses,
        }
      : null;
    const energy = demoEnergy();

    return {
      onCooldown: demoCooldownUntil > now,
      cooldownEndsAt: onCooldown ? new Date(demoCooldownUntil).toISOString() : null,
      cooldownSecondsRemaining: onCooldown
        ? Math.ceil((demoCooldownUntil - now) / 1000)
        : 0,
      energy,
      activeSession: active,
      availableDungeons: buildAvailableDungeons(playerMinGear),
      stats: status?.stats ?? null,
      potions: defaultPotions(),
      timeoutResult,
    };
  }, [
    playerMinGear,
    status?.stats,
    player,
    applyDungeonClear,
    demoCooldownUntil,
    setDemoCooldownUntil,
    demoEnergy,
  ]);

  const applyEndResult = useCallback(
    (result: EndDungeonResult) => {
      if (result.success && result.newGold !== undefined && player) {
        applyDungeonClear({
          gold: result.newGold,
          qucBalance: result.newQucBalance ?? player.qucBalance,
          exp: result.newExp ?? player.exp,
          level: result.newLevel,
          healthPotion: result.newHealthPotion,
          manaPotion: result.newManaPotion,
          energy: result.newEnergy,
          expEnergyBuffer: result.expEnergyBuffer,
        });
      }
      setLastResult(result);
    },
    [player, applyDungeonClear],
  );

  const refreshStatus = useCallback(async () => {
    if (!player) {
      setStatus(null);
      return;
    }

    if (isOfflineMode || !isSupabaseConfigured) {
      syncDemoTicks();
      const demo = buildDemoStatus();
      if (demo.timeoutResult) applyEndResult(demo.timeoutResult);
      setStatus(demo);
      return;
    }

    const data = await fetchDungeonStatus(player.id);
    if (data) {
      if (data.activeSession?.sessionToken) {
        sessionTokenRef.current = data.activeSession.sessionToken;
      } else if (!data.activeSession) {
        sessionTokenRef.current = null;
      }
      if (data.timeoutResult) applyEndResult(data.timeoutResult);
      if (data.energy) {
        applyPlayerUpdate({
          energy: data.energy.energy,
          expEnergyBuffer: data.energy.expEnergyBuffer,
        });
      }
      if (data.potions) {
        applyPlayerUpdate({
          healthPotion: data.potions.healthPotion,
          manaPotion: data.potions.manaPotion,
        });
      }
      setStatus(data);
    }
  }, [player, isOfflineMode, syncDemoTicks, buildDemoStatus, applyEndResult, applyPlayerUpdate]);

  useEffect(() => {
    if (!player) {
      setStatus(null);
      return;
    }
    setIsLoading(true);
    refreshStatus().finally(() => setIsLoading(false));
  }, [player?.id]);

  useEffect(() => {
    if (!player) return;
    const needsPoll = status?.activeSession || status?.onCooldown;
    if (!needsPoll) return;
    const id = setInterval(refreshStatus, POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [player, status?.activeSession, status?.onCooldown, refreshStatus]);

  // Smooth 1s timer between server polls while a run is active
  useEffect(() => {
    if (!status?.activeSession) return;
    const id = setInterval(() => setClockTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [status?.activeSession?.sessionId]);

  const activeSession = useMemo(() => {
    const raw = status?.activeSession;
    if (!raw) return null;
    return withLiveTimer(raw);
  }, [status?.activeSession, clockTick]);

  // Finalize timeout promptly when local timer reaches zero
  useEffect(() => {
    if (activeSession?.timeRemainingSeconds === 0 && status?.activeSession) {
      refreshStatus();
    }
  }, [activeSession?.timeRemainingSeconds, status?.activeSession, refreshStatus]);

  const startDungeon = useCallback(
    async (dungeonLevel: number): Promise<StartDungeonResult> => {
      if (!player) return { success: false, message: 'Connect wallet first.' };
      if (status?.onCooldown) return { success: false, message: 'Cooldown active.' };
      if (status?.activeSession) return { success: false, message: 'Already in dungeon.' };

      const energyOk = status?.energy?.hasEnoughEnergy ?? player.energy >= DUNGEON_ENERGY_COST;
      if (!energyOk) {
        return {
          success: false,
          message: `Not enough energy. Need ${DUNGEON_ENERGY_COST} to enter.`,
        };
      }

      const required = getMinGearLevelForDungeon(dungeonLevel);
      if (playerMinGear < required) {
        return { success: false, message: `Need Gear Lv.${required}+.` };
      }

      setIsActioning(true);
      setLastResult(null);

      try {
        if (isOfflineMode || !isSupabaseConfigured) {
          const startedAt = new Date().toISOString();
          applyPlayerUpdate({ energy: player.energy - DUNGEON_ENERGY_COST });
          demoSessionRef.current = {
            sessionId: `demo-${Date.now()}`,
            dungeonLevel,
            startedAt,
            totalMobsKilled: 0,
            mobsRequired: 0,
            goldEarned: 0,
            expEarned: 0,
            gearLevelAtStart: playerMinGear,
            mobSpawnSeconds: DUNGEON_MOB_SPAWN_SECONDS,
            maxDurationSeconds: SPD_MAX_DURATION_SECONDS,
            timeRemainingSeconds: SPD_MAX_DURATION_SECONDS,
            sessionHp: 100,
            sessionMana: 100,
            healthPotionsUsed: 0,
            manaPotionsUsed: 0,
            canComplete: false,
            elapsedSeconds: 0,
            lastTickAt: Date.now(),
            demoHealthPotion: player.healthPotion,
            demoManaPotion: player.manaPotion,
            recentPotionUses: [],
            runMode: 'spd',
          };
          await refreshStatus();
          return {
            success: true,
            message: 'Dungeon started! (Demo)',
            sessionId: demoSessionRef.current.sessionId,
            dungeonLevel,
            mobsRequired: 0,
            newEnergy: player.energy - DUNGEON_ENERGY_COST,
            energySpent: DUNGEON_ENERGY_COST,
          };
        }

        const result = await startDungeonInDb(player.id, dungeonLevel);
        if (result.success) {
          if (result.sessionToken) sessionTokenRef.current = result.sessionToken;
          if (result.newEnergy !== undefined) {
            applyPlayerUpdate({ energy: result.newEnergy });
          }
          await refreshStatus();
        }
        return result;
      } finally {
        setIsActioning(false);
      }
    },
    [player, playerMinGear, status, isOfflineMode, refreshStatus, applyPlayerUpdate],
  );

  const endSpdDungeon = useCallback(
    async (payload: SpdRunEndPayload): Promise<EndDungeonResult> => {
      const session = status?.activeSession;
      if (!player || !session) {
        return { success: false, message: 'No active session.' };
      }

      setIsActioning(true);
      try {
        if (isOfflineMode || !isSupabaseConfigured) {
          const { gold, exp } = previewSpdGoldExp(
            session.dungeonLevel,
            payload.depth,
            payload.kills,
            payload.gold,
          );
          const quc = previewSpdQucReward(
            session.dungeonLevel,
            payload.depth,
            payload.kills,
            payload.cleared,
          );
          const cleared =
            payload.cleared || payload.depth >= gateTargetDepth(session.dungeonLevel);
          const newExp = player.exp + exp;
          const energyGrant = grantEnergyFromExp(
            player.energy,
            player.expEnergyBuffer,
            exp,
            getPlayerMaxEnergy(player),
          );

          const result: EndDungeonResult = {
            success: true,
            message: quc > 0 ? `+${quc} $QUC (Demo)` : 'Run ended (Demo)',
            status: payload.cleared ? 'completed' : 'abandoned',
            cleared,
            dungeonLevel: session.dungeonLevel,
            spdDepth: payload.depth,
            spdKills: payload.kills,
            totalMobsKilled: payload.kills,
            goldEarned: gold,
            expEarned: exp,
            qucEarned: quc,
            newGold: player.gold + gold,
            newQucBalance: player.qucBalance + quc,
            newExp,
            newEnergy: energyGrant.energy,
            energyGained: energyGrant.energyGained,
            expEnergyBuffer: energyGrant.expEnergyBuffer,
          };

          demoSessionRef.current = null;
          setDemoCooldownUntil(Date.now() + DUNGEON_COOLDOWN_MINUTES * 60 * 1000);
          applyEndResult(result);
          await refreshStatus();
          return result;
        }

        const sessionToken = resolveSessionToken(session);
        if (!sessionToken) {
          return { success: false, message: 'Session token missing. Refresh and try again.' };
        }

        const result = await endSpdRunInDb({
          sessionId: session.sessionId,
          playerId: player.id,
          sessionToken,
          depth: payload.depth,
          kills: payload.kills,
          gold: payload.gold,
          cleared: payload.cleared,
        });
        if (result.success) {
          sessionTokenRef.current = null;
          applyEndResult(result);
        } else {
          setLastResult(result);
        }
        await refreshStatus();
        return result;
      } finally {
        setIsActioning(false);
      }
    },
    [
      player,
      status?.activeSession,
      isOfflineMode,
      resolveSessionToken,
      applyEndResult,
      refreshStatus,
      setDemoCooldownUntil,
      setLastResult,
    ],
  );

  const endDungeon = useCallback(
    async (completed: boolean): Promise<EndDungeonResult> => {
      const session = status?.activeSession;
      if (!player || !session) {
        return { success: false, message: 'No active session.' };
      }

      setIsActioning(true);
      try {
        if (isOfflineMode || !isSupabaseConfigured) {
          syncDemoTicks();
          const demo = demoSessionRef.current;
          if (!demo) return { success: false, message: 'Session lost.' };

          const cleared = completed && demo.totalMobsKilled >= demo.mobsRequired;
          const quc = cleared ? rollClearQuc(demo.dungeonLevel) : 0;
          const newExp = player.exp + demo.expEarned;
          const energyGrant = grantEnergyFromExp(
            player.energy,
            player.expEnergyBuffer,
            demo.expEarned,
            getPlayerMaxEnergy(player),
          );

          const result: EndDungeonResult = {
            success: true,
            message: cleared ? `Cleared! +${quc} $QUC (Demo)` : 'Ended (Demo)',
            status: cleared ? 'completed' : 'abandoned',
            cleared,
            dungeonLevel: demo.dungeonLevel,
            totalMobsKilled: demo.totalMobsKilled,
            goldEarned: demo.goldEarned,
            expEarned: demo.expEarned,
            qucEarned: quc,
            healthPotionsUsed: demo.healthPotionsUsed,
            manaPotionsUsed: demo.manaPotionsUsed,
            newGold: player.gold + demo.goldEarned,
            newQucBalance: player.qucBalance + quc,
            newExp,
            newEnergy: energyGrant.energy,
            energyGained: energyGrant.energyGained,
            expEnergyBuffer: energyGrant.expEnergyBuffer,
            newHealthPotion: demo.demoHealthPotion,
            newManaPotion: demo.demoManaPotion,
          };

          demoSessionRef.current = null;
          setDemoCooldownUntil(Date.now() + DUNGEON_COOLDOWN_MINUTES * 60 * 1000);
          applyEndResult(result);
          await refreshStatus();
          return result;
        }

        const sessionToken = resolveSessionToken(session);
        if (!sessionToken) {
          return { success: false, message: 'Session token missing. Refresh and try again.' };
        }

        const result = await endDungeonInDb(
          session.sessionId,
          player.id,
          completed,
          sessionToken,
        );
        if (result.success) {
          sessionTokenRef.current = null;
          applyEndResult(result);
        }
        await refreshStatus();
        return result;
      } finally {
        setIsActioning(false);
      }
    },
    [
      player,
      status?.activeSession,
      isOfflineMode,
      syncDemoTicks,
      resolveSessionToken,
      applyEndResult,
      refreshStatus,
      setDemoCooldownUntil,
    ],
  );

  const livePotions = (): PlayerPotions => {
    const base = status?.potions ?? defaultPotions();
    const demo = demoSessionRef.current;
    if (demo && (isOfflineMode || !isSupabaseConfigured)) {
      return {
        ...base,
        healthPotion: demo.demoHealthPotion,
        manaPotion: demo.demoManaPotion,
      };
    }
    return base;
  };

  return {
    dungeons: status?.availableDungeons?.length
      ? status.availableDungeons
      : buildAvailableDungeons(playerMinGear),
    stats: status?.stats ?? null,
    status,
    potions: livePotions(),
    energyStatus: status?.energy ?? demoEnergy(),
    activeSession,
    onCooldown: status?.onCooldown ?? false,
    cooldownSecondsRemaining: status?.cooldownSecondsRemaining ?? 0,
    canEnterDungeon: status?.energy?.canEnterDungeon ?? false,
    isLoading,
    isActioning,
    lastResult,
    playerMinGear,
    startDungeon,
    endDungeon,
    endSpdDungeon,
    reload: refreshStatus,
  };
}
