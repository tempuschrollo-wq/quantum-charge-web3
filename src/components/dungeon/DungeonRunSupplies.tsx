import {
  HealthPotionIcon,
  ManaPotionIcon,
} from '@/components/icons/GameIcons';
import { InventoryPanel } from '@/components/inventory/InventoryPanel';
import { getFoodById } from '@/data/foods';
import type { PlayerGears } from '@/types';
import type { ActiveFoodBuff } from '@/types/food';

interface DungeonRunSuppliesProps {
  healthPotion: number;
  manaPotion: number;
  gold: number;
  qucBalance: number;
  gears: PlayerGears;
  activeFoodBuff: ActiveFoodBuff | null;
  healthGrant: number;
  manaGrant: number;
  compact?: boolean;
}

export function DungeonRunSupplies({
  healthPotion,
  manaPotion,
  gold,
  qucBalance,
  gears,
  activeFoodBuff,
  healthGrant,
  manaGrant,
  compact = true,
}: DungeonRunSuppliesProps) {
  const food = activeFoodBuff ? getFoodById(activeFoodBuff.foodId) : null;

  return (
    <div className="dungeon-run-supplies">
      <InventoryPanel
        healthPotion={healthPotion}
        manaPotion={manaPotion}
        gold={gold}
        qucBalance={qucBalance}
        gears={gears}
        compact={compact}
      />
      <div className="dungeon-run-supplies__extras qc-panel">
        <p className="dungeon-run-supplies__title">Run supplies</p>
        <p className="dungeon-run-supplies__hint">
          Potions are added to your SPD backpack at run start. Use them in-game from your inventory.
        </p>
        <div className="dungeon-run-supplies__row">
          <span className="dungeon-run-supplies__item">
            <HealthPotionIcon size={18} /> Bringing {healthGrant} health
          </span>
          <span className="dungeon-run-supplies__item">
            <ManaPotionIcon size={18} /> Bringing {manaGrant} mana
          </span>
        </div>
        {food && activeFoodBuff && (
          <p className="dungeon-run-supplies__buff">
            {food.emoji} <strong>{food.name}</strong> active · {activeFoodBuff.runsLeft} run
            {activeFoodBuff.runsLeft === 1 ? '' : 's'} left
          </p>
        )}
        {!food && (
          <p className="dungeon-run-supplies__buff dungeon-run-supplies__buff--empty">
            No food buff — buy one at the Merchant before your next run.
          </p>
        )}
      </div>
    </div>
  );
}
