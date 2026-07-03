import { useState } from 'react';
import type { GearSlot } from '@/types';
import { Panel } from '@/components/ui/Panel';
import { GearSlotCard } from '@/components/gear/GearSlotCard';
import { GearUpgradePanel } from '@/components/gear/GearUpgradePanel';
import { InventoryPanel } from '@/components/inventory/InventoryPanel';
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
    <Panel title="Equipment" className="gear-loadout">
      <div className="gear-loadout__slots">
        {SLOTS.map((slot) => (
          <GearSlotCard
            key={slot}
            gear={gears[slot]}
            archetype={player.archetype}
            selected={selectedSlot === slot}
            onClick={() => setSelectedSlot(slot)}
          />
        ))}
      </div>

      <div className="gear-loadout__detail">
        <p className="gear-loadout__slot-label">
          {getGearSlotLabel(selectedSlot)}
          {selected && (
            <span className="gear-loadout__inline-stats">
              · ATK <b>{selected.attack}</b> · DEF <b>{selected.defense}</b> · Lv.<b>{selected.level}</b>
            </span>
          )}
        </p>
      </div>

      <GearUpgradePanel variant="embedded" initialSlot={selectedSlot} />

      <InventoryPanel
        healthPotion={player.healthPotion ?? 0}
        manaPotion={player.manaPotion ?? 0}
        gold={player.gold ?? 0}
        qucBalance={player.qucBalance ?? 0}
        gears={gears}
      />
    </Panel>
  );
}
