import type { EnergyStatus } from '@/types/energy';
import { DUNGEON_ENERGY_COST, EXP_PER_ENERGY } from '@/types/energy';
import { PixelPanel } from '@/components/ui/PixelPanel';

interface EnergyBarProps {
  status: EnergyStatus | null;
  compact?: boolean;
}

export function EnergyBar({ status, compact = false }: EnergyBarProps) {
  if (!status) return null;

  const pct = Math.round((status.energy / status.maxEnergy) * 100);
  const enough = status.hasEnoughEnergy;

  return (
    <PixelPanel title={compact ? undefined : 'Energy'} className={compact ? '!p-3' : undefined}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex-1 min-w-[8rem]">
          <div className="energy-bar__row">
            <span className={enough ? 'text-dungeon-accent' : 'text-dungeon-danger'}>
              {status.energy} / {status.maxEnergy}
            </span>
            <span className="text-dungeon-muted">Dungeon: {DUNGEON_ENERGY_COST} ⚡</span>
          </div>
          <div className="energy-bar__track">
            <div
              className={`energy-bar__fill ${enough ? 'bg-dungeon-accent' : 'bg-dungeon-danger'}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
        {!compact && (
          <p className="energy-bar__hint">
            +1 ⚡ per {EXP_PER_ENERGY} EXP
            <br />
            Next: {status.expToNextEnergy} EXP
          </p>
        )}
      </div>
      {!status.hasEnoughEnergy && (
        <p className="energy-bar__warn">Need {DUNGEON_ENERGY_COST} energy to enter a dungeon.</p>
      )}
    </PixelPanel>
  );
}
