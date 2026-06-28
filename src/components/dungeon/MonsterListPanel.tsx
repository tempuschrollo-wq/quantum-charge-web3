import { useMemo, useState } from 'react';
import type { AvailableDungeon } from '@/types/dungeon';
import {
  getBossForDungeon,
  getMonstersForDungeon,
  MONSTER_FAMILIES,
  type MonsterDefinition,
  type MonsterFamily,
} from '@/data/monsters';
import { DUNGEON_CONFIG } from '@/utils/dungeon';
import { MobSprite } from '@/components/dungeon/MobSprite';

interface MonsterListPanelProps {
  dungeons: AvailableDungeon[];
  selectedDungeonLevel: number;
  selectedMonsterId: string | null;
  onSelectDungeon: (level: number) => void;
  onSelectMonster: (monster: MonsterDefinition) => void;
}

export function MonsterListPanel({
  dungeons,
  selectedDungeonLevel,
  selectedMonsterId,
  onSelectDungeon,
  onSelectMonster,
}: MonsterListPanelProps) {
  const [family, setFamily] = useState<MonsterFamily>('All');
  const [search, setSearch] = useState('');

  const monsters = useMemo(() => getMonstersForDungeon(selectedDungeonLevel), [selectedDungeonLevel]);
  const boss = useMemo(() => getBossForDungeon(selectedDungeonLevel), [selectedDungeonLevel]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return monsters.filter((m) => {
      if (family !== 'All' && m.family !== family) return false;
      if (q && !m.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [monsters, family, search]);

  const zoneName = DUNGEON_CONFIG.find((d) => d.dungeonLevel === selectedDungeonLevel)?.name ?? 'Zone';

  return (
    <div className="raven-panel monster-list-panel">
      <div className="monster-list-panel__toolbar">
        <select
          className="raven-select"
          value={family}
          onChange={(e) => setFamily(e.target.value as MonsterFamily)}
        >
          {MONSTER_FAMILIES.map((f) => (
            <option key={f} value={f}>
              Family: {f}
            </option>
          ))}
        </select>
        <input
          type="search"
          className="raven-search"
          placeholder="Search monsters…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="monster-list-panel__zones">
        {dungeons.map((d) => (
          <button
            key={d.dungeonLevel}
            type="button"
            className={`monster-zone-tab ${selectedDungeonLevel === d.dungeonLevel ? 'monster-zone-tab--active' : ''} ${!d.isUnlocked ? 'monster-zone-tab--locked' : ''}`}
            onClick={() => onSelectDungeon(d.dungeonLevel)}
          >
            {d.isUnlocked ? '✓' : '🔒'} {d.name}
          </button>
        ))}
      </div>

      {boss && (
        <button
          type="button"
          className={`monster-boss-card ${selectedMonsterId === boss.id ? 'monster-boss-card--active' : ''}`}
          onClick={() => onSelectMonster(boss)}
        >
          <span className="monster-boss-card__badge">Boss</span>
          <MobSprite monster={boss} size="lg" />
          <div>
            <p className="monster-boss-card__name">{boss.name}</p>
            <p className="monster-boss-card__level">
              [{boss.levelMin}-{boss.levelMax}] · {zoneName}
            </p>
          </div>
        </button>
      )}

      <div className="monster-list-panel__grid">
        {filtered.map((monster) => {
          if (monster.isBoss) return null;
          const active = selectedMonsterId === monster.id;
          return (
            <button
              key={monster.id}
              type="button"
              className={`monster-card ${active ? 'monster-card--active' : ''}`}
              onClick={() => onSelectMonster(monster)}
            >
              <MobSprite monster={monster} size="sm" />
              <p className="monster-card__name">
                [{monster.levelMin}-{monster.levelMax}] {monster.name}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
