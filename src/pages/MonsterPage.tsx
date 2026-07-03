import { useMemo, useState } from 'react';
import { PageLayout } from '@/components/ui/PageLayout';
import { IdleHuntBattlePanel } from '@/components/hunt/IdleHuntBattlePanel';
import { MonsterCodexPanel } from '@/components/hunt/MonsterCodexPanel';
import { IDLE_MONSTERS } from '@/data/idleMonsters';
import { MONSTER_ZONES, filterMonstersByZone } from '@/data/monsterZones';
import { useIdleHunt } from '@/hooks/useIdleHunt';

export function MonsterPage() {
  const { mob, hits, sessionKills, totalKills, log, running, setRunning, playerLevel, player } =
    useIdleHunt();
  const [zone, setZone] = useState(MONSTER_ZONES[0]);

  const zoneMonsters = useMemo(
    () => filterMonstersByZone(IDLE_MONSTERS, zone),
    [zone],
  );

  return (
    <PageLayout
      title="Monster Fields"
      subtitle="Idle hunt — auto-attack mobs scaled to your level. Pick a zone to browse the atlas."
      className="monster-page monster-page--raven"
      actions={
        <div className="monster-page__meta">
          <span>Lv.{playerLevel}</span>
          <span>Kills {totalKills}</span>
        </div>
      }
    >
      <div className="monster-fields-layout">
        <section className="monster-fields-layout__codex raven-panel">
          <MonsterCodexPanel
            zone={zone}
            onZoneChange={setZone}
            monsters={zoneMonsters}
            activeMobId={mob?.def.id}
            playerLevel={playerLevel}
          />
        </section>

        <section className="monster-fields-layout__battle">
          <IdleHuntBattlePanel
            player={player}
            mob={mob}
            hits={hits}
            log={log}
            running={running}
            sessionKills={sessionKills}
            onToggleRunning={() => setRunning(!running)}
          />
        </section>
      </div>
    </PageLayout>
  );
}
