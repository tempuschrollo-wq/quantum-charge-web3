import type { IdleMonsterDef } from '@/data/idleMonsters';

export type MonsterZoneId = 'orphan' | 'mozoid' | 'tempest' | 'aslan' | 'migurdia';

export interface MonsterZone {
  id: MonsterZoneId;
  label: string;
  gridTheme: 'grass' | 'storm' | 'frost' | 'ember' | 'void';
  families: IdleMonsterDef['family'][];
}

export const MONSTER_ZONES: MonsterZone[] = [
  { id: 'orphan', label: 'Orphan', gridTheme: 'grass', families: ['Beast'] },
  { id: 'mozoid', label: 'Mozoid', gridTheme: 'storm', families: ['Elemental'] },
  { id: 'tempest', label: 'Tempest', gridTheme: 'frost', families: ['Aquatic'] },
  { id: 'aslan', label: 'Aslan', gridTheme: 'ember', families: ['Undead'] },
  { id: 'migurdia', label: 'Migurdia', gridTheme: 'void', families: ['Shadow'] },
];

export function filterMonstersByZone(
  monsters: IdleMonsterDef[],
  zone: MonsterZone,
): IdleMonsterDef[] {
  return monsters.filter((m) => zone.families.includes(m.family));
}
