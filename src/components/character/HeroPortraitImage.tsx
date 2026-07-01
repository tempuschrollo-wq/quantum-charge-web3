import { useState } from 'react';
import type { HeroSkin } from '@/lib/characters/heroSkins';
import { getArchetype } from '@/utils/archetype';

interface HeroPortraitImageProps {
  skin: HeroSkin;
  className?: string;
  height?: number;
  variant?: 'thumb' | 'portrait';
  /** feet = anchor sprite at bottom (character screen); contain = full body visible (shop cards) */
  portraitFit?: 'feet' | 'contain';
}

export function HeroPortraitImage({
  skin,
  className = '',
  height,
  variant = 'portrait',
  portraitFit = 'feet',
}: HeroPortraitImageProps) {
  const [failed, setFailed] = useState(false);
  const arch = getArchetype(skin.archetype);

  if (failed) {
    return (
      <div
        className={`character-hero-placeholder character-hero-placeholder--${variant} ${className}`}
        style={height ? { height } : undefined}
        title={`File not found: ${skin.imagePath}`}
      >
        <span className="character-hero-placeholder__icon">{arch?.icon ?? '?'}</span>
        {variant === 'portrait' && (
          <span className="character-hero-placeholder__hint">public{skin.imagePath}</span>
        )}
      </div>
    );
  }

  return (
    <div
      className={`character-hero-img-wrap character-hero-img-wrap--${variant} ${portraitFit === 'contain' ? 'character-hero-img-wrap--contain' : ''} ${className}`}
      style={height ? { height } : undefined}
    >
      <img
        src={skin.imagePath}
        alt={skin.name}
        className={`character-hero-img character-hero-img--${variant}`}
        draggable={false}
        onError={() => setFailed(true)}
      />
    </div>
  );
}
