import { useState } from 'react';
import type { GearSlot } from '@/types';
import { CharacterPreview } from '@/components/character/CharacterPreview';
import { GearSlotCard } from '@/components/gear/GearSlotCard';
import { GearUpgradePanel } from '@/components/gear/GearUpgradePanel';
import { playerToCustomization } from '@/utils/character';
import { getGearSlotLabel } from '@/utils/gear';
import { usePlayerStore } from '@/stores/playerStore';

export function CharacterLoadout() {
  const player = usePlayerStore((s) => s.player);
  const gears = usePlayerStore((s) => s.gears);
  const [selectedSlot, setSelectedSlot] = useState<GearSlot>('weapon');
  const selected = gears[selectedSlot];

  if (!player?.archetype) {
    return (
      <div className="character-loadout raven-panel">
        <p className="character-loadout__empty">Connect wallet and create your character.</p>
      </div>
    );
  }

  return (
    <div className="character-loadout raven-panel">
      <div className="character-loadout__top">
        <div className="character-loadout__stage">
          <div className="character-loadout__slot character-loadout__slot--helmet">
            <GearSlotCard
              gear={gears.helmet}
              archetype={player.archetype}
              selected={selectedSlot === 'helmet'}
              onClick={() => setSelectedSlot('helmet')}
            />
          </div>
          <div className="character-loadout__slot character-loadout__slot--weapon">
            <GearSlotCard
              gear={gears.weapon}
              archetype={player.archetype}
              selected={selectedSlot === 'weapon'}
              onClick={() => setSelectedSlot('weapon')}
            />
          </div>
          <div className="character-loadout__hero">
            <CharacterPreview
              customization={playerToCustomization(player)}
              variant="stage"
            />
          </div>
          <div className="character-loadout__slot character-loadout__slot--armor">
            <GearSlotCard
              gear={gears.armor}
              archetype={player.archetype}
              selected={selectedSlot === 'armor'}
              onClick={() => setSelectedSlot('armor')}
            />
          </div>
          <div className="character-loadout__slot character-loadout__slot--boots">
            <GearSlotCard
              gear={gears.boots}
              archetype={player.archetype}
              selected={selectedSlot === 'boots'}
              onClick={() => setSelectedSlot('boots')}
            />
          </div>
        </div>

        <div className="character-loadout__detail">
          <p className="character-loadout__slot-label">{getGearSlotLabel(selectedSlot)}</p>
          {selected && (
            <div className="character-loadout__stats">
              <span>
                ATK <b>{selected.attack}</b>
              </span>
              <span>
                DEF <b>{selected.defense}</b>
              </span>
              <span>
                Lv.<b>{selected.level}</b>
              </span>
            </div>
          )}
          <p className="character-loadout__hint">Tap a slot to inspect · Upgrade burns $QUC below</p>
        </div>
      </div>

      <GearUpgradePanel variant="embedded" initialSlot={selectedSlot} onSlotChange={setSelectedSlot} />
    </div>
  );
}
