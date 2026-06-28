import { PublicKey } from '@solana/web3.js';

export const USDC_DECIMALS = 6;

/** Premium hero portrait price */
export const PREMIUM_HERO_USDC = 5;

const USDC_MINT_BY_NETWORK: Record<string, string> = {
  'mainnet-beta': 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
  devnet: '4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU',
  testnet: '4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU',
};

export function getSolanaNetwork(): string {
  return import.meta.env.VITE_SOLANA_NETWORK ?? 'devnet';
}

export function getUsdcMint(): PublicKey {
  const override = import.meta.env.VITE_USDC_MINT;
  const mint = override || USDC_MINT_BY_NETWORK[getSolanaNetwork()] || USDC_MINT_BY_NETWORK.devnet;
  return new PublicKey(mint);
}

/** Your wallet — USDC from premium hero sales lands here */
export function getMerchantWallet(): PublicKey | null {
  const address = import.meta.env.VITE_MERCHANT_WALLET_ADDRESS?.trim();
  if (!address) return null;
  try {
    return new PublicKey(address);
  } catch {
    return null;
  }
}

export function isMerchantWalletConfigured(): boolean {
  return getMerchantWallet() !== null;
}

/** USDC checkout only when merchant wallet is set — pre-live skips on-chain payment */
export function isPaymentsLive(): boolean {
  return isMerchantWalletConfigured();
}
