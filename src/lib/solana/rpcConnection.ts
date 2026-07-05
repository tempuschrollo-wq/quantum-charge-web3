import type { ConnectionConfig } from '@solana/web3.js';
import { clusterApiUrl } from '@solana/web3.js';
import { getSolanaNetwork } from '@/lib/solana/config';

/** Public mainnet fallbacks when the primary RPC returns 403/429 */
const MAINNET_FALLBACK_RPCS = [
  'https://solana-rpc.publicnode.com',
  'https://solana.drpc.org',
  'https://api.mainnet-beta.solana.com',
] as const;

export function getSolanaRpcEndpoints(): string[] {
  const network = getSolanaNetwork();
  if (network !== 'mainnet-beta') {
    return [clusterApiUrl(network as 'devnet' | 'mainnet-beta' | 'testnet')];
  }

  const custom = import.meta.env.VITE_SOLANA_RPC_URL?.trim();
  const ordered = custom
    ? [custom, ...MAINNET_FALLBACK_RPCS]
    : [...MAINNET_FALLBACK_RPCS];

  return [...new Set(ordered)];
}

export function getSolanaRpcEndpoint(): string {
  return getSolanaRpcEndpoints()[0]!;
}

export function createFailoverFetch(endpoints: string[]): typeof fetch {
  return async (_input, init) => {
    let lastResponse: Response | undefined;

    for (const endpoint of endpoints) {
      try {
        const res = await globalThis.fetch(endpoint, {
          ...init,
          method: init?.method ?? 'POST',
          body: init?.body,
        });
        if (res.status === 403 || res.status === 429) {
          lastResponse = res;
          continue;
        }
        return res;
      } catch {
        // try next endpoint
      }
    }

    if (lastResponse) return lastResponse;
    throw new Error('All Solana RPC endpoints failed');
  };
}

export function getSolanaConnectionConfig(): ConnectionConfig {
  const endpoints = getSolanaRpcEndpoints();
  return {
    commitment: 'confirmed',
    fetch: createFailoverFetch(endpoints),
  };
}
