import type { ReactNode } from 'react';
import { GAME_ICON } from '@/lib/assets/gameAssets';

type IconProps = { className?: string; size?: number };

function PngIcon({
  src,
  className = '',
  size = 20,
}: IconProps & { src: string }) {
  return (
    <img
      src={src}
      width={size}
      height={size}
      className={`game-png-icon ${className}`.trim()}
      alt=""
      aria-hidden
      draggable={false}
    />
  );
}

function IconBox({ className = '', size = 20, children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      className={className}
      aria-hidden
      shapeRendering="crispEdges"
    >
      {children}
    </svg>
  );
}

export function GoldIcon({ className, size = 20 }: IconProps) {
  return <PngIcon src={GAME_ICON.gold} className={className} size={size} />;
}

export function QucIcon({ className, size = 20 }: IconProps) {
  return <PngIcon src={GAME_ICON.quc} className={className} size={size} />;
}

export function EnergyIcon({ className, size = 20 }: IconProps) {
  return <PngIcon src={GAME_ICON.energy} className={className} size={size} />;
}

export function TokenBurnIcon({ className, size = 20 }: IconProps) {
  return <PngIcon src={GAME_ICON.tokenBurn} className={className} size={size} />;
}

export function HealthPotionIcon({ className, size = 20 }: IconProps) {
  return (
    <IconBox className={className} size={size}>
      <rect x="6" y="1" width="4" height="2" fill="#8a7aa8" />
      <rect x="5" y="3" width="6" height="11" fill="#3d1515" />
      <rect x="6" y="4" width="4" height="9" fill="#ef4444" />
      <rect x="7" y="6" width="2" height="5" fill="#fca5a5" />
    </IconBox>
  );
}

export function ManaPotionIcon({ className, size = 20 }: IconProps) {
  return (
    <IconBox className={className} size={size}>
      <rect x="6" y="1" width="4" height="2" fill="#8a7aa8" />
      <rect x="5" y="3" width="6" height="11" fill="#152a4a" />
      <rect x="6" y="4" width="4" height="9" fill="#3b82f6" />
      <rect x="7" y="6" width="2" height="5" fill="#93c5fd" />
    </IconBox>
  );
}

export function WeaponIcon({ className, size = 20 }: IconProps) {
  return (
    <IconBox className={className} size={size}>
      <rect x="7" y="1" width="2" height="10" fill="#c0c0c0" />
      <rect x="5" y="9" width="6" height="2" fill="#8b6914" />
      <rect x="6" y="11" width="4" height="3" fill="#5c3d1e" />
    </IconBox>
  );
}

export function HelmetIcon({ className, size = 20 }: IconProps) {
  return (
    <IconBox className={className} size={size}>
      <rect x="4" y="5" width="8" height="6" fill="#6b7280" />
      <rect x="3" y="7" width="10" height="4" fill="#9ca3af" />
      <rect x="6" y="4" width="4" height="2" fill="#4b5563" />
    </IconBox>
  );
}

export function ArmorIcon({ className, size = 20 }: IconProps) {
  return (
    <IconBox className={className} size={size}>
      <rect x="5" y="2" width="6" height="3" fill="#6b7280" />
      <rect x="3" y="5" width="10" height="8" fill="#9ca3af" />
      <rect x="6" y="7" width="4" height="4" fill="#4b5563" />
    </IconBox>
  );
}

export function BootsIcon({ className, size = 20 }: IconProps) {
  return (
    <IconBox className={className} size={size}>
      <rect x="3" y="8" width="4" height="5" fill="#5c3d1e" />
      <rect x="9" y="8" width="4" height="5" fill="#5c3d1e" />
      <rect x="2" y="12" width="5" height="2" fill="#3d2817" />
      <rect x="9" y="12" width="5" height="2" fill="#3d2817" />
    </IconBox>
  );
}

const SKILL_ICONS: Record<string, ReactNode> = {
  slash: <rect x="2" y="2" width="12" height="2" fill="#f87171" transform="rotate(45 8 8)" />,
  shoot: <polygon points="2,8 14,4 14,12" fill="#4ade80" />,
  spell: <circle cx="8" cy="8" r="5" fill="#a78bfa" />,
};

export function SkillIcon({ skillId, className, size = 20 }: IconProps & { skillId: string }) {
  return (
    <IconBox className={className} size={size}>
      {SKILL_ICONS[skillId] ?? <rect x="3" y="3" width="10" height="10" fill="#7c6ba8" />}
    </IconBox>
  );
}
