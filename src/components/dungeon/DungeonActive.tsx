import type { ActiveDungeonSession } from '@/types/dungeon';
import type { EnergyStatus } from '@/types/energy';
import type { CharacterCustomization } from '@/types/character';
import { DUNGEON_ENERGY_COST } from '@/types/energy';
import { CharacterPreview } from '@/components/character/CharacterPreview';
import { PixelButton } from '@/components/ui/PixelButton';
import { PixelPanel } from '@/components/ui/PixelPanel';
import {
  DUNGEON_CONFIG,
  DUNGEON_MAX_DURATION_SECONDS,
  formatTimeRemaining,
} from '@/utils/dungeon';
import { formatNumber } from '@/utils/gear';

export interface DungeonActivePanelProps {
  session: ActiveDungeonSession;
  energyStatus: EnergyStatus | null;
  healthPotion: number;
  manaPotion: number;
  isActioning: boolean;
  characterCustomization?: CharacterCustomization | null;
  onComplete: () => void;
  onAbandon: () => void;
}

/** Active dungeon — timer, kill progress, sustain, potions */
export function DungeonActivePanel({
  session,
  energyStatus,
  healthPotion,
  manaPotion,
  isActioning,
  characterCustomization,
  onComplete,
  onAbandon,
}: DungeonActivePanelProps) {
  const config = DUNGEON_CONFIG.find((d) => d.dungeonLevel === session.dungeonLevel);
  const killPct = Math.min(100, (session.totalMobsKilled / session.mobsRequired) * 100);
  const timePct = Math.min(
    100,
    (session.elapsedSeconds / DUNGEON_MAX_DURATION_SECONDS) * 100,
  );
  const mobLevel = session.dungeonLevel + (session.totalMobsKilled % 3);
  const timeLow = session.timeRemainingSeconds <= 60;

  return (
    <PixelPanel title="Dungeon In Progress" highlight>
      <div className="flex flex-wrap gap-2 justify-between items-start mb-3">
        <p className="text-[9px] text-dungeon-accent">
          D{session.dungeonLevel}: {config?.name ?? 'Unknown'}
        </p>
        <div className="flex items-center gap-1 px-2 py-0.5 border border-dungeon-border bg-[#120e1c] text-[7px]">
          <span>⚡</span>
          <span className="text-dungeon-muted">
            {energyStatus ? `${energyStatus.energy}/${energyStatus.maxEnergy}` : '—'}
          </span>
          <span className="text-dungeon-danger">(-{DUNGEON_ENERGY_COST})</span>
        </div>
      </div>

      {/* Timer — max 5 min */}
      <div className="mb-4 p-2 border-2 border-dungeon-border bg-[#0d0a14]">
        <div className="flex justify-between items-end mb-1">
          <span className="text-[7px] text-dungeon-muted uppercase">Time Limit</span>
          <span
            className={`text-[11px] font-bold tabular-nums ${
              timeLow ? 'text-dungeon-danger animate-pulse' : 'text-dungeon-burn'
            }`}
          >
            {formatTimeRemaining(session.timeRemainingSeconds)}
          </span>
        </div>
        <div className="h-2 bg-[#120e1c] border border-dungeon-border">
          <div
            className={`h-full transition-all ${timeLow ? 'bg-dungeon-danger' : 'bg-dungeon-burn'}`}
            style={{ width: `${timePct}%` }}
          />
        </div>
        <p className="text-[6px] text-dungeon-muted mt-1 text-center">
          Max {DUNGEON_MAX_DURATION_SECONDS / 60} min · 1 mob / {session.mobSpawnSeconds}s idle
        </p>
      </div>

      {/* Combat scene — hero vs mob */}
      {characterCustomization && (
        <div className="mb-4 p-3 border-2 border-dungeon-border bg-[#0d0a14] flex items-center justify-around gap-2">
          <CharacterPreview
            customization={characterCustomization}
            variant="stage"
            actionTrigger={session.totalMobsKilled}
          />
          <div className="text-center px-2">
            <p className="text-[10px] text-dungeon-danger animate-pulse">VS</p>
            <p className="text-2xl mt-1">👾</p>
            <p className="text-[6px] text-dungeon-burn mt-1">Lv.{mobLevel} Shadow</p>
          </div>
        </div>
      )}

      {/* Kill progress 20/20 */}
      <div className="mb-4 p-2 border-2 border-dungeon-quc/40 bg-[#0d0a14]">
        <div className="flex justify-between items-end mb-1">
          <span className="text-[7px] text-dungeon-muted uppercase">Mob Kills</span>
          <span className="text-[11px] font-bold text-dungeon-gold tabular-nums">
            {session.totalMobsKilled} / {session.mobsRequired}
          </span>
        </div>
        <div className="h-3 bg-[#120e1c] border-2 border-dungeon-border">
          <div
            className="h-full bg-dungeon-quc transition-all"
            style={{ width: `${killPct}%` }}
          />
        </div>
        <p className="text-[7px] mt-2 text-center">
          Fighting{' '}
          <span className="text-dungeon-burn">Lv.{mobLevel} Shadow</span>
          {session.canComplete && (
            <span className="text-dungeon-success ml-2">— CLEAR READY!</span>
          )}
        </p>
      </div>

      {/* HP / MP + potions */}
      <div className="grid grid-cols-2 gap-2 mb-3 text-[7px]">
        <div className="pixel-panel p-2 text-center">
          <p className="text-dungeon-danger">HP {session.sessionHp}</p>
          <div className="h-1.5 mt-1 bg-[#120e1c] border border-dungeon-border">
            <div
              className="h-full bg-dungeon-danger"
              style={{ width: `${Math.min(100, session.sessionHp)}%` }}
            />
          </div>
          <p className="text-[6px] text-dungeon-muted mt-1">
            ❤ {healthPotion} left · used {session.healthPotionsUsed}
          </p>
        </div>
        <div className="pixel-panel p-2 text-center">
          <p className="text-dungeon-quc">MP {session.sessionMana}</p>
          <div className="h-1.5 mt-1 bg-[#120e1c] border border-dungeon-border">
            <div
              className="h-full bg-dungeon-quc"
              style={{ width: `${Math.min(100, session.sessionMana)}%` }}
            />
          </div>
          <p className="text-[6px] text-dungeon-muted mt-1">
            💧 {manaPotion} left · used {session.manaPotionsUsed}
          </p>
        </div>
      </div>

      {session.recentPotionUses && session.recentPotionUses.length > 0 && (
        <div className="mb-3 p-2 border border-dungeon-border bg-[#0d0a14] max-h-20 overflow-y-auto">
          <p className="text-[6px] text-dungeon-muted uppercase mb-1">Auto Potion Log</p>
          {session.recentPotionUses.map((use, i) => (
            <p key={`${use.usedAt}-${i}`} className="text-[6px] text-dungeon-muted">
              {use.potionType === 'health' ? '❤' : '💧'} used — HP {use.sessionHp} MP{' '}
              {use.sessionMana}
            </p>
          ))}
        </div>
      )}

      <p className="text-[7px] text-center mb-3">
        <span className="text-dungeon-gold">{formatNumber(session.goldEarned)} G</span>
        {' · '}
        <span className="text-dungeon-quc">{formatNumber(session.expEarned)} EXP</span>
      </p>

      <div className="flex flex-col gap-2">
        <PixelButton
          variant="primary"
          disabled={!session.canComplete || isActioning}
          onClick={onComplete}
          className="w-full text-[7px]"
        >
          {session.canComplete
            ? 'CLEAR DUNGEON (20/20)'
            : `KILL ${session.mobsRequired - session.totalMobsKilled} MORE`}
        </PixelButton>
        <PixelButton
          variant="danger"
          disabled={isActioning}
          onClick={onAbandon}
          className="w-full text-[7px]"
        >
          END DUNGEON
        </PixelButton>
      </div>

      <p className="text-[6px] text-dungeon-muted mt-3 text-center">
        Potions auto-use when HP ≤30 or MP ≤25 · $QUC only on 20/20 clear
      </p>
    </PixelPanel>
  );
}

/** @deprecated Use DungeonActivePanel */
export const DungeonActive = DungeonActivePanel;
