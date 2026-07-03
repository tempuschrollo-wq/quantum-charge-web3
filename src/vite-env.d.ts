/// <reference types="vite/client" />

declare module '*.json' {
  const value: Record<string, unknown>;
  export default value;
}

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_ANON_KEY: string;
  readonly VITE_SOLANA_NETWORK: string;
  readonly VITE_MERCHANT_WALLET_ADDRESS?: string;
  readonly VITE_GAME_TREASURY_WALLET?: string;
  readonly VITE_QUC_MINT?: string;
  readonly VITE_QUC_DECIMALS?: string;
  readonly VITE_USDC_MINT?: string;
  /** Comma-separated promo/ad wallet addresses (unlock all heroes + battle pass + gear Lv10) */
  readonly VITE_PROMO_WALLETS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
