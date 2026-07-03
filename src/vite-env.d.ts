/// <reference types="vite/client" />

declare module '*.json' {
  const value: Record<string, unknown>;
  export default value;
}

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_ANON_KEY: string;
  readonly VITE_SOLANA_NETWORK: string;
  /** Dedicated Solana JSON-RPC (Helius, Ankr, etc.) — avoids 403 on public endpoint */
  readonly VITE_SOLANA_RPC_URL?: string;
  readonly VITE_MERCHANT_WALLET_ADDRESS?: string;
  readonly VITE_GAME_TREASURY_WALLET?: string;
  readonly VITE_QUC_MINT?: string;
  readonly VITE_QUC_DECIMALS?: string;
  readonly VITE_USDC_MINT?: string;
  /** Full promo — all heroes + battle pass + gear Lv.10 */
  readonly VITE_PROMO_WALLETS_FULL?: string;
  /** Starter promo — 1 hero/archetype + battle pass + gear Lv.5 */
  readonly VITE_PROMO_WALLETS_STARTER?: string;
  /** @deprecated use VITE_PROMO_WALLETS_FULL */
  readonly VITE_PROMO_WALLETS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
