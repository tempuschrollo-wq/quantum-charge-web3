import { useEffect, useMemo, useState } from 'react';
import { DungeonLobby } from '@/components/dungeon/DungeonLobby';
import { SpdDungeonEmbed } from '@/components/dungeon/SpdDungeonEmbed';
import { DungeonRewardSummary } from '@/components/dungeon/DungeonCooldownBanner';
import { DungeonHistory, DungeonStatsPanel } from '@/components/dungeon/DungeonHistory';
import { useDungeon } from '@/hooks/useDungeon';
import { useEnergy } from '@/hooks/useEnergy';
import { usePlayerStore } from '@/stores/playerStore';
import { PixelButton } from '@/components/ui/PixelButton';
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

  const handleEnter = async () => {
    setStartError(null);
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

  const finishRun = async (payload?: SpdRunEndPayload) => {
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
  };

  const handleRunUpdate = (payload: { kills: number; gold: number; exp: number; depth: number }) => {
    setRunRewards(payload);
  };

  const handleSpdEnd = (payload: SpdRunEndPayload) => {
    setRunRewards({ kills: payload.kills, gold: payload.gold, exp: payload.kills * 3, depth: payload.depth });
    void finishRun(payload);
  };

  if (inRun && player?.archetype) {
    return (
      <div className="dungeon-raven-page dungeon-raven-page--spd">
        <div className="dungeon-run-topbar">
          <div className="dungeon-run-topbar__left">
            <PixelButton variant="default" className="dungeon-field-back" onClick={() => finishRun()}>
              ← Gate Lobby
            </PixelButton>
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
          <div className="spd-embed__hero-toggle raven-panel">
            <label className="spd-embed__hero-toggle-label">
              <input
                type="checkbox"
                checked={usePremiumHero}
                onChange={(e) => setUsePremiumHero(e.target.checked)}
              />
              Gunakan Premium Hero (bonus stat QC)
            </label>
          </div>
        )}

        <SpdDungeonEmbed
          player={player}
          gears={gears}
          dungeonLevel={selectedDungeonLevel}
          sessionId={activeSession?.sessionId}
          usePremiumHero={usePremiumHero}
          onRunUpdate={handleRunUpdate}
          onComplete={handleSpdEnd}
          onDeath={handleSpdEnd}
          onAbandon={() => finishRun()}
        />

        <DungeonRewardSummary result={lastResult} />
      </div>
    );
  }

  return (
    <div className="dungeon-raven-page">
      <DungeonLobby
        dungeons={dungeons}
        stats={stats}
        energyStatus={energyStatus}
        onCooldown={onCooldown}
        cooldownSecondsRemaining={cooldownSecondsRemaining}
        inDungeon={inDungeon}
        selectedGate={selectedDungeonLevel}
        onSelectGate={setSelectedDungeonLevel}
        onEnterField={handleEnter}
        enterLabel="ENTER QUANTUM DUNGEON"
      />

      {startError && <p className="dungeon-start-error">{startError}</p>}

      <p className="spd-dungeon__intro raven-panel">
        Roguelike descent — survive deeper for more $QUC. Amulet clear = bonus penuh. Energy + cooldown
        + daily cap melindungi dari extractor.
      </p>

      <DungeonRewardSummary result={lastResult} />

      <div className="dungeon-raven-footer">
        <DungeonStatsPanel stats={stats} isLoading={isLoading} />
        <DungeonHistory stats={stats} />
      </div>
    </div>
  );
}
