import type { AvailableDungeon } from '@/types/dungeon';
import type { EnergyStatus } from '@/types/energy';
import type { DungeonStats } from '@/types/dungeon';
import { PixelButton } from '@/components/ui/PixelButton';
import { QucIcon, EnergyIcon } from '@/components/icons/GameIcons';
import { DUNGEON_ENERGY_COST } from '@/types/energy';
import { DUNGEON_COOLDOWN_MINUTES, formatCooldown, formatRewardRange } from '@/utils/dungeon';

interface DungeonLobbyProps {
  dungeons: AvailableDungeon[];
  stats: DungeonStats | null;
  energyStatus: EnergyStatus | null;
  onCooldown: boolean;
  cooldownSecondsRemaining: number;
  inDungeon: boolean;
  selectedGate: number;
  onSelectGate: (level: number) => void;
  onEnterField: () => void;
  enterLabel?: string;
}

export function DungeonLobby({
  dungeons,
  stats,
  energyStatus,
  onCooldown,
  cooldownSecondsRemaining,
  inDungeon,
  selectedGate,
  onSelectGate,
  onEnterField,
  enterLabel = 'ENTER ROGUELIKE DUNGEON',
}: DungeonLobbyProps) {
  const selected = dungeons.find((d) => d.dungeonLevel === selectedGate) ?? dungeons[0];
  const canEnter =
    energyStatus?.canEnterDungeon && !onCooldown && !inDungeon && selected?.isUnlocked;

  return (
    <div className="dungeon-lobby">
      <div className="dungeon-lobby__hero raven-panel">
        <div className="dungeon-lobby__glow" aria-hidden />
        <p className="dungeon-lobby__eyebrow">Quantum Charge · Dungeon Gate</p>
        <h2 className="dungeon-lobby__title">Shattered Pixel Dungeon</h2>
        <p className="dungeon-lobby__desc">
          Roguelike descent: procedural floors · fog of war · bump combat · {DUNGEON_ENERGY_COST} energy ·{' '}
          {DUNGEON_COOLDOWN_MINUTES} min cooldown · $QUC on clear.
        </p>

        <div className="dungeon-lobby__meters">
          <div className="dungeon-lobby__meter">
            <EnergyIcon size={20} />
            <div>
              <p className="dungeon-lobby__meter-label">Energy</p>
              <p className="dungeon-lobby__meter-value">
                {energyStatus ? `${energyStatus.energy}/${energyStatus.maxEnergy}` : '—'}
              </p>
              <div className="dungeon-lobby__bar">
                <div
                  className="dungeon-lobby__bar-fill dungeon-lobby__bar-fill--energy"
                  style={{
                    width: energyStatus
                      ? `${(energyStatus.energy / energyStatus.maxEnergy) * 100}%`
                      : '0%',
                  }}
                />
              </div>
            </div>
          </div>

          <div className="dungeon-lobby__meter">
            <span className="dungeon-lobby__cooldown-icon">⏳</span>
            <div>
              <p className="dungeon-lobby__meter-label">Timelock</p>
              <p className="dungeon-lobby__meter-value">
                {onCooldown && !inDungeon
                  ? formatCooldown(cooldownSecondsRemaining)
                  : 'Ready'}
              </p>
              <div className="dungeon-lobby__bar">
                <div
                  className="dungeon-lobby__bar-fill dungeon-lobby__bar-fill--cooldown"
                  style={{
                    width: onCooldown
                      ? `${((DUNGEON_COOLDOWN_MINUTES * 60 - cooldownSecondsRemaining) / (DUNGEON_COOLDOWN_MINUTES * 60)) * 100}%`
                      : '100%',
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        <PixelButton
          variant="primary"
          className="dungeon-lobby__enter-btn"
          disabled={!canEnter && !inDungeon}
          onClick={onEnterField}
        >
          {inDungeon
            ? 'RESUME RUN'
            : onCooldown
              ? `LOCKED · ${formatCooldown(cooldownSecondsRemaining)}`
              : selected && !selected.isUnlocked
                ? `NEED GEAR Lv.${selected.minGearLevel}+`
              : energyStatus && !energyStatus.hasEnoughEnergy
                ? 'NOT ENOUGH ENERGY'
                : enterLabel}
        </PixelButton>
      </div>

      <div className="dungeon-lobby__gates">
        <p className="dungeon-lobby__gates-title">Dungeon Gates · $QUC Rewards</p>
        <div className="dungeon-lobby__gate-grid">
          {dungeons.map((d) => (
            <button
              key={d.dungeonLevel}
              type="button"
              disabled={!d.isUnlocked}
              className={`dungeon-gate-card ${d.isUnlocked ? '' : 'dungeon-gate-card--locked'} ${
                selectedGate === d.dungeonLevel ? 'dungeon-gate-card--selected' : ''
              }`}
              onClick={() => d.isUnlocked && onSelectGate(d.dungeonLevel)}
            >
              <p className="dungeon-gate-card__name">D{d.dungeonLevel} · {d.name}</p>
              <p className="dungeon-gate-card__diff">{d.difficulty}</p>
              <p className="dungeon-gate-card__reward">
                <QucIcon size={14} />
                {formatRewardRange(d.qucClearMin, d.qucClearMax)}
              </p>
              <p className="dungeon-gate-card__req">Gear Lv.{d.minGearLevel}+</p>
            </button>
          ))}
        </div>
      </div>

      {stats && (
        <p className="dungeon-lobby__footer">
          Highest clear: D{stats.highestCleared} · Total clears: {stats.totalClears}
        </p>
      )}
    </div>
  );
}
