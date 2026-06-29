import type { GearItem } from '@/types';
import { getGearSlotIcon, getGearSlotLabel } from '@/utils/gear';

interface GearSlotCardProps {
  gear: GearItem;
  selected?: boolean;
  onClick?: () => void;
}

export function GearSlotCard({ gear, selected, onClick }: GearSlotCardProps) {
  const interactive = Boolean(onClick);

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!interactive}
      className={`pixel-slot ${selected ? 'pixel-slot-selected' : ''} ${interactive ? 'cursor-pointer hover:border-dungeon-border-light' : 'cursor-default'}`}
      title={getGearSlotLabel(gear.slot)}
    >
      <span className="text-xl leading-none">{getGearSlotIcon(gear.slot)}</span>
      <span className="gear-slot-card__label">{getGearSlotLabel(gear.slot)}</span>
      <span className="gear-slot-card__level">Lv.{gear.level}</span>
    </button>
  );
}
