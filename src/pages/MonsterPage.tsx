import { PageLayout } from '@/components/ui/PageLayout';
import { Panel } from '@/components/ui/Panel';
import { IdleHuntArena } from '@/components/hunt/IdleHuntArena';
import { IDLE_MONSTERS, formatBrackets } from '@/data/idleMonsters';
import { useIdleHunt } from '@/hooks/useIdleHunt';

export function MonsterPage() {
  const { mob, hits, sessionKills, log, running, setRunning, playerLevel, player } = useIdleHunt();

  return (
    <PageLayout
      title="Monster Fields"
      subtitle="Idle hunt — your hero auto-attacks mobs scaled to your level."
      className="monster-page"
      actions={
        <div className="monster-page__meta">
          <span>Lv.{playerLevel}</span>
          <span>Kills {sessionKills}</span>
        </div>
      }
    >
      <Panel className="monster-page__hunt">
        <IdleHuntArena
          player={player}
          mob={mob}
          hits={hits}
          log={log}
          running={running}
          onToggleRunning={() => setRunning(!running)}
        />
      </Panel>

      <Panel className="monster-page__codex">
        <h3 className="monster-page__codex-title">Mob codex</h3>
        <div className="mob-codex-grid mob-codex-grid--compact">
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
      </Panel>
    </PageLayout>
  );
}
