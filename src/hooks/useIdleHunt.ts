import { useCallback, useEffect, useRef, useState } from 'react';
import type { SpawnedIdleMob } from '@/data/idleMonsters';
import { rollIdleMonster } from '@/data/idleMonsters';
import { usePlayerStore } from '@/stores/playerStore';
import { applyFoodBuffToStats } from '@/utils/buffs';
import { getAverageGearLevel } from '@/utils/gear';

const TICK_MS = 100;

export function useIdleHunt() {
  const player = usePlayerStore((s) => s.player);
  const gears = usePlayerStore((s) => s.gears);
  const applyPlayerUpdate = usePlayerStore((s) => s.applyPlayerUpdate);
  const consumeFoodBuffRun = usePlayerStore((s) => s.consumeFoodBuffRun);

  const [mob, setMob] = useState<SpawnedIdleMob | null>(null);
  const [sessionKills, setSessionKills] = useState(0);
  const [totalKills, setTotalKills] = useState(0);
  const [log, setLog] = useState<string | null>(null);
  const [running, setRunning] = useState(true);
  const sessionBuffUsed = useRef(false);
  const mobRef = useRef<SpawnedIdleMob | null>(null);

  const computeDps = useCallback(() => {
    if (!player?.baseStats || !player.archetype) return 5;
    const buffed = applyFoodBuffToStats(player.baseStats, player.activeFoodBuff);
    const gear = getAverageGearLevel(gears);
    const archMult =
      player.archetype === 'fighter' ? 1.2 : player.archetype === 'mage' ? 1.15 : 1.1;
    return Math.max(
      3,
      (buffed.attack + buffed.intelligence * 0.25 + gears.weapon.attack + gear * 2) *
        archMult *
        0.35,
    );
  }, [player, gears]);

  const spawn = useCallback(() => {
    const level = player?.level ?? 1;
    const next = rollIdleMonster(level);
    mobRef.current = next;
    setMob(next);
  }, [player?.level]);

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

    applyPlayerUpdate({ gold: player.gold + gold, exp: player.exp + exp });
    setSessionKills((k) => k + 1);
    setTotalKills((k) => k + 1);
    setLog(`+${gold} Gold · +${exp} EXP`);
    spawn();
  }, [player, applyPlayerUpdate, consumeFoodBuffRun, spawn]);

  useEffect(() => {
    if (!mob) spawn();
  }, [mob, spawn]);

  useEffect(() => {
    if (!running || !player) return;
    const id = setInterval(() => {
      const current = mobRef.current;
      if (!current) return;
      const dps = computeDps();
      const dmg = dps * (TICK_MS / 1000);
      const nextHp = current.hp - dmg;
      if (nextHp <= 0) {
        onKill();
      } else {
        const updated = { ...current, hp: nextHp };
        mobRef.current = updated;
        setMob(updated);
      }
    }, TICK_MS);
    return () => clearInterval(id);
  }, [running, player, computeDps, onKill]);

  useEffect(() => {
    sessionBuffUsed.current = false;
    spawn();
  }, [player?.level, spawn]);

  const dps = computeDps();

  return {
    mob,
    dps,
    sessionKills,
    totalKills,
    log,
    running,
    setRunning,
    playerLevel: player?.level ?? 1,
  };
}
