import type { ActiveArchetypeId } from '@/types/archetype';
import type { GearItem } from '@/types';
import { GearSlotImage } from '@/components/gear/GearSlotImage';
import { getGearSlotLabel } from '@/utils/gear';

interface GearSlotCardProps {
  gear: GearItem;
  archetype?: ActiveArchetypeId | null;
  selected?: boolean;
  onClick?: () => void;
}

export function GearSlotCard({ gear, archetype, selected, onClick }: GearSlotCardProps) {
  const interactive = Boolean(onClick);

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!interactive}
      className={`pixel-slot gear-slot-card ${selected ? 'pixel-slot-selected gear-slot-card--selected' : ''} ${interactive ? 'cursor-pointer hover:border-dungeon-border-light' : 'cursor-default'}`}
      title={getGearSlotLabel(gear.slot)}
    >
      <GearSlotImage slot={gear.slot} archetype={archetype} size={36} className="gear-slot-card__img" />
      <span className="gear-slot-card__label">{getGearSlotLabel(gear.slot)}</span>
      <span className="gear-slot-card__level">Lv.{gear.level}</span>
    </button>
  );
}
