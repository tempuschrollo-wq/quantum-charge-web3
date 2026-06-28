import { useState } from 'react';
import type { GearSlot } from '@/types';
import { GearSlotCard } from '@/components/gear/GearSlotCard';
import { GearUpgradePanel } from '@/components/gear/GearUpgradePanel';
import { getGearSlotLabel } from '@/utils/gear';
import { usePlayerStore } from '@/stores/playerStore';

const SLOTS: GearSlot[] = ['helmet', 'weapon', 'armor', 'boots'];

export function GearLoadoutPanel() {
  const player = usePlayerStore((s) => s.player);
  const gears = usePlayerStore((s) => s.gears);
  const [selectedSlot, setSelectedSlot] = useState<GearSlot>('weapon');
  const selected = gears[selectedSlot];

  if (!player?.archetype) return null;

  return (
    <div className="gear-loadout raven-panel">
      <p className="gear-loadout__title">Equipment</p>

      <div className="gear-loadout__slots">
        {SLOTS.map((slot) => (
          <GearSlotCard
            key={slot}
            gear={gears[slot]}
            selected={selectedSlot === slot}
            onClick={() => setSelectedSlot(slot)}
          />
        ))}
      </div>

      <div className="gear-loadout__detail">
        <p className="gear-loadout__slot-label">{getGearSlotLabel(selectedSlot)}</p>
        {selected && (
          <div className="gear-loadout__stats">
            <span>ATK <b>{selected.attack}</b></span>
            <span>DEF <b>{selected.defense}</b></span>
            <span>Lv.<b>{selected.level}</b></span>
          </div>
        )}
      </div>

      <GearUpgradePanel variant="embedded" initialSlot={selectedSlot} onSlotChange={setSelectedSlot} />
    </div>
  );
}
