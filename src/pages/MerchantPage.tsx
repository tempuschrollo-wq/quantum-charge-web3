import { InventoryPanel } from '@/components/inventory/InventoryPanel';
import { PotionShop } from '@/components/shop/PotionShop';
import { FoodShop } from '@/components/shop/FoodShop';
import { usePlayerData } from '@/hooks/usePlayerData';
import { usePlayerStore } from '@/stores/playerStore';
import { formatNumber } from '@/utils/gear';

export function MerchantPage() {
  const player = usePlayerStore((s) => s.player);
  const gears = usePlayerStore((s) => s.gears);
  const { reload } = usePlayerData();

  return (
    <div className="merchant-page">
      <div className="merchant-page__layout">
        <div className="merchant-page__shop raven-panel">
          <h2 className="merchant-page__title">Merchant</h2>
          <p className="merchant-page__subtitle">
            Stock potions before dungeon runs. Gold:{' '}
            <span className="text-dungeon-gold">{formatNumber(player?.gold ?? 0)}</span>
          </p>
          <PotionShop onPurchased={reload} variant="embedded" />
          <div className="merchant-page__food raven-panel">
            <h3 className="merchant-page__food-title">Food & Buffs</h3>
            <FoodShop />
          </div>
        </div>

        <div className="merchant-page__side">
          <InventoryPanel
            healthPotion={player?.healthPotion ?? 0}
            manaPotion={player?.manaPotion ?? 0}
            gold={player?.gold ?? 0}
            qucBalance={player?.qucBalance ?? 0}
            gears={gears}
          />
          <div className="raven-panel merchant-tips">
            <p className="merchant-tips__title">Tips</p>
            <ul className="merchant-tips__list">
              <li>Potions auto-use when HP ≤ 30 or MP ≤ 25 in dungeons.</li>
              <li>Upgrade gear on the Character page — burn $QUC to power up slots.</li>
              <li>Premium heroes are in the Hero Gallery.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
