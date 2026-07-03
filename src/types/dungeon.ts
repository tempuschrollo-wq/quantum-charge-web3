export interface AvailableDungeon {
  dungeonLevel: number;
  name: string;
  difficulty: string;
  minGearLevel: number;
  playerMinGear: number;
  isUnlocked: boolean;
  /** Gold per minute while idling (display) */
  goldPerMinMin: number;
  goldPerMinMax: number;
  expPerMinMin: number;
  expPerMinMax: number;
  /** $QUC on successful clear */
  qucClearMin: number;
  qucClearMax: number;
  /** SPD gate target depth for $QUC payout */
  targetDepth?: number;
  mobsRequired: number;
  mobSpawnSeconds: number;
  maxDurationSeconds: number;
}

export interface DungeonPotionUse {
  potionType: 'health' | 'mana';
  sessionHp: number;
  sessionMana: number;
  usedAt: string;
}

export interface ActiveDungeonSession {
  sessionId: string;
  /** HMAC token — required to end session via RPC */
  sessionToken?: string;
  dungeonLevel: number;
  startedAt: string;
  totalMobsKilled: number;
  mobsRequired: number;
  goldEarned: number;
  expEarned: number;
  gearLevelAtStart: number;
  mobSpawnSeconds: number;
  canComplete: boolean;
  elapsedSeconds: number;
  maxDurationSeconds: number;
  timeRemainingSeconds: number;
  sessionHp: number;
  sessionMana: number;
  healthPotionsUsed: number;
  manaPotionsUsed: number;
  recentPotionUses?: DungeonPotionUse[];
}

export interface DungeonLogEntry {
  id: string;
  dungeonLevel: number;
  cleared: boolean;
  goldReward: number;
  qucReward: number;
  gearLevelAtPlay: number | null;
  playedAt: string;
}

export interface DungeonStats {
  highestCleared: number;
  totalClears: number;
  dungeonLevelUnlocked: number;
  recentLogs: DungeonLogEntry[];
}

export interface DungeonStatus {
  onCooldown: boolean;
  cooldownEndsAt: string | null;
  cooldownSecondsRemaining: number;
  energy: import('@/types/energy').EnergyStatus | null;
  activeSession: ActiveDungeonSession | null;
  availableDungeons: AvailableDungeon[];
  stats: DungeonStats | null;
  potions: import('@/types/potion').PlayerPotions | null;
  timeoutResult?: EndDungeonResult | null;
}

export interface StartDungeonResult {
  success: boolean;
  message: string;
  sessionId?: string;
  sessionToken?: string;
  dungeonLevel?: number;
  mobsRequired?: number;
  mobSpawnSeconds?: number;
  newEnergy?: number;
  energySpent?: number;
}

export interface EndDungeonResult {
  success: boolean;
  message: string;
  status?: 'completed' | 'abandoned' | 'timeout';
  cleared?: boolean;
  dungeonLevel?: number;
  spdDepth?: number;
  spdKills?: number;
  totalMobsKilled?: number;
  goldEarned?: number;
  expEarned?: number;
  qucEarned?: number;
  healthPotionsUsed?: number;
  manaPotionsUsed?: number;
  newHealthPotion?: number;
  newManaPotion?: number;
  newGold?: number;
  newQucBalance?: number;
  newExp?: number;
  newLevel?: number;
  newEnergy?: number;
  energyGained?: number;
  expEnergyBuffer?: number;
  cooldownEndsAt?: string;
}

/** @deprecated Use EndDungeonResult */
export interface ClearDungeonResult extends EndDungeonResult {
  goldReward?: number;
  qucReward?: number;
  expReward?: number;
}
