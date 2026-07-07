/** postMessage contract between Quantum Charge React shell and SPD TeaVM iframe */

import type { ActiveArchetypeId } from '@/types/archetype';
import type { SpdHeroClass } from '@/lib/spd/heroBridge';
import type { SpdDisplayClass } from '@/lib/spd/heroBridge';

export const SPD_MESSAGE_SOURCE = 'quantum-charge-spd' as const;
export const SPD_MESSAGE_TARGET = 'quantum-charge-spd' as const;

export interface SpdRunEndPayload {
  cleared: boolean;
  kills: number;
  depth: number;
  gold: number;
}

export interface SpdStatsPayload {
  kills: number;
  depth: number;
  gold: number;
}

export interface SpdPowerPayload {
  hpBonus: number;
  strBonus: number;
  defBonus: number;
  combatPower?: number;
}

export interface SpdInitPayload {
  sessionId?: string;
  dungeonLevel: number;
  targetDepth: number;
  archetype: ActiveArchetypeId;
  spdClass: SpdHeroClass;
  spdDisplayClass: SpdDisplayClass;
  heroGender: 'male' | 'female';
  ownedPremiumSkins: string[];
  premiumUnlocked: boolean;
  premiumSkinId: string | null;
  heroSkinId: string | null;
  runHeroSkinId: string | null;
  usePremium: boolean;
  power: SpdPowerPayload;
  healthPotions: number;
  manaPotions: number;
  foodBuffId: string | null;
}

export type SpdInboundMessage =
  | { source: typeof SPD_MESSAGE_SOURCE; type: 'ready'; payload: { version: string } }
  | { source: typeof SPD_MESSAGE_SOURCE; type: 'stats'; payload: SpdStatsPayload }
  | { source: typeof SPD_MESSAGE_SOURCE; type: 'run-end'; payload: SpdRunEndPayload };

export function isSpdInboundMessage(data: unknown): data is SpdInboundMessage {
  if (!data || typeof data !== 'object') return false;
  const msg = data as Record<string, unknown>;
  return msg.source === SPD_MESSAGE_SOURCE && typeof msg.type === 'string';
}

export function buildSpdIframeSrc(dungeonLevel: number): string {
  const query = new URLSearchParams({
    embed: 'quantum-charge',
    gate: String(dungeonLevel),
  });
  return `/spd/index.html?${query.toString()}`;
}
