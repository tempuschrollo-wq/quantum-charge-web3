import type { ActiveDungeonSession } from '@/types/dungeon';
import type { AvailableDungeon } from '@/types/dungeon';
import type { EnergyStatus } from '@/types/energy';
import type { CharacterCustomization } from '@/types/character';
import type { PlayerGears } from '@/types';
import type { MonsterDefinition } from '@/data/monsters';
import { getDungeonLootPreview } from '@/data/loot';
import { DUNGEON_ENERGY_COST } from '@/types/energy';
import { CharacterPreview } from '@/components/character/CharacterPreview';
import { MobSprite } from '@/components/dungeon/MobSprite';
import { InventoryPanel } from '@/components/inventory/InventoryPanel';
import { LootStrip } from '@/components/inventory/LootStrip';
import { GoldIcon, HealthPotionIcon, ManaPotionIcon } from '@/components/icons/GameIcons';
import { PixelButton } from '@/components/ui/PixelButton';
import {
  DUNGEON_MAX_DURATION_SECONDS,
  DUNGEON_MOBS_REQUIRED,
  formatTimeRemaining,
} from '@/utils/dungeon';
import { formatNumber } from '@/utils/gear';

interface BattlePanelProps {
  dungeon: AvailableDungeon | null;
  monster: MonsterDefinition | null;
  energyStatus: EnergyStatus | null;
  healthPotion: number;
  manaPotion: number;
  gold: number;
  qucBalance: number;
  gears: PlayerGears | null;
  playerName: string | null;
  playerLevel: number;
  isActioning: boolean;
  onCooldown: boolean;
  hasActiveSession: boolean;
  characterCustomization: CharacterCustomization | null;
  activeSession: ActiveDungeonSession | null;
  onStart: () => void;
  onComplete: () => void;
  onAbandon: () => void;
  startError: string | null;
}

function DifficultyBadge({ label }: { label: string }) {
  const tone =
    label === 'Easy'
      ? 'battle-difficulty--easy'
      : label === 'Medium'
        ? 'battle-difficulty--medium'
        : label === 'Hard'
          ? 'battle-difficulty--hard'
          : 'battle-difficulty--extreme';
  return <span className={`battle-difficulty ${tone}`}>{label.toUpperCase()}</span>;
}

