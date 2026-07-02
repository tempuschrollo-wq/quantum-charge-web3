import { CharacterPreview } from '@/components/character/CharacterPreview';
import { MobSprite } from '@/components/dungeon/MobSprite';
import { Button } from '@/components/ui/Button';
import type { HuntDamageHit } from '@/hooks/useIdleHunt';
import type { SpawnedIdleMob } from '@/data/idleMonsters';
import type { MonsterDefinition } from '@/data/monsters';
import { playerToCustomization } from '@/utils/character';
import type { Player } from '@/types';

interface IdleHuntArenaProps {
  player: Player | null;
  mob: SpawnedIdleMob | null;
  hits: HuntDamageHit[];
  log: string | null;
  running: boolean;
  onToggleRunning: () => void;
}

function toMobDef(mob: SpawnedIdleMob): MonsterDefinition {
  return {
    id: mob.def.id,
    name: mob.def.name,
    dungeonLevel: 0,
    levelMin: 1,
    levelMax: 99,
    emoji: mob.def.emoji,
    spritePath: mob.def.imagePath,
  };
}

export function IdleHuntArena({
  player,
  mob,
  hits,
  log,
  running,
  onToggleRunning,
}: IdleHuntArenaProps) {
  const customization = player?.archetype ? playerToCustomization(player) : null;

  return (
    <div className="idle-hunt-arena">
      <div className="idle-hunt-arena__fighter idle-hunt-arena__fighter--player">
        {customization ? (
          <div className="idle-hunt-arena__sprite">
            <CharacterPreview customization={customization} variant="stage" animated={running} />
          </div>
        ) : (
          <p className="idle-hunt__empty">Create a character to hunt.</p>
        )}
        <p className="idle-hunt-arena__label">{player?.username ?? 'You'}</p>
      </div>

      <div className="idle-hunt-arena__vs" aria-hidden>
        ⚔
      </div>

      <div className="idle-hunt-arena__fighter idle-hunt-arena__fighter--mob">
        {mob ? (
          <>
            <div className="idle-hunt-arena__sprite idle-hunt-arena__sprite--mob">
              <MobSprite monster={toMobDef(mob)} size="xl" animated={running} />
              {hits
                .filter((h) => h.side === 'player')
                .map((h) => (
                  <span
                    key={h.id}
                    className={`idle-hunt-arena__dmg ${h.isCrit ? 'idle-hunt-arena__dmg--crit' : ''}`}
                  >
                    {h.isCrit ? 'CRIT ' : ''}-{h.amount}
                  </span>
                ))}
            </div>
            <p className="idle-hunt-arena__label">{mob.def.name}</p>
            <p className="idle-hunt-arena__sub">
              {mob.def.family} · Tier {mob.bracketTier + 1}
            </p>
            <div className="idle-hunt-arena__bar-wrap">
              <div className="idle-hunt-arena__bar">
                <div
                  className="idle-hunt-arena__bar-fill"
                  style={{ width: `${(mob.hp / mob.maxHp) * 100}%` }}
                />
              </div>
              <p className="idle-hunt-arena__hp">
                <b>{mob.hp}</b> / {mob.maxHp}
              </p>
            </div>
          </>
        ) : (
          <p className="idle-hunt__empty">Spawning…</p>
        )}
      </div>

      <div className="idle-hunt-arena__footer">
        <Button variant={running ? 'default' : 'primary'} onClick={onToggleRunning}>
          {running ? 'Pause hunt' : 'Resume hunt'}
        </Button>
        {log && <p className="idle-hunt__log">{log}</p>}
      </div>
    </div>
  );
}
