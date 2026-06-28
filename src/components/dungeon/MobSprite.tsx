import { useState } from 'react';
import type { MonsterDefinition } from '@/data/monsters';

interface MobSpriteProps {
  monster: MonsterDefinition;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  animated?: boolean;
}

const SIZE_CLASS = {
  sm: 'mob-sprite--sm',
  md: 'mob-sprite--md',
  lg: 'mob-sprite--lg',
} as const;

export function MobSprite({
  monster,
  size = 'md',
  className = '',
  animated = true,
}: MobSpriteProps) {
  const [failed, setFailed] = useState(false);
  const animClass = animated ? 'mob-sprite--animated' : '';

  if (monster.spritePath && !failed) {
    return (
      <img
        src={monster.spritePath}
        alt={monster.name}
        className={`mob-sprite ${SIZE_CLASS[size]} ${animClass} ${className}`}
        draggable={false}
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <span
      className={`mob-sprite mob-sprite--emoji ${SIZE_CLASS[size]} ${animClass} ${className}`}
      role="img"
      aria-label={monster.name}
    >
      {monster.emoji}
    </span>
  );
}
