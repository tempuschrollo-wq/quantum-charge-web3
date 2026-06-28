import { useEffect, useState } from 'react';

import { DungeonLobby } from '@/components/dungeon/DungeonLobby';

import { SpdDungeonGame } from '@/components/dungeon/SpdDungeonGame';

import { DungeonRewardSummary } from '@/components/dungeon/DungeonCooldownBanner';

import { DungeonHistory, DungeonStatsPanel } from '@/components/dungeon/DungeonHistory';

import { useDungeon } from '@/hooks/useDungeon';

import { useEnergy } from '@/hooks/useEnergy';

import { usePlayerStore } from '@/stores/playerStore';

import { PixelButton } from '@/components/ui/PixelButton';

import { DUNGEON_MOBS_REQUIRED } from '@/utils/dungeon';



const SPD_TARGET_DEPTH = 5;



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

    endDungeon,

  } = useDungeon();



  const { energyStatus } = useEnergy(dungeonEnergy);

  const player = usePlayerStore((s) => s.player);

  const applyPlayerUpdate = usePlayerStore((s) => s.applyPlayerUpdate);



  const [selectedDungeonLevel] = useState(1);

  const [inRun, setInRun] = useState(false);

  const [startError, setStartError] = useState<string | null>(null);

  const [runRewards, setRunRewards] = useState({ kills: 0, gold: 0, exp: 0 });



  const inDungeon = Boolean(activeSession);



  useEffect(() => {

    if (inDungeon) setInRun(true);

  }, [inDungeon]);



  const handleEnter = async () => {

    setStartError(null);

    if (!inDungeon) {

      const result = await startDungeon(selectedDungeonLevel);

      if (!result.success) {

        setStartError(result.message);

        return;

      }

    }

    setRunRewards({ kills: 0, gold: 0, exp: 0 });

    setInRun(true);

  };



  const finishRun = async (cleared: boolean, rewards = runRewards) => {
    const p = usePlayerStore.getState().player;
    if (p && (rewards.gold > 0 || rewards.exp > 0)) {
      applyPlayerUpdate({
        gold: p.gold + rewards.gold,
        exp: p.exp + rewards.exp,
      });
    }
    await endDungeon(cleared);
    setInRun(false);
  };



  if (inRun && player?.archetype) {

    return (

      <div className="dungeon-raven-page">

        <div className="dungeon-field-header">

          <PixelButton variant="default" className="dungeon-field-back" onClick={() => finishRun(false)}>

            ← Gate Lobby

          </PixelButton>

          <p className="dungeon-field-header__title">Shattered Dungeon · D{selectedDungeonLevel}</p>

        </div>



        <SpdDungeonGame

          dungeonLevel={selectedDungeonLevel}

          player={player}

          targetDepth={SPD_TARGET_DEPTH}

          onRunUpdate={setRunRewards}

          onComplete={(r) => finishRun(true, r)}

          onAbandon={() => finishRun(false)}

          onDeath={() => finishRun(false)}

        />



        <DungeonRewardSummary result={lastResult} />



        <div className="dungeon-raven-footer">

          <DungeonStatsPanel stats={stats} isLoading={isLoading} />

          <DungeonHistory stats={stats} />

        </div>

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

        onEnterField={handleEnter}

        enterLabel="ENTER ROGUELIKE DUNGEON"

      />



      {startError && <p className="dungeon-start-error">{startError}</p>}



      <p className="spd-dungeon__intro raven-panel">

        Turn-based roguelike adapted from Shattered Pixel Dungeon — procedural floors, fog of war,

        bump combat. Descend {SPD_TARGET_DEPTH} floors for $QUC clear rewards (or {DUNGEON_MOBS_REQUIRED}+ kills).

      </p>



      <DungeonRewardSummary result={lastResult} />



      <div className="dungeon-raven-footer">

        <DungeonStatsPanel stats={stats} isLoading={isLoading} />

        <DungeonHistory stats={stats} />

      </div>

    </div>

  );

}


