import { useState } from 'react';
import type { ActiveArchetypeId } from '@/types/archetype';
import type { GearSlot } from '@/types';
import {
  ArmorIcon,
  BootsIcon,
  HelmetIcon,
  WeaponIcon,
} from '@/components/icons/GameIcons';
import { getGearImagePath } from '@/lib/assets/gearAssets';
import { getGearSlotIcon, getGearSlotLabel } from '@/utils/gear';

interface GearSlotImageProps {
  slot: GearSlot;
  archetype?: ActiveArchetypeId | null;
  size?: number;
  className?: string;
}

const FALLBACK_ICONS = {
  weapon: WeaponIcon,
  helmet: HelmetIcon,
  armor: ArmorIcon,
  boots: BootsIcon,
} as const;

export function GearSlotImage({
  slot,
  archetype,
  size = 32,
  className = '',
}: GearSlotImageProps) {
  const [failed, setFailed] = useState(false);
  const src = getGearImagePath(slot, archetype);
  const label = getGearSlotLabel(slot);

  if (failed) {
    const Fallback = FALLBACK_ICONS[slot];
    return (
      <span className={`gear-slot-img gear-slot-img--fallback ${className}`.trim()} title={label}>
        <Fallback size={size} />
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={label}
      width={size}
      height={size}
      className={`gear-slot-img ${className}`.trim()}
      draggable={false}
      onError={() => setFailed(true)}
    />
  );
}

/** Emoji fallback for tiny inline labels */
export function GearSlotEmoji({ slot }: { slot: GearSlot }) {
  return <span aria-hidden>{getGearSlotIcon(slot)}</span>;
}
