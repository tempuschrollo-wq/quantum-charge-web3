/** Idle-hunt monster portraits (public/) */
export const IDLE_MONSTER_IMAGES: Record<string, string> = {
  'cave-bat': '/bat.png',
  'ember-rat': '/rat.png',
  'frost-hare': '/rabbicorn.png',
  'toxic-frog': '/frog.png',
  'gloom-spider': '/nanika.png',
  'arc-wolf': '/wolfair.png',
  'storm-hawk': '/rigurd.png',
  'iron-boar': '/orphan.png',
  'crown-hydra': '/blaize.png',
};

export function getIdleMonsterImagePath(id: string): string | undefined {
  return IDLE_MONSTER_IMAGES[id];
}
