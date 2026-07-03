import { useCallback, useEffect, useRef, useState } from 'react';
import type { SpawnedIdleMob } from '@/data/idleMonsters';
import { rollIdleMonster } from '@/data/idleMonsters';
import { applyMonsterFieldKill } from '@/lib/api';
import { isSupabaseConfigured } from '@/lib/supabase';
import { usePlayerStore } from '@/stores/playerStore';
import { applyFoodBuffToStats } from '@/utils/buffs';
import { getAverageGearLevel } from '@/utils/gear';

const ATTACK_INTERVAL_MS = 720;
const CRIT_CHANCE = 0.18;
const CRIT_MULT = 1.75;

export interface HuntDamageHit {
  id: number;
  amount: number;
  isCrit: boolean;
  side: 'player' | 'mob';
}

export function useIdleHunt() {
  const player = usePlayerStore((s) => s.player);
  const gears = usePlayerStore((s) => s.gears);
  const isOfflineMode = usePlayerStore((s) => s.isOfflineMode);
  const applyPlayerUpdate = usePlayerStore((s) => s.applyPlayerUpdate);
  const consumeFoodBuffRun = usePlayerStore((s) => s.consumeFoodBuffRun);

  const [mob, setMob] = useState<SpawnedIdleMob | null>(null);
  const [sessionKills, setSessionKills] = useState(0);
  const [log, setLog] = useState<string | null>(null);
  const [running, setRunning] = useState(true);
  const [hits, setHits] = useState<HuntDamageHit[]>([]);
  const sessionBuffUsed = useRef(false);
  const mobRef = useRef<SpawnedIdleMob | null>(null);
  const hitId = useRef(0);
  const spawnId = useRef(0);
  const persistQueue = useRef(Promise.resolve());

  const computeHitDamage = useCallback(() => {
    if (!player?.baseStats || !player.archetype) return { damage: 12, isCrit: false };
    const buffed = applyFoodBuffToStats(player.baseStats, player.activeFoodBuff);
    const gear = getAverageGearLevel(gears);
    const archMult =
      player.archetype === 'fighter' ? 1.2 : player.archetype === 'mage' ? 1.15 : 1.1;
    const base = Math.round(
      (buffed.attack + buffed.intelligence * 0.35 + gears.weapon.attack + gear * 3) * archMult,
    );
    const variance = 0.88 + Math.random() * 0.24;
    const isCrit = Math.random() < CRIT_CHANCE;
    const damage = Math.max(8, Math.round(base * variance * (isCrit ? CRIT_MULT : 1)));
    return { damage, isCrit };
  }, [player, gears]);

  const pushHit = useCallback((amount: number, isCrit: boolean) => {
    const id = ++hitId.current;
    setHits((prev) => [...prev.slice(-5), { id, amount, isCrit, side: 'player' }]);
    window.setTimeout(() => {
      setHits((prev) => prev.filter((h) => h.id !== id));
    }, 900);
  }, []);

  const spawn = useCallback(() => {
    const level = player?.level ?? 1;
    const rolled = rollIdleMonster(level);
    if (!rolled) {
      mobRef.current = null;
      setMob(null);
      return;
    }
    const next = { ...rolled, spawnId: ++spawnId.current };
    mobRef.current = next;
    setMob(next);
  }, [player?.level]);

  const persistKill = useCallback(
    (playerId: string, gold: number, exp: number) => {
      persistQueue.current = persistQueue.current
        .then(async () => {
          const result = await applyMonsterFieldKill(playerId, gold, exp);
          if (!result.success) {
            console.warn('[IdleHunt] persist failed:', result.message);
            return;
          }
          applyPlayerUpdate({
            gold: result.data.gold,
            exp: result.data.exp,
            level: result.data.level,
            totalMobKills: result.data.totalMobKills,
            ...(result.data.energy !== undefined ? { energy: result.data.energy } : {}),
            ...(result.data.expEnergyBuffer !== undefined
              ? { expEnergyBuffer: result.data.expEnergyBuffer }
              : {}),
          });
        })
        .catch((err) => {
          console.warn('[IdleHunt] persist error:', err);
        });
    },
    [applyPlayerUpdate],
  );

  const onKill = useCallback(() => {
    const current = mobRef.current;
    if (!current || !player) return;

    const gold =
      current.def.goldMin +
      Math.floor(Math.random() * (current.def.goldMax - current.def.goldMin + 1)) +
      current.bracketTier * 2;
    const exp =
      current.def.expMin +
      Math.floor(Math.random() * (current.def.expMax - current.def.expMin + 1)) +
      current.bracketTier;

    if (!sessionBuffUsed.current && player.activeFoodBuff) {
      consumeFoodBuffRun();
      sessionBuffUsed.current = true;
    }

    applyPlayerUpdate({
      gold: player.gold + gold,
      exp: player.exp + exp,
      totalMobKills: (player.totalMobKills ?? 0) + 1,
    });
    setSessionKills((k) => k + 1);
    setLog(`+${gold} Gold · +${exp} EXP`);

    if (!isOfflineMode && isSupabaseConfigured) {
      persistKill(player.id, gold, exp);
    }

    spawn();
  }, [player, applyPlayerUpdate, consumeFoodBuffRun, spawn, isOfflineMode, persistKill]);

  useEffect(() => {
    if (!mob) spawn();
  }, [mob, spawn]);

  useEffect(() => {
    if (!running || !player) return;
    const id = setInterval(() => {
      const current = mobRef.current;
      if (!current) return;
      const { damage, isCrit } = computeHitDamage();
      pushHit(damage, isCrit);
      const nextHp = Math.max(0, Math.round(current.hp - damage));
      if (nextHp <= 0) {
        onKill();
      } else {
        const updated = { ...current, hp: nextHp };
        mobRef.current = updated;
        setMob(updated);
      }
    }, ATTACK_INTERVAL_MS);
    return () => clearInterval(id);
  }, [running, player, computeHitDamage, onKill, pushHit]);

  useEffect(() => {
    sessionBuffUsed.current = false;
    spawn();
  }, [player?.level, spawn]);

  return {
    mob,
    hits,
    sessionKills,
    totalKills: player?.totalMobKills ?? 0,
    log,
    running,
    setRunning,
    playerLevel: player?.level ?? 1,
    player,
  };
}
