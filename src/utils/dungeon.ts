import { gateTargetDepth } from '@/lib/spd/heroBridge';
import {
  DUNGEON_MAX_DURATION_SECONDS,
  DUNGEON_MOB_SPAWN_SECONDS,
  DUNGEON_MOBS_REQUIRED,
} from '@/types/potion';
import type { AvailableDungeon } from '@/types/dungeon';
import { getMinGearLevelForDungeon } from '@/utils/gear';

export {
  DUNGEON_MAX_DURATION_SECONDS,
  DUNGEON_MOB_SPAWN_SECONDS,
  DUNGEON_MOBS_REQUIRED,
};

const DIFFICULTIES = [
  'Easy', 'Easy+', 'Medium', 'Medium+', 'Hard',
  'Hard+', 'Very Hard', 'Very Hard+', 'Extreme', 'Nightmare',
] as const;

/** SPD roguelike runs — much longer than legacy idle 5-minute cap */
export const SPD_MAX_DURATION_SECONDS = 5400;

function dungeonEntry(
  dungeonLevel: number,
  name: string,
  goldPerMin: [number, number],
  expPerMin: [number, number],
  qucClear: [number, number],
): Omit<AvailableDungeon, 'playerMinGear' | 'isUnlocked'> {
  return {
    dungeonLevel,
    name,
    difficulty: DIFFICULTIES[dungeonLevel - 1] ?? 'Nightmare',
    minGearLevel: getMinGearLevelForDungeon(dungeonLevel),
    goldPerMinMin: goldPerMin[0],
    goldPerMinMax: goldPerMin[1],
    expPerMinMin: expPerMin[0],
    expPerMinMax: expPerMin[1],
    qucClearMin: qucClear[0],
    qucClearMax: qucClear[1],
    targetDepth: gateTargetDepth(dungeonLevel),
    mobsRequired: 0,
    mobSpawnSeconds: DUNGEON_MOB_SPAWN_SECONDS,
    maxDurationSeconds: SPD_MAX_DURATION_SECONDS,
  };
}

/** 10 dungeon gates — SPD embed runs with depth-based $QUC */
export const DUNGEON_CONFIG: Omit<AvailableDungeon, 'playerMinGear' | 'isUnlocked'>[] = [
  dungeonEntry(1, 'Crystal Cavern', [40, 60], [15, 25], [50, 100]),
  dungeonEntry(2, 'Shadow Depths', [80, 120], [40, 60], [120, 200]),
  dungeonEntry(3, 'Quantum Rift', [150, 200], [80, 120], [300, 500]),
  dungeonEntry(4, 'Void Sanctum', [220, 300], [120, 180], [600, 900]),
  dungeonEntry(5, 'Abyss Core', [350, 450], [200, 280], [1000, 1500]),
  dungeonEntry(6, 'Frost Spire', [480, 620], [300, 400], [1800, 2400]),
  dungeonEntry(7, 'Ember Ruins', [620, 800], [420, 550], [2600, 3400]),
  dungeonEntry(8, 'Storm Peaks', [800, 1000], [580, 720], [3800, 4800]),
  dungeonEntry(9, 'Necropolis', [1000, 1300], [780, 950], [5500, 7000]),
  dungeonEntry(10, 'Quantum Throne', [1300, 1700], [1000, 1250], [8000, 12000]),
];

export const DUNGEON_COOLDOWN_MINUTES = 30;

export const POTION_PACK_SIZE = 20;
export const HEALTH_PACK_PRICE = 800;
export const MANA_PACK_PRICE = 600;

export function buildAvailableDungeons(playerMinGear: number): AvailableDungeon[] {
  return DUNGEON_CONFIG.map((d) => ({
    ...d,
    minGearLevel: getMinGearLevelForDungeon(d.dungeonLevel),
    playerMinGear,
    isUnlocked: playerMinGear >= getMinGearLevelForDungeon(d.dungeonLevel),
  }));
}

export function formatRewardRange(min: number, max: number, suffix = ''): string {
  return `${min.toLocaleString()}-${max.toLocaleString()}${suffix ? ` ${suffix}` : ''}`;
}

export function formatCooldown(seconds: number): string {
  if (seconds <= 0) return 'Ready';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}m ${s.toString().padStart(2, '0')}s`;
}

export function formatTimeRemaining(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

const MOB_KILL_RANGES: Record<number, { g: [number, number]; e: [number, number] }> = {
  1: { g: [3, 4], e: [1, 2] },
  2: { g: [5, 7], e: [2, 3] },
  3: { g: [8, 11], e: [4, 5] },
  4: { g: [12, 16], e: [6, 8] },
  5: { g: [18, 24], e: [9, 12] },
  6: { g: [24, 32], e: [13, 17] },
  7: { g: [32, 42], e: [18, 23] },
  8: { g: [42, 55], e: [24, 30] },
  9: { g: [55, 72], e: [31, 40] },
  10: { g: [72, 95], e: [41, 52] },
};

const CLEAR_QUC_RANGES: Record<number, [number, number]> = {
  1: [50, 100],
  2: [120, 200],
  3: [300, 500],
  4: [600, 900],
  5: [1000, 1500],
  6: [1800, 2400],
  7: [2600, 3400],
  8: [3800, 4800],
  9: [5500, 7000],
  10: [8000, 12000],
};

export function rollMobKillRewards(dungeonLevel: number): { gold: number; exp: number } {
  const r = MOB_KILL_RANGES[dungeonLevel] ?? MOB_KILL_RANGES[1];
  const roll = (pair: [number, number]) =>
    pair[0] + Math.floor(Math.random() * (pair[1] - pair[0] + 1));
  return { gold: roll(r.g), exp: roll(r.e) };
}

export function rollClearQuc(dungeonLevel: number): number {
  const [min, max] = CLEAR_QUC_RANGES[dungeonLevel] ?? CLEAR_QUC_RANGES[1];
  return min + Math.floor(Math.random() * (max - min + 1));
}

/** Demo sustain: auto-use potions when HP/mana low */
export function applyDemoSustain(session: {
  sessionHp: number;
  sessionMana: number;
  healthPotion: number;
  manaPotion: number;
  healthPotionsUsed: number;
  manaPotionsUsed: number;
  dungeonLevel: number;
}): void {
  const dmg = 5 + session.dungeonLevel * 2 + Math.floor(Math.random() * 4);
  const manaCost = 3 + session.dungeonLevel + Math.floor(Math.random() * 3);
  session.sessionHp = Math.max(0, session.sessionHp - dmg);
  session.sessionMana = Math.max(0, session.sessionMana - manaCost);

  if (session.sessionHp <= 30 && session.healthPotion > 0) {
    session.healthPotion -= 1;
    session.sessionHp = 100;
    session.healthPotionsUsed += 1;
  }
  if (session.sessionMana <= 25 && session.manaPotion > 0) {
    session.manaPotion -= 1;
    session.sessionMana = 100;
    session.manaPotionsUsed += 1;
  }
}
