import { useCallback, useEffect, useMemo, useState } from 'react';
import { PageLayout } from '@/components/ui/PageLayout';
import { DungeonLobby } from '@/components/dungeon/DungeonLobby';
import { SpdDungeonEmbed } from '@/components/dungeon/SpdDungeonEmbed';
import { DungeonRewardSummary } from '@/components/dungeon/DungeonCooldownBanner';
import { DungeonHistory, DungeonStatsPanel } from '@/components/dungeon/DungeonHistory';
import { useDungeon } from '@/hooks/useDungeon';
import { useEnergy } from '@/hooks/useEnergy';
import { usePlayerStore } from '@/stores/playerStore';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { gateTargetDepth, isPremiumUnlockedForArchetype } from '@/lib/spd/heroBridge';
import type { SpdRunEndPayload } from '@/lib/spd/messages';

export function DungeonPage() {
  const {
    dungeons,
    stats,
    activeSession,
    energyStatus: dungeonEnergy,
    onCooldown,
    cooldownSecondsRemaining,
    isLoading,
    isActioning,
    lastResult,
    startDungeon,
    endSpdDungeon,
  } = useDungeon();

  const { energyStatus } = useEnergy(dungeonEnergy);
  const player = usePlayerStore((s) => s.player);
  const gears = usePlayerStore((s) => s.gears);

  const [selectedDungeonLevel, setSelectedDungeonLevel] = useState(1);
  const [inRun, setInRun] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const [runRewards, setRunRewards] = useState({ kills: 0, gold: 0, exp: 0, depth: 0 });
  const [usePremiumHero, setUsePremiumHero] = useState(false);

  const inDungeon = Boolean(activeSession);
  const targetDepth = gateTargetDepth(selectedDungeonLevel);
  const hasArchetype = Boolean(player?.archetype);

  const premiumUnlocked = useMemo(() => {
    if (!player?.archetype) return false;
    return isPremiumUnlockedForArchetype(player.archetype, player.ownedPremiumSkins ?? []);
  }, [player]);

  useEffect(() => {
    if (inDungeon && activeSession) {
      setSelectedDungeonLevel(activeSession.dungeonLevel);
      setInRun(true);
    }
  }, [inDungeon, activeSession]);

  const finishRun = useCallback(
    async (payload?: SpdRunEndPayload) => {
      if (payload) {
        await endSpdDungeon(payload);
      } else if (activeSession) {
        await endSpdDungeon({
          cleared: false,
          kills: runRewards.kills,
          gold: runRewards.gold,
          depth: runRewards.depth,
        });
      }
      setInRun(false);
    },
    [activeSession, endSpdDungeon, runRewards.depth, runRewards.gold, runRewards.kills],
  );

  const handleEnter = async () => {
    setStartError(null);

    if (!player) {
      setStartError('Connect your wallet and create a character first.');
      return;
    }

    if (!player.archetype) {
      setStartError('Finish character setup (pick a class) before entering the dungeon.');
      return;
    }

    if (!inDungeon) {
      const result = await startDungeon(selectedDungeonLevel);
      if (!result.success) {
        setStartError(result.message);
        return;
      }
    }

    setRunRewards({ kills: 0, gold: 0, exp: 0, depth: 0 });
    setInRun(true);
  };

  const handleRunUpdate = (payload: { kills: number; gold: number; exp: number; depth: number }) => {
    setRunRewards(payload);
  };

  const handleSpdEnd = (payload: SpdRunEndPayload) => {
    setRunRewards({ kills: payload.kills, gold: payload.gold, exp: payload.kills * 3, depth: payload.depth });
    void finishRun(payload);
  };

  if (inRun) {
    if (!player?.archetype) {
      return (
        <PageLayout title="Dungeon Gate" subtitle="Character setup required">
          <Panel>
            <p className="dungeon-start-error">
              Your character needs a class before the dungeon can load. Go to Character and complete
              setup.
            </p>
            <Button variant="default" className="mt-4" onClick={() => setInRun(false)}>
              Back to gate lobby
            </Button>
          </Panel>
        </PageLayout>
      );
    }

    return (
      <div className="dungeon-raven-page dungeon-raven-page--spd">
        <div className="dungeon-run-topbar">
          <div className="dungeon-run-topbar__left">
            <Button variant="default" className="dungeon-field-back" onClick={() => void finishRun()}>
              ← Gate lobby
            </Button>
            <p className="dungeon-field-header__title">
              Gate {selectedDungeonLevel} · depth {runRewards.depth}/{targetDepth}
            </p>
          </div>
          <div className="dungeon-run-topbar__stats">
            <DungeonStatsPanel stats={stats} isLoading={isLoading} compact />
            <span className="dungeon-run-topbar__divider">|</span>
            <DungeonHistory stats={stats} compact />
          </div>
        </div>

        {premiumUnlocked && (
          <div className="spd-embed__hero-toggle qc-panel">
            <label className="spd-embed__hero-toggle-label">
              <input
                type="checkbox"
                checked={usePremiumHero}
                onChange={(e) => setUsePremiumHero(e.target.checked)}
              />
              Use premium hero (QC stat bonus)
            </label>
          </div>
        )}

        <SpdDungeonEmbed
          key={`${activeSession?.sessionId ?? 'local'}-${selectedDungeonLevel}`}
          player={player}
          gears={gears}
          dungeonLevel={selectedDungeonLevel}
          sessionId={activeSession?.sessionId}
          usePremiumHero={usePremiumHero}
          onRunUpdate={handleRunUpdate}
          onComplete={handleSpdEnd}
          onDeath={handleSpdEnd}
          onAbandon={() => void finishRun()}
        />

        <DungeonRewardSummary result={lastResult} />
      </div>
    );
  }

  return (
    <PageLayout
      title="Dungeon Gate"
      subtitle="Roguelike descent — deeper runs earn more $QUC. Energy, cooldown, and daily caps limit farming."
    >
      <DungeonLobby
        dungeons={dungeons}
        stats={stats}
        energyStatus={energyStatus}
        onCooldown={onCooldown}
        cooldownSecondsRemaining={cooldownSecondsRemaining}
        inDungeon={inDungeon}
        hasPlayer={Boolean(player)}
        hasArchetype={hasArchetype}
        isStarting={isActioning}
        selectedGate={selectedDungeonLevel}
        onSelectGate={setSelectedDungeonLevel}
        onEnterField={() => void handleEnter()}
        enterLabel="Enter quantum dungeon"
      />

      {startError && <p className="dungeon-start-error">{startError}</p>}

      <DungeonRewardSummary result={lastResult} />

      <div className="dungeon-raven-footer">
        <DungeonStatsPanel stats={stats} isLoading={isLoading} />
        <DungeonHistory stats={stats} />
      </div>
    </PageLayout>
  );
}
