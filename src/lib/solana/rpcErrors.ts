/** User-friendly message for Solana JSON-RPC failures (403, rate limit, etc.) */
export function formatSolanaRpcError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('403') || msg.includes('Access forbidden')) {
    return 'Solana RPC blocked (403). Add VITE_SOLANA_RPC_URL in .env (Helius/Ankr) and rebuild.';
  }
  if (msg.includes('429') || msg.includes('rate limit')) {
    return 'Solana RPC rate limited. Try again or set a dedicated VITE_SOLANA_RPC_URL.';
  }
  if (msg.includes('failed to get info about account')) {
    return 'Could not read on-chain token account. Check RPC URL or wallet network (mainnet).';
  }
  return msg.length > 200 ? `${msg.slice(0, 200)}…` : msg;
}
