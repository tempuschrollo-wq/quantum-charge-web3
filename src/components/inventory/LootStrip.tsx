import { useMemo } from 'react';
import type { LootItemDef } from '@/types/loot';
import {
  ArmorIcon,
  BootsIcon,
  GoldIcon,
  HealthPotionIcon,
  ManaPotionIcon,
  QucIcon,
  WeaponIcon,
} from '@/components/icons/GameIcons';

interface LootStripProps {
  items: LootItemDef[];
  title?: string;
}

function LootIcon({ kind }: { kind: LootItemDef['kind'] }) {
  switch (kind) {
    case 'gold':
      return <GoldIcon size={18} />;
    case 'quc':
      return <QucIcon size={18} />;
    case 'health_potion':
      return <HealthPotionIcon size={18} />;
    case 'mana_potion':
      return <ManaPotionIcon size={18} />;
    case 'gear':
      return <WeaponIcon size={18} />;
    case 'material':
      return <ArmorIcon size={18} />;
    case 'exp':
      return <span className="loot-strip__exp-icon">XP</span>;
    default:
      return <BootsIcon size={18} />;
  }
}

export function LootStrip({ items, title = 'Loot' }: LootStripProps) {
  const list = useMemo(() => items, [items]);
  if (list.length === 0) return null;

  return (
    <div className="loot-strip">
      <p className="loot-strip__title">{title}</p>
      <div className="loot-strip__row">
        {list.map((item) => (
          <div
            key={item.id}
            className={`loot-strip__item loot-strip__item--${item.rarity}`}
            title={item.label}
          >
            <LootIcon kind={item.kind} />
            <span className="loot-strip__label">{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
