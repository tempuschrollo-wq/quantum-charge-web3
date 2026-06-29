import { useEffect, useState } from 'react';
import type { GearSlot } from '@/types';
import { PixelButton } from '@/components/ui/PixelButton';
import { PixelPanel } from '@/components/ui/PixelPanel';
import { useGear } from '@/hooks/useGear';
import { getGearSlotLabel } from '@/utils/gear';
import { getMaxGearLevel } from '@/utils/upgrade';

const SLOTS: GearSlot[] = ['weapon', 'helmet', 'armor', 'boots'];

interface GearUpgradePanelProps {
  variant?: 'panel' | 'embedded';
  initialSlot?: GearSlot;
  onSlotChange?: (slot: GearSlot) => void;
}

export function GearUpgradePanel({
  variant = 'panel',
  initialSlot = 'weapon',
  onSlotChange,
}: GearUpgradePanelProps) {
  const { gears, player, canUpgrade, upgradeGear, getUpgradeCost } = useGear();
  const embedded = variant === 'embedded';
  const [selectedSlot, setSelectedSlot] = useState<GearSlot>(initialSlot);
  const [message, setMessage] = useState<string | null>(null);
  const [isUpgrading, setIsUpgrading] = useState(false);

  const activeSlot = embedded ? initialSlot : selectedSlot;

  useEffect(() => {
    if (!embedded) setSelectedSlot(initialSlot);
  }, [initialSlot, embedded]);

  const pickSlot = (slot: GearSlot) => {
    setSelectedSlot(slot);
    onSlotChange?.(slot);
    setMessage(null);
  };

  const gear = gears[activeSlot];
  const cost = getUpgradeCost(gear.level);
  const atMax = gear.level >= getMaxGearLevel();
  const affordable = canUpgrade(activeSlot);

  const handleUpgrade = async () => {
    setIsUpgrading(true);
    setMessage(null);
    const result = await upgradeGear(activeSlot);
    setMessage(result.message);
    setIsUpgrading(false);
  };

  const content = (
    <>
      <p className="gear-upgrade__intro">
        Burn $QUC to upgrade gear. Price scales from USD base (~$1 per level step).
      </p>

      {!embedded && (
        <div className="gear-upgrade__slots">
          {SLOTS.map((slot) => (
            <PixelButton
              key={slot}
              variant={activeSlot === slot ? 'primary' : 'default'}
              onClick={() => pickSlot(slot)}
              className="gear-upgrade__slot-btn"
            >
              {getGearSlotLabel(slot)} Lv.{gears[slot].level}
            </PixelButton>
          ))}
        </div>
      )}

      <div className="gear-upgrade__cost">
        <p>
          Next: <span className="text-dungeon-success">{atMax ? 'MAX' : `Lv.${cost?.toLevel ?? '—'}`}</span>
        </p>
        {!atMax && cost && (
          <p>
            Burn{' '}
            <span className="pixel-text-burn">
              {cost.qucAmount} $QUC (~${cost.usdEstimate.toFixed(2)})
            </span>
          </p>
        )}
        <p className="text-dungeon-muted">Balance: {player?.qucBalance ?? 0} $QUC</p>
      </div>

      <PixelButton
        variant="primary"
        disabled={atMax || !affordable || isUpgrading || !player}
        onClick={handleUpgrade}
        className="w-full gear-upgrade__btn"
      >
        {isUpgrading ? 'UPGRADING…' : atMax ? 'MAX LEVEL' : 'BURN & UPGRADE'}
      </PixelButton>

      {player && !atMax && !affordable && (
        <p className="gear-upgrade__warn">Not enough $QUC — clear dungeons to earn more.</p>
      )}

      {message && (
        <p
          className={`gear-upgrade__msg ${
            message.includes('burned') || message.includes('upgraded') || message.includes('Demo')
              ? 'gear-upgrade__msg--ok'
              : 'gear-upgrade__msg--err'
          }`}
        >
          {message}
        </p>
      )}
    </>
  );

  if (variant === 'embedded') {
    return <div className="gear-upgrade-embedded">{content}</div>;
  }

  return <PixelPanel title="Upgrade Gear" highlight>{content}</PixelPanel>;
}
