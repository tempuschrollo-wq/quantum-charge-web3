/**
 * 30 idle-hunt monsters — each recycles across player-level brackets.
 * Example: Coral Shark at Lv1-3, again at 13-16, again at 28-31.
 */

import { getIdleMonsterImagePath } from '@/lib/assets/monsterAssets';

export interface IdleMonsterDef {
  id: string;
  name: string;
  emoji: string;
  /** Public URL when custom art exists */
  imagePath?: string;
  family: 'Beast' | 'Undead' | 'Elemental' | 'Shadow' | 'Aquatic';
  baseHp: number;
  goldMin: number;
  goldMax: number;
  expMin: number;
  expMax: number;
  /** Player level ranges where this species can roll */
  spawnBrackets: [number, number][];
}

function b(lo: number, hi = lo): [number, number] {
  return [lo, hi];
}

function mob(
  def: Omit<IdleMonsterDef, 'imagePath'> & { imagePath?: string },
): IdleMonsterDef {
  return { ...def, imagePath: def.imagePath ?? getIdleMonsterImagePath(def.id) };
}

export const IDLE_MONSTERS: IdleMonsterDef[] = [
  mob({ id: 'coral-shark', name: 'Coral Shark', emoji: '🦈', family: 'Aquatic', baseHp: 28, goldMin: 2, goldMax: 5, expMin: 1, expMax: 3, spawnBrackets: [b(1, 3), b(13, 16), b(28, 31)] }),
  mob({ id: 'slime-ling', name: 'Slime Ling', emoji: '🟢', family: 'Elemental', baseHp: 18, goldMin: 1, goldMax: 3, expMin: 1, expMax: 2, spawnBrackets: [b(1, 4), b(12, 15), b(27, 30)] }),
  mob({ id: 'cave-bat', name: 'Cave Bat', emoji: '🦇', family: 'Beast', baseHp: 22, goldMin: 2, goldMax: 4, expMin: 1, expMax: 2, spawnBrackets: [b(1, 5), b(14, 17), b(29, 32)] }),
  mob({ id: 'ember-rat', name: 'Ember Rat', emoji: '🐀', family: 'Beast', baseHp: 20, goldMin: 2, goldMax: 4, expMin: 1, expMax: 2, spawnBrackets: [b(2, 6), b(15, 18), b(30, 33)] }),
  mob({ id: 'frost-hare', name: 'Frost Hare', emoji: '🐰', family: 'Beast', baseHp: 24, goldMin: 2, goldMax: 5, expMin: 2, expMax: 3, spawnBrackets: [b(3, 7), b(16, 19), b(31, 34)] }),
  mob({ id: 'void-wisp', name: 'Void Wisp', emoji: '👻', family: 'Shadow', baseHp: 26, goldMin: 3, goldMax: 6, expMin: 2, expMax: 4, spawnBrackets: [b(4, 8), b(17, 20), b(32, 35)] }),
  mob({ id: 'rock-crab', name: 'Rock Crab', emoji: '🦀', family: 'Aquatic', baseHp: 32, goldMin: 3, goldMax: 6, expMin: 2, expMax: 4, spawnBrackets: [b(5, 9), b(18, 21), b(33, 36)] }),
  mob({ id: 'shade-lurker', name: 'Shade Lurker', emoji: '👤', family: 'Shadow', baseHp: 30, goldMin: 3, goldMax: 7, expMin: 2, expMax: 4, spawnBrackets: [b(6, 10), b(19, 22), b(34, 37)] }),
  mob({ id: 'spark-mite', name: 'Spark Mite', emoji: '⚡', family: 'Elemental', baseHp: 28, goldMin: 3, goldMax: 6, expMin: 3, expMax: 5, spawnBrackets: [b(7, 11), b(20, 23), b(35, 38)] }),
  mob({ id: 'bone-pup', name: 'Bone Pup', emoji: '🐕', family: 'Undead', baseHp: 34, goldMin: 4, goldMax: 7, expMin: 3, expMax: 5, spawnBrackets: [b(8, 12), b(21, 24), b(36, 39)] }),
  mob({ id: 'toxic-frog', name: 'Toxic Frog', emoji: '🐸', family: 'Beast', baseHp: 30, goldMin: 3, goldMax: 6, expMin: 3, expMax: 4, spawnBrackets: [b(9, 13), b(22, 25), b(37, 40)] }),
  mob({ id: 'cinder-imp', name: 'Cinder Imp', emoji: '😈', family: 'Shadow', baseHp: 36, goldMin: 4, goldMax: 8, expMin: 3, expMax: 6, spawnBrackets: [b(10, 14), b(23, 26), b(38, 41)] }),
  mob({ id: 'reef-serpent', name: 'Reef Serpent', emoji: '🐍', family: 'Aquatic', baseHp: 40, goldMin: 5, goldMax: 9, expMin: 4, expMax: 6, spawnBrackets: [b(11, 15), b(24, 27), b(39, 42)] }),
  mob({ id: 'gloom-spider', name: 'Gloom Spider', emoji: '🕷️', family: 'Beast', baseHp: 38, goldMin: 4, goldMax: 8, expMin: 4, expMax: 5, spawnBrackets: [b(12, 16), b(25, 28), b(40, 43)] }),
  mob({ id: 'arc-wolf', name: 'Arc Wolf', emoji: '🐺', family: 'Beast', baseHp: 42, goldMin: 5, goldMax: 9, expMin: 4, expMax: 7, spawnBrackets: [b(13, 17), b(26, 29), b(41, 44)] }),
  mob({ id: 'grave-moth', name: 'Grave Moth', emoji: '🦋', family: 'Undead', baseHp: 36, goldMin: 4, goldMax: 7, expMin: 4, expMax: 6, spawnBrackets: [b(14, 18), b(27, 30), b(42, 45)] }),
  mob({ id: 'crystal-golem', name: 'Crystal Golem', emoji: '🪨', family: 'Elemental', baseHp: 55, goldMin: 6, goldMax: 11, expMin: 5, expMax: 8, spawnBrackets: [b(15, 19), b(28, 31), b(43, 46)] }),
  mob({ id: 'storm-hawk', name: 'Storm Hawk', emoji: '🦅', family: 'Beast', baseHp: 44, goldMin: 5, goldMax: 10, expMin: 5, expMax: 7, spawnBrackets: [b(16, 20), b(29, 32), b(44, 47)] }),
  mob({ id: 'plague-zombie', name: 'Plague Zombie', emoji: '🧟', family: 'Undead', baseHp: 48, goldMin: 5, goldMax: 10, expMin: 5, expMax: 8, spawnBrackets: [b(17, 21), b(30, 33), b(45, 48)] }),
  mob({ id: 'magma-slug', name: 'Magma Slug', emoji: '🔥', family: 'Elemental', baseHp: 46, goldMin: 6, goldMax: 10, expMin: 5, expMax: 8, spawnBrackets: [b(18, 22), b(31, 34), b(46, 49)] }),
  mob({ id: 'abyss-eel', name: 'Abyss Eel', emoji: '🐟', family: 'Aquatic', baseHp: 50, goldMin: 6, goldMax: 11, expMin: 6, expMax: 9, spawnBrackets: [b(19, 23), b(32, 35), b(47, 50)] }),
  mob({ id: 'night-stalker', name: 'Night Stalker', emoji: '🌑', family: 'Shadow', baseHp: 52, goldMin: 6, goldMax: 12, expMin: 6, expMax: 9, spawnBrackets: [b(20, 24), b(33, 36), b(48, 51)] }),
  mob({ id: 'iron-boar', name: 'Iron Boar', emoji: '🐗', family: 'Beast', baseHp: 58, goldMin: 7, goldMax: 12, expMin: 6, expMax: 10, spawnBrackets: [b(21, 25), b(34, 37), b(49, 52)] }),
  mob({ id: 'specter-knight', name: 'Specter Knight', emoji: '💀', family: 'Undead', baseHp: 62, goldMin: 7, goldMax: 13, expMin: 7, expMax: 10, spawnBrackets: [b(22, 26), b(35, 38), b(50, 53)] }),
  mob({ id: 'quantum-wisp', name: 'Quantum Wisp', emoji: '✨', family: 'Elemental', baseHp: 54, goldMin: 7, goldMax: 12, expMin: 7, expMax: 11, spawnBrackets: [b(23, 27), b(36, 39), b(51, 54)] }),
  mob({ id: 'deep-leviathan', name: 'Deep Leviathan', emoji: '🐋', family: 'Aquatic', baseHp: 70, goldMin: 8, goldMax: 14, expMin: 8, expMax: 12, spawnBrackets: [b(24, 28), b(37, 40), b(52, 55)] }),
  mob({ id: 'void-reaper', name: 'Void Reaper', emoji: '☠️', family: 'Shadow', baseHp: 68, goldMin: 8, goldMax: 15, expMin: 8, expMax: 12, spawnBrackets: [b(25, 29), b(38, 41), b(53, 56)] }),
  mob({ id: 'ancient-treant', name: 'Ancient Treant', emoji: '🌳', family: 'Elemental', baseHp: 75, goldMin: 9, goldMax: 16, expMin: 9, expMax: 13, spawnBrackets: [b(26, 30), b(39, 42), b(54, 57)] }),
  mob({ id: 'crown-hydra', name: 'Crown Hydra', emoji: '🐉', family: 'Beast', baseHp: 80, goldMin: 10, goldMax: 18, expMin: 10, expMax: 15, spawnBrackets: [b(27, 31), b(40, 43), b(55, 58)] }),
  mob({ id: 'quantum-tyrant', name: 'Quantum Tyrant', emoji: '👹', family: 'Shadow', baseHp: 90, goldMin: 12, goldMax: 20, expMin: 12, expMax: 18, spawnBrackets: [b(28, 32), b(41, 44), b(56, 60)] }),
];

