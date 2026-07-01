import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { getMinGearLevelForDungeon } from '@/utils/gear';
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
  const [runEndError, setRunEndError] = useState<string | null>(null);
  const [runRewards, setRunRewards] = useState({ kills: 0, gold: 0, exp: 0, depth: 0 });
  const [usePremiumHero, setUsePremiumHero] = useState(false);
  const endingRef = useRef(false);

  const inDungeon = Boolean(activeSession);
  const targetDepth = gateTargetDepth(selectedDungeonLevel);
  const hasArchetype = Boolean(player?.archetype);
  const selectedDungeon = dungeons.find((d) => d.dungeonLevel === selectedDungeonLevel);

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
      if (endingRef.current) return;
      endingRef.current = true;
      setRunEndError(null);

      try {
        let result;
        if (payload) {
          result = await endSpdDungeon(payload);
        } else if (activeSession) {
          result = await endSpdDungeon({
            cleared: false,
            kills: runRewards.kills,
            gold: runRewards.gold,
            depth: runRewards.depth,
          });
        }
        if (result && !result.success) {
          setRunEndError(result.message);
        }
      } finally {
        setInRun(false);
        endingRef.current = false;
      }
    },
    [activeSession, endSpdDungeon, runRewards.depth, runRewards.gold, runRewards.kills],
  );

  const handleEnter = async () => {
    setStartError(null);
    setRunEndError(null);

    if (!player) {
      setStartError('Connect your wallet and create a character first.');
      return;
    }

    if (!player.archetype) {
      setStartError('Finish character setup (pick a class) before entering the dungeon.');
      return;
    }

    const required = getMinGearLevelForDungeon(selectedDungeonLevel);
    const minGear = Math.min(
      gears.weapon.level,
      gears.helmet.level,
      gears.armor.level,
      gears.boots.level,
    );
    if (minGear < required) {
      setStartError(`Need all gear slots at Lv.${required}+ for Gate ${selectedDungeonLevel}.`);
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
            <Button
              variant="default"
              className="dungeon-field-back"
              disabled={isActioning}
              onClick={() => void finishRun()}
            >
              ← Gate lobby
            </Button>
            <p className="dungeon-field-header__title">
              Gate {selectedDungeonLevel} · depth {runRewards.depth}/{targetDepth}
              {runRewards.kills > 0 && ` · ${runRewards.kills} kills`}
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

        {runEndError && <p className="dungeon-start-error">{runEndError}</p>}
        <DungeonRewardSummary result={lastResult} />
      </div>
    );
  }

  return (
    <PageLayout
      title="Dungeon Gate"
      className="dungeon-page"
      subtitle="Roguelike descent — reach gate depth or find the amulet for $QUC. Gear gates unlock higher gates."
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

      {selectedDungeon && (
        <p className="dungeon-page__gate-hint">
          Gate {selectedDungeonLevel}: reach depth <b>{selectedDungeon.targetDepth ?? targetDepth}</b>{' '}
          for clear payout · $QUC {selectedDungeon.qucClearMin}–{selectedDungeon.qucClearMax}
        </p>
      )}

      <DungeonRewardSummary result={lastResult} />

      <div className="dungeon-raven-footer">
        <DungeonStatsPanel stats={stats} isLoading={isLoading} />
        <DungeonHistory stats={stats} />
      </div>
    </PageLayout>
  );
}
