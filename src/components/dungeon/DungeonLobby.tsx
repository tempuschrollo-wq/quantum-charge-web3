import type { ReactNode } from 'react';
import type { AvailableDungeon } from '@/types/dungeon';
import type { EnergyStatus } from '@/types/energy';
import type { DungeonStats } from '@/types/dungeon';
import { Button } from '@/components/ui/Button';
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
  hasPlayer: boolean;
  hasArchetype: boolean;
  isStarting?: boolean;
  selectedGate: number;
  onSelectGate: (level: number) => void;
  onEnterField: () => void;
  enterLabel?: string;
  heroPanel?: ReactNode;
}

export function DungeonLobby({
  dungeons,
  stats,
  energyStatus,
  onCooldown,
  cooldownSecondsRemaining,
  inDungeon,
  hasPlayer,
  hasArchetype,
  isStarting = false,
  selectedGate,
  onSelectGate,
  onEnterField,
  enterLabel = 'Enter dungeon',
  heroPanel,
}: DungeonLobbyProps) {
  const selected = dungeons.find((d) => d.dungeonLevel === selectedGate) ?? dungeons[0];
  const gateReady =
    hasPlayer &&
    hasArchetype &&
    Boolean(energyStatus?.canEnterDungeon) &&
    !onCooldown &&
    Boolean(selected?.isUnlocked);
  const canClick = inDungeon || gateReady;

  const enterLabelResolved = (() => {
    if (isStarting) return 'Starting run…';
    if (inDungeon) return 'Resume run';
    if (!hasPlayer) return 'Connect wallet first';
    if (!hasArchetype) return 'Create character first';
    if (onCooldown) return `Locked · ${formatCooldown(cooldownSecondsRemaining)}`;
    if (selected && !selected.isUnlocked) return `Need gear Lv.${selected.minGearLevel}+`;
    if (energyStatus && !energyStatus.hasEnoughEnergy) return 'Not enough energy';
    return enterLabel;
  })();

  return (
    <div className="dungeon-lobby">
      <div className="dungeon-lobby__hero qc-panel">
        <img
          src="/quantum-charge-title-banner.png"
          alt=""
          className="dungeon-lobby__banner"
          aria-hidden
          draggable={false}
        />
        <div className="dungeon-lobby__glow" aria-hidden />
        <div className="dungeon-lobby__hero-copy">
          <p className="dungeon-lobby__eyebrow">Quantum Charge</p>
          <h2 className="dungeon-lobby__title">Dungeon Gate</h2>
          <p className="dungeon-lobby__desc">
            Procedural floors, fog of war, and bump combat. Each run costs {DUNGEON_ENERGY_COST} energy
            with a {DUNGEON_COOLDOWN_MINUTES}-minute cooldown after exit.
          </p>

          <div className="dungeon-lobby__meters">
            <div className="dungeon-lobby__meter">
              <EnergyIcon size={22} />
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
              <span className="dungeon-lobby__cooldown-icon" aria-hidden>
                ⏳
              </span>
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
        </div>

        <Button
          variant="primary"
          className="dungeon-lobby__enter-btn"
          disabled={!canClick || isStarting}
          aria-busy={isStarting}
          onClick={onEnterField}
        >
          {enterLabelResolved}
        </Button>
      </div>

      <div className="dungeon-lobby__setup-row">
        <div className="dungeon-lobby__gates">
          <p className="dungeon-lobby__gates-title">Select gate · $QUC reward range</p>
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
                aria-pressed={selectedGate === d.dungeonLevel}
              >
                <p className="dungeon-gate-card__name">
                  D{d.dungeonLevel} · {d.name}
                </p>
                <p className="dungeon-gate-card__diff">{d.difficulty}</p>
                <p className="dungeon-gate-card__reward">
                  <QucIcon size={16} />
                  {formatRewardRange(d.qucClearMin, d.qucClearMax)}
                </p>
                <p className="dungeon-gate-card__req">
                  Gear Lv.{d.minGearLevel}+ · Depth {d.targetDepth ?? '—'}
                </p>
              </button>
            ))}
          </div>
        </div>

        {heroPanel ? <div className="dungeon-lobby__hero-panel">{heroPanel}</div> : null}
      </div>

      {stats && (
        <p className="dungeon-lobby__footer">
          Highest clear: D{stats.highestCleared} · Total clears: {stats.totalClears}
        </p>
      )}
    </div>
  );
}
