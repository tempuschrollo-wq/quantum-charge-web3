export type PromoTier = 'full' | 'starter';

export const PROMO_GEAR_LEVEL_FULL = 10;
export const PROMO_GEAR_LEVEL_STARTER = 5;

/** One premium hero per core archetype (fighter / archer / mage) */
export const PROMO_STARTER_SKIN_IDS = ['andre', 'will', 'loki'] as const;

function normalizeWallet(address: string): string {
  return address.trim();
}

function parseWalletList(raw: string | undefined): string[] {
  if (!raw?.trim()) return [];
  return raw
    .split(/[,\s]+/)
    .map(normalizeWallet)
    .filter(Boolean);
}

/** Full unlock — all heroes, battle pass, gear Lv.10 */
export function getFullPromoWalletsFromEnv(): string[] {
  const merged = [
    ...parseWalletList(import.meta.env.VITE_PROMO_WALLETS_FULL),
    ...parseWalletList(import.meta.env.VITE_PROMO_WALLETS),
  ];
  return [...new Set(merged)];
}

/** Starter — 1 hero per archetype, battle pass, gear Lv.5 */
export function getStarterPromoWalletsFromEnv(): string[] {
  return parseWalletList(import.meta.env.VITE_PROMO_WALLETS_STARTER);
}

export function getPromoTier(walletAddress: string | null | undefined): PromoTier | null {
  if (!walletAddress) return null;
  const target = normalizeWallet(walletAddress);
  if (getFullPromoWalletsFromEnv().some((w) => w === target)) return 'full';
  if (getStarterPromoWalletsFromEnv().some((w) => w === target)) return 'starter';
  return null;
}

export function isPromoWallet(walletAddress: string | null | undefined): boolean {
  return getPromoTier(walletAddress) !== null;
}

export function gearLevelForPromoTier(tier: PromoTier): number {
  return tier === 'starter' ? PROMO_GEAR_LEVEL_STARTER : PROMO_GEAR_LEVEL_FULL;
}
