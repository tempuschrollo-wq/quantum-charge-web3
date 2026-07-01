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
      className="dungeon-cooldown__energy"
      title={`Dungeon entry costs ${DUNGEON_ENERGY_COST} energy`}
    >
      <span className="text-lg leading-none" aria-hidden>
        ⚡
      </span>
      <div className="flex-1">
        <p
          className={`dungeon-cooldown__energy-value ${enough ? 'text-dungeon-accent' : 'text-dungeon-danger'}`}
        >
          {status.energy}/{status.maxEnergy}
        </p>
        <div className="dungeon-cooldown__energy-track">
          <div
            className={`h-full ${enough ? 'bg-dungeon-accent' : 'bg-dungeon-danger'}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
      <span className="dungeon-cooldown__energy-cost">−{DUNGEON_ENERGY_COST}</span>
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
      <div className="dungeon-cooldown">
        {energyStatus && <EnergyChip status={energyStatus} />}

        <div className="dungeon-cooldown__main">
          {onCooldown && !inDungeon ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <p className="dungeon-cooldown__label text-dungeon-burn">⏳ Global cooldown</p>
                <p className="dungeon-cooldown__timer text-dungeon-burn tabular-nums">
                  {formatCooldown(secondsRemaining)}
                </p>
              </div>
              <div className="dungeon-cooldown__track">
                <div className="dungeon-cooldown__fill" style={{ width: `${cooldownPct}%` }} />
              </div>
              <p className="dungeon-cooldown__hint">
                {DUNGEON_COOLDOWN_MINUTES} min rest after finish, abandon, or timeout
              </p>
            </>
          ) : (
            <p className="dungeon-cooldown__ready">
              {inDungeon ? '⚔ Dungeon run active — energy spent on entry' : '✓ Ready — no cooldown'}
            </p>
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
  if (!result) return null;

  if (!result.success) {
    return (
      <PixelPanel className="dungeon-reward-summary dungeon-reward-summary--error">
        <p className="text-dungeon-danger">{result.message}</p>
      </PixelPanel>
    );
  }

  const depth = result.spdDepth ?? 0;
  const kills = result.spdKills ?? result.totalMobsKilled ?? 0;

  return (
    <PixelPanel highlight className="dungeon-reward-summary">
      <p
        className={
          result.cleared
            ? 'text-dungeon-success'
            : result.status === 'timeout'
              ? 'text-dungeon-burn'
              : 'text-dungeon-muted'
        }
      >
        {result.message ||
          (result.cleared
            ? 'Gate cleared!'
            : result.status === 'timeout'
              ? 'Time expired'
              : 'Run ended')}
      </p>
      <p className="text-dungeon-gold mt-2">+{result.goldEarned?.toLocaleString()} gold</p>
      <p className="text-dungeon-quc">+{result.expEarned?.toLocaleString()} EXP</p>
      {(result.energyGained ?? 0) > 0 && (
        <p className="text-dungeon-accent mt-1">+{result.energyGained} ⚡ energy</p>
      )}
      {(result.qucEarned ?? 0) > 0 && (
        <p className="text-dungeon-quc mt-1">+{result.qucEarned} $QUC</p>
      )}
      <p className="dungeon-reward-summary__detail">
        Depth {depth} · Kills {kills}
        {(result.healthPotionsUsed ?? 0) > 0 || (result.manaPotionsUsed ?? 0) > 0
          ? ` · Potions ❤${result.healthPotionsUsed ?? 0} 💧${result.manaPotionsUsed ?? 0}`
          : ''}
      </p>
    </PixelPanel>
  );
}
