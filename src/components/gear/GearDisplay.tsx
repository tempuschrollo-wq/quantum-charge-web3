import { useState } from 'react';
import type { GearSlot } from '@/types';
import { GearSlotCard } from '@/components/gear/GearSlotCard';
import { PixelPanel } from '@/components/ui/PixelPanel';
import { usePlayerStore } from '@/stores/playerStore';
import { getGearSlotLabel } from '@/utils/gear';

export function GearDisplay() {
  const gears = usePlayerStore((s) => s.gears);
  const [selectedSlot, setSelectedSlot] = useState<GearSlot>('weapon');
  const selected = gears[selectedSlot];

  return (
    <PixelPanel title="Equipment" className="flex flex-col items-center">
      <div className="relative w-48 h-56 mb-4">
        {/* Character silhouette placeholder */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-6xl opacity-30 select-none">🧙</div>
        </div>

        {/* RO-style gear layout */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2">
          <GearSlotCard
            gear={gears.helmet}
            selected={selectedSlot === 'helmet'}
            onClick={() => setSelectedSlot('helmet')}
          />
        </div>
        <div className="absolute top-16 left-0">
          <GearSlotCard
            gear={gears.weapon}
            selected={selectedSlot === 'weapon'}
            onClick={() => setSelectedSlot('weapon')}
          />
        </div>
        <div className="absolute top-16 right-0">
          <GearSlotCard
            gear={gears.armor}
            selected={selectedSlot === 'armor'}
            onClick={() => setSelectedSlot('armor')}
          />
        </div>
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2">
          <GearSlotCard
            gear={gears.boots}
            selected={selectedSlot === 'boots'}
            onClick={() => setSelectedSlot('boots')}
          />
        </div>
      </div>

      {selected && (
        <div className="w-full text-[8px] space-y-1 border-t-2 border-dungeon-border pt-3">
          <p className="text-dungeon-accent">{getGearSlotLabel(selected.slot)} Stats</p>
          <p>
            ATK: <span className="text-dungeon-gold">{selected.attack}</span>
          </p>
          <p>
            DEF: <span className="text-dungeon-gold">{selected.defense}</span>
          </p>
          <p>
            Level: <span className="text-dungeon-quc">{selected.level}</span>
          </p>
        </div>
      )}
    </PixelPanel>
  );
}
