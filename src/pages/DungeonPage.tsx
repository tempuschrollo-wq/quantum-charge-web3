import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PageLayout } from '@/components/ui/PageLayout';
import { DungeonHeroPicker } from '@/components/dungeon/DungeonHeroPicker';
import { DungeonLobby } from '@/components/dungeon/DungeonLobby';
import { DungeonRunSupplies } from '@/components/dungeon/DungeonRunSupplies';
import { SpdDungeonEmbed } from '@/components/dungeon/SpdDungeonEmbed';
import { DungeonRewardSummary } from '@/components/dungeon/DungeonCooldownBanner';
import { DungeonHistory, DungeonStatsPanel } from '@/components/dungeon/DungeonHistory';
import { useDungeon } from '@/hooks/useDungeon';
import { useEnergy } from '@/hooks/useEnergy';
import { usePlayerStore } from '@/stores/playerStore';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { gateTargetDepth } from '@/lib/spd/heroBridge';
import {
  computeSpdPotionGrant,
  defaultDungeonHeroSkinId,
  getDungeonHeroOptions,
} from '@/lib/spd/runHero';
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
    potions,
  } = useDungeon();

  const { energyStatus } = useEnergy(dungeonEnergy);
  const player = usePlayerStore((s) => s.player);
  const gears = usePlayerStore((s) => s.gears);
  const applyPlayerUpdate = usePlayerStore((s) => s.applyPlayerUpdate);
  const consumeFoodBuffRun = usePlayerStore((s) => s.consumeFoodBuffRun);

  const [selectedDungeonLevel, setSelectedDungeonLevel] = useState(1);
  const [selectedRunHeroId, setSelectedRunHeroId] = useState<string | null>(null);
  const [runPotionGrant, setRunPotionGrant] = useState({ health: 0, mana: 0 });
  const [inRun, setInRun] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const [runEndError, setRunEndError] = useState<string | null>(null);
  const [runRewards, setRunRewards] = useState({ kills: 0, gold: 0, exp: 0, depth: 0 });
  const endingRef = useRef(false);

  const inDungeon = Boolean(activeSession);
  const targetDepth = gateTargetDepth(selectedDungeonLevel);
  const hasArchetype = Boolean(player?.archetype);
  const selectedDungeon = dungeons.find((d) => d.dungeonLevel === selectedDungeonLevel);
  const dungeonHeroes = useMemo(() => getDungeonHeroOptions(player), [player]);

  useEffect(() => {
    const next = defaultDungeonHeroSkinId(player);
    if (next) setSelectedRunHeroId(next);
  }, [player?.id, player?.heroSkinId, player?.ownedPremiumSkins, player?.battlePassOwned]);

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

    if (!selectedRunHeroId) {
      setStartError('Choose a hero for this run.');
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

    const healthGrant = computeSpdPotionGrant(player.healthPotion);
    const manaGrant = computeSpdPotionGrant(player.manaPotion);
    setRunPotionGrant({ health: healthGrant, mana: manaGrant });

    if (!inDungeon) {
      const result = await startDungeon(selectedDungeonLevel);
      if (!result.success) {
        setStartError(result.message);
        return;
      }

      if (healthGrant > 0 || manaGrant > 0) {
        applyPlayerUpdate({
          healthPotion: player.healthPotion - healthGrant,
          manaPotion: player.manaPotion - manaGrant,
        });
      }
      if (player.activeFoodBuff) {
        consumeFoodBuffRun();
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
    if (!player?.archetype || !selectedRunHeroId) {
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

        <div className="dungeon-run-layout">
          <DungeonRunSupplies
            healthPotion={player.healthPotion}
            manaPotion={player.manaPotion}
            gold={player.gold}
            qucBalance={player.qucBalance}
            gears={gears}
            activeFoodBuff={player.activeFoodBuff}
            healthGrant={runPotionGrant.health}
            manaGrant={runPotionGrant.mana}
          />

          <SpdDungeonEmbed
            key={`${activeSession?.sessionId ?? 'local'}-${selectedDungeonLevel}-${selectedRunHeroId}`}
            player={player}
            gears={gears}
            dungeonLevel={selectedDungeonLevel}
            sessionId={activeSession?.sessionId}
            runHeroSkinId={selectedRunHeroId}
            healthPotions={runPotionGrant.health}
            manaPotions={runPotionGrant.mana}
            onRunUpdate={handleRunUpdate}
            onComplete={handleSpdEnd}
            onDeath={handleSpdEnd}
            onAbandon={() => void finishRun()}
          />
        </div>

        {runEndError && <p className="dungeon-start-error">{runEndError}</p>}
        <DungeonRewardSummary result={lastResult} />
      </div>
    );
  }

  const previewHealthGrant = player ? computeSpdPotionGrant(player.healthPotion) : 0;
  const previewManaGrant = player ? computeSpdPotionGrant(player.manaPotion) : 0;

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
        heroPanel={
          player && dungeonHeroes.length > 0 ? (
            <DungeonHeroPicker
              heroes={dungeonHeroes}
              selectedId={selectedRunHeroId}
              onSelect={setSelectedRunHeroId}
            />
          ) : null
        }
      />

      {player && (
        <DungeonRunSupplies
          healthPotion={potions.healthPotion}
          manaPotion={potions.manaPotion}
          gold={player.gold}
          qucBalance={player.qucBalance}
          gears={gears}
          activeFoodBuff={player.activeFoodBuff}
          healthGrant={previewHealthGrant}
          manaGrant={previewManaGrant}
          compact={false}
        />
      )}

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
