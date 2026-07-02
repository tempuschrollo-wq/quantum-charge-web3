import type { IdleMonsterDef } from '@/data/idleMonsters';
import { formatBrackets } from '@/data/idleMonsters';
import type { MonsterZone } from '@/data/monsterZones';
import { MONSTER_ZONES } from '@/data/monsterZones';
import { useState } from 'react';

interface MonsterCodexPanelProps {
  zone: MonsterZone;
  onZoneChange: (zone: MonsterZone) => void;
  monsters: IdleMonsterDef[];
  activeMobId?: string;
  playerLevel: number;
}

export function MonsterCodexPanel({
  zone,
  onZoneChange,
  monsters,
  activeMobId,
  playerLevel,
}: MonsterCodexPanelProps) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  return (
    <div className="monster-codex-panel">
      <div className="monster-codex-panel__toolbar">
        <p className="monster-codex-panel__eyebrow">Field atlas</p>
        <p className="monster-codex-panel__level">Hunt level · Lv.{playerLevel}</p>
      </div>

      <div className="monster-field__zones">
        {MONSTER_ZONES.map((z) => (
          <button
            key={z.id}
            type="button"
            className={`monster-field__zone-btn ${zone.id === z.id ? 'monster-field__zone-btn--active' : ''}`}
            onClick={() => onZoneChange(z)}
          >
            {z.label}
          </button>
        ))}
      </div>

      <div className={`monster-field__grid monster-field__grid--${zone.gridTheme}`}>
        {monsters.map((m) => {
          const active = m.id === activeMobId;
          const eligible = m.spawnBrackets.some(
            ([lo, hi]) => playerLevel >= lo && playerLevel <= hi,
          );
          return (
            <article
              key={m.id}
              className={`monster-codex-tile ${active ? 'monster-codex-tile--active' : ''} ${!eligible ? 'monster-codex-tile--dim' : ''}`}
              title={m.name}
            >
              {m.imagePath && !failedImages[m.id] ? (
                <img
                  src={m.imagePath}
                  alt=""
                  className="monster-codex-tile__art"
                  draggable={false}
                  onError={() => setFailedImages((prev) => ({ ...prev, [m.id]: true }))}
                />
              ) : (
                <span className="monster-codex-tile__emoji">{m.emoji}</span>
              )}
              <span className="monster-codex-tile__bracket">{formatBrackets(m)}</span>
              <span className="monster-codex-tile__name">{m.name}</span>
            </article>
          );
        })}
      </div>
    </div>
  );
}
