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
      <span className="text-lg leading-none">{getGearSlotIcon(gear.slot)}</span>
      <span className="text-[7px] text-dungeon-muted">{getGearSlotLabel(gear.slot)}</span>
      <span className="text-[8px] text-dungeon-quc">Lv.{gear.level}</span>
    </button>
  );
}
