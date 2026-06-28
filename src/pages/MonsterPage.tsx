import { IDLE_MONSTERS, formatBrackets } from '@/data/idleMonsters';
import { useIdleHunt } from '@/hooks/useIdleHunt';
import { PixelButton } from '@/components/ui/PixelButton';
import { MobSprite } from '@/components/dungeon/MobSprite';
import type { MonsterDefinition } from '@/data/monsters';

function toMobDef(emoji: string, name: string): MonsterDefinition {
  return {
    id: 'idle',
    name,
    dungeonLevel: 0,
    levelMin: 1,
    levelMax: 99,
    emoji,
  };
}

export function MonsterPage() {
  const { mob, dps, sessionKills, log, running, setRunning, playerLevel } = useIdleHunt();

  return (
    <div className="monster-page">
      <header className="monster-page__header raven-panel">
        <div>
          <h2 className="monster-page__title">Monster Fields</h2>
          <p className="monster-page__desc">
            Idle hunt — auto DPS kills mobs rolled by your level. Same species returns in higher brackets
            (e.g. Shark Lv1, Lv13-16, Lv28-31).
          </p>
        </div>
        <div className="monster-page__meta">
          <span>Player Lv.{playerLevel}</span>
          <span>Session kills: {sessionKills}</span>
          <span>DPS: {dps.toFixed(1)}</span>
        </div>
      </header>

      <div className="monster-page__hunt raven-panel">
        <div className="idle-hunt">
          {mob ? (
            <>
              <div className="idle-hunt__mob">
                <MobSprite monster={toMobDef(mob.def.emoji, mob.def.name)} size="lg" animated />
                <p className="idle-hunt__name">{mob.def.name}</p>
                <p className="idle-hunt__family">{mob.def.family} · Tier {mob.bracketTier + 1}</p>
              </div>
              <div className="idle-hunt__bar-wrap">
                <div className="idle-hunt__bar">
                  <div
                    className="idle-hunt__bar-fill"
                    style={{ width: `${(mob.hp / mob.maxHp) * 100}%` }}
                  />
                </div>
                <p className="idle-hunt__hp">
                  {Math.ceil(mob.hp)} / {mob.maxHp} HP
                </p>
              </div>
            </>
          ) : (
            <p className="idle-hunt__empty">Spawning…</p>
          )}

          <div className="idle-hunt__controls">
            <PixelButton variant={running ? 'default' : 'primary'} onClick={() => setRunning(!running)}>
              {running ? 'PAUSE HUNT' : 'RESUME HUNT'}
            </PixelButton>
          </div>

          {log && <p className="idle-hunt__log">{log}</p>}
        </div>
      </div>

      <div className="monster-page__codex raven-panel">
        <h3 className="monster-page__codex-title">Mob Codex — 30 Species</h3>
        <div className="mob-codex-grid">
          {IDLE_MONSTERS.map((m) => {
            const active = mob?.def.id === m.id;
            return (
              <article key={m.id} className={`mob-codex-card ${active ? 'mob-codex-card--active' : ''}`}>
                <span className="mob-codex-card__emoji">{m.emoji}</span>
                <p className="mob-codex-card__name">{m.name}</p>
                <p className="mob-codex-card__brackets">{formatBrackets(m)}</p>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
