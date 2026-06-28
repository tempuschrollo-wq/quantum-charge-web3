/** Monster catalog — 10 dungeons × 10 mobs + 1 boss each */

export interface MonsterDefinition {
  id: string;
  name: string;
  dungeonLevel: number;
  levelMin: number;
  levelMax: number;
  emoji: string;
  spritePath?: string;
  isBoss?: boolean;
  family?: string;
}

export const MONSTER_FAMILIES = ['All', 'Undead', 'Beast', 'Elemental', 'Shadow'] as const;
export type MonsterFamily = (typeof MONSTER_FAMILIES)[number];

interface DungeonTheme {
  name: string;
  family: MonsterFamily extends 'All' ? never : Exclude<MonsterFamily, 'All'>;
  bossName: string;
  mobNames: string[];
  emojis: string[];
}

const DUNGEON_THEMES: DungeonTheme[] = [
  {
    name: 'Crystal Cavern',
    family: 'Elemental',
    bossName: 'Crystal Tyrant',
    mobNames: [
      'Slime', 'Bat', 'Shardling', 'Glimmer', 'Spike Crab',
      'Dust Wisp', 'Gem Hopper', 'Prism Mite', 'Quartz Hound', 'Lumen Leech',
    ],
    emojis: ['💎', '🦇', '✨', '🔷', '🦀', '💠', '🐸', '🪲', '🐺', '🩸'],
  },
  {
    name: 'Shadow Depths',
    family: 'Shadow',
    bossName: 'Void Warden',
    mobNames: [
      'Lurker', 'Shade', 'Gloom Bat', 'Night Crawler', 'Murk Sprite',
      'Dusk Fang', 'Hollow Eye', 'Veil Stalker', 'Umbral Hound', 'Grief Wisp',
    ],
    emojis: ['👤', '🌑', '🦇', '🐛', '👻', '🐍', '👁️', '🕷️', '🐺', '💨'],
  },
  {
    name: 'Quantum Rift',
    family: 'Elemental',
    bossName: 'Rift Knight',
    mobNames: [
      'Spark', 'Arc Hound', 'Pulse Mite', 'Ion Slime', 'Flux Bat',
      'Charge Crab', 'Volt Wisp', 'Surge Leech', 'Plasma Fang', 'Nova Sprite',
    ],
    emojis: ['⚡', '🐺', '🪲', '💎', '🦇', '🦀', '✨', '🩸', '🐍', '🔮'],
  },
  {
    name: 'Void Sanctum',
    family: 'Shadow',
    bossName: 'Void Archon',
    mobNames: [
      'Imp', 'Weaver', 'Null Bat', 'Rift Imp', 'Sanctum Shade',
      'Hex Crawler', 'Curse Wisp', 'Doom Eye', 'Abyss Hound', 'Oblivion Mite',
    ],
    emojis: ['😈', '🕷️', '🦇', '👿', '👤', '🐛', '👻', '👁️', '🐺', '🪲'],
  },
  {
    name: 'Abyss Core',
    family: 'Undead',
    bossName: 'Abyss Tyrant',
    mobNames: [
      'Fang', 'Shade', 'Bone Bat', 'Corpse Crawler', 'Grave Wisp',
      'Rot Hound', 'Skull Mite', 'Dread Leech', 'Crypt Imp', 'Death Sprite',
    ],
    emojis: ['🐍', '🌑', '🦇', '🐛', '👻', '🐺', '💀', '🩸', '😈', '☠️'],
  },
  {
    name: 'Frost Spire',
    family: 'Beast',
    bossName: 'Glacier Behemoth',
    mobNames: [
      'Snow Hare', 'Ice Bat', 'Frost Wolf', 'Chill Crab', 'Blizzard Mite',
      'Icicle Sprite', 'Frozen Fang', 'Hail Crawler', 'Permafrost Hound', 'Shiver Wisp',
    ],
    emojis: ['🐰', '🦇', '🐺', '🦀', '🪲', '❄️', '🐍', '🐛', '🐕', '💨'],
  },
  {
    name: 'Ember Ruins',
    family: 'Elemental',
    bossName: 'Inferno Colossus',
    mobNames: [
      'Cinder Slime', 'Ash Bat', 'Magma Hound', 'Flame Crab', 'Ember Mite',
      'Blaze Wisp', 'Scorch Fang', 'Coal Crawler', 'Pyre Leech', 'Heat Sprite',
    ],
    emojis: ['🔥', '🦇', '🐺', '🦀', '🪲', '✨', '🐍', '🐛', '🩸', '💥'],
  },
  {
    name: 'Storm Peaks',
    family: 'Beast',
    bossName: 'Tempest Drake',
    mobNames: [
      'Gale Bat', 'Storm Wolf', 'Thunder Crab', 'Wind Mite', 'Cloud Wisp',
      'Lightning Fang', 'Squall Crawler', 'Gust Hound', 'Rain Leech', 'Vortex Sprite',
    ],
    emojis: ['🦇', '🐺', '🦀', '🪲', '☁️', '⚡', '🐛', '🐕', '🩸', '🌪️'],
  },
  {
    name: 'Necropolis',
    family: 'Undead',
    bossName: 'Lich Sovereign',
    mobNames: [
      'Zombie', 'Skeleton', 'Ghoul Bat', 'Wraith', 'Bone Hound',
      'Crypt Crawler', 'Plague Mite', 'Doom Wisp', 'Grave Fang', 'Specter',
    ],
    emojis: ['🧟', '💀', '🦇', '👻', '🐺', '🐛', '🪲', '💨', '🐍', '👤'],
  },
  {
    name: 'Quantum Throne',
    family: 'Shadow',
    bossName: 'Throne Ascendant',
    mobNames: [
      'Quantum Shade', 'Throne Guard', 'Rift Bat', 'Singularity Mite', 'Void Hound',
      'Paradox Crawler', 'Entropy Wisp', 'Collapse Fang', 'Nexus Leech', 'Omega Sprite',
    ],
    emojis: ['👤', '🛡️', '🦇', '🪲', '🐺', '🐛', '👻', '🐍', '🩸', '🔮'],
  },
];

