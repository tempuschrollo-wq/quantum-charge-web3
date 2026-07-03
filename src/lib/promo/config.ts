/** Gear level granted to promo / ad wallets */
export const PROMO_GEAR_LEVEL = 10;

function normalizeWallet(address: string): string {
  return address.trim();
}

/** Comma-separated wallet addresses from build env (fallback when DB sync unavailable) */
export function getPromoWalletsFromEnv(): string[] {
  const raw = import.meta.env.VITE_PROMO_WALLETS?.trim();
  if (!raw) return [];
  return raw
    .split(/[,\s]+/)
    .map(normalizeWallet)
    .filter(Boolean);
}

export function isPromoWallet(walletAddress: string | null | undefined): boolean {
  if (!walletAddress) return false;
  const target = normalizeWallet(walletAddress);
  return getPromoWalletsFromEnv().some((w) => w === target);
}
