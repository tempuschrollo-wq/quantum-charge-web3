import type { PlayerGears } from '@/types';
import type { GearSlot } from '@/types';
import { GearSlotImage } from '@/components/gear/GearSlotImage';
import {
  GoldIcon,
  HealthPotionIcon,
  ManaPotionIcon,
  QucIcon,
} from '@/components/icons/GameIcons';
import { usePlayerStore } from '@/stores/playerStore';
import { formatNumber } from '@/utils/gear';

interface InventoryPanelProps {
  healthPotion: number;
  manaPotion: number;
  gold: number;
  qucBalance: number;
  gears: PlayerGears | null;
  compact?: boolean;
}

const GEAR_SLOTS: GearSlot[] = ['weapon', 'helmet', 'armor', 'boots'];

export function InventoryPanel({
  healthPotion,
  manaPotion,
  gold,
  qucBalance,
  gears,
  compact = false,
}: InventoryPanelProps) {
  const archetype = usePlayerStore((s) => s.player?.archetype);

  return (
    <div className={`inventory-panel qc-panel ${compact ? 'inventory-panel--compact' : ''}`}>
      <div className="inventory-panel__header">
        <p className="inventory-panel__title">Inventory</p>
        <div className="inventory-panel__currencies">
          <span>
            <GoldIcon size={14} /> {formatNumber(gold)}
          </span>
          <span>
            <QucIcon size={14} /> {formatNumber(qucBalance)}
          </span>
        </div>
      </div>

      <div className="inventory-panel__grid">
        <div className="inventory-slot" title="Health potions">
          <HealthPotionIcon size={compact ? 20 : 32} />
          <span className="inventory-slot__qty">{healthPotion}</span>
        </div>
        <div className="inventory-slot" title="Mana potions">
          <ManaPotionIcon size={compact ? 20 : 32} />
          <span className="inventory-slot__qty">{manaPotion}</span>
        </div>

        {gears &&
          GEAR_SLOTS.map((slot) => {
            const item = gears[slot];
            return (
              <div key={slot} className="inventory-slot inventory-slot--gear" title={slot}>
                <GearSlotImage slot={slot} archetype={archetype} size={compact ? 28 : 40} />
                <span className="inventory-slot__lvl">Lv.{item.level}</span>
              </div>
            );
          })}

        {Array.from({ length: compact ? 2 : 4 }).map((_, i) => (
          <div key={`empty-${i}`} className="inventory-slot inventory-slot--empty" aria-hidden />
        ))}
      </div>
    </div>
  );
}