export function BattlePanel({
  dungeon,
  monster,
  energyStatus,
  healthPotion,
  manaPotion,
  gold,
  qucBalance,
  gears,
  playerName,
  playerLevel,
  isActioning,
  onCooldown,
  hasActiveSession,
  characterCustomization,
  activeSession,
  onStart,
  onComplete,
  onAbandon,
  startError,
}: BattlePanelProps) {
  if (hasActiveSession && activeSession && dungeon) {
    const killPct = Math.min(100, (activeSession.totalMobsKilled / activeSession.mobsRequired) * 100);
    const timePct = Math.min(
      100,
      (activeSession.elapsedSeconds / DUNGEON_MAX_DURATION_SECONDS) * 100,
    );
    const timeLow = activeSession.timeRemainingSeconds <= 60;
    const currentMob: MonsterDefinition =
      monster ?? {
        id: 'shadow',
        name: 'Shadow',
        dungeonLevel: activeSession.dungeonLevel,
        levelMin: activeSession.dungeonLevel,
        levelMax: activeSession.dungeonLevel + 2,
        emoji: '👾',
      };

    return (
      <div className="raven-panel battle-panel">
        <div className="battle-panel__header">
          <h2 className="battle-panel__title">
            [{currentMob.levelMin}] {currentMob.name}
          </h2>
          <p className="battle-panel__subtitle">{dungeon.name} · In Battle</p>
        </div>

        <div className="battle-panel__arena">
          {characterCustomization && (
            <CharacterPreview customization={characterCustomization} variant="stage" />
          )}
          <span className="battle-panel__vs">VS</span>
          <MobSprite
            monster={currentMob}
            size="lg"
            className="battle-panel__mob"
          />
        </div>

        <div className="battle-panel__bars">
          <div className="battle-bar">
            <div className="battle-bar__label">
              <span>Time</span>
              <span className={timeLow ? 'text-dungeon-danger' : ''}>
                {formatTimeRemaining(activeSession.timeRemainingSeconds)}
              </span>
            </div>
            <div className="battle-bar__track">
              <div className="battle-bar__fill battle-bar__fill--time" style={{ width: `${timePct}%` }} />
            </div>
          </div>
          <div className="battle-bar">
            <div className="battle-bar__label">
              <span>Kills</span>
              <span>
                {activeSession.totalMobsKilled}/{activeSession.mobsRequired}
              </span>
            </div>
            <div className="battle-bar__track">
              <div className="battle-bar__fill battle-bar__fill--kills" style={{ width: `${killPct}%` }} />
            </div>
          </div>
        </div>

        <div className="battle-panel__player-row">
          <div className="battle-player-card">
            <p className="battle-player-card__name">
              [{playerLevel}] {playerName ?? 'Hero'}
            </p>
            <div className="battle-player-card__bars">
              <div className="battle-hp-bar" style={{ width: `${Math.min(100, activeSession.sessionHp)}%` }} />
              <div className="battle-mp-bar" style={{ width: `${Math.min(100, activeSession.sessionMana)}%` }} />
            </div>
            <div className="battle-player-card__potions">
              <span>
                <HealthPotionIcon size={14} /> {healthPotion}
              </span>
              <span>
                <ManaPotionIcon size={14} /> {manaPotion}
              </span>
            </div>
          </div>
          <div className="battle-panel__rewards">
            <span>
              <GoldIcon size={14} /> {formatNumber(activeSession.goldEarned)}
            </span>
            <span>{formatNumber(activeSession.expEarned)} EXP</span>
          </div>
        </div>

        <LootStrip items={getDungeonLootPreview(dungeon)} title="Session loot" />

        <InventoryPanel
          healthPotion={healthPotion}
          manaPotion={manaPotion}
          gold={gold}
          qucBalance={qucBalance}
          gears={gears}
          compact
        />

        <div className="battle-panel__actions">
          <PixelButton
            variant="primary"
            className="battle-panel__battle-btn"
            disabled={!activeSession.canComplete || isActioning}
            onClick={onComplete}
          >
            {activeSession.canComplete ? 'CLEAR DUNGEON' : `KILL ${activeSession.mobsRequired - activeSession.totalMobsKilled} MORE`}
          </PixelButton>
          <PixelButton variant="danger" disabled={isActioning} onClick={onAbandon}>
            END DUNGEON
          </PixelButton>
        </div>
      </div>
    );
  }

  if (!dungeon || !monster) {
    return (
      <div className="raven-panel battle-panel battle-panel--empty">
        <p>Select a monster to preview the battle.</p>
      </div>
    );
  }

  const canStart =
    dungeon.isUnlocked &&
    !onCooldown &&
    !isActioning &&
    energyStatus?.canEnterDungeon;

  return (
    <div className="raven-panel battle-panel">
      <div className="battle-panel__header">
        <h2 className="battle-panel__title">
          [{monster.levelMin}-{monster.levelMax}] {monster.name}
        </h2>
        <DifficultyBadge label={dungeon.difficulty} />
      </div>

      <div className="battle-panel__preview">
        <MobSprite monster={monster} size="lg" />
      </div>

      <p className="battle-panel__desc">
        Semi-idle run: {DUNGEON_MOBS_REQUIRED} mobs spawn every {dungeon.mobSpawnSeconds}s. Max{' '}
        {dungeon.maxDurationSeconds / 60} minutes. Costs {DUNGEON_ENERGY_COST} energy.
      </p>

      <LootStrip items={getDungeonLootPreview(dungeon)} />

      <InventoryPanel
        healthPotion={healthPotion}
        manaPotion={manaPotion}
        gold={gold}
        qucBalance={qucBalance}
        gears={gears}
        compact
      />

      <PixelButton
        variant="primary"
        className="battle-panel__battle-btn"
        disabled={!canStart}
        onClick={onStart}
      >
        {isActioning
          ? 'STARTING…'
          : onCooldown
            ? 'COOLDOWN'
            : !dungeon.isUnlocked
              ? 'LOCKED'
              : energyStatus && !energyStatus.hasEnoughEnergy
                ? 'NO ENERGY'
                : 'BATTLE'}
      </PixelButton>

      {startError && <p className="battle-panel__error">{startError}</p>}
      <p className="battle-panel__hint">
        Gear Lv.{dungeon.minGearLevel}+ required · Stock potions at Merchant
      </p>
    </div>
  );
}
