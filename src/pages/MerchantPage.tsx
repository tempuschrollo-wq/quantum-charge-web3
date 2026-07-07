import { PageLayout } from '@/components/ui/PageLayout';
import { InventoryPanel } from '@/components/inventory/InventoryPanel';
import { PotionShop } from '@/components/shop/PotionShop';
import { FoodShop } from '@/components/shop/FoodShop';
import { Panel } from '@/components/ui/Panel';
import { usePlayerData } from '@/hooks/usePlayerData';
import { usePlayerStore } from '@/stores/playerStore';
import { formatNumber } from '@/utils/gear';

export function MerchantPage() {
  const player = usePlayerStore((s) => s.player);
  const gears = usePlayerStore((s) => s.gears);
  const { reload } = usePlayerData();

  return (
    <PageLayout
      title="Merchant"
      subtitle={`Stock potions and food before dungeon runs. Gold: ${formatNumber(player?.gold ?? 0)}`}
    >
      <div className="merchant-page__layout">
        <Panel className="merchant-page__shop">
          <PotionShop onPurchased={reload} variant="embedded" />
          <div className="merchant-page__food">
            <h3 className="merchant-page__food-title">Food & buffs</h3>
            <FoodShop />
          </div>
        </Panel>

        <div className="merchant-page__side">
          <InventoryPanel
            healthPotion={player?.healthPotion ?? 0}
            manaPotion={player?.manaPotion ?? 0}
            gold={player?.gold ?? 0}
            qucBalance={player?.qucBalance ?? 0}
            gears={gears}
          />
          <Panel>
            <p className="merchant-tips__title">Tips</p>
            <ul className="merchant-tips__list">
              <li>Potions are added to your SPD backpack when a dungeon run starts (up to 15 each).</li>
              <li>Food buffs apply to your next dungeon run — buy before entering the gate.</li>
              <li>Upgrade gear on Character — burn $QUC to power up slots.</li>
              <li>Premium heroes are in the Hero Gallery.</li>
            </ul>
          </Panel>
        </div>
      </div>
    </PageLayout>
  );
}
