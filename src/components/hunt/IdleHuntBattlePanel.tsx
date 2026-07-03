import { useEffect, useState } from 'react';
import { CharacterPreview } from '@/components/character/CharacterPreview';
import { MobSprite } from '@/components/dungeon/MobSprite';
import { Button } from '@/components/ui/Button';
import type { HuntDamageHit } from '@/hooks/useIdleHunt';
import type { SpawnedIdleMob } from '@/data/idleMonsters';
import { idleMobToSpriteDef } from '@/lib/assets/monsterAssets';
import { playerToCustomization } from '@/utils/character';
import { computeCombatPower } from '@/utils/combat';
import type { Player } from '@/types';
import { usePlayerStore } from '@/stores/playerStore';

interface IdleHuntBattlePanelProps {
  player: Player | null;
  mob: SpawnedIdleMob | null;
  hits: HuntDamageHit[];
  log: string | null;
  running: boolean;
  sessionKills: number;
  onToggleRunning: () => void;
}

function difficultyLabel(tier: number): string {
  if (tier <= 0) return 'Easy';
  if (tier === 1) return 'Medium';
  if (tier === 2) return 'Hard';
  return 'Extreme';
}

export function IdleHuntBattlePanel({
  player,
  mob,
  hits,
  log,
  running,
  sessionKills,
  onToggleRunning,
}: IdleHuntBattlePanelProps) {
  const gears = usePlayerStore((s) => s.gears);
  const [battleSeconds, setBattleSeconds] = useState(0);
  const customization = player?.archetype ? playerToCustomization(player) : null;
  const combatPower = computeCombatPower(player, gears);
  const tier = mob?.bracketTier ?? 0;
  const diff = difficultyLabel(tier);
  const diffClass =
    diff === 'Easy'
      ? 'battle-difficulty--easy'
      : diff === 'Medium'
        ? 'battle-difficulty--medium'
        : diff === 'Hard'
          ? 'battle-difficulty--hard'
          : 'battle-difficulty--extreme';

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setBattleSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [running]);

  return (
    <div className="raven-panel idle-hunt-battle">
      <div className="idle-hunt-battle__header">
        <div>
          <h2 className="idle-hunt-battle__title">
            Battle Mode <span className={`battle-difficulty ${diffClass}`}>{diff}</span>
          </h2>
          <p className="idle-hunt-battle__subtitle">
            {running ? `In battle · ${battleSeconds}s` : 'Paused'} · Kills {sessionKills} · Power{' '}
            <b>{combatPower}</b>
          </p>
        </div>
        <Button variant={running ? 'default' : 'primary'} onClick={onToggleRunning}>
          {running ? 'Pause' : 'Resume'}
        </Button>
      </div>

      <div className="idle-hunt-battle__arena">
        <div className="idle-hunt-battle__combatant idle-hunt-battle__combatant--player">
          {customization ? (
            <CharacterPreview
              customization={customization}
              variant="stage"
              animated={running}
              portraitHeight={200}
              portraitFit="contain"
              showAura
            />
          ) : (
            <p className="idle-hunt__empty">Create a character to hunt.</p>
          )}
          <p className="idle-hunt-battle__name">{player?.username ?? 'You'}</p>
          <p className="idle-hunt-battle__meta">Lv.{player?.level ?? 1}</p>
        </div>

        <div className="idle-hunt-battle__center" aria-hidden>
          <span className="idle-hunt-battle__vs">VS</span>
          {hits
            .filter((h) => h.side === 'player')
            .slice(-2)
            .map((h) => (
              <span
                key={h.id}
                className={`idle-hunt-battle__dmg ${h.isCrit ? 'idle-hunt-battle__dmg--crit' : ''}`}
              >
                {h.isCrit ? 'CRIT ' : ''}-{h.amount}
              </span>
            ))}
        </div>

        <div className="idle-hunt-battle__combatant idle-hunt-battle__combatant--mob">
          {mob ? (
            <>
              <div className="idle-hunt-battle__mob-wrap">
                <MobSprite
                  monster={idleMobToSpriteDef(mob.def)}
                  size="xl"
                  className="mob-sprite--hunt"
                  animated={running}
                />
              </div>
              <p className="idle-hunt-battle__name">{mob.def.name}</p>
              <p className="idle-hunt-battle__meta">
                {mob.def.family} · Tier {tier + 1}
              </p>
              <div className="idle-hunt-battle__bar">
                <div
                  key={mob.spawnId}
                  className="idle-hunt-battle__bar-fill"
                  style={{ width: `${Math.max(0, (mob.hp / mob.maxHp) * 100)}%` }}
                />
              </div>
              <p className="idle-hunt-battle__hp">
                <b>{mob.hp}</b> / {mob.maxHp}
              </p>
            </>
          ) : (
            <p className="idle-hunt__empty">Spawning…</p>
          )}
        </div>
      </div>

      {log && <p className="idle-hunt-battle__log">{log}</p>}
    </div>
  );
}
