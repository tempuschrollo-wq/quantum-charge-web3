import { PublicKey } from '@solana/web3.js';
import { clusterApiUrl } from '@solana/web3.js';

export const USDC_DECIMALS = 6;

/** Premium hero portrait price */
export const PREMIUM_HERO_USDC = 5;

const USDC_MINT_BY_NETWORK: Record<string, string> = {
  'mainnet-beta': 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
  devnet: '4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU',
  testnet: '4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU',
};

const DEFAULT_QUC_MINT_MAINNET = '4ba5BSyeqrE7fyaw7BNKVJnLzWyc35BzHxCdmRPipump';

export function getSolanaNetwork(): string {
  return import.meta.env.VITE_SOLANA_NETWORK ?? 'devnet';
}

/** Custom RPC required for production — public mainnet endpoint returns 403 */
export function getSolanaRpcEndpoint(): string {
  const custom = import.meta.env.VITE_SOLANA_RPC_URL?.trim();
  if (custom) return custom;

  const network = getSolanaNetwork();
  if (network === 'mainnet-beta') {
    return 'https://rpc.ankr.com/solana';
  }
  return clusterApiUrl(network as 'devnet' | 'mainnet-beta' | 'testnet');
}

export function getUsdcMint(): PublicKey {
  const override = import.meta.env.VITE_USDC_MINT;
  const mint = override || USDC_MINT_BY_NETWORK[getSolanaNetwork()] || USDC_MINT_BY_NETWORK.devnet;
  return new PublicKey(mint);
}

export function getQucMint(): PublicKey {
  const address =
    import.meta.env.VITE_QUC_MINT?.trim() ||
    (getSolanaNetwork() === 'mainnet-beta' ? DEFAULT_QUC_MINT_MAINNET : '');
  if (!address) {
    throw new Error('VITE_QUC_MINT is not configured.');
  }
  return new PublicKey(address);
}

export function getQucDecimals(): number {
  const raw = import.meta.env.VITE_QUC_DECIMALS;
  const parsed = raw ? Number(raw) : 6;
  return Number.isFinite(parsed) ? parsed : 6;
}

/** Shop wallet — USDC from hero + battle pass */
export function getMerchantWallet(): PublicKey | null {
  return parsePubkey(import.meta.env.VITE_MERCHANT_WALLET_ADDRESS);
}

/** Treasury wallet — QUC deposits & withdraws (creator wallet) */
export function getTreasuryWallet(): PublicKey | null {
  const treasury = import.meta.env.VITE_GAME_TREASURY_WALLET?.trim();
  return parsePubkey(treasury || undefined);
}

function parsePubkey(address: string | undefined): PublicKey | null {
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

export function isTreasuryConfigured(): boolean {
  return getTreasuryWallet() !== null && Boolean(import.meta.env.VITE_QUC_MINT?.trim());
}

/** USDC checkout when merchant wallet is set */
export function isPaymentsLive(): boolean {
  return isMerchantWalletConfigured();
}

/** On-chain QUC deposit when treasury + mint configured */
export function isQucOnchainLive(): boolean {
  return isTreasuryConfigured();
}

export function getQucPumpFunUrl(): string {
  try {
    return `https://pump.fun/coin/${getQucMint().toBase58()}`;
  } catch {
    return 'https://pump.fun';
  }
}