export interface SpawnedIdleMob {
  def: IdleMonsterDef;
  hp: number;
  maxHp: number;
  bracketTier: number;
  /** Bumps on each spawn so UI can reset HP bar from full */
  spawnId: number;
}

export function getEligibleIdleMonsters(playerLevel: number): IdleMonsterDef[] {
  return IDLE_MONSTERS.filter((m) =>
    m.spawnBrackets.some(([lo, hi]) => playerLevel >= lo && playerLevel <= hi),
  );
}

export function getBracketTier(def: IdleMonsterDef, playerLevel: number): number {
  for (let i = 0; i < def.spawnBrackets.length; i++) {
    const [lo, hi] = def.spawnBrackets[i];
    if (playerLevel >= lo && playerLevel <= hi) return i;
  }
  return 0;
}

export function rollIdleMonster(playerLevel: number): SpawnedIdleMob | null {
  const pool = getEligibleIdleMonsters(playerLevel);
  if (pool.length === 0) return null;
  const def = pool[Math.floor(Math.random() * pool.length)];
  const tier = getBracketTier(def, playerLevel);
  const tierScale = 1 + tier * 1.1;
  const levelScale = 1 + playerLevel * 0.35;
  const scaledHp = Math.floor(def.baseHp * 4.2 * tierScale * levelScale);
  const minHp = 120 + playerLevel * 28 + tier * 35;
  const maxHp = Math.max(minHp, scaledHp);
  return { def, hp: maxHp, maxHp, bracketTier: tier, spawnId: 0 };
}

export function formatBrackets(def: IdleMonsterDef): string {
  return def.spawnBrackets.map(([lo, hi]) => (lo === hi ? `Lv.${lo}` : `Lv.${lo}-${hi}`)).join(' · ');
}

export function getIdleMonsterById(id: string): IdleMonsterDef | undefined {
  return IDLE_MONSTERS.find((m) => m.id === id);
}
