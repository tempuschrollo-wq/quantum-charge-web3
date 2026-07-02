import type { IdleMonsterDef, SpawnedIdleMob } from '@/data/idleMonsters';
import type { MonsterDefinition } from '@/data/monsters';

/** All 30 idle-hunt portraits in public/ */
export const IDLE_MONSTER_IMAGES: Record<string, string> = {
  // Beast — named portraits
  'cave-bat': '/bat.png',
  'ember-rat': '/rat.png',
  'frost-hare': '/rabbicorn.png',
  'toxic-frog': '/frog.png',
  'gloom-spider': '/nanika.png',
  'arc-wolf': '/wolfair.png',
  'storm-hawk': '/rigurd.png',
  'iron-boar': '/orphan.png',
  'crown-hydra': '/blaize.png',
  // Elemental
  'slime-ling': '/7.png',
  'spark-mite': '/12.png',
  'cinder-imp': '/9.png',
  'crystal-golem': '/6.png',
  'magma-slug': '/2.png',
  'quantum-wisp': '/3.png',
  'ancient-treant': '/11.png',
  // Aquatic
  'coral-shark': '/1.png',
  'rock-crab': '/4.png',
  'reef-serpent': '/5.png',
  'abyss-eel': '/10.png',
  'deep-leviathan': '/8.png',
  // Undead
  'bone-pup': '/13.png',
  'grave-moth': '/14.png',
  'plague-zombie': '/15.png',
  'specter-knight': '/16.png',
  // Shadow
  'void-wisp': '/17.png',
  'shade-lurker': '/18.png',
  'night-stalker': '/19.png',
  'void-reaper': '/20.png',
  'quantum-tyrant': '/grim.png',
};

export function getIdleMonsterImagePath(id: string): string | undefined {
  return IDLE_MONSTER_IMAGES[id];
}

export function idleMobToSpriteDef(
  def: IdleMonsterDef | SpawnedIdleMob['def'],
): MonsterDefinition {
  return {
    id: def.id,
    name: def.name,
    dungeonLevel: 0,
    levelMin: 1,
    levelMax: 99,
    emoji: def.emoji,
    spritePath: def.imagePath ?? getIdleMonsterImagePath(def.id),
    family: def.family,
  };
}
