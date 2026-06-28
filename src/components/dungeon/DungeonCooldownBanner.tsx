import type { EndDungeonResult } from '@/types/dungeon';
import type { EnergyStatus } from '@/types/energy';
import { DUNGEON_ENERGY_COST } from '@/types/energy';
import { PixelPanel } from '@/components/ui/PixelPanel';
import { DUNGEON_COOLDOWN_MINUTES, formatCooldown } from '@/utils/dungeon';

interface DungeonCooldownBannerProps {
  energyStatus: EnergyStatus | null;
  onCooldown: boolean;
  secondsRemaining: number;
  inDungeon?: boolean;
}

function EnergyChip({ status }: { status: EnergyStatus }) {
  const pct = Math.round((status.energy / status.maxEnergy) * 100);
  const enough = status.hasEnoughEnergy;

  return (
    <div
      className="flex items-center gap-2 px-2 py-1 border-2 border-dungeon-border bg-[#120e1c] min-w-[100px]"
      title={`Dungeon entry costs ${DUNGEON_ENERGY_COST} energy`}
    >
      <span className="text-[10px] leading-none" aria-hidden>
        ⚡
      </span>
      <div className="flex-1">
        <p className={`text-[7px] font-bold leading-tight ${enough ? 'text-dungeon-accent' : 'text-dungeon-danger'}`}>
          {status.energy}/{status.maxEnergy}
        </p>
        <div className="h-1.5 mt-0.5 bg-dungeon-bg border border-dungeon-border">
          <div
            className={`h-full ${enough ? 'bg-dungeon-accent' : 'bg-dungeon-danger'}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
      <span className="text-[6px] text-dungeon-muted">-{DUNGEON_ENERGY_COST}</span>
    </div>
  );
}

export function DungeonCooldownBanner({
  energyStatus,
  onCooldown,
  secondsRemaining,
  inDungeon = false,
}: DungeonCooldownBannerProps) {
  const cooldownTotalSec = DUNGEON_COOLDOWN_MINUTES * 60;
  const cooldownPct = onCooldown
    ? Math.min(100, ((cooldownTotalSec - secondsRemaining) / cooldownTotalSec) * 100)
    : 0;

  return (
    <PixelPanel className={onCooldown && !inDungeon ? 'border-dungeon-burn' : ''}>
      <div className="flex flex-wrap items-stretch gap-3 justify-between">
        {energyStatus && <EnergyChip status={energyStatus} />}

        <div className="flex-1 min-w-[180px]">
          {onCooldown && !inDungeon ? (
            <>
              <div className="flex items-center justify-between gap-2 mb-1">
                <p className="text-[8px] text-dungeon-burn uppercase tracking-wide">
                  ⏳ Global Cooldown
                </p>
                <p className="text-[9px] text-dungeon-burn font-bold tabular-nums">
                  {formatCooldown(secondsRemaining)}
                </p>
              </div>
              <div className="h-2.5 bg-[#120e1c] border-2 border-dungeon-burn">
                <div
                  className="h-full bg-dungeon-burn transition-all duration-1000"
                  style={{ width: `${cooldownPct}%` }}
                />
              </div>
              <p className="text-[6px] text-dungeon-muted mt-1 text-center">
                {DUNGEON_COOLDOWN_MINUTES} min rest after finish, abandon, or timeout
              </p>
            </>
          ) : (
            <div className="flex items-center h-full min-h-[36px]">
              <p className="text-[7px] text-dungeon-success w-full text-center sm:text-left">
                {inDungeon ? '⚔ Dungeon run active — energy spent on entry' : '✓ Ready — no cooldown'}
              </p>
            </div>
          )}
        </div>
      </div>
    </PixelPanel>
  );
}

interface DungeonRewardSummaryProps {
  result: EndDungeonResult | null;
}

export function DungeonRewardSummary({ result }: DungeonRewardSummaryProps) {
  if (!result?.success) return null;

  return (
    <PixelPanel highlight className="text-center text-[8px]">
      <p
        className={
          result.cleared
            ? 'text-dungeon-success'
            : result.status === 'timeout'
              ? 'text-dungeon-burn'
              : 'text-dungeon-muted'
        }
      >
        {result.cleared
          ? 'DUNGEON CLEARED!'
          : result.status === 'timeout'
            ? 'TIME EXPIRED'
            : 'DUNGEON ENDED'}
      </p>
      <p className="text-dungeon-gold mt-2">+{result.goldEarned?.toLocaleString()} Gold</p>
      <p className="text-dungeon-quc">+{result.expEarned?.toLocaleString()} EXP</p>
      {(result.energyGained ?? 0) > 0 && (
        <p className="text-dungeon-accent mt-1">+{result.energyGained} ⚡ Energy</p>
      )}
      {(result.qucEarned ?? 0) > 0 && (
        <p className="text-dungeon-quc mt-1">+{result.qucEarned} $QUC</p>
      )}
      <p className="text-[6px] text-dungeon-muted mt-2">
        Mobs slain: {result.totalMobsKilled} · Potions ❤{result.healthPotionsUsed ?? 0} 💧
        {result.manaPotionsUsed ?? 0}
      </p>
    </PixelPanel>
  );
}