function buildMonsters(): MonsterDefinition[] {
  const list: MonsterDefinition[] = [];

  DUNGEON_THEMES.forEach((theme, index) => {
    const dungeonLevel = index + 1;
    const baseLevel = (dungeonLevel - 1) * 3 + 1;

    theme.mobNames.forEach((mobName, mobIndex) => {
      const tier = Math.floor(mobIndex / 3);
      list.push({
        id: `d${dungeonLevel}-mob-${mobIndex + 1}`,
        name: `${theme.name.split(' ')[0]} ${mobName}`,
        dungeonLevel,
        levelMin: baseLevel + tier,
        levelMax: baseLevel + tier + 2,
        emoji: theme.emojis[mobIndex] ?? '👾',
        family: theme.family,
      });
    });

    list.push({
      id: `d${dungeonLevel}-boss`,
      name: theme.bossName,
      dungeonLevel,
      levelMin: baseLevel + 3,
      levelMax: baseLevel + 5,
      emoji: '👹',
      family: theme.family,
      isBoss: true,
    });
  });

  return list;
}

export const MONSTERS: MonsterDefinition[] = buildMonsters();

export function getMonstersForDungeon(dungeonLevel: number): MonsterDefinition[] {
  return MONSTERS.filter((m) => m.dungeonLevel === dungeonLevel);
}

export function getRegularMonstersForDungeon(dungeonLevel: number): MonsterDefinition[] {
  return getMonstersForDungeon(dungeonLevel).filter((m) => !m.isBoss);
}

export function getBossForDungeon(dungeonLevel: number): MonsterDefinition | undefined {
  return MONSTERS.find((m) => m.dungeonLevel === dungeonLevel && m.isBoss);
}

export function getMonsterById(id: string): MonsterDefinition | undefined {
  return MONSTERS.find((m) => m.id === id);
}
