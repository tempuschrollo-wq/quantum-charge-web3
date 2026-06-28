import { useMemo } from 'react';
import { getHeroSkin } from '@/lib/characters/heroSkins';
import { HeroPortraitImage } from '@/components/character/HeroPortraitImage';
import type { CharacterCustomization } from '@/types/character';

interface CharacterPreviewProps {
  customization: CharacterCustomization;
  className?: string;
  label?: string;
  showAura?: boolean;
  variant?: 'inline' | 'stage';
  animated?: boolean;
  actionTrigger?: number;
  flashOnAction?: boolean;
}

const PORTRAIT_H = 200;

export function CharacterPreview({
  customization,
  className = '',
  label,
  showAura = true,
  variant = 'stage',
  animated = true,
}: CharacterPreviewProps) {
  const skin = useMemo(
    () => getHeroSkin(customization.skinId),
    [customization.skinId],
  );

  const frameClass =
    variant === 'stage'
      ? `character-preview-stage character-preview-stage--${customization.archetype}`
      : 'character-preview-frame';

  if (!skin) {
    return (
      <div className={`character-preview-root ${className}`}>
        <p className="text-[6px] text-dungeon-danger">Hero asset missing</p>
      </div>
    );
  }

  return (
    <div className={`character-preview-root ${className}`} aria-label={label ?? 'Character preview'}>
      <div
        className={`${frameClass} ${animated ? 'character-hero-portrait--idle' : ''}`}
      >
        {showAura && variant === 'stage' && (
          <div
            className={`character-aura character-aura--floor character-aura--${customization.archetype}`}
            aria-hidden
          />
        )}
        <HeroPortraitImage skin={skin} variant="portrait" height={PORTRAIT_H} />
        {variant === 'stage' && <div className="character-preview-pedestal" aria-hidden />}
      </div>
      {label && (
        <p className="text-[7px] text-dungeon-muted mt-1 uppercase tracking-widest">{label}</p>
      )}
    </div>
  );
}
