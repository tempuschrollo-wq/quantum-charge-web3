import { useState } from 'react';
import type { AvailableDungeon } from '@/types/dungeon';
import type { EnergyStatus } from '@/types/energy';
import { DUNGEON_ENERGY_COST } from '@/types/energy';
import { PixelButton } from '@/components/ui/PixelButton';
import { PixelPanel } from '@/components/ui/PixelPanel';
import { usePlayerStore } from '@/stores/playerStore';
import { formatRewardRange } from '@/utils/dungeon';
import { computeCombatPower } from '@/utils/combat';
import { DUNGEON_MOBS_REQUIRED } from '@/types/potion';

interface DungeonListProps {
  dungeons: AvailableDungeon[];
  playerMinGear: number;
  isActioning: boolean;
  onCooldown: boolean;
  hasActiveSession: boolean;
  energyStatus: EnergyStatus | null;
  onStart: (dungeonLevel: number) => Promise<{ success: boolean; message: string }>;
}

export function DungeonList({
  dungeons,
  playerMinGear,
  isActioning,
  onCooldown,
  hasActiveSession,
  energyStatus,
  onStart,
}: DungeonListProps) {
  const player = usePlayerStore((s) => s.player);
  const gears = usePlayerStore((s) => s.gears);
  const combatPower = computeCombatPower(player, gears);
  const [startingLevel, setStartingLevel] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const handleStart = async (dungeonLevel: number) => {
    setStartingLevel(dungeonLevel);
    setMessage(null);
    const result = await onStart(dungeonLevel);
    if (!result.success) setMessage(result.message);
    setStartingLevel(null);
  };

  const disabled =
    !player || isActioning || onCooldown || hasActiveSession || !energyStatus?.canEnterDungeon;

  const startLabel = (isLocked: boolean) => {
    if (isLocked) return 'LOCKED';
    if (onCooldown) return 'COOLDOWN';
    if (energyStatus && !energyStatus.hasEnoughEnergy) return 'NO ENERGY';
    return 'START';
  };

  return (
    <PixelPanel title="Dungeon Gate">
      <p className="text-[7px] text-dungeon-muted mb-2">
        {DUNGEON_MOBS_REQUIRED} mobs • 5 min max • {DUNGEON_ENERGY_COST} ⚡ entry · Gear Lv.
        {playerMinGear} · Power <strong className="text-dungeon-accent">{combatPower}</strong>
      </p>

      <div className="space-y-3">
        {dungeons.map((dungeon) => {
          const isLocked = !dungeon.isUnlocked;
          const isStarting = isActioning && startingLevel === dungeon.dungeonLevel;

          return (
            <div
              key={dungeon.dungeonLevel}
              className={`pixel-panel p-3 ${isLocked ? 'opacity-50' : ''}`}
            >
              <div className="flex flex-wrap justify-between items-start gap-2">
                <div>
                  <p className="text-dungeon-accent text-[9px]">
                    D{dungeon.dungeonLevel}: {dungeon.name}
                  </p>
                  <p className="text-[7px] text-dungeon-quc">
                    $QUC on clear: {formatRewardRange(dungeon.qucClearMin, dungeon.qucClearMax)}
                  </p>
                  <p className="text-[7px] text-dungeon-muted">
                    {dungeon.mobsRequired} mobs • {dungeon.difficulty}
                  </p>
                  <p className="text-[7px] text-dungeon-gold mt-1">
                    Gear Lv.{dungeon.minGearLevel}+
                  </p>
                </div>
                <PixelButton
                  disabled={disabled || isLocked}
                  variant="primary"
                  className="text-[7px] min-w-[80px]"
                  onClick={() => handleStart(dungeon.dungeonLevel)}
                >
                  {isStarting ? '...' : startLabel(isLocked)}
                </PixelButton>
              </div>
            </div>
          );
        })}
      </div>

      {message && (
        <p className="mt-3 text-[7px] text-center text-dungeon-danger">{message}</p>
      )}
    </PixelPanel>
  );
}
