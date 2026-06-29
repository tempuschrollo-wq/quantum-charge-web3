import { useState, type ReactNode } from 'react';
import { HealthPotionIcon, ManaPotionIcon } from '@/components/icons/GameIcons';
import { PixelButton } from '@/components/ui/PixelButton';
import { PixelPanel } from '@/components/ui/PixelPanel';
import { usePotion } from '@/hooks/usePotion';
import { formatNumber } from '@/utils/gear';

interface PotionShopProps {
  disabled?: boolean;
  onPurchased?: () => void;
  variant?: 'panel' | 'embedded';
}

function PotionSlot({
  icon,
  label,
  owned,
  price,
  packSize,
  accentClass,
  disabled,
  isBuying,
  canAfford,
  onBuy,
}: {
  icon: ReactNode;
  label: string;
  owned: number;
  price: number;
  packSize: number;
  accentClass: string;
  disabled: boolean;
  isBuying: boolean;
  canAfford: boolean;
  onBuy: () => void;
}) {
  return (
    <article className="potion-shop__card">
      <span className="potion-shop__badge">Shop</span>
      <div className="potion-shop__card-body">
        <div className={`potion-shop__icon ${accentClass}`}>{icon}</div>
        <div className="flex-1 min-w-0">
          <p className={`potion-shop__name ${accentClass}`}>{label}</p>
          <p className="potion-shop__meta">Pack ×{packSize}</p>
          <p className="potion-shop__price">{formatNumber(price)} Gold</p>
          <p className="potion-shop__stock">
            Stock: <span className="text-dungeon-accent">{owned}</span> charges
          </p>
        </div>
      </div>
      <PixelButton
        variant="primary"
        className="w-full mt-3"
        disabled={disabled || isBuying || !canAfford}
        onClick={onBuy}
      >
        {!canAfford ? 'Not enough gold' : isBuying ? 'Buying…' : 'Buy pack'}
      </PixelButton>
    </article>
  );
}

export function PotionShop({ disabled, onPurchased, variant = 'panel' }: PotionShopProps) {
  const {
    healthPotion,
    manaPotion,
    gold,
    healthPackPrice,
    manaPackPrice,
    packSize,
    isBuying,
    buyPotionPack,
  } = usePotion(onPurchased);

  const [message, setMessage] = useState<string | null>(null);

  const handleBuy = async (type: 'health' | 'mana') => {
    setMessage(null);
    const result = await buyPotionPack(type);
    setMessage(result.message);
  };

  const isSuccess =
    message &&
    (message.includes('Bought') || message.includes('Demo') || message.includes('+'));

  const content = (
    <>
      {variant === 'panel' && (
        <p className="potion-shop__hint">
          Outside dungeon only. Charges auto-consume during runs when HP or MP is low.
        </p>
      )}

      <div className="potion-shop__grid">
        <PotionSlot
          icon={<HealthPotionIcon size={22} />}
          label="Health Potion"
          owned={healthPotion}
          price={healthPackPrice}
          packSize={packSize}
          accentClass="text-dungeon-danger"
          disabled={Boolean(disabled)}
          isBuying={isBuying}
          canAfford={gold >= healthPackPrice}
          onBuy={() => handleBuy('health')}
        />
        <PotionSlot
          icon={<ManaPotionIcon size={22} />}
          label="Mana Potion"
          owned={manaPotion}
          price={manaPackPrice}
          packSize={packSize}
          accentClass="text-dungeon-quc"
          disabled={Boolean(disabled)}
          isBuying={isBuying}
          canAfford={gold >= manaPackPrice}
          onBuy={() => handleBuy('mana')}
        />
      </div>

      <p className="potion-shop__footer">
        Your gold: {formatNumber(gold)} · Pack size ×{packSize}
      </p>

      {message && (
        <p className={`potion-shop__msg ${isSuccess ? 'potion-shop__msg--ok' : 'potion-shop__msg--err'}`}>
          {message}
        </p>
      )}
    </>
  );

  if (variant === 'embedded') return <div className="potion-shop-embedded">{content}</div>;

  return <PixelPanel title="Potion Shop">{content}</PixelPanel>;
}
