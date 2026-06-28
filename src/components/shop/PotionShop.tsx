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
    <div className="relative p-3 border-2 border-dungeon-border bg-[#120e1c] hover:border-dungeon-accent/50 transition-colors">
      <div className="absolute top-1 right-1 text-[6px] px-1 py-0.5 bg-dungeon-bg border border-dungeon-border text-dungeon-muted">
        SHOP
      </div>
      <div className="flex items-start gap-3">
        <div
          className={`w-10 h-10 flex items-center justify-center border-2 border-dungeon-border bg-dungeon-bg ${accentClass}`}
        >
          {icon}
        </div>
        <div className="flex-1 min-w-0">
          <p className={`text-[8px] ${accentClass}`}>{label}</p>
          <p className="text-[7px] text-dungeon-muted mt-0.5">
            Pack ×{packSize}
          </p>
          <p className="text-[7px] text-dungeon-gold mt-1">{formatNumber(price)} Gold</p>
          <p className="text-[6px] text-dungeon-muted">
            Stock: <span className="text-dungeon-accent">{owned}</span> charges
          </p>
        </div>
      </div>
      <PixelButton
        variant="primary"
        className="w-full mt-3 text-[7px]"
        disabled={disabled || isBuying || !canAfford}
        onClick={onBuy}
      >
        {!canAfford ? 'NOT ENOUGH GOLD' : isBuying ? '...' : 'BUY PACK'}
      </PixelButton>
    </div>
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
    setMessage(result.success ? result.message : result.message);
  };

  const content = (
    <>
      {variant === 'panel' && (
        <p className="text-[8px] text-dungeon-muted mb-3 border-l-2 border-dungeon-quc pl-2">
          Outside dungeon only. Charges auto-consume during runs when HP or MP is low.
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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

      <p className="text-[8px] text-dungeon-muted mt-3 text-center">
        Your Gold: {formatNumber(gold)} · Pack size ×{packSize}
      </p>

      {message && (
        <p
          className={`text-[8px] mt-2 text-center ${
            message.includes('Bought') || message.includes('Demo') || message.includes('+')
              ? 'text-dungeon-success'
              : 'text-dungeon-danger'
          }`}
        >
          {message}
        </p>
      )}
    </>
  );

  if (variant === 'embedded') return <div className="potion-shop-embedded">{content}</div>;

  return <PixelPanel title="Potion Shop">{content}</PixelPanel>;
}
